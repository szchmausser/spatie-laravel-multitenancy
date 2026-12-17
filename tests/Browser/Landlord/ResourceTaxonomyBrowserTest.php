<?php

use App\Models\Landlord;
use App\Models\Resource;
use App\Models\ResourceCategory;

/**
 * Browser tests for the landlord resource taxonomy management page.
 *
 * Verifies the landlord can tab between kinds/categories/tags, create,
 * rename and delete unused values, and cannot delete the default kind
 * or values still assigned to resources.
 */
beforeEach(function () {
    $this->admin = Landlord::factory()->createQuietly();
});

test('admin can see the taxonomy management page with protected default kind', function () {
    $this->actingAs($this->admin)
        ->visit(route('landlord.taxonomies.index'))
        ->assertSee('Taxonomías del catálogo')
        ->assertSee('Tipos')
        ->assertSee('Categorías')
        ->assertSee('Etiquetas')
        ->assertSeeIn('[data-testid="taxonomy-name-otro"]', 'Otro')
        ->assertSeeIn('[data-testid="taxonomy-row-otro"]', 'Predeterminado')
        ->assertDisabled('[data-testid="taxonomy-delete-otro"]')
        ->click('[data-testid="taxonomy-tab-categories"]')
        ->wait(0.4)
        ->assertVisible('[data-testid="taxonomy-panel-categories"]')
        ->assertSee('Todavía no hay categorías.')
        ->assertNoJavaScriptErrors();
});

test('admin can create, rename and delete a category from the taxonomy page', function () {
    $this->actingAs($this->admin)
        ->visit(route('landlord.taxonomies.index', ['tab' => 'categories']))
        ->waitForText('Todavía no hay categorías.')
        ->fill('[data-testid="taxonomy-create-input"]', 'Ventas')
        ->click('[data-testid="taxonomy-create-submit"]')
        ->wait(0.5)
        ->assertVisible('[data-testid="taxonomy-row-ventas"]')
        ->assertSeeIn('[data-testid="taxonomy-name-ventas"]', 'Ventas')
        ->click('[data-testid="taxonomy-edit-ventas"]')
        ->wait(0.3)
        ->fill('[data-testid="taxonomy-rename-input-ventas"]', 'Ventas B2B')
        ->click('[data-testid="taxonomy-rename-submit-ventas"]')
        ->wait(0.5)
        ->assertVisible('[data-testid="taxonomy-row-ventas-b2b"]')
        ->assertSeeIn('[data-testid="taxonomy-name-ventas-b2b"]', 'Ventas B2B')
        ->click('[data-testid="taxonomy-delete-ventas-b2b"]')
        ->wait(0.3)
        ->click('[data-testid="taxonomy-delete-confirm-ventas-b2b"]')
        ->wait(0.5)
        ->assertMissing('[data-testid="taxonomy-row-ventas-b2b"]')
        ->assertSee('Todavía no hay categorías.')
        ->assertNoJavaScriptErrors();

    expect(ResourceCategory::query()->where('slug', 'ventas-b2b')->exists())->toBeFalse();
});

test('admin cannot delete a taxonomy value that is in use', function () {
    Resource::factory()
        ->ofKind('ebook')
        ->withCatalogMetadata('Finanzas', ['excel'])
        ->create();

    $category = ResourceCategory::findByNameOrSlug('Finanzas');

    $this->actingAs($this->admin)
        ->visit(route('landlord.taxonomies.index', ['tab' => 'categories']))
        ->waitForText('Finanzas')
        ->click('[data-testid="taxonomy-delete-finanzas"]')
        ->wait(0.3)
        ->click('[data-testid="taxonomy-delete-confirm-finanzas"]')
        ->wait(0.5)
        ->assertSee('No se puede eliminar la categoría "Finanzas"')
        ->assertVisible('[data-testid="taxonomy-row-finanzas"]')
        ->assertNoJavaScriptErrors();

    expect(ResourceCategory::query()->find($category->id))->not->toBeNull();
});
