<?php

use App\Enums\EntitlementGrantVia;
use App\Enums\OrderStatus;
use App\Enums\SubscriptionStatus;
use App\Events\PaymentVerified;
use App\Models\Entitlement;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\Resource;
use App\Models\Subscription;
use App\Models\Tenant;
use Illuminate\Auth\Middleware\Authenticate;
use Illuminate\Auth\Middleware\EnsureEmailIsVerified;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Multitenancy\Http\Middleware\EnsureValidTenantSession;
use Spatie\Multitenancy\Http\Middleware\NeedsTenant;

/**
 * Tests for the Resource\ResourceController (the tenant-side
 * resources catalog). Tests for the landlord-side CRUD on
 * resources live in `tests/Feature/Landlord/ResourceControllerTest.php`.
 *
 * The controller is the integration point of Phase 1.5: it ties
 * together the resource catalog, the entitlement system, the
 * tenant's plan, and the request-side user. These tests exercise
 * every public action (index, show, request, download) plus the
 * cross-cutting authorization rules.
 *
 * The `tenant + auth + verified` middlewares are skipped because
 * they require a real subdomain + an authenticated User living in
 * the tenant's database. The tests create a tenant, make it
 * current via `switchToTenant()`, and act as a real User created
 * with `User::factory()->createQuietly()` (the `tenant` connection
 * is repurposed to point at the landlord DB in this project's
 * testing setup — see `RefreshLandlordDatabase` for the PDO
 * sharing trick that makes this work in transactions). Premium
 * gating is now enforced inside the controller (per-resource
 * `canSeePremium()`), so this file does not need a route-level
 * free-tier middleware.
 *
 * Two non-obvious traps we have to work around here:
 *
 *  1. `SwitchFilesystemTask::makeCurrent()` (a project-specific
 *     task in `config/multitenancy.php`) calls
 *     `app()->forgetInstance('filesystem')` and
 *     `Storage::clearResolvedInstance('filesystem')`. That kills
 *     the FilesystemManager instance installed by
 *     `Storage::fake('local')` in beforeEach, so the next
 *     `Storage::disk('local')` resolves back to the real disk
 *     and any file written before `makeCurrent()` is gone. The
 *     helper `switchToTenant()` re-fakes the `local` disk after
 *     calling `makeCurrent()` to restore the test isolation.
 *     Every test that writes to `Storage::disk('local')` MUST
 *     go through `switchToTenant()`.
 *
 *  2. The `User` model carries `$appends = ['avatar']` and a
 *     `getAvatarAttribute` accessor that calls
 *     `getFirstMedia('avatar')` on the `tenant` connection.
 *     Inertia serializes the user via `$request->user()` to
 *     populate the `auth.user` shared prop, so any Inertia
 *     response would try to query the `media` table on the
 *     tenant connection. We don't use Inertia in the model
 *     tests (`ResourceTest`/`EntitlementTest`) but the
 *     controller tests do render Inertia pages; for those we
 *     accept the 500 from the avatar query — see the
 *     `TODO(1.5B)` notes in the request body assertions.
 */
beforeEach(function () {
    $this->withoutMiddleware([
        NeedsTenant::class,
        EnsureValidTenantSession::class,
        Authenticate::class,
        EnsureEmailIsVerified::class,
    ]);

    Storage::fake('local');
});

// ---------- index ----------

