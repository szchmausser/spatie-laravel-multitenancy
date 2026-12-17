<?php

use App\Models\Entitlement;
use App\Models\Plan;
use App\Models\Resource;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Http\Middleware\VerifyCsrfToken;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Multitenancy\Http\Middleware\EnsureValidTenantSession;
use Spatie\Multitenancy\Http\Middleware\NeedsTenant;

/**
 * Tests for ShopController is_included_in_plan serialization.
 *
 * Covers: serialized is_included_in_plan matches plan membership,
 * has_entitlement independent from is_included_in_plan.
 */
beforeEach(function () {
    $testDatabase = config('database.connections.landlord.database');
    config(['database.connections.tenant.database' => $testDatabase]);
    DB::purge('tenant');

    $this->withoutMiddleware([
        VerifyCsrfToken::class,
        NeedsTenant::class,
        EnsureValidTenantSession::class,
    ]);

    $this->tenant = Tenant::factory()->createQuietly();
    $this->user = User::factory()->createQuietly();
    $this->tenant->makeCurrent();
    $this->actingAs($this->user);
});

test('shop resource includes is_included_in_plan true when resource is in current plan', function () {
    $plan = Plan::factory()->createQuietly(['is_active' => true, 'price_cents' => 1000, 'slug' => 'basic']);
    $resource = Resource::factory()->createQuietly(['is_active' => true, 'is_premium' => true, 'slug' => 'premium-doc', 'price_cents' => 500]);

    // Assign tenant to plan via subscription
    $tenantPlan = Plan::factory()->createQuietly(['is_active' => true, 'price_cents' => 0, 'slug' => 'free']);
    Subscription::factory()->createQuietly([
        'tenant_id' => $this->tenant->id,
        'plan_id' => $tenantPlan->id,
    ]);

    // Attach resource to the tenant's plan
    $tenantPlan->resources()->attach($resource->id);

    $this->get(route('shop.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('resources', 1)
            ->where('resources.0.is_included_in_plan', true)
        );
});

test('shop resource has is_included_in_plan false when resource is not in plan', function () {
    Plan::factory()->createQuietly(['is_active' => true, 'price_cents' => 0, 'slug' => 'free']);
    $resource = Resource::factory()->createQuietly(['is_active' => true, 'is_premium' => true, 'slug' => 'premium-doc', 'price_cents' => 500]);

    $this->get(route('shop.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('resources', 1)
            ->where('resources.0.is_included_in_plan', false)
        );
});

test('shop resource has both has_entitlement and is_included_in_plan independently', function () {
    $tenantPlan = Plan::factory()->createQuietly(['is_active' => true, 'price_cents' => 0, 'slug' => 'free']);
    Subscription::factory()->createQuietly([
        'tenant_id' => $this->tenant->id,
        'plan_id' => $tenantPlan->id,
    ]);

    $resource = Resource::factory()->createQuietly(['is_active' => true, 'is_premium' => true, 'slug' => 'premium-doc', 'price_cents' => 500]);

    // Both: resource in plan AND has entitlement
    $tenantPlan->resources()->attach($resource->id);
    Entitlement::factory()->createQuietly([
        'tenant_id' => $this->tenant->id,
        'resource_id' => $resource->id,
    ]);

    $this->get(route('shop.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('resources', 1)
            ->where('resources.0.has_entitlement', true)
            ->where('resources.0.is_included_in_plan', true)
        );
});

test('shop resource exposes access_days and the active entitlement window', function () {
    $resource = Resource::factory()->createQuietly([
        'is_active' => true,
        'is_premium' => true,
        'slug' => 'timed-pack',
        'price_cents' => 500,
        'access_days' => 30,
    ]);

    $entitlement = Entitlement::factory()->forDays(30)->createQuietly([
        'tenant_id' => $this->tenant->id,
        'resource_id' => $resource->id,
    ]);
    $entitlement->refresh();

    $this->get(route('shop.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('resources', 1)
            ->where('resources.0.access_days', 30)
            ->where('resources.0.has_entitlement', true)
            ->where('resources.0.access_starts_at', $entitlement->starts_at->toIso8601String())
            ->where('resources.0.access_expires_at', $entitlement->expires_at->toIso8601String())
            ->where('resources.0.access_expired_at', null)
        );
});

test('shop resource ignores future and expired entitlements', function () {
    $futureResource = Resource::factory()->createQuietly([
        'is_active' => true,
        'is_premium' => true,
        'slug' => 'future-doc',
        'price_cents' => 500,
    ]);
    $expiredResource = Resource::factory()->createQuietly([
        'is_active' => true,
        'is_premium' => true,
        'slug' => 'expired-doc',
        'price_cents' => 500,
    ]);

    Entitlement::factory()->future()->createQuietly([
        'tenant_id' => $this->tenant->id,
        'resource_id' => $futureResource->id,
    ]);
    $expiredEntitlement = Entitlement::factory()->expired()->createQuietly([
        'tenant_id' => $this->tenant->id,
        'resource_id' => $expiredResource->id,
    ]);
    $expiredEntitlement->refresh();

    $this->get(route('shop.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('resources', 2)
            ->where('resources.0.has_entitlement', false)
            ->where('resources.0.access_starts_at', null)
            ->where('resources.0.access_expires_at', null)
            ->where('resources.0.access_expired_at', null)
            ->where('resources.1.has_entitlement', false)
            ->where('resources.1.access_starts_at', null)
            ->where('resources.1.access_expires_at', null)
            ->where('resources.1.access_expired_at', $expiredEntitlement->expires_at->toIso8601String())
        );
});

test('shop exposes the subscription period for plan-included resources', function () {
    $plan = Plan::factory()->createQuietly(['is_active' => true, 'price_cents' => 1000, 'slug' => 'basic']);
    $resource = Resource::factory()->createQuietly([
        'is_active' => true,
        'is_premium' => true,
        'slug' => 'plan-pack',
        'price_cents' => 500,
    ]);
    $plan->resources()->attach($resource->id);

    $subscription = Subscription::factory()->createQuietly([
        'tenant_id' => $this->tenant->id,
        'plan_id' => $plan->id,
        'ends_at' => now()->addDays(15),
    ]);
    $subscription->refresh();

    $this->get(route('shop.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('resources', 1)
            ->where('resources.0.is_included_in_plan', true)
            ->where('resources.0.access_starts_at', $subscription->created_at->toIso8601String())
            ->where('resources.0.access_expires_at', $subscription->ends_at->toIso8601String())
            ->where('resources.0.access_expired_at', null)
        );
});

test('shop does not treat plan access as included when the subscription is expired', function () {
    $plan = Plan::factory()->createQuietly(['is_active' => true, 'price_cents' => 1000, 'slug' => 'basic']);
    $resource = Resource::factory()->createQuietly([
        'is_active' => true,
        'is_premium' => true,
        'slug' => 'plan-pack',
        'price_cents' => 500,
    ]);
    $plan->resources()->attach($resource->id);

    Subscription::factory()->expired()->createQuietly([
        'tenant_id' => $this->tenant->id,
        'plan_id' => $plan->id,
        'ends_at' => now()->subDay(),
    ]);

    $this->get(route('shop.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('resources', 1)
            ->where('resources.0.is_included_in_plan', false)
            ->where('resources.0.access_starts_at', null)
            ->where('resources.0.access_expires_at', null)
        );
});

test('shop exposes catalog metadata and combines filters with available filter options', function () {
    Resource::factory()
        ->ofKind('plantilla')
        ->withCatalogMetadata('Finanzas', ['excel', 'presupuesto'])
        ->createQuietly([
            'name' => 'Excel Budget Template',
            'slug' => 'excel-budget-template',
        ]);
    Resource::factory()
        ->ofKind('ebook')
        ->withCatalogMetadata('Finanzas', ['excel', 'guia'])
        ->createQuietly([
            'name' => 'Excel Guide Ebook',
            'slug' => 'excel-guide-ebook',
        ]);
    Resource::factory()
        ->ofKind('dataset')
        ->withCatalogMetadata('Marketing', ['crm'])
        ->createQuietly([
            'name' => 'Marketing Dataset',
            'slug' => 'marketing-dataset',
        ]);

    $this->get(route('shop.index', [
        'kind' => 'ebook',
        'category' => 'Finanzas',
        'tag' => 'excel',
        'search' => 'GUIDE',
    ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('resources', 1)
            ->where('resources.0.slug', 'excel-guide-ebook')
            ->where('resources.0.kind', 'ebook')
            ->where('resources.0.kind_label', 'E-book')
            ->where('resources.0.category', 'Finanzas')
            ->where('resources.0.tags', ['excel', 'guia'])
            ->where('resources.0.cover_url', null)
            ->where('filters.kind', 'ebook')
            ->where('filters.category', 'Finanzas')
            ->where('filters.tag', 'excel')
            ->where('filters.search', 'GUIDE')
            ->where('filterOptions.kinds', [
                ['value' => 'plantilla', 'label' => 'Plantilla', 'count' => 1],
                ['value' => 'ebook', 'label' => 'E-book', 'count' => 1],
                ['value' => 'dataset', 'label' => 'Dataset', 'count' => 1],
            ])
            ->where('filterOptions.categories', ['Finanzas', 'Marketing'])
            ->where('filterOptions.tags', ['crm', 'excel', 'guia', 'presupuesto'])
        );
});
