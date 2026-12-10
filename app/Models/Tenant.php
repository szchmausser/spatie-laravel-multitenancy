<?php

namespace App\Models;

use App\Enums\SubscriptionStatus;
use App\Mail\TenantWelcomeMail;
use App\Models\Auth\Permission;
use App\Models\Auth\Role;
use Database\Seeders\TenantPermissionsSeeder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Spatie\Multitenancy\Contracts\IsTenant;
use Spatie\Multitenancy\Models\Concerns\ImplementsTenant;
use Spatie\Multitenancy\Models\Concerns\UsesLandlordConnection;
use Spatie\Multitenancy\Models\Tenant as SpatieTenant;

/**
 * Tenant model with automatic provisioning.
 *
 * Extends Spatie's Tenant model and adds lifecycle callbacks that
 * automatically provision the tenant database when a new tenant is created.
 *
 * Provisioning steps (executed in the `creating` callback):
 * 0. assertTenantsTableExists() - Validates the landlords table exists
 * 1. createDatabase() - Creates the physical PostgreSQL database
 * 2. configureTenantConnection() - Points the 'tenant' connection to the new DB
 * 3. runMigrations() - Runs Laravel migrations on the new tenant database
 *
 * Migrations for EXISTING tenants are propagated separately via:
 *   php artisan tenants:artisan "migrate --database=tenant"
 *
 * After the INSERT, the `created` listener ensures every tenant has a
 * subscription: if the seeder (or any caller) set `assignPlanSlug` to a
 * known plan slug, that plan is used; otherwise the system default
 * ('free') is assigned. No tenant can exist without a subscription.
 *
 * This model is used by the admin dashboard, seeders, and any code that
 * needs to create or manage tenants. It uses the landlord connection
 * (UsesLandlordConnection) since tenants are stored in the landlord database.
 */
class Tenant extends SpatieTenant implements IsTenant
{
    use HasFactory;
    use ImplementsTenant;
    use UsesLandlordConnection;

    protected $fillable = [
        'name',
        'domain',
        'database',
    ];

    /**
     * Plan slug to assign on creation.
     *
     * Set this property on a Tenant instance before calling save() to
     * request a specific plan. The `created` listener will look it up
     * by slug and create the matching subscription. If left null, the
     * listener falls back to the system default ('free').
     *
     * This is a transient in-memory flag — it is intentionally NOT in
     * $fillable and is NOT persisted as a column. It only affects the
     * behaviour of the next save() call.
     */
    public ?string $assignPlanSlug = null;

    /**
     * Owner account to create automatically in the new tenant database.
     * Set this property on a Tenant instance before calling save() to
     * request automatic owner creation (created callback). The stored
     * password is an unusable random secret: the owner sets their own
     * password through the welcome link sent after alta.
     *
     * @var array{name: string, email: string}|null
     */
    public ?array $ownerData = null;

    /**
     * Register lifecycle callbacks for automatic provisioning and
     * default-plan assignment.
     *
     * The `creating` callback does the irreversible DB work (create
     * database, configure connection, run migrations) before the INSERT,
     * so a tenant row never exists without its database being ready. The
     * `created` callback runs after the INSERT succeeds and ensures every
     * tenant has exactly one subscription row and a seeded permission
     * catalog. For EXISTING tenants, new migrations are propagated
     * separately via `php artisan tenants:artisan "migrate --database=tenant"`.
     */
    protected static function booted(): void
    {
        static::creating(function (Tenant $tenant) {
            $tenant->assertTenantsTableExists();
            $tenant->createDatabase();
            $tenant->configureTenantConnection();
            $tenant->runMigrations();
        });

        static::created(function (Tenant $tenant): void {
            $tenant->ensureDefaultSubscription();
            $tenant->seedPermissions();
            $tenant->ensureOwnerUser();
        });
    }

    /**
     * Get the subscription for this tenant.
     */
    public function subscription(): HasOne
    {
        return $this->hasOne(Subscription::class);
    }

    /**
     * Ensure this tenant has exactly one subscription row.
     *
     * Called by the `created` model event after the tenant INSERT.
     * If a subscription already exists (e.g. the seeder set one
     * explicitly), it is left untouched. Otherwise we look up the
     * plan identified by `$this->assignPlanSlug`, defaulting to the
     * 'free' plan if no slug was provided.
     *
     * The lookup happens on the landlord connection because the
     * `plans` and `subscriptions` tables live there. We never insert
     * a duplicate row thanks to the UNIQUE(tenant_id) constraint on
     * the subscriptions table and the early-return guard.
     */
    public function ensureDefaultSubscription(): void
    {
        if ($this->subscription()->exists()) {
            return;
        }

        $slug = $this->assignPlanSlug ?? 'free';
        $plan = Plan::query()->where('slug', $slug)->first();

        if (! $plan) {
            throw new \RuntimeException(
                "Tenant '{$this->domain}' could not be assigned a default subscription: ".
                "plan with slug '{$slug}' not found. Run PlansSeeder first."
            );
        }

        Subscription::on('landlord')->create([
            'tenant_id' => $this->id,
            'plan_id' => $plan->id,
            'status' => SubscriptionStatus::Active,
        ]);
    }

