<?php

use App\Models\Entitlement;
use App\Models\Resource;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\Browser\Concerns\TenantConnectionHelpers;

uses(TenantConnectionHelpers::class);

/**
 * Browser tests for access validity copy in the tenant catalog,
 * resource detail, and shop pages.
 */
beforeEach(function () {
    $testDatabase = config('database.connections.landlord.database');

    config(['database.connections.tenant.database' => $testDatabase]);
    DB::purge('tenant');

    $tableNames = config('permission.table_names');
    Schema::connection('tenant')->dropIfExists($tableNames['role_has_permissions']);
    Schema::connection('tenant')->dropIfExists($tableNames['model_has_roles']);
    Schema::connection('tenant')->dropIfExists($tableNames['model_has_permissions']);
    Schema::connection('tenant')->dropIfExists($tableNames['roles']);
    Schema::connection('tenant')->dropIfExists($tableNames['permissions']);

    DB::purge('tenant');
});

test('catalog and detail show access by days when the resource has access_days', function () {
    $testDatabase = config('database.connections.landlord.database');
    $tenant = Tenant::factory()->createQuietly([
        'domain' => '127.0.0.1',
        'database' => $testDatabase,
    ]);

    Resource::factory()->createQuietly([
        'name' => 'Timed Guide',
        'slug' => 'timed-guide',
        'is_premium' => true,
        'price_cents' => 1500,
        'access_days' => 30,
    ]);

    $previousDefault = $this->setupTenantConnectionForTest();

    try {
        $user = User::on('tenant')->create([
            'name' => 'Validity Days User',
            'email' => 'validity-days@tenant.test',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);
        $user->assignRole('member');

        $this->fakeTenantFinderForTest($tenant);
        $tenant->makeCurrent();

        $this->actingAs($user)
            ->visit('/resources')
            ->waitForText('Timed Guide')
            ->assertVisible('[data-testid="resource-access-days-timed-guide"]')
            ->assertSeeIn('[data-testid="resource-access-days-timed-guide"]', 'Acceso por 30 días')
            ->click('[data-testid="resource-name-link-timed-guide"]')
            ->waitForText('Timed Guide')
            ->assertVisible('[data-testid="resource-show-access-days-timed-guide"]')
            ->assertSeeIn('[data-testid="resource-show-access-days-timed-guide"]', 'Acceso por 30 días')
            ->assertNoJavaScriptErrors();
    } finally {
        $this->cleanupTenantConnection($previousDefault);
    }
});

test('catalog and detail show the active entitlement date range', function () {
    $testDatabase = config('database.connections.landlord.database');
    $tenant = Tenant::factory()->createQuietly([
        'domain' => '127.0.0.1',
        'database' => $testDatabase,
    ]);

    $resource = Resource::factory()->createQuietly([
        'name' => 'Windowed Guide',
        'slug' => 'windowed-guide',
        'is_premium' => true,
        'price_cents' => 1500,
        'access_days' => 30,
    ]);

    Entitlement::factory()->createQuietly([
        'tenant_id' => $tenant->id,
        'resource_id' => $resource->id,
        'starts_at' => now()->subDay(),
        'expires_at' => now()->addDays(10),
    ]);

    $previousDefault = $this->setupTenantConnectionForTest();

    try {
        $user = User::on('tenant')->create([
            'name' => 'Validity Window User',
            'email' => 'validity-window@tenant.test',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);
        $user->assignRole('member');

        $this->fakeTenantFinderForTest($tenant);
        $tenant->makeCurrent();

        $this->actingAs($user)
            ->visit('/resources')
            ->waitForText('Windowed Guide')
            ->assertVisible('[data-testid="resource-access-window-windowed-guide"]')
            ->assertSeeIn('[data-testid="resource-access-window-windowed-guide"]', 'Acceso del')
            ->assertVisible('[data-testid="resource-download-btn-windowed-guide"]')
            ->click('[data-testid="resource-name-link-windowed-guide"]')
            ->waitForText('Windowed Guide')
            ->assertVisible('[data-testid="resource-show-access-window-windowed-guide"]')
            ->assertSeeIn('[data-testid="resource-show-access-window-windowed-guide"]', 'Acceso del')
            ->assertNoJavaScriptErrors();
    } finally {
        $this->cleanupTenantConnection($previousDefault);
    }
});

test('catalog, detail, and shop show an expired access notice with the expiration date', function () {
    $testDatabase = config('database.connections.landlord.database');
    $tenant = Tenant::factory()->createQuietly([
        'domain' => '127.0.0.1',
        'database' => $testDatabase,
    ]);

    $resource = Resource::factory()->createQuietly([
        'name' => 'Expired Guide',
        'slug' => 'expired-guide',
        'is_premium' => true,
        'price_cents' => 1500,
        'access_days' => 30,
    ]);

    $expiredAt = now()->subDays(2)->setTime(12, 0);
    $expectedDate = $expiredAt
        ->copy()
        ->setTimezone('America/Caracas')
        ->format('M j, Y');

    Entitlement::factory()->createQuietly([
        'tenant_id' => $tenant->id,
        'resource_id' => $resource->id,
        'starts_at' => $expiredAt->copy()->subDays(30),
        'expires_at' => $expiredAt,
    ]);

    $previousDefault = $this->setupTenantConnectionForTest();

    try {
        $user = User::on('tenant')->create([
            'name' => 'Expired Access User',
            'email' => 'expired-access@tenant.test',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);
        $user->assignRole('tenant-admin');

        $this->fakeTenantFinderForTest($tenant);
        $tenant->makeCurrent();

        $message = "Tu acceso expiró el {$expectedDate}. Puedes comprarlo nuevamente.";

        $this->actingAs($user)
            ->visit('/resources')
            ->waitForText('Expired Guide')
            ->assertVisible('[data-testid="resource-access-expired-expired-guide"]')
            ->assertSeeIn('[data-testid="resource-access-expired-expired-guide"]', $message)
            ->assertVisible('[data-testid="resource-buy-btn-expired-guide"]')
            ->click('[data-testid="resource-name-link-expired-guide"]')
            ->waitForText('Expired Guide')
            ->assertVisible('[data-testid="resource-show-access-expired-expired-guide"]')
            ->assertSeeIn('[data-testid="resource-show-access-expired-expired-guide"]', $message)
            ->assertVisible('[data-testid="resource-show-buy-btn-expired-guide"]')
            ->assertNoJavaScriptErrors();

        $this->actingAs($user)
            ->visit('/shop')
            ->waitForText('Shop')
            ->assertVisible('[data-testid="shop-resource-access-expired-expired-guide"]')
            ->assertSeeIn('[data-testid="shop-resource-access-expired-expired-guide"]', $message)
            ->assertVisible('[data-testid="shop-resource-buy-btn-expired-guide"]')
            ->assertNoJavaScriptErrors();
    } finally {
        $this->cleanupTenantConnection($previousDefault);
    }
});

test('shop shows access by days and active entitlement date range', function () {
    $testDatabase = config('database.connections.landlord.database');
    $tenant = Tenant::factory()->createQuietly([
        'domain' => '127.0.0.1',
        'database' => $testDatabase,
    ]);

    Resource::factory()->createQuietly([
        'name' => 'Shop Timed Guide',
        'slug' => 'shop-timed-guide',
        'is_premium' => true,
        'price_cents' => 1500,
        'access_days' => 30,
    ]);

    $windowedResource = Resource::factory()->createQuietly([
        'name' => 'Shop Windowed Guide',
        'slug' => 'shop-windowed-guide',
        'is_premium' => true,
        'price_cents' => 1500,
        'access_days' => 30,
    ]);

    Entitlement::factory()->createQuietly([
        'tenant_id' => $tenant->id,
        'resource_id' => $windowedResource->id,
        'starts_at' => now()->subDay(),
        'expires_at' => now()->addDays(10),
    ]);

    $previousDefault = $this->setupTenantConnectionForTest();

    try {
        $user = User::on('tenant')->create([
            'name' => 'Validity Shop User',
            'email' => 'validity-shop@tenant.test',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);
        $user->assignRole('tenant-admin');

        $this->fakeTenantFinderForTest($tenant);
        $tenant->makeCurrent();

        $this->actingAs($user)
            ->visit('/shop')
            ->waitForText('Shop')
            ->assertVisible('[data-testid="shop-resource-access-days-shop-timed-guide"]')
            ->assertSeeIn('[data-testid="shop-resource-access-days-shop-timed-guide"]', 'Acceso por 30 días')
            ->assertVisible('[data-testid="shop-resource-access-window-shop-windowed-guide"]')
            ->assertSeeIn('[data-testid="shop-resource-access-window-shop-windowed-guide"]', 'Acceso del')
            ->assertNoJavaScriptErrors();
    } finally {
        $this->cleanupTenantConnection($previousDefault);
    }
});