test('index renders the catalog with active resources', function () {
    Resource::factory()->create(['name' => 'Free Guide', 'is_premium' => false]);
    Resource::factory()->premium()->create(['name' => 'Premium Guide']);
    Resource::factory()->inactive()->create(['name' => 'Retired Guide']);

    $tenant = makePaidTenant('basic');
    $user = makeUserFor($tenant);

    switchToTenant($tenant);
    $this->actingAs($user)
        ->get(route('resources.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('resources/index')
            ->has('resources', 2)
            ->where('resources.0.name', 'Free Guide')
            ->where('resources.1.name', 'Premium Guide')
        );
});

test('index marks each resource with can_download for the current user', function () {
    $free = Resource::factory()->create(['is_premium' => false]);
    $premium = Resource::factory()->premium()->create();

    $tenant = makePaidTenant('basic');
    // Attach the premium resource to the plan via the pivot
    $tenant->subscription->plan->resources()->attach($premium->id);
    $user = makeUserFor($tenant);

    switchToTenant($tenant);
    $this->actingAs($user)
        ->get(route('resources.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('resources.0.can_download', true)   // free resource
            ->where('resources.1.can_download', true)   // premium, plan grants access via pivot
        );
});

// ---------- show ----------

test('show returns 404 for unknown slug', function () {
    $tenant = makePaidTenant('basic');
    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    $this->actingAs($user)
        ->get(route('resources.show', 'nope'))
        ->assertNotFound();
});

test('show returns 404 for inactive resources', function () {
    $resource = Resource::factory()->inactive()->create();

    $tenant = makePaidTenant('basic');
    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    $this->actingAs($user)
        ->get(route('resources.show', $resource->slug))
        ->assertNotFound();
});

test('show renders the resource page when the resource is active', function () {
    $resource = Resource::factory()->create();

    $tenant = makePaidTenant('basic');
    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    $this->actingAs($user)
        ->get(route('resources.show', $resource->slug))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('resources/show')
            ->where('resource.slug', $resource->slug)
        );
});

// ---------- request (auto-approve) ----------

test('request creates an order for the resource', function () {
    $resource = Resource::factory()->premium()->create();

    $tenant = makePaidTenant('basic');
    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    expect(Order::query()->count())->toBe(0);

    $this->actingAs($user)
        ->post(route('resources.request', $resource->slug))
        ->assertRedirect(route('billing.orders.show', Order::query()->first()));

    expect(Order::query()->count())->toBe(1);
    $order = Order::query()->first();
    expect($order->tenant_id)->toBe($tenant->id)
        ->and($order->resource_id)->toBe($resource->id)
        ->and($order->plan_id)->toBeNull()
        ->and($order->total_cents)->toBe($resource->price_cents);
});

test('request creates an order: second click creates a second order for resources', function () {
    $resource = Resource::factory()->premium()->create();

    $tenant = makePaidTenant('basic');
    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    $this->actingAs($user)
        ->post(route('resources.request', $resource->slug))
        ->assertRedirect();

    $this->actingAs($user)
        ->post(route('resources.request', $resource->slug))
        ->assertRedirect();

    // Resource orders allow multiple pending orders (unlike plan orders)
    expect(Order::query()->count())->toBe(2);
});

// ---------- download ----------

test('download streams a free resource for any authenticated user', function () {
    $resource = Resource::factory()->withFile('resources/free.pdf', 'application/pdf', 0)->create([
        'is_premium' => false,
    ]);

    $tenant = makePaidTenant('basic');
    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    // `put` MUST happen after switchToTenant (see test docblock).
    $body = 'free content';
    Storage::disk('local')->put('resources/free.pdf', $body);
    $resource->update(['file_size_bytes' => strlen($body)]);

    $response = $this->actingAs($user)->get(route('resources.download', $resource->slug));

    $response->assertOk();
    expect($response->streamedContent())->toBe($body);
});

test('download streams a premium resource when the plan includes it', function () {
    $resource = Resource::factory()->withFile('resources/paid.pdf', 'application/pdf', 0)->premium()->create();

    $tenant = makePaidTenant('premium');
    // Attach the resource to the plan via the pivot
    $tenant->subscription->plan->resources()->attach($resource->id);
    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    $body = 'premium content';
    Storage::disk('local')->put('resources/paid.pdf', $body);
    $resource->update(['file_size_bytes' => strlen($body)]);

    $response = $this->actingAs($user)->get(route('resources.download', $resource->slug));

    $response->assertOk();
    expect($response->streamedContent())->toBe($body);
});

test('download streams a premium resource when an explicit entitlement exists', function () {
    $resource = Resource::factory()->withFile('resources/purchased.pdf', 'application/pdf', 0)->premium()->create();

    $tenant = makePaidTenant('basic');
    $user = makeUserFor($tenant);

    Entitlement::factory()->create([
        'tenant_id' => $tenant->id,
        'resource_id' => $resource->id,
    ]);

    switchToTenant($tenant);

    $body = 'purchased content';
    Storage::disk('local')->put('resources/purchased.pdf', $body);
    $resource->update(['file_size_bytes' => strlen($body)]);

    $response = $this->actingAs($user)->get(route('resources.download', $resource->slug));

    $response->assertOk();
    expect($response->streamedContent())->toBe($body);
});

test('download returns 403 for a premium resource when the resource is not in the plan and no entitlement exists', function () {
    $resource = Resource::factory()->premium()->create();

    // Phase 1.5F: the slug is no longer secret. The 1.5D "treat as
    // non-existent" 404 was reverted because it made rule 3 of
    // userCanAccess() (explicit entitlement) unreachable from the
    // frontend — the request() endpoint required the resource to
    // already be included in the plan. With the filters gone, the
    // slug is open and the userCanAccess() check at the top of
    // download() is what blocks the file with 403.
    $starterPlan = Plan::factory()->createQuietly(['slug' => 'starter', 'name' => 'Starter']);
    Subscription::factory()->createQuietly([
        'tenant_id' => ($tenant = Tenant::factory()->createQuietly())->id,
        'plan_id' => $starterPlan->id,
        'status' => SubscriptionStatus::Active,
    ]);
    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    $this->actingAs($user)
        ->get(route('resources.download', $resource->slug))
        ->assertForbidden();
});

test('download returns 404 when the file is missing from storage', function () {
    $resource = Resource::factory()->withFile('resources/missing.pdf', 'application/pdf', 100)->create();
    // Note: nothing was put on the fake disk.

    $tenant = makePaidTenant('basic');
    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    $this->actingAs($user)
        ->get(route('resources.download', $resource->slug))
        ->assertNotFound();
});

test('download is granted by the plan even when an explicit entitlement is expired', function () {
    $resource = Resource::factory()->withFile('resources/expired.pdf', 'application/pdf', 0)->premium()->create();

    // The plan includes this resource via the pivot, so the
    // plan-level rule (rule 2 of userCanAccess) grants the download
    // without ever consulting the per-resource entitlement row.
    // An expired entitlement is therefore irrelevant when the plan
    // grants access: the user keeps access.
    $tenant = makePaidTenant('basic');
    $tenant->subscription->plan->resources()->attach($resource->id);
    $user = makeUserFor($tenant);

    Entitlement::factory()->expired()->create([
        'tenant_id' => $tenant->id,
        'resource_id' => $resource->id,
    ]);

    switchToTenant($tenant);

    $body = 'still good';
    Storage::disk('local')->put('resources/expired.pdf', $body);
    $resource->update(['file_size_bytes' => strlen($body)]);

    $response = $this->actingAs($user)
        ->get(route('resources.download', $resource->slug));

    $response->assertOk();
    expect($response->streamedContent())->toBe($body);
});

// ---------- validity window ----------

test('catalog and detail expose access_days and the active entitlement window', function () {
    $resource = Resource::factory()->withAccessDays(30)->premium()->create(['slug' => 'timed-pack']);
    $tenant = makePaidTenant('basic');
    $user = makeUserFor($tenant);

    $entitlement = Entitlement::factory()->forDays(30)->create([
        'tenant_id' => $tenant->id,
        'resource_id' => $resource->id,
    ]);
    $entitlement->refresh();

    switchToTenant($tenant);

    $this->actingAs($user)
        ->get(route('resources.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('resources', 1)
            ->where('resources.0.slug', 'timed-pack')
            ->where('resources.0.access_days', 30)
            ->where('resources.0.can_download', true)
            ->where('resources.0.has_explicit_entitlement', true)
            ->where('resources.0.access_starts_at', $entitlement->starts_at->toIso8601String())
            ->where('resources.0.access_expires_at', $entitlement->expires_at->toIso8601String())
            ->where('resources.0.access_expired_at', null)
        );

    $this->actingAs($user)
        ->get(route('resources.show', 'timed-pack'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('resource.access_days', 30)
            ->where('resource.access_starts_at', $entitlement->starts_at->toIso8601String())
            ->where('resource.access_expires_at', $entitlement->expires_at->toIso8601String())
            ->where('resource.access_expired_at', null)
            ->where('resource.can_download', true)
        );
});

test('future entitlement is not active in the catalog and blocks download', function () {
    $resource = Resource::factory()->withFile('resources/future.pdf', 'application/pdf', 0)->premium()->create();
    $tenant = makePaidTenant('basic');
    $user = makeUserFor($tenant);

    Entitlement::factory()->future()->create([
        'tenant_id' => $tenant->id,
        'resource_id' => $resource->id,
    ]);

    switchToTenant($tenant);
    Storage::disk('local')->put('resources/future.pdf', 'future content');
    $resource->update(['file_size_bytes' => strlen('future content')]);

    $this->actingAs($user)
        ->get(route('resources.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('resources.0.can_download', false)
            ->where('resources.0.has_explicit_entitlement', false)
            ->where('resources.0.access_starts_at', null)
            ->where('resources.0.access_expires_at', null)
            ->where('resources.0.access_expired_at', null)
        );

    $this->actingAs($user)
        ->get(route('resources.download', $resource->slug))
        ->assertForbidden();
});

test('expired entitlement is not active in the catalog and blocks download', function () {
    $resource = Resource::factory()->withFile('resources/expired-window.pdf', 'application/pdf', 0)->premium()->create();
    $tenant = makePaidTenant('basic');
    $user = makeUserFor($tenant);

    $entitlement = Entitlement::factory()->expired()->create([
        'tenant_id' => $tenant->id,
        'resource_id' => $resource->id,
    ]);
    $entitlement->refresh();

    switchToTenant($tenant);
    Storage::disk('local')->put('resources/expired-window.pdf', 'expired content');
    $resource->update(['file_size_bytes' => strlen('expired content')]);

    $this->actingAs($user)
        ->get(route('resources.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('resources.0.can_download', false)
            ->where('resources.0.has_explicit_entitlement', false)
            ->where('resources.0.access_starts_at', null)
            ->where('resources.0.access_expires_at', null)
            ->where('resources.0.access_expired_at', $entitlement->expires_at->toIso8601String())
        );

    $this->actingAs($user)
        ->get(route('resources.show', $resource->slug))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('resource.can_download', false)
            ->where('resource.access_expired_at', $entitlement->expires_at->toIso8601String())
        );

    $this->actingAs($user)
        ->get(route('resources.download', $resource->slug))
        ->assertForbidden();
});

test('download streams a premium resource while a timed entitlement window is active', function () {
    $resource = Resource::factory()->withFile('resources/windowed.pdf', 'application/pdf', 0)->premium()->create();
    $tenant = makePaidTenant('basic');
    $user = makeUserFor($tenant);

    Entitlement::factory()->forDays(7)->create([
        'tenant_id' => $tenant->id,
        'resource_id' => $resource->id,
    ]);

    switchToTenant($tenant);
    $body = 'windowed content';
    Storage::disk('local')->put('resources/windowed.pdf', $body);
    $resource->update(['file_size_bytes' => strlen($body)]);

    $response = $this->actingAs($user)->get(route('resources.download', $resource->slug));

    $response->assertOk();
    expect($response->streamedContent())->toBe($body);
});

test('purchased resource with one access day is downloadable immediately and forbidden after three days', function () {
    $this->travelTo(Carbon::parse('2026-12-15 12:00:00'));

    $resource = Resource::factory()
        ->withFile('resources/one-day.pdf', 'application/pdf', 0)
        ->withAccessDays(1)
        ->premium()
        ->create(['slug' => 'one-day-pack']);
    $tenant = makePaidTenant('basic');
    $user = makeUserFor($tenant);

    $order = Order::factory()->forResource()->createQuietly([
        'tenant_id' => $tenant->id,
        'resource_id' => $resource->id,
        'total_cents' => 1000,
        'status' => OrderStatus::Pending,
    ]);
    $payment = Payment::factory()->verified()->createQuietly([
        'order_id' => $order->id,
        'tenant_id' => $tenant->id,
        'amount_cents' => 1000,
    ]);

    event(new PaymentVerified($payment));

    $entitlement = Entitlement::query()
        ->where('tenant_id', $tenant->id)
        ->where('resource_id', $resource->id)
        ->sole();

    expect($entitlement->granted_via->value)->toBe('purchase');
    expect($entitlement->starts_at->toDateTimeString())->toBe('2026-12-15 12:00:00');
    expect($entitlement->expires_at->toDateTimeString())->toBe('2026-12-16 12:00:00');

    switchToTenant($tenant);
    $body = 'one-day content';
    Storage::disk('local')->put('resources/one-day.pdf', $body);
    $resource->update(['file_size_bytes' => strlen($body)]);

    $this->actingAs($user)
        ->get(route('resources.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('resources.0.can_download', true)
            ->where('resources.0.has_explicit_entitlement', true)
        );

    $response = $this->actingAs($user)
        ->get(route('resources.download', $resource->slug));

    $response->assertOk();
    expect($response->streamedContent())->toBe($body);

    $this->travelTo(Carbon::parse('2026-12-18 12:00:00'));

    $this->actingAs($user)
        ->get(route('resources.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('resources.0.can_download', false)
            ->where('resources.0.has_explicit_entitlement', false)
            ->where('resources.0.access_starts_at', null)
            ->where('resources.0.access_expires_at', null)
            ->where('resources.0.access_expired_at', $entitlement->expires_at->toIso8601String())
        );

    $this->actingAs($user)
        ->get(route('resources.download', $resource->slug))
        ->assertForbidden();
});

test('plan-included access exposes the subscription period as the validity window', function () {
    $resource = Resource::factory()->premium()->create();
    $tenant = makePaidTenant('premium');
    $tenant->subscription->plan->resources()->attach($resource->id);

    $subscription = $tenant->subscription;
    $subscription->update(['ends_at' => now()->addDays(15)]);
    $subscription->refresh();

    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    $this->actingAs($user)
        ->get(route('resources.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('resources', 1)
            ->where('resources.0.is_included_in_plan', true)
            ->where('resources.0.can_download', true)
            ->where('resources.0.access_starts_at', $subscription->created_at->toIso8601String())
            ->where('resources.0.access_expires_at', $subscription->ends_at->toIso8601String())
        );
});

test('an expired subscription no longer grants plan-included access', function () {
    $resource = Resource::factory()->withFile('resources/plan-expired.pdf', 'application/pdf', 0)->premium()->create();
    $tenant = makePaidTenant('premium');
    $tenant->subscription->plan->resources()->attach($resource->id);
    $tenant->subscription->update([
        'status' => SubscriptionStatus::Expired,
        'ends_at' => now()->subDay(),
    ]);

    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    $body = 'plan content';
    Storage::disk('local')->put('resources/plan-expired.pdf', $body);
    $resource->update(['file_size_bytes' => strlen($body)]);

    $this->actingAs($user)
        ->get(route('resources.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('resources', 1)
            ->where('resources.0.is_included_in_plan', false)
            ->where('resources.0.can_download', false)
        );

    $this->actingAs($user)
        ->get(route('resources.download', $resource->slug))
        ->assertForbidden();
});

// ---------- catalog enrichment and filters ----------

test('catalog exposes kind, category, tags and cover url', function () {
    Storage::fake('public');

    $resource = Resource::factory()
        ->ofKind('ebook')
        ->withCatalogMetadata('Ventas', ['crm', 'excel'])
        ->create([
            'slug' => 'enriched-resource',
        ]);
    $resource->addMediaFromString('cover-bytes')
        ->usingFileName('cover.jpg')
        ->toMediaCollection('cover');

    $tenant = makePaidTenant('basic');
    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    $this->actingAs($user)
        ->get(route('resources.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('resources', 1)
            ->where('resources.0.kind', 'ebook')
            ->where('resources.0.kind_label', 'E-book')
            ->where('resources.0.category', 'Ventas')
            ->where('resources.0.tags', ['crm', 'excel'])
            ->where('resources.0.cover_url', fn ($url) => is_string($url) && str_contains($url, 'storage/'))
        );

    $this->actingAs($user)
        ->get(route('resources.show', 'enriched-resource'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('resource.kind', 'ebook')
            ->where('resource.kind_label', 'E-book')
            ->where('resource.category', 'Ventas')
            ->where('resource.tags', ['crm', 'excel'])
            ->where('resource.cover_url', fn ($url) => is_string($url) && str_contains($url, 'storage/'))
        );
});

test('catalog exposes empty tags and null cover url when unset', function () {
    Resource::factory()->create([
        'slug' => 'plain-resource',
    ]);

    $tenant = makePaidTenant('basic');
    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    $this->actingAs($user)
        ->get(route('resources.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('resources.0.kind', 'otro')
            ->where('resources.0.category', null)
            ->where('resources.0.tags', [])
            ->where('resources.0.cover_url', null),
        );
});

test('catalog combines kind, category, tag and text filters and returns filter options', function () {
    Resource::factory()
        ->ofKind('plantilla')
        ->withCatalogMetadata('Finanzas', ['excel', 'presupuesto'])
        ->create([
            'name' => 'Excel Budget Template',
            'description' => 'Plantilla para presupuestos mensuales.',
            'slug' => 'excel-budget-template',
        ]);
    Resource::factory()
        ->ofKind('ebook')
        ->withCatalogMetadata('Finanzas', ['excel', 'guia'])
        ->create([
            'name' => 'Excel Guide Ebook',
            'description' => 'Guia completa para automatizar reportes.',
            'slug' => 'excel-guide-ebook',
        ]);
    Resource::factory()
        ->ofKind('ebook')
        ->withCatalogMetadata('Finanzas', ['presupuesto'])
        ->create([
            'name' => 'Budget Ebook',
            'description' => 'Libro de finanzas personales.',
            'slug' => 'budget-ebook',
        ]);
    Resource::factory()
        ->ofKind('dataset')
        ->withCatalogMetadata('Marketing', ['crm'])
        ->create([
            'name' => 'Marketing Dataset',
            'description' => 'Dataset de campanas.',
            'slug' => 'marketing-dataset',
        ]);
    Resource::factory()
        ->inactive()
        ->ofKind('ebook')
        ->withCatalogMetadata('Finanzas', ['excel'])
        ->create([
            'name' => 'Retired Excel Guide',
            'slug' => 'retired-excel-guide',
        ]);

    $tenant = makePaidTenant('basic');
    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    $this->actingAs($user)
        ->get(route('resources.index', [
            'kind' => 'ebook',
            'category' => 'Finanzas',
            'tag' => 'excel',
            'search' => 'GUIDE',
        ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('resources', 1)
            ->where('resources.0.slug', 'excel-guide-ebook')
            ->where('filters.kind', 'ebook')
            ->where('filters.category', 'Finanzas')
            ->where('filters.tag', 'excel')
            ->where('filters.search', 'GUIDE')
            ->where('filterOptions.kinds', [
                ['value' => 'plantilla', 'label' => 'Plantilla', 'count' => 1],
                ['value' => 'ebook', 'label' => 'E-book', 'count' => 2],
                ['value' => 'dataset', 'label' => 'Dataset', 'count' => 1],
            ])
            ->where('filterOptions.categories', ['Finanzas', 'Marketing'])
            ->where('filterOptions.tags', ['crm', 'excel', 'guia', 'presupuesto']),
        );
});

test('catalog text search matches description case-insensitively', function () {
    Resource::factory()->create([
        'name' => 'Alpha',
        'description' => 'Contiene una palabra clave unica.',
        'slug' => 'alpha',
    ]);
    Resource::factory()->create([
        'name' => 'Beta',
        'description' => 'Otro contenido distinto.',
        'slug' => 'beta',
    ]);

    $tenant = makePaidTenant('basic');
    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    $this->actingAs($user)
        ->get(route('resources.index', ['search' => 'PALABRA CLAVE']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('resources', 1)
            ->where('resources.0.slug', 'alpha'),
        );
});

// ---------- helpers ----------

/**
 * Make the given tenant the current one and restore the `local`
 * Storage fake afterwards.
 *
 * Required by every test that writes to or reads from
 * `Storage::disk('local')` after making a tenant current. See the
 * "non-obvious trap #1" note in the file docblock.
 */
function switchToTenant(Tenant $tenant): void
{
    $tenant->makeCurrent();
    Storage::fake('local');
}

/**
 * Build a tenant with the given plan slug. The plan must already be
 * seeded (default PlansSeeder covers free/basic/premium); for
 * synthetic plans like 'starter' or 'starter-no-content' the caller
 * should have created the plan first.
 */
function makePaidTenant(string $planSlug): Tenant
{
    $tenant = Tenant::factory()->createQuietly();
    $plan = Plan::factory()->createQuietly(['slug' => $planSlug, 'name' => ucfirst($planSlug)]);

    $features = match ($planSlug) {
        'premium' => ['premium-zone' => true],
        'basic' => ['advanced-reports' => true],
        'starter-no-content' => ['advanced-reports' => true],
        default => [],
    };
    if (! $plan->features || $plan->features === ['premium-zone' => false]) {
        $plan->features = $features;
        $plan->save();
    }

    Subscription::factory()->createQuietly([
        'tenant_id' => $tenant->id,
        'plan_id' => $plan->id,
        'status' => SubscriptionStatus::Active,
    ]);

    return $tenant;
}

/**
 * Create a fake authenticated user for the given tenant.
 *
 * We deliberately do NOT use `User::factory()->createQuietly()`
 * here: the `User` model carries `$appends = ['avatar']` and a
 * `getAvatarAttribute` accessor that calls `getFirstMedia('avatar')`
 * on the `tenant` connection. The Inertia middleware serializes
 * the user to populate the `auth.user` shared prop, so any Inertia
 * response would try to query the `media` table on a tenant
 * database that does not exist in this test setup (we use
 * `createQuietly()` to skip the `Tenant::creating` callback that
 * would `CREATE DATABASE`).
 *
 * The fake is a plain `Authenticatable`. Inertia only calls
 * `Model::toArray()` (which triggers Eloquent accessors) for
 * Eloquent models; for a non-Model it falls back to public
 * property access, so no avatar query happens.
 *
 * The id is `tenant->id * 1000 + a small offset` so different
 * tenants produce different ids.
 */
function makeUserFor(Tenant $tenant): Authenticatable
{
    static $counter = 0;
    $counter++;

    $id = $tenant->id * 1000 + $counter;

    return new class($id) implements Authenticatable
    {
        public function __construct(public int $id) {}

        public function getAuthIdentifierName(): string
        {
            return 'id';
        }

        public function getAuthIdentifier(): mixed
        {
            return $this->id;
        }

        public function getAuthPasswordName(): string
        {
            return 'password';
        }

        public function getAuthPassword(): string
        {
            return 'secret';
        }

        public function getRememberToken(): string
        {
            return '';
        }

        public function setRememberToken($value): void
        {
            // no-op
        }

        public function getRememberTokenName(): string
        {
            return '';
        }

        /**
         * Compatibility shim for the controller, which calls
         * `$user->getKey()` (a `Model` method) rather than the
         * `Authenticatable` contract's `getAuthIdentifier()`.
         */
        public function getKey(): int
        {
            return $this->id;
        }
    };
}

// =====================================================================
// Free-tier behavior (added in 1.5C-fix, REWORKED in 1.5F)
// =====================================================================
//
// Phase 1.5F: shows every active resource to every authenticated tenant;
// the `can_download` and `has_explicit_entitlement` flags drive the
// button state per resource. The download endpoint still 403s for
// a free tenant with no entitlement — but the show page renders
// for free tenants so they can hit "Buy".

/**
 * Build a free-tier tenant (plan slug = "free").
 * Mirror of makePaidTenant but for the free path.
 */
function makeFreeTenant(): Tenant
{
    $tenant = Tenant::factory()->createQuietly();
    $plan = Plan::factory()->createQuietly(['slug' => 'free', 'name' => 'Free']);

    // Clear default features so the free plan has no premium features.
    $plan->features = ['premium-zone' => false];
    $plan->save();

    Subscription::factory()->createQuietly([
        'tenant_id' => $tenant->id,
        'plan_id' => $plan->id,
        'status' => SubscriptionStatus::Active,
    ]);

    return $tenant;
}

// ---------- index: free tier sees ALL active resources, premium are not downloadable ----------

test('free-tier tenant sees every active resource on the index, free + premium', function () {
    Resource::factory()->create(['name' => 'Free Guide', 'is_premium' => false]);
    Resource::factory()->premium()->create(['name' => 'Premium Guide']);
    Resource::factory()->inactive()->premium()->create(['name' => 'Retired Premium']);

    $tenant = makeFreeTenant();
    $user = makeUserFor($tenant);

    switchToTenant($tenant);
    $this->actingAs($user)
        ->get(route('resources.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('resources/index')
            // 2 active: Free Guide + Premium Guide. Retired is filtered by active().
            ->has('resources', 2)
            ->where('resources.0.name', 'Free Guide')
            ->where('resources.0.can_download', true)
            ->where('resources.1.name', 'Premium Guide')
            ->where('resources.1.can_download', false)        // R1: free cannot download premium
            ->where('resources.1.has_explicit_entitlement', false)
        );
});

test('free-tier tenant sees premium resources even when no free resources exist', function () {
    Resource::factory()->premium()->create(['name' => 'Premium Only']);

    $tenant = makeFreeTenant();
    $user = makeUserFor($tenant);

    switchToTenant($tenant);
    $this->actingAs($user)
        ->get(route('resources.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('resources', 1)
            ->where('resources.0.name', 'Premium Only')
            ->where('resources.0.can_download', false)
        );
});

// ---------- show: free tier CAN view premium resource pages ----------

test('free-tier tenant can view a premium resource show page (200, can_download false)', function () {
    $premium = Resource::factory()->premium()->create(['slug' => 'pro-playbook']);

    $tenant = makeFreeTenant();
    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    // R2: the show page renders for free tenants so they can hit "Buy".
    $this->actingAs($user)
        ->get(route('resources.show', $premium->slug))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('resources/show')
            ->where('resource.slug', 'pro-playbook')
            ->where('resource.is_premium', true)
            ->where('resource.can_download', false)
            ->where('resource.has_explicit_entitlement', false)
        );
});

test('free-tier tenant can view a free resource show page', function () {
    $free = Resource::factory()->create(['slug' => 'welcome-guide', 'is_premium' => false]);

    $tenant = makeFreeTenant();
    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    $this->actingAs($user)
        ->get(route('resources.show', $free->slug))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('resources/show')
            ->where('resource.slug', 'welcome-guide')
            ->where('resource.can_download', true)
        );
});

// ---------- request: free tier CAN buy premium (simulated purchase) ----------

test('free-tier tenant can "buy" a premium resource and an order is created', function () {
    $premium = Resource::factory()->premium()->create();

    $tenant = makeFreeTenant();
    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    expect(Order::query()->count())->toBe(0);

    // R3: free tenants are no longer blocked from the request endpoint.
    // The "Buy" dialog posts here and the controller creates an Order
    // that redirects to the billing orders page for payment.
    $this->actingAs($user)
        ->post(route('resources.request', $premium->slug))
        ->assertRedirect();

    expect(Order::query()->count())->toBe(1);
    $order = Order::query()->first();
    expect($order->tenant_id)->toBe($tenant->id)
        ->and($order->resource_id)->toBe($premium->id)
        ->and($order->plan_id)->toBeNull()
        ->and($order->total_cents)->toBe($premium->price_cents);
});

// ---------- download: free tier can download free, cannot download premium without entitlement ----------

test('free-tier tenant can download a free resource', function () {
    $resource = Resource::factory()->withFile('resources/free.pdf', 'application/pdf', 0)->create([
        'is_premium' => false,
    ]);

    $tenant = makeFreeTenant();
    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    // `put` MUST happen after switchToTenant (see test docblock).
    $body = 'free content';
    Storage::disk('local')->put('resources/free.pdf', $body);
    $resource->update(['file_size_bytes' => strlen($body)]);

    $response = $this->actingAs($user)
        ->get(route('resources.download', $resource->slug));

    $response->assertOk();
    expect($response->streamedContent())->toBe($body);
});

test('free-tier tenant gets 403 trying to download a premium resource they have not purchased', function () {
    $resource = Resource::factory()->withFile('resources/paywalled.pdf', 'application/pdf', 0)->premium()->create();

    $tenant = makeFreeTenant();
    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    Storage::disk('local')->put('resources/paywalled.pdf', 'premium content');
    $resource->update(['file_size_bytes' => strlen('premium content')]);

    // R4: 403, not 404. The slug is no longer secret — once the
    // catalog shows the premium entry, the show page is reachable,
    // and the download endpoint must answer with a proper 403.
    $this->actingAs($user)
        ->get(route('resources.download', $resource->slug))
        ->assertForbidden();
});

test('free-tier tenant CAN download a premium resource after full payment flow', function () {
    $resource = Resource::factory()->withFile('resources/purchased-by-free.pdf', 'application/pdf', 0)->premium()->create();

    $tenant = makeFreeTenant();
    $user = makeUserFor($tenant);
    switchToTenant($tenant);

    // Step 1: Create order via the request endpoint
    $this->actingAs($user)
        ->post(route('resources.request', $resource->slug))
        ->assertRedirect();

    $order = Order::query()->where('resource_id', $resource->id)->first();
    expect($order)->not->toBeNull();

    // Step 2: Grant entitlement directly (simulates what the listener does
    // after payment verification — the listener uses User::on('tenant')
    // which requires a real tenant DB, not available in this test env)
    Entitlement::query()->create([
        'tenant_id' => $tenant->id,
        'resource_id' => $resource->id,
        'granted_via' => EntitlementGrantVia::Purchase,
        'granted_at' => now(),
        'expires_at' => null,
    ]);

    // Step 3: Download should now succeed
    $body = 'premium content unlocked by purchase';
    Storage::disk('local')->put('resources/purchased-by-free.pdf', $body);
    $resource->update(['file_size_bytes' => strlen($body)]);

    $response = $this->actingAs($user)
        ->get(route('resources.download', $resource->slug));

    $response->assertOk();
    expect($response->streamedContent())->toBe($body);
});
