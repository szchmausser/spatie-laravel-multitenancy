<?php

use App\Http\Controllers\Landlord\TenantController;
use App\Models\Entitlement;
use App\Models\Landlord;
use App\Models\Resource;
use App\Models\Tenant;
use Illuminate\Foundation\Http\Middleware\VerifyCsrfToken;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    // Disable CSRF for HTTP POST/PUT/DELETE in feature tests
    $this->withoutMiddleware(VerifyCsrfToken::class);
});

test('index returns ok', function () {
    $admin = Landlord::factory()->createQuietly();
    $tenants = Tenant::factory()->count(2)->createQuietly();

    $this->actingAs($admin)
        ->get(route('landlord.tenants.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('landlord/tenants/index')
            ->has('tenants', 2)
        );
});

test('create returns ok', function () {
    $admin = Landlord::factory()->createQuietly();

    $this->actingAs($admin)
        ->get(route('landlord.tenants.create'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('landlord/tenants/create')
        );
});

test('store creates a tenant', function () {
    $admin = Landlord::factory()->createQuietly();

    // Disable Tenant events to prevent real DB creation (CREATE DATABASE inside transaction)
    $dispatcher = Tenant::getEventDispatcher();
    Tenant::unsetEventDispatcher();

    try {
        $this->actingAs($admin)
            ->post(route('landlord.tenants.store'), [
                'name' => 'New Tenant',
                'domain' => 'newtenant.test',
                'database' => 'new_tenant_db',
                'owner_name' => 'Olivia Owner',
                'owner_email' => 'owner@newtenant.test',
            ])
            ->assertRedirect(route('landlord.tenants.index'));
    } finally {
        Tenant::setEventDispatcher($dispatcher);
    }

    $this->assertDatabaseHas('tenants', [
        'name' => 'New Tenant',
        'domain' => 'newtenant.test',
        'database' => 'new_tenant_db',
    ], 'landlord');
});

test('store validates owner fields', function () {
    $admin = Landlord::factory()->createQuietly();

    $this->actingAs($admin)
        ->post(route('landlord.tenants.store'), [
            'name' => 'New Tenant',
            'domain' => 'newtenant.test',
            'database' => 'new_tenant_db',
        ])
        ->assertSessionHasErrors(['owner_name', 'owner_email']);
});

test('failed provisioning returns a visible error instead of a 500', function () {
    $admin = Landlord::factory()->createQuietly();

    // Events stay enabled: creating the physical database cannot run
    // inside the test transaction, so provisioning genuinely fails
    // here — the store must surface that as a form error, not a 500.
    $this->actingAs($admin)
        ->post(route('landlord.tenants.store'), [
            'name' => 'Failing Tenant',
            'domain' => 'failing-tenant.test',
            'database' => 'failing_tenant_db',
            'owner_name' => 'Olivia Owner',
            'owner_email' => 'owner@failing-tenant.test',
        ])
        ->assertSessionHasErrors('database');
});

test('compensation does not drop a database owned by a tenant row', function () {
    Tenant::factory()->createQuietly(['database' => 'owned_db']);

    $this->partialMock(TenantController::class, function ($mock) {
        $mock->shouldAllowMockingProtectedMethods()
            ->shouldReceive('dropDatabase')
            ->never();
    });

    $controller = app(TenantController::class);
    $method = new ReflectionMethod(TenantController::class, 'dropDatabaseIfUnowned');
    $method->setAccessible(true);
    $method->invoke($controller, 'owned_db');
});

test('compensation drops an unowned orphan database', function () {
    $this->partialMock(TenantController::class, function ($mock) {
        $mock->shouldAllowMockingProtectedMethods()
            ->shouldReceive('dropDatabase')
            ->once()
            ->with('orphan_db')
            ->andReturnNull();
    });

    $controller = app(TenantController::class);
    $method = new ReflectionMethod(TenantController::class, 'dropDatabaseIfUnowned');
    $method->setAccessible(true);
    $method->invoke($controller, 'orphan_db');
});

test('rollback deletes the tenant row created by a failed alta before dropping its database', function () {
    $tenant = Tenant::factory()->createQuietly(['database' => 'rollback_db']);

    $this->partialMock(TenantController::class, function ($mock) {
        $mock->shouldAllowMockingProtectedMethods()
            ->shouldReceive('dropDatabase')
            ->once()
            ->with('rollback_db')
            ->andReturnNull();
    });

    $controller = app(TenantController::class);
    $method = new ReflectionMethod(TenantController::class, 'rollbackFailedProvisioning');
    $method->setAccessible(true);
    $method->invoke($controller, $tenant, 'rollback_db');

    expect(Tenant::where('id', $tenant->id)->exists())->toBeFalse();
});

test('rollback never drops a database owned by a different tenant', function () {
    $winner = Tenant::factory()->createQuietly(['database' => 'winner_db']);
    $loser = new Tenant(['name' => 'Loser', 'domain' => 'loser.test', 'database' => 'winner_db']);

    $this->partialMock(TenantController::class, function ($mock) {
        $mock->shouldAllowMockingProtectedMethods()
            ->shouldReceive('dropDatabase')
            ->never();
    });

    $controller = app(TenantController::class);
    $method = new ReflectionMethod(TenantController::class, 'rollbackFailedProvisioning');
    $method->setAccessible(true);
    $method->invoke($controller, $loser, 'winner_db');

    expect(Tenant::where('id', $winner->id)->exists())->toBeTrue();
});

test('rollback tolerates a tenant row that cannot be deleted', function () {
    $tenant = Tenant::factory()->createQuietly(['database' => 'stuck_db']);

    $this->partialMock(TenantController::class, function ($mock) {
        $mock->shouldAllowMockingProtectedMethods()
            ->shouldReceive('dropDatabase')
            ->never();
    });

    // Simulate the delete failing under the same database fault that
    // made the alta fail: rollback must not throw, must not drop the
    // still-owned database, and must leave the handled-error path free
    // to log and respond.
    Tenant::deleting(function () {
        throw new RuntimeException('delete failed');
    });

    try {
        $controller = app(TenantController::class);
        $method = new ReflectionMethod(TenantController::class, 'rollbackFailedProvisioning');
        $method->setAccessible(true);
        $method->invoke($controller, $tenant, 'stuck_db');
    } finally {
        app('events')->forget('eloquent.deleting: '.Tenant::class);
    }

    expect(Tenant::where('id', $tenant->id)->exists())->toBeTrue();
});

test('store validates required fields', function () {
    $admin = Landlord::factory()->createQuietly();

    $this->actingAs($admin)
        ->post(route('landlord.tenants.store'), [])
        ->assertSessionHasErrors(['name', 'domain', 'database']);
});

test('show returns ok', function () {
    $admin = Landlord::factory()->createQuietly();
    $tenant = Tenant::factory()->createQuietly();

    $this->actingAs($admin)
        ->get(route('landlord.tenants.show', $tenant))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('landlord/tenants/show')
            ->has('tenant')
        );
});

test('show exposes entitlements and available resources for manual grants', function () {
    $admin = Landlord::factory()->createQuietly();
    $tenant = Tenant::factory()->createQuietly();
    $resource = Resource::factory()->createQuietly(['name' => 'Alpha Guide', 'slug' => 'alpha-guide']);
    Resource::factory()->createQuietly(['name' => 'Beta Pack', 'slug' => 'beta-pack']);

    $entitlement = Entitlement::factory()->forDays(30)->createQuietly([
        'tenant_id' => $tenant->id,
        'resource_id' => $resource->id,
    ]);
    $entitlement->refresh();

    $this->actingAs($admin)
        ->get(route('landlord.tenants.show', $tenant))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('landlord/tenants/show')
            ->has('availableResources', 2)
            ->where('availableResources.0.slug', 'alpha-guide')
            ->has('entitlements', 1)
            ->where('entitlements.0.id', $entitlement->id)
            ->where('entitlements.0.resource_id', $resource->id)
            ->where('entitlements.0.resource_name', 'Alpha Guide')
            ->where('entitlements.0.resource_slug', 'alpha-guide')
            ->where('entitlements.0.granted_via', 'purchase')
            ->where('entitlements.0.starts_at', $entitlement->starts_at->toIso8601String())
            ->where('entitlements.0.expires_at', $entitlement->expires_at->toIso8601String())
            ->where('entitlements.0.is_valid', true),
        );
});

