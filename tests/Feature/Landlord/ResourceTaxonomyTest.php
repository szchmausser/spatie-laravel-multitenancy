<?php

use App\Models\Landlord;
use App\Models\Resource;
use App\Models\ResourceCategory;
use App\Models\ResourceKind;
use App\Models\ResourceTag;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Tests for the landlord taxonomy management CRUD (kinds, categories, tags)
 * and the quick-create JSON endpoint used by the resource form comboboxes.
 */
test('admin can view taxonomy management page with usage counts', function () {
    $admin = Landlord::factory()->create();
    Resource::factory()
        ->ofKind('ebook')
        ->withCatalogMetadata('Finanzas', ['excel'])
        ->create();

    $category = ResourceCategory::findByNameOrSlug('Finanzas');
    $tag = ResourceTag::findByNameOrSlug('excel');
    $ebook = ResourceKind::findByNameOrSlug('ebook');

    $this->actingAs($admin)
        ->get(route('landlord.taxonomies.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('landlord/resource-taxonomies/index')
            ->where('activeTab', 'kinds')
            ->has('taxonomies.kinds', 7)
            ->where('taxonomies.kinds.1.slug', 'ebook')
            ->where('taxonomies.kinds.1.resources_count', 1)
            ->where('taxonomies.kinds.6.slug', 'otro')
            ->where('taxonomies.kinds.6.is_default', true)
            ->has('taxonomies.categories', 1)
            ->where('taxonomies.categories.0.id', $category->id)
            ->where('taxonomies.categories.0.resources_count', 1)
            ->has('taxonomies.tags', 1)
            ->where('taxonomies.tags.0.id', $tag->id)
            ->where('taxonomies.tags.0.resources_count', 1),
        );

    expect($ebook)->not->toBeNull();

    $this->actingAs($admin)
        ->get(route('landlord.taxonomies.index', ['tab' => 'categories']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('landlord/resource-taxonomies/index')
            ->where('activeTab', 'categories'),
        );
});

test('admin can create, rename and delete unused taxonomy values', function () {
    $admin = Landlord::factory()->create();
    $this->actingAs($admin);

    $index = route('landlord.taxonomies.index');

    $this->from($index)
        ->post(route('landlord.taxonomies.store', 'categories'), ['name' => 'Ventas'])
        ->assertRedirect($index)
        ->assertSessionHas('success');

    $category = ResourceCategory::query()->where('slug', 'ventas')->firstOrFail();
    expect($category->name)->toBe('Ventas');

    $this->from($index)
        ->put(route('landlord.taxonomies.update', ['taxonomy' => 'categories', 'taxonomyItem' => $category->id]), [
            'name' => 'Ventas B2B',
        ])
        ->assertRedirect($index)
        ->assertSessionHas('success');

    expect($category->fresh()->name)->toBe('Ventas B2B')
        ->and($category->fresh()->slug)->toBe('ventas-b2b');

    $this->from($index)
        ->delete(route('landlord.taxonomies.destroy', ['taxonomy' => 'categories', 'taxonomyItem' => $category->id]))
        ->assertRedirect($index)
        ->assertSessionHas('success');

    expect(ResourceCategory::query()->find($category->id))->toBeNull();

    $this->from($index)
        ->post(route('landlord.taxonomies.store', 'tags'), ['name' => 'Automatización'])
        ->assertRedirect($index);
    expect(ResourceTag::query()->where('slug', 'automatizacion')->exists())->toBeTrue();

    $this->from($index)
        ->post(route('landlord.taxonomies.store', 'kinds'), ['name' => 'Video'])
        ->assertRedirect($index);
    expect(ResourceKind::query()->where('slug', 'video')->exists())->toBeTrue();
});

test('admin cannot delete taxonomy values that are in use', function () {
    $admin = Landlord::factory()->create();
    $this->actingAs($admin);

    Resource::factory()
        ->ofKind('ebook')
        ->withCatalogMetadata('Finanzas', ['excel'])
        ->create();

    $kind = ResourceKind::findByNameOrSlug('ebook');
    $category = ResourceCategory::findByNameOrSlug('Finanzas');
    $tag = ResourceTag::findByNameOrSlug('excel');

    foreach ([
        ['kinds', $kind, ResourceKind::class],
        ['categories', $category, ResourceCategory::class],
        ['tags', $tag, ResourceTag::class],
    ] as [$taxonomy, $item, $modelClass]) {
        $this->from(route('landlord.taxonomies.index'))
            ->delete(route('landlord.taxonomies.destroy', ['taxonomy' => $taxonomy, 'taxonomyItem' => $item->id]))
            ->assertRedirect(route('landlord.taxonomies.index'))
            ->assertSessionHas('error')
            ->assertSessionMissing('success');

        expect($modelClass::query()->find($item->id))->not->toBeNull();
    }
});

test('admin cannot delete the default otro kind', function () {
    $admin = Landlord::factory()->create();
    $this->actingAs($admin);

    $otro = ResourceKind::findByNameOrSlug('otro');

    $this->from(route('landlord.taxonomies.index'))
        ->delete(route('landlord.taxonomies.destroy', ['taxonomy' => 'kinds', 'taxonomyItem' => $otro->id]))
        ->assertRedirect(route('landlord.taxonomies.index'))
        ->assertSessionHas('error')
        ->assertSessionMissing('success');

    expect(ResourceKind::query()->find($otro->id))->not->toBeNull();
});

test('taxonomy values validate required and unique names', function () {
    $admin = Landlord::factory()->create();
    $this->actingAs($admin);

    $index = route('landlord.taxonomies.index');

    $this->from($index)
        ->post(route('landlord.taxonomies.store', 'categories'), ['name' => ''])
        ->assertSessionHasErrors(['name']);

    $this->from($index)
        ->post(route('landlord.taxonomies.store', 'categories'), ['name' => 'Finanzas'])
        ->assertRedirect($index);

    $this->from($index)
        ->post(route('landlord.taxonomies.store', 'categories'), ['name' => 'finanzas'])
        ->assertSessionHasErrors(['name']);

    expect(ResourceCategory::query()->count())->toBe(1);
});

test('quick create endpoint returns json for comboboxes and rejects duplicates', function () {
    $admin = Landlord::factory()->create();
    $this->actingAs($admin);

    $response = $this->postJson(route('landlord.taxonomies.store', 'tags'), [
        'name' => 'Automatización',
    ]);

    $response->assertCreated()
        ->assertJsonPath('name', 'Automatización')
        ->assertJsonPath('slug', 'automatizacion');

    $tagId = $response->json('id');
    expect($tagId)->toBeInt()
        ->and(ResourceTag::query()->find($tagId)?->name)->toBe('Automatización');

    $this->postJson(route('landlord.taxonomies.store', 'tags'), [
        'name' => 'Automatización',
    ])->assertUnprocessable()
        ->assertJsonValidationErrors(['name']);

    expect(ResourceTag::query()->count())->toBe(1);

    $this->postJson(route('landlord.taxonomies.store', 'unknown'), [
        'name' => 'Nope',
    ])->assertNotFound();
});

test('guests cannot manage resource taxonomies', function () {
    $this->get(route('landlord.taxonomies.index'))
        ->assertRedirect(route('login'));

    $this->postJson(route('landlord.taxonomies.store', 'tags'), ['name' => 'Nope'])
        ->assertUnauthorized();

    expect(DB::table('resource_tags')->count())->toBe(0);
});