    /**
     * Seed the Spatie permission catalog for this tenant.
     *
     * Delegates to {@see TenantPermissionsSeeder::runForCurrentConnection()}
     * so the callback and the seeder share one catalog definition
     * (9 granular permissions; owner / tenant-admin / member roles)
     * instead of drifting subsets.
     *
     * Called by the `created` callback after `ensureDefaultSubscription()`,
     * so every new tenant has the permission catalog ready before any user
     * registers. Idempotent: safe to re-run when repairing a tenant.
     *
     * Uses the custom {@see Role} and {@see Permission} models that
     * are bound to the `tenant` connection, so the queries land in the
     * correct database without flipping the default connection.
     */
    public function seedPermissions(): void
    {
        (new TenantPermissionsSeeder)->runForCurrentConnection();
    }

    /**
     * Queue the welcome email with a signed set-password link for the
     * owner declared in {@see $ownerData}. The URL is signed for this
     * tenant's domain (the generator root is forced for signing, then
     * restored) and expires in 7 days. Returns the URL, or null when
     * there is no owner to notify.
     */
    public function sendWelcomeEmail(string $scheme = 'https'): ?string
    {
        if ($this->ownerData === null) {
            return null;
        }

        $owner = User::on('tenant')
            ->where('email', $this->ownerData['email'])
            ->first();

        if ($owner === null) {
            return null;
        }

        $url = app('url');
        $url->forceRootUrl($scheme.'://'.$this->domain);

        try {
            $welcomeUrl = $url->temporarySignedRoute(
                'tenant.welcome.accept',
                now()->addDays(7),
                [
                    'user' => $owner->id,
                    // Bind the link to the owner's current (random,
                    // unusable) password hash: once the owner sets a
                    // real password the hash changes and this signed
                    // link stops working, even within its 7-day window.
                    'hash' => sha1($owner->getAuthPassword()),
                ],
            );
        } finally {
            $url->forceRootUrl(null);
        }

        // Dispatch with this tenant as current so the queued job
        // carries the tenant context Spatie's queue integration
        // requires; from the landlord context the worker would
        // fail with "current tenant could not be determined".
        $previousTenant = Tenant::current();
        $this->makeCurrent();

        try {
            Mail::to($owner->email)->send(new TenantWelcomeMail(
                welcomeUrl: $welcomeUrl,
                ownerName: $owner->name,
                tenantName: $this->name,
            ));
        } finally {
            $previousTenant && $previousTenant->id !== $this->id
                ? $previousTenant->makeCurrent()
                : Tenant::forgetCurrent();
        }

        return $welcomeUrl;
    }

    /**
     * Create the owner user declared in {@see $ownerData}, if any.
     *
     * Idempotent: re-running against an existing tenant finds the owner
     * by email instead of duplicating it. The first user of a tenant is
     * the owner (archived 1.5G.0 decision; same rule in
     * Tenant\UserController and TenantUsersSeeder).
     */
    protected function ensureOwnerUser(): void
    {
        if ($this->ownerData === null) {
            return;
        }

        $user = User::on('tenant')->firstOrCreate(
            ['email' => $this->ownerData['email']],
            [
                'name' => $this->ownerData['name'],
                'password' => Hash::make(Str::random(32)),
            ],
        );

        // The account declared as owner at alta always carries the
        // owner role, even if other users registered before a manual
        // repair re-runs this step.
        $user->syncRoles(['owner']);
    }

    /**
     * Get the active subscription for this tenant.
     *
     * Returns the subscription only if it is currently valid
     * (status = Active AND ends_at is null or in the future).
     */
    public function activeSubscription(): ?Subscription
    {
        $subscription = $this->subscription;

        if (! $subscription || ! $subscription->isCurrentlyValid()) {
            return null;
        }

        return $subscription;
    }

    /**
     * Check if the tenant has a specific feature enabled.
     *
     * Returns true only if the tenant has a currently valid subscription
     * and the plan includes the specified feature.
     */
    public function hasFeature(string $feature): bool
    {
        $subscription = $this->subscription;

        if (! $subscription || ! $subscription->isCurrentlyValid()) {
            return false;
        }

        return $subscription->hasFeature($feature);
    }