test('edit returns ok', function () {
    $admin = Landlord::factory()->createQuietly();
    $tenant = Tenant::factory()->createQuietly();

    $this->actingAs($admin)
        ->get(route('landlord.tenants.edit', $tenant))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('landlord/tenants/edit')
            ->has('tenant')
        );
});

test('update modifies a tenant', function () {
    $admin = Landlord::factory()->createQuietly();
    $tenant = Tenant::factory()->createQuietly();

    $this->actingAs($admin)
        ->put(route('landlord.tenants.update', $tenant), [
            'name' => 'Updated Name',
            'domain' => $tenant->domain,
            'database' => $tenant->database,
        ])
        ->assertRedirect(route('landlord.tenants.index'));

    $this->assertDatabaseHas('tenants', [
        'id' => $tenant->id,
        'name' => 'Updated Name',
    ], 'landlord');
});

test('destroy processes deletion for admin', function () {
    $admin = Landlord::factory()->createQuietly();
    $tenant = Tenant::factory()->createQuietly();

    // DROP DATABASE cannot run inside a transaction (DDL), so mock
    // the extracted dropDatabase method on a partial controller mock.
    // Mocking the controller method instead of DB::partialMock avoids
    // breaking the db singleton's $this->app reference that the
    // database session driver needs to resolve connections.
    $this->partialMock(TenantController::class, function ($mock) {
        $mock->shouldAllowMockingProtectedMethods()->shouldReceive('dropDatabase')->andReturnNull();
    });

    $this->actingAs($admin)
        ->delete(route('landlord.tenants.destroy', $tenant))
        ->assertRedirect(route('landlord.tenants.index'));
});

test('unauthenticated user is redirected to login', function () {
    $this->get(route('landlord.tenants.index'))
        ->assertRedirect(route('login'));
});
