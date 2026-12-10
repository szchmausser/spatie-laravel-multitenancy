<?php

use App\Http\Controllers\Landlord\TenantController;
use App\Models\Landlord;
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