    /**
     * Check if the tenant is on the free tier.
     *
     * A tenant is considered "on the free tier" when it has no
     * subscription, no plan, or its plan slug is exactly 'free'.
     * Any other plan slug (basic, premium, premium-plus, etc.)
     * is treated as a paid tier.
     *
     * The 'free' string is part of the public contract — it is
     * the slug used by the auto-fallback in ensureDefaultSubscription()
     * and by PlansSeeder. The check is slug-based, not id-based,
     * so the answer is stable across seed resets.
     */
    public function isOnFreeTier(): bool
    {
        $subscription = $this->subscription;

        if (! $subscription || ! $subscription->plan) {
            return true;
        }

        return $subscription->plan->slug === 'free';
    }

    /**
     * Assert that the tenants table exists in the landlord database.
     *
     * Without this table the Eloquent INSERT inside Tenant::create() will
     * fail with a "table not found" exception, but only after the creating
     * callback has already done irreversible work (creating the tenant DB
     * and running migrations). This guard fails early with a clear message
     * so the developer knows exactly what to run.
     *
     * @throws \RuntimeException when the tenants table is missing
     */
    protected function assertTenantsTableExists(): void
    {
        if (! Schema::connection('landlord')->hasTable('tenants')) {
            throw new \RuntimeException(
                'The tenants table does not exist in the landlord database. '
                .'Run `php artisan migrate --path=database/migrations/landlord --database=landlord` first.'
            );
        }
    }

    /**
     * Create the physical PostgreSQL database for this tenant.
     *
     * Idempotent: queries the `pg_database` system catalog on the landlord
     * connection before issuing the CREATE. This lets `Tenant::create()` be
     * called repeatedly (e.g. by seeders, by the admin UI, or by retries
     * after a partial provisioning failure) without raising
     * "42P04 database already exists" errors.
     *
     * PostgreSQL does not support `CREATE DATABASE IF NOT EXISTS`, so checking
     * the system catalog is the canonical idempotent pattern for this DDL.
     *
     * The database name comes from the 'database' attribute set during creation.
     * Always runs on the landlord connection (the catalog lives there).
     */
    protected function createDatabase(): void
    {
        $exists = DB::connection('landlord')->select(
            'SELECT 1 FROM pg_database WHERE datname = ?',
            [$this->database]
        );

        if (empty($exists)) {
            // PostgreSQL does not allow CREATE DATABASE inside a transaction.
            // DB::statement() executes outside a transaction; DB::unprepared()
            // would wrap it and fail silently.
            DB::statement('CREATE DATABASE "'.$this->sanitizeDatabaseName($this->database).'"');
        }
    }

    /**
     * Sanitize a database name for safe use in raw DDL statements.
     *
     * PostgreSQL identifiers allow letters, digits, underscores, and
     * hyphens, starting with a letter or underscore. Max 63 bytes.
     * Only strip characters that are genuinely unsafe for DDL.
     */
    private function sanitizeDatabaseName(string $name): string
    {
        $clean = preg_replace('/[^a-zA-Z0-9_-]/', '', $name);

        return substr($clean, 0, 63);
    }

    /**
     * Point the 'tenant' database connection to a specific database.
     *
     * Changes the config at runtime so that any query using the 'tenant'
     * connection targets the given database. DB::purge() forces Laravel
     * to create a fresh connection with the updated config.
     */
    public static function pointConnectionAt(string $database): void
    {
        config(['database.connections.tenant.database' => $database]);
        DB::purge('tenant');
    }

    /**
     * Drop the cached tenant connection so the next query starts from
     * the configuration defined in config/database.php.
     */
    public static function forgetConnection(): void
    {
        DB::purge('tenant');
    }

    /**
     * Point the 'tenant' database connection to this tenant's database.
     *
     * Convenience wrapper used by the Tenant::creating callback.
     */
    protected function configureTenantConnection(): void
    {
        static::pointConnectionAt($this->database);
    }

    /**
     * Run all pending Laravel migrations on this tenant's database.
     *
     * Called by the `creating` callback for brand-new tenants. For
     * EXISTING tenants, new migrations are propagated separately via:
     *   php artisan tenants:artisan "migrate --database=tenant"
     *
     * Uses --database=tenant to target the tenant connection, and --force
     * to bypass the production safety check (required for programmatic calls).
     */
    protected function runMigrations(): void
    {
        Artisan::call('migrate', [
            '--database' => 'tenant',
            '--force' => true,
        ]);
    }
}
