<?php

use App\Mail\TenantWelcomeMail;
use App\Models\Auth\Role;
use App\Models\Plan;
use App\Models\Tenant;
use App\Models\User;
use Database\Seeders\TenantPermissionsSeeder;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Context;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\URL;
use Spatie\Multitenancy\Http\Middleware\EnsureValidTenantSession;
use Spatie\Multitenancy\Http\Middleware\NeedsTenant;

test('creating a tenant runs migrations and created seeds permissions', function () {
    Plan::factory()->createQuietly(['slug' => 'free']);

    // Subclass that records the provisioning steps instead of executing
    // real DDL — CREATE DATABASE cannot run inside the test transaction.
    // This pins the callback wiring restored at T1: if the runMigrations()
    // or seedPermissions() calls are removed from the Tenant callbacks
    // again, this test fails.
    $tenant = new class extends Tenant
    {
        protected $table = 'tenants';

        public static array $provisioningSteps = [];

        protected function assertTenantsTableExists(): void
        {
            self::$provisioningSteps[] = 'assertTenantsTableExists';
        }

        protected function createDatabase(): void
        {
            self::$provisioningSteps[] = 'createDatabase';
        }

        protected function configureTenantConnection(): void
        {
            self::$provisioningSteps[] = 'configureTenantConnection';
        }

        protected function runMigrations(): void
        {
            self::$provisioningSteps[] = 'runMigrations';
        }

        public function seedPermissions(): void
        {
            self::$provisioningSteps[] = 'seedPermissions';
        }

        public function ensureDefaultSubscription(): void
        {
            // Real subscription creation is covered by TenantDefaultSubscriptionTest;
            // here we only record that the created callback reached this step.
            self::$provisioningSteps[] = 'ensureDefaultSubscription';
        }
    };

    $tenant->fill([
        'name' => 'Provisioning Test Tenant',
        'domain' => 'provisioning-test.test',
        'database' => 'provisioning_test_db',
    ]);
    $tenant->save();

    $stepsClass = $tenant::class;
    $steps = $stepsClass::$provisioningSteps;

    expect($tenant->exists)->toBeTrue();
    expect($steps)->toContain('createDatabase');
    expect($steps)->toContain('configureTenantConnection');
    expect($steps)->toContain('runMigrations');
    expect($steps)->toContain('seedPermissions');
    expect(array_search('runMigrations', $steps))
        ->toBeGreaterThan(array_search('configureTenantConnection', $steps));
    expect(array_search('seedPermissions', $steps))
        ->toBeGreaterThan(array_search('runMigrations', $steps));
});

