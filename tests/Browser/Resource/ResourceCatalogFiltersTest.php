<?php

use App\Models\Tenant;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\Browser\Concerns\TenantConnectionHelpers;

uses(TenantConnectionHelpers::class);

/**
 * Browser tests for Slice 2 catalog enrichment and combined filters.
 *
 * Covers:
 *   - cards and detail show cover, kind, category and tags
 *   - tag chip filter and clear action
 *   - combined kind + category + tag + search filter with active chips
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

test('catalog cards and detail page show cover, kind, category and tags', function () {
    $testDatabase = config('database.connections.landlord.database');
    $tenant = Tenant::factory()->createQuietly([
        'domain' => '127.0.0.1',
        'database' => $testDatabase,
    ]);

    seedCatalogBrowserFixtures();

    $previousDefault = $this->setupTenantConnectionForTest();

    try {
        $user = User::on('tenant')->create([
            'name' => 'Catalog Metadata User',
            'email' => 'catalog-metadata@tenant.test',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);
        $user->assignRole('member');

        $this->fakeTenantFinderForTest($tenant);
        $tenant->makeCurrent();

        $page = $this->actingAs($user)
            ->visit('/resources')
            ->waitForText('Resources')
            ->assertSeeIn('[data-testid="resources-count-badge"]', '3 resources')
            ->assertVisible('[data-testid="resource-filters"]')
            ->assertVisible('[data-testid="resource-cover-excel-budget-template"]')
            ->assertSeeIn('[data-testid="resource-kind-excel-budget-template"]', 'Plantilla')
            ->assertSeeIn('[data-testid="resource-kind-excel-guide-ebook"]', 'E-book')
            ->assertSeeIn('[data-testid="resource-kind-marketing-dataset"]', 'Dataset')
            ->assertSeeIn('[data-testid="resource-category-excel-budget-template"]', 'Finanzas')
            ->assertSeeIn('[data-testid="resource-tags-excel-budget-template"]', '#excel')
            ->assertSeeIn('[data-testid="resource-tags-excel-budget-template"]', '#presupuesto')
            ->assertNoJavaScriptErrors();

        $page->click('[data-testid="resource-name-link-excel-budget-template"]')
            ->wait(0.5)
            ->assertPathIs('/resources/excel-budget-template')
            ->assertVisible('[data-testid="resource-show-card-excel-budget-template"]')
            ->assertVisible('[data-testid="resource-show-cover-excel-budget-template"]')
            ->assertSeeIn('[data-testid="resource-show-kind-excel-budget-template"]', 'Plantilla')
            ->assertSeeIn('[data-testid="resource-show-category-excel-budget-template"]', 'Finanzas')
            ->assertSeeIn('[data-testid="resource-show-tags-excel-budget-template"]', '#excel')
            ->assertNoJavaScriptErrors();
    } finally {
        $this->cleanupTenantConnection($previousDefault);
    }
});

test('catalog filters by tag and combines kind, category, tag and text search', function () {
    $testDatabase = config('database.connections.landlord.database');
    $tenant = Tenant::factory()->createQuietly([
        'domain' => '127.0.0.1',
        'database' => $testDatabase,
    ]);

    seedCatalogBrowserFixtures();

    $previousDefault = $this->setupTenantConnectionForTest();

    try {
        $user = User::on('tenant')->create([
            'name' => 'Catalog Filters User',
            'email' => 'catalog-filters@tenant.test',
            'password' => bcrypt('password'),
            'email_verified_at' => now(),
        ]);
        $user->assignRole('member');

        $this->fakeTenantFinderForTest($tenant);
        $tenant->makeCurrent();

        $page = $this->actingAs($user)
            ->visit('/resources')
            ->waitForText('Resources');

        $page->click('[data-testid="resource-filter-tag-crm"]')
            ->wait(0.6)
            ->assertQueryStringHas('tag', 'crm')
            ->assertSeeIn('[data-testid="resources-count-badge"]', '1 resource')
            ->assertVisible('[data-testid="resource-card-marketing-dataset"]')
            ->assertDontSeeIn('[data-testid="resources-grid"]', 'Excel Budget Template')
            ->assertVisible('[data-testid="resource-active-filter-tag"]')
            ->assertSeeIn('[data-testid="resource-active-filter-tag"]', '#crm');

        $page->click('[data-testid="resource-filter-clear"]')
            ->wait(0.6)
            ->assertQueryStringMissing('tag')
            ->assertSeeIn('[data-testid="resources-count-badge"]', '3 resources')
            ->assertVisible('[data-testid="resource-card-excel-budget-template"]');

        $page->select('[data-testid="resource-filter-kind"]', 'ebook')
            ->wait(0.6)
            ->select('[data-testid="resource-filter-category"]', 'Finanzas')
            ->wait(0.6)
            ->click('[data-testid="resource-filter-tag-excel"]')
            ->wait(0.6)
            ->fill('[data-testid="resource-filter-search"]', 'GUIDE')
            ->click('[data-testid="resource-filter-apply"]')
            ->wait(0.6)
            ->assertQueryStringHas('kind', 'ebook')
            ->assertQueryStringHas('category', 'Finanzas')
            ->assertQueryStringHas('tag', 'excel')
            ->assertQueryStringHas('search', 'GUIDE')
            ->assertSeeIn('[data-testid="resources-count-badge"]', '1 resource')
            ->assertVisible('[data-testid="resource-card-excel-guide-ebook"]')
            ->assertDontSeeIn('[data-testid="resources-grid"]', 'Excel Budget Template')
            ->assertSeeIn('[data-testid="resource-active-filter-kind"]', 'E-book')
            ->assertSeeIn('[data-testid="resource-active-filter-category"]', 'Finanzas')
            ->assertSeeIn('[data-testid="resource-active-filter-tag"]', '#excel')
            ->assertSeeIn('[data-testid="resource-active-filter-search"]', '"GUIDE"')
            ->assertNoJavaScriptErrors();
    } finally {
        $this->cleanupTenantConnection($previousDefault);
    }
});
