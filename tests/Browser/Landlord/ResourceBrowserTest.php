<?php

use App\Models\Landlord;
use App\Models\Resource;

/**
 * Browser tests for the resource admin CRUD flow.
 *
 * Verifies the landlord can:
 *  - browse the resources list with data
 *  - see the create form with all fields
 *  - load the edit form with existing resource data
 *  - trigger validation errors on empty submit
 *
 * File upload is NOT tested here because Pest browser tests
 * don't have a reliable way to attach files via Playwright.
 * Upload logic is covered by feature tests.
 */
beforeEach(function () {
    $this->admin = Landlord::factory()->createQuietly();
});

test('admin can see the resources list page', function () {
    $resource = Resource::factory()->create(['name' => 'Test Resource']);

    $this->actingAs($this->admin)
        ->visit(route('landlord.resources.index'))
        ->assertSee('Recursos')
        ->assertSee('Test Resource')
        ->assertNoJavaScriptErrors();
});

test('admin can see the resource create form', function () {
    $this->actingAs($this->admin)
        ->visit(route('landlord.resources.create'))
        ->assertSee('Publicar recurso')
        ->assertSee('Nombre')
        ->assertSee('Slug')
        ->assertSee('Descripción')
        ->assertSee('Subir archivo')
        ->assertSee('Premium')
        ->assertSee('Días de acceso (opcional)')
        ->assertVisible('[data-testid="input-access-days"]')
        ->assertNoJavaScriptErrors();
});

test('admin can see the resource edit form with existing data', function () {
    $resource = Resource::factory()->create([
        'name' => 'Editable Resource',
        'slug' => 'editable-resource',
        'description' => 'A resource to edit',
        'is_premium' => false,
        'price_cents' => 0,
        'access_days' => 30,
    ]);

    $this->actingAs($this->admin)
        ->visit(route('landlord.resources.edit', $resource))
        ->assertSee('Editar recurso')
        ->assertValue('@input-name', 'Editable Resource')
        ->assertValue('@input-slug', 'editable-resource')
        ->assertValue('@input-access-days', '30')
        ->assertNoJavaScriptErrors();
});

test('admin can update access_days from the edit form', function () {
    $resource = Resource::factory()->create([
        'name' => 'Editable Access Resource',
        'slug' => 'editable-access-resource',
        'is_premium' => false,
        'price_cents' => 0,
        'access_days' => 14,
    ]);

    $this->actingAs($this->admin)
        ->visit(route('landlord.resources.edit', $resource))
        ->waitForText('Editar recurso')
        ->clear('@input-access-days')
        ->type('@input-access-days', '45')
        ->click('@submit-resource-btn')
        ->waitForText('Publicar recurso')
        ->assertPathIs('/admin/resources')
        ->assertNoJavaScriptErrors();

    expect($resource->fresh()->access_days)->toBe(45);
});

test('resource create form shows validation errors on empty submit', function () {
    $this->actingAs($this->admin)
        ->visit(route('landlord.resources.create'))
        ->click('@submit-resource-btn')
        ->waitForText('required')
        ->assertNoJavaScriptErrors();
});