test('owner user is created automatically with the owner role', function () {
    // Point the tenant connection at the test database, like the
    // existing tenant feature tests do, so the real permission
    // catalog seeding and owner creation land on real tables.
    $testDatabase = config('database.connections.landlord.database');
    config(['database.connections.tenant.database' => $testDatabase]);
    DB::purge('tenant');

    // The Spatie permission tables only exist on the tenant connection
    // (their migration skips every other connection), so create them
    // the same way TenantConnectionHelpers does for browser tests.
    $previousDefault = config('database.default');
    DB::setDefaultConnection('tenant');
    try {
        $migration = require base_path('database/migrations/2026_06_06_132424_create_permission_tables.php');
        $migration->up();
    } finally {
        DB::setDefaultConnection($previousDefault);
    }

    $tenant = new class extends Tenant
    {
        protected $table = 'tenants';

        public static array $provisioningSteps = [];

        protected function assertTenantsTableExists(): void
        {
            self::$provisioningSteps[] = 'assertTenantsTableExists';
        }

        protected function createDatabase(): void
        {
            self::$provisioningSteps[] = 'createDatabase';
        }

        protected function configureTenantConnection(): void
        {
            self::$provisioningSteps[] = 'configureTenantConnection';
        }

        protected function runMigrations(): void
        {
            self::$provisioningSteps[] = 'runMigrations';
        }

        public function seedPermissions(): void
        {
            self::$provisioningSteps[] = 'seedPermissions';
            parent::seedPermissions();
        }

        public function ensureDefaultSubscription(): void
        {
            self::$provisioningSteps[] = 'ensureDefaultSubscription';
        }

        public static ?int $ownerCountAfterReprovision = null;

        public static ?int $roleCountAfterReprovision = null;

        public function reprovision(): void
        {
            // sendWelcomeEmail() leaves the tenant context forgotten
            // (connection database reset to null by design), so a
            // manual reprocess must re-enter the tenant context the
            // same way tenants:artisan does. Counts are captured
            // while the context is active, like a real worker process.
            $this->makeCurrent();
            try {
                $this->seedPermissions();
                $this->ensureOwnerUser();
                self::$ownerCountAfterReprovision = User::on('tenant')
                    ->where('email', 'owner@owner-test.test')->count();
                self::$roleCountAfterReprovision = Role::on('tenant')->count();
            } finally {
                Tenant::forgetCurrent();
            }
        }
    };

    $tenant->fill([
        'name' => 'Owner Test Tenant',
        'domain' => 'owner-test.test',
        'database' => $testDatabase,
    ]);
    $tenant->ownerData = [
        'name' => 'Olivia Owner',
        'email' => 'owner@owner-test.test',
    ];
    $tenant->save();

    $owner = User::on('tenant')->where('email', 'owner@owner-test.test')->first();

    expect($owner)->not->toBeNull();
    expect($owner->name)->toBe('Olivia Owner');
    expect($owner->hasRole('owner'))->toBeTrue();

    Mail::fake();
    $welcomeUrl = $tenant->sendWelcomeEmail('http');

    expect($welcomeUrl)->toContain('owner-test.test/welcome/accept/')
        ->toContain('signature=')
        ->toMatch('#/welcome/accept/\d+/[a-f0-9]{40}\?#');
    Mail::assertQueued(TenantWelcomeMail::class, function (TenantWelcomeMail $mail) {
        return $mail->hasTo('owner@owner-test.test');
    });

    // Manual reprocessing (tenants:artisan / repair) over an already
    // provisioned tenant must be a no-op: no duplicate owner, roles
    // or welcome mails.
    $tenant->reprovision();
    $tenant->reprovision();

    $tenantClass = $tenant::class;
    expect($tenantClass::$ownerCountAfterReprovision)->toBe(1);
    expect($tenantClass::$roleCountAfterReprovision)->toBe(3);
    Mail::assertQueuedCount(1, TenantWelcomeMail::class);
});

test('designated owner gets the owner role even when other users already exist', function () {
    $testDatabase = config('database.connections.landlord.database');
    config(['database.connections.tenant.database' => $testDatabase]);
    DB::purge('tenant');

    $previousDefault = config('database.default');
    DB::setDefaultConnection('tenant');
    try {
        $migration = require base_path('database/migrations/2026_06_06_132424_create_permission_tables.php');
        $migration->up();
    } finally {
        DB::setDefaultConnection($previousDefault);
    }

    (new TenantPermissionsSeeder)->runForCurrentConnection();

    // The designated owner already registered as a plain member and
    // another user exists too: the alta must still promote the
    // designated account to owner, replacing the member role.
    $preRegistered = User::on('tenant')->create([
        'name' => 'Pre Registered',
        'email' => 'designated-owner@test.test',
        'password' => bcrypt('password'),
    ]);
    $preRegistered->assignRole('member');
    User::on('tenant')->create([
        'name' => 'Someone Else',
        'email' => 'someone-else@test.test',
        'password' => bcrypt('password'),
    ]);

    $tenant = new class extends Tenant
    {
        protected $table = 'tenants';

        protected function assertTenantsTableExists(): void {}

        protected function createDatabase(): void {}

        protected function configureTenantConnection(): void {}

        protected function runMigrations(): void {}

        public function ensureDefaultSubscription(): void {}
    };

    $tenant->fill([
        'name' => 'Designated Owner Tenant',
        'domain' => 'designated-owner.test',
        'database' => $testDatabase,
    ]);
    $tenant->ownerData = [
        'name' => 'Designated Owner',
        'email' => 'designated-owner@test.test',
    ];
    $tenant->save();

    $owner = User::on('tenant')->where('email', 'designated-owner@test.test')->first();

    expect($owner->hasRole('owner'))->toBeTrue();
    expect($owner->hasRole('member'))->toBeFalse();
});

