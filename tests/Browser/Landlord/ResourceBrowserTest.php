<?php

use App\Models\Landlord;
use App\Models\Resource;
use App\Models\ResourceCategory;
use App\Models\ResourceTag;

/**
 * Browser tests for the resource admin CRUD flow.
 *
 * Verifies the landlord can:
 *  - browse the resources list with data
 *  - see the create form with all fields
 *  - load the edit form with existing resource data
 *  - trigger validation errors on empty submit
 *  - manage normalized catalog taxonomy via creatable comboboxes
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
        ->assertSeeIn("[data-testid=\"landlord-resource-kind-{$resource->id}\"]", 'Otro')
        ->assertNoJavaScriptErrors();
});

test('admin resource list shows catalog kind badge', function () {
    $resource = Resource::factory()
        ->ofKind('ebook')
        ->create(['name' => 'Kind Badge Resource']);

    $this->actingAs($this->admin)
        ->visit(route('landlord.resources.index'))
        ->assertSee('Kind Badge Resource')
        ->assertSeeIn("[data-testid=\"landlord-resource-kind-{$resource->id}\"]", 'E-book')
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

test('admin sees catalog metadata and cover fields on resource forms', function () {
    $resource = Resource::factory()
        ->ofKind('ebook')
        ->withCatalogMetadata('Finanzas', ['excel', 'guia'])
        ->create([
            'name' => 'Catalog Resource',
            'slug' => 'catalog-resource',
        ]);
    attachCatalogCover($resource);

    $this->actingAs($this->admin)
        ->visit(route('landlord.resources.create'))
        ->assertSee('Tipo')
        ->assertSee('Categoría')
        ->assertSee('Etiquetas')
        ->assertSee('Portada')
        ->assertVisible('[data-testid="input-kind"]')
        ->assertVisible('[data-testid="input-category"]')
        ->assertVisible('[data-testid="input-tags"]')
        ->assertVisible('[data-testid="input-cover"]')
        ->assertValue('@input-kind', 'Otro')
        ->assertNoJavaScriptErrors();

    $this->actingAs($this->admin)
        ->visit(route('landlord.resources.edit', $resource))
        ->assertVisible('[data-testid="current-cover-preview"]')
        ->assertVisible('[data-testid="remove-cover-btn"]')
        ->assertValue('@input-kind', 'E-book')
        ->assertValue('@input-category', 'Finanzas')
        ->assertVisible('[data-testid="input-tags-selected-excel"]')
        ->assertVisible('[data-testid="input-tags-selected-guia"]')
        ->assertNoJavaScriptErrors();
});

test('admin can update catalog metadata from the edit form and preserve the cover', function () {
    $resource = Resource::factory()
        ->ofKind('plantilla')
        ->withCatalogMetadata('Finanzas', ['excel'])
        ->create([
            'name' => 'Metadata Resource',
            'slug' => 'metadata-resource',
        ]);
    attachCatalogCover($resource);
    ResourceTag::findOrCreateByName('guia');

    $this->actingAs($this->admin)
        ->visit(route('landlord.resources.edit', $resource))
        ->waitForText('Editar recurso')
        ->fill('[data-testid="input-kind"]', 'guia')
        ->click('[data-testid="input-kind-option-guia"]')
        ->assertValue('@input-kind', 'Guía')
        ->click('[data-testid="input-category-clear"]')
        ->fill('[data-testid="input-category"]', 'Ventas')
        ->click('[data-testid="input-category-create-option"]')
        ->wait(0.8)
        ->assertValue('@input-category', 'Ventas')
        ->click('[data-testid="input-tags-remove-excel"]')
        ->fill('[data-testid="input-tags"]', 'guia')
        ->click('[data-testid="input-tags-option-guia"]')
        ->fill('[data-testid="input-tags"]', 'ventas')
        ->click('[data-testid="input-tags-create-option"]')
        ->wait(0.8)
        ->assertVisible('[data-testid="input-tags-selected-guia"]')
        ->assertVisible('[data-testid="input-tags-selected-ventas"]')
        ->click('@submit-resource-btn')
        ->waitForText('Publicar recurso')
        ->assertPathIs('/admin/resources')
        ->assertNoJavaScriptErrors();

    $fresh = $resource->fresh();

    expect($fresh->kind)->toBe('guia')
        ->and($fresh->category)->toBe('Ventas')
        ->and($fresh->tags)->toBe(['guia', 'ventas'])
        ->and($fresh->getFirstMedia('cover'))->not->toBeNull();

    expect(ResourceCategory::query()->where('slug', 'ventas')->exists())->toBeTrue()
        ->and(ResourceTag::query()->where('slug', 'ventas')->exists())->toBeTrue();
});

test('admin can remove resource cover from the edit form', function () {
    $resource = Resource::factory()->create([
        'name' => 'Cover Removal Resource',
        'slug' => 'cover-removal-resource',
    ]);
    attachCatalogCover($resource);

    $this->actingAs($this->admin)
        ->visit(route('landlord.resources.edit', $resource))
        ->waitForText('Editar recurso')
        ->assertVisible('[data-testid="current-cover-preview"]')
        ->click('[data-testid="remove-cover-btn"]')
        ->wait(0.6)
        ->assertPathIs("/admin/resources/{$resource->id}/edit")
        ->assertNoJavaScriptErrors();

    expect($resource->fresh()->getFirstMedia('cover'))->toBeNull();
});
