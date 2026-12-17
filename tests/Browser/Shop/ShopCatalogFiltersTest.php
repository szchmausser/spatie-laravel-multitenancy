<?php

use App\Models\Plan;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\Browser\Concerns\TenantConnectionHelpers;

uses(TenantConnectionHelpers::class);

/**
 * Browser tests for Slice 2 shop catalog enrichment and filtering.
 *
 * Covers:
 *   - shop cards show cover, kind, category and tags
 *   - combined kind + category + tag filtering with active chips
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

test('shop shows catalog metadata, cover and combined filter results', function () {
    $testDatabase = config('database.connections.landlord.database');
    $tenant = Tenant::factory()->createQuietly([
        'domain' => '127.0.0.1',
        'database' => $testDatabase,
    ]);

    Plan::factory()->createQuietly([
        'name' => 'Free',
        'slug' => 'free',
        'is_active' => true,
        'price_cents' => 0,
    ]);

    seedCatalogBrowserFixtures();

    $previousDefault = $this->setupTenantConnectionForTest();

    try {
        $user = User::on('tenant')->create([
            'name' => 'Shop Filters User',
            'email' => 'shop-filters@tenant.test',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);
        $user->assignRole('tenant-admin');

        $tenant->makeCurrent();

        $page = $this->actingAs($user)
            ->visit('/shop')
            ->waitForText('Shop')
            ->assertVisible('[data-testid="shop-resource-filters"]')
            ->assertVisible('[data-testid="shop-resource-cover-excel-budget-template"]')
            ->assertSeeIn('[data-testid="shop-resource-kind-excel-budget-template"]', 'Plantilla')
            ->assertSeeIn('[data-testid="shop-resource-kind-excel-guide-ebook"]', 'E-book')
            ->assertSeeIn('[data-testid="shop-resource-category-excel-budget-template"]', 'Finanzas')
            ->assertSeeIn('[data-testid="shop-resource-tags-excel-budget-template"]', '#excel')
            ->assertVisible('[data-testid="shop-resource-card-marketing-dataset"]')
            ->assertNoJavaScriptErrors();

        $page->select('[data-testid="shop-resource-filter-kind"]', 'ebook')
            ->wait(0.6)
            ->select('[data-testid="shop-resource-filter-category"]', 'Finanzas')
            ->wait(0.6)
            ->click('[data-testid="shop-resource-filter-tag-excel"]')
            ->wait(0.6)
            ->assertQueryStringHas('kind', 'ebook')
            ->assertQueryStringHas('category', 'Finanzas')
            ->assertQueryStringHas('tag', 'excel')
            ->assertVisible('[data-testid="shop-resource-card-excel-guide-ebook"]')
            ->assertSourceMissing('shop-resource-card-marketing-dataset')
            ->assertSeeIn('[data-testid="shop-resource-active-filter-kind"]', 'E-book')
            ->assertSeeIn('[data-testid="shop-resource-active-filter-category"]', 'Finanzas')
            ->assertSeeIn('[data-testid="shop-resource-active-filter-tag"]', '#excel')
            ->assertNoJavaScriptErrors();
    } finally {
        $this->cleanupTenantConnection($previousDefault);
    }
});