test('welcome accept link redirects to password reset with a broker token', function () {
    $testDatabase = config('database.connections.landlord.database');
    config(['database.connections.tenant.database' => $testDatabase]);
    DB::purge('tenant');

    $this->withoutMiddleware([
        NeedsTenant::class,
        EnsureValidTenantSession::class,
    ]);

    $tenant = Tenant::factory()->createQuietly(['database' => $testDatabase]);
    $tenant->makeCurrent();
    $user = User::factory()->create(['email' => 'owner@owner-test.test']);

    URL::forceRootUrl('http://owner-test.test');
    try {
        $url = URL::temporarySignedRoute('tenant.welcome.accept', now()->addDays(7), [
            'user' => $user->id,
            'hash' => sha1($user->getAuthPassword()),
        ]);
    } finally {
        URL::forceRootUrl(null);
    }

    $response = $this->get($url);
    $response->assertRedirect();

    $location = $response->headers->get('Location');
    preg_match('#reset-password/([^/?]+)#', $location, $matches);
    $token = $matches[1] ?? null;

    expect($token)->not->toBeNull();
    expect(Password::broker()->tokenExists($user, $token))->toBeTrue();
});

test('welcome accept link stops working once the owner password is set', function () {
    $testDatabase = config('database.connections.landlord.database');
    config(['database.connections.tenant.database' => $testDatabase]);
    DB::purge('tenant');

    $this->withoutMiddleware([
        NeedsTenant::class,
        EnsureValidTenantSession::class,
    ]);

    $tenant = Tenant::factory()->createQuietly(['database' => $testDatabase]);
    $tenant->makeCurrent();
    $user = User::factory()->create(['email' => 'owner@owner-test.test']);
    $tenant->ownerData = ['name' => $user->name, 'email' => $user->email];

    Mail::fake();
    $url = $tenant->sendWelcomeEmail('http');

    // The owner follows the link and sets their password: the stored
    // password hash changes, which must invalidate the signed link.
    // (sendWelcomeEmail forgets the current tenant on return, which
    // resets the tenant connection database — re-enter the context
    // before writing through it, like a real request would.)
    $tenant->makeCurrent();
    $user->forceFill(['password' => Hash::make('owner-chosen-password')])->save();

    $this->get($url)->assertNotFound();
});

test('welcome mail processes successfully on the queue worker', function () {
    $testDatabase = config('database.connections.landlord.database');
    config(['database.connections.tenant.database' => $testDatabase]);
    config(['queue.default' => 'database']);
    DB::purge('tenant');

    $tenant = Tenant::factory()->createQuietly(['database' => $testDatabase]);
    // Deliberately no makeCurrent(): dispatch happens from the
    // landlord context, like the real alta. The queued job must
    // still carry enough tenant context for the worker to run it.
    $owner = User::factory()->create(['email' => 'queued-owner@test.test']);
    $tenant->ownerData = ['name' => $owner->name, 'email' => $owner->email];
    Tenant::forgetCurrent();
    Context::forget(config('multitenancy.current_tenant_context_key'));
    expect(Tenant::current())->toBeNull();

    $tenant->sendWelcomeEmail('http');

    expect(DB::table('jobs')->count())->toBe(1);

    Artisan::call('queue:work', ['--once' => true, '--tries' => 1]);

    expect(DB::table('jobs')->count())->toBe(0);
    expect(DB::table('failed_jobs')->count())->toBe(0);
});
