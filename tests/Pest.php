<?php

use App\Models\Resource;
use Database\Seeders\TenantPermissionsSeeder;
use Illuminate\Support\Facades\DB;
use Tests\Browser\BrowserTestCase;
use Tests\TestCase;

/*
|--------------------------------------------------------------------------
| Test Case
|--------------------------------------------------------------------------
|
| The closure you provide to your test functions is always bound to a specific PHPUnit test
| case class. By default, that class is "PHPUnit\Framework\TestCase". Of course, you may
| need to change it using the "pest()" function to bind different classes or traits.
|
*/

pest()->extend(TestCase::class)->in('Feature');
pest()->extend(BrowserTestCase::class)->in('Browser');
pest()->extend(TestCase::class)->in('Unit/Services');
pest()->extend(TestCase::class)->in('Unit/Models');
pest()->extend(TestCase::class)->in('Unit/Helpers');
pest()->extend(TestCase::class)->in('Unit/Notifications');
pest()->extend(TestCase::class)->in('Unit/Listeners');

/*
|--------------------------------------------------------------------------
| Expectations
|--------------------------------------------------------------------------
|
| When you're writing tests, you often need to check that values meet certain conditions. The
| "expect()" function gives you access to a set of "expectations" methods that you can use
| to assert different things. Of course, you may extend the Expectation API at any time.
|
*/

expect()->extend('toBeOne', function () {
    return $this->toBe(1);
});

/*
|--------------------------------------------------------------------------
| Functions
|--------------------------------------------------------------------------
|
| While Pest is very powerful out-of-the-box, you may have some testing code specific to your
| project that you don't want to repeat in every file. Here you can also expose helpers as
| global functions to help you to reduce the number of lines of code in your test files.
|
*/

/**
 * Point the `tenant` connection at the test physical database and
 * purge the cached connection. The test environment cannot create
 * per-tenant PostgreSQL databases inside a transaction, so the
 * tenant connection is repointed at the same physical DB that
 * `landlord` points to for the duration of the test.
 */
function pointTenantConnectionAtTestDatabase(): void
{
    $testDatabase = config('database.connections.landlord.database');

    config(['database.connections.tenant.database' => $testDatabase]);
    DB::purge('tenant');
}

/**
 * Run the Spatie permission tables migration on the current tenant
 * connection, bypassing the `migrate` command. This is necessary
 * in tests because the `migrations` table is shared between the
 * default and tenant connections in the test environment.
 */
function runSpatiePermissionMigration(): void
{
    $migration = require base_path('database/migrations/2026_06_06_132424_create_permission_tables.php');
    $migration->up();
}

/**
 * Set the default connection to `tenant` and return the previous
 * default connection name so the caller can restore it. The Spatie
 * migration guards itself with `DB::connection()->getName()` (the
 * default connection), so we have to switch the default to `tenant`
 * before invoking the migration manually.
 *
 * @return string the previous default connection name
 */
function setDefaultConnectionToTenant(): string
{
    $previous = config('database.default');

    DB::setDefaultConnection('tenant');

    return $previous;
}

function restoreDefaultConnection(string $previous): void
{
    DB::setDefaultConnection($previous);
}

/**
 * Run the TenantPermissionsSeeder on the active tenant connection.
 * Caller MUST have set the default connection to `tenant` first
 * (use {@see setDefaultConnectionToTenant()}).
 *
 * Uses `runForCurrentConnection()` to avoid iterating over all landlord
 * tenants (which in tests includes fake tenants with non-existent DBs).
 */
function runTenantPermissionsSeeder(): void
{
    (new TenantPermissionsSeeder)->runForCurrentConnection();
}

/**
 * Attach a minimal valid PNG cover to a resource for browser tests.
 */
function attachCatalogCover(Resource $resource): void
{
    $resource->addMediaFromBase64(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
    )
        ->usingFileName('cover.png')
        ->toMediaCollection('cover');
}

/**
 * Seed three catalog resources with distinct metadata for filter tests.
 *
 * @return array{0: resource, 1: resource, 2: resource}
 */
function seedCatalogBrowserFixtures(): array
{
    $template = Resource::factory()
        ->ofKind('plantilla')
        ->withCatalogMetadata('Finanzas', ['excel', 'presupuesto'])
        ->createQuietly([
            'name' => 'Excel Budget Template',
            'slug' => 'excel-budget-template',
            'description' => 'Plantilla para presupuestos mensuales.',
        ]);
    attachCatalogCover($template);

    $ebook = Resource::factory()
        ->ofKind('ebook')
        ->withCatalogMetadata('Finanzas', ['excel', 'guia'])
        ->createQuietly([
            'name' => 'Excel Guide Ebook',
            'slug' => 'excel-guide-ebook',
            'description' => 'Guía completa de Excel.',
        ]);

    $dataset = Resource::factory()
        ->ofKind('dataset')
        ->withCatalogMetadata('Marketing', ['crm'])
        ->createQuietly([
            'name' => 'Marketing Dataset',
            'slug' => 'marketing-dataset',
            'description' => 'Dataset de campañas.',
        ]);

    return [$template, $ebook, $dataset];
}
