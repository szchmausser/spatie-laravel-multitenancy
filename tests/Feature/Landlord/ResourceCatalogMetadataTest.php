<?php

use App\Models\Landlord;
use App\Models\Resource;
use App\Models\ResourceCategory;
use App\Models\ResourceKind;
use App\Models\ResourceTag;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Tests for the Slice 2 catalog taxonomies and cover upload on landlord resources.
 *
 * Covers normalized taxonomy schema, resource CRUD using taxonomy IDs,
 * cover upload/replace/delete and the extra fields exposed to the
 * landlord edit form.
 */
beforeEach(function () {
    Storage::fake('local');
    Storage::fake('public');
});

test('resources table uses normalized taxonomy tables and columns', function () {
    $schema = Schema::connection('landlord');

    expect($schema->hasColumns('resources', ['kind_id', 'category_id']))->toBeTrue()
        ->and($schema->hasColumns('resources', ['kind', 'category', 'tags']))->toBeFalse()
        ->and($schema->hasTable('resource_kinds'))->toBeTrue()
        ->and($schema->hasTable('resource_categories'))->toBeTrue()
        ->and($schema->hasTable('resource_tags'))->toBeTrue()
        ->and($schema->hasTable('resource_resource_tag'))->toBeTrue();

    expect(ResourceKind::query()->orderBy('id')->pluck('name')->all())
        ->toBe(['Plantilla', 'E-book', 'Guía', 'Dataset', 'Asset', 'Bundle', 'Otro']);
});

test('factory resources default to the otro kind', function () {
    $resource = Resource::factory()->create();

    expect($resource->fresh()->kind)->toBe('otro')
        ->and($resource->fresh()->kind_label)->toBe('Otro')
        ->and($resource->fresh()->category)->toBeNull()
        ->and($resource->fresh()->tags)->toBe([]);
});

test('admin can publish a resource with kind, category, tags and cover', function () {
    $admin = Landlord::factory()->create();
    $this->actingAs($admin);

    $kind = ResourceKind::findByNameOrSlug('plantilla');
    $category = ResourceCategory::findOrCreateByName('Finanzas');
    $excel = ResourceTag::findOrCreateByName('excel');
    $presupuesto = ResourceTag::findOrCreateByName('presupuesto');

    $this->post(route('landlord.resources.store'), [
        'name' => 'Excel Budget Template',
        'slug' => 'excel-budget-template',
        'description' => 'A budgeting template for spreadsheets.',
        'file' => UploadedFile::fake()->create('template.xlsx', 10, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
        'cover' => UploadedFile::fake()->image('cover.jpg', 800, 600)->size(100),
        'kind_id' => $kind->id,
        'category_id' => $category->id,
        'tag_ids' => [$excel->id, $presupuesto->id],
        'is_premium' => false,
        'price_cents' => 0,
        'is_active' => true,
    ])->assertRedirect(route('landlord.resources.index'));

    $resource = Resource::query()->where('slug', 'excel-budget-template')->firstOrFail();

    expect($resource->kind)->toBe('plantilla')
        ->and($resource->kind_id)->toBe($kind->id)
        ->and($resource->category)->toBe('Finanzas')
        ->and($resource->category_id)->toBe($category->id)
        ->and($resource->tags)->toBe(['excel', 'presupuesto'])
        ->and($resource->hasMedia('cover'))->toBeTrue()
        ->and($resource->cover_url)->toContain('storage/');

    $media = $resource->getFirstMedia('cover');
    expect($media)->not->toBeNull();
    expect($media->disk)->toBe('public');
    Storage::disk('public')->assertExists($media->getPathRelativeToRoot());
});

test('store defaults missing kind to otro for backwards compatibility', function () {
    $admin = Landlord::factory()->create();
    $this->actingAs($admin);

    $this->post(route('landlord.resources.store'), [
        'name' => 'Legacy Upload',
        'slug' => 'legacy-upload',
        'file' => UploadedFile::fake()->create('legacy.pdf', 10, 'application/pdf'),
        'is_premium' => false,
        'is_active' => true,
    ])->assertRedirect(route('landlord.resources.index'));

    $resource = Resource::query()->where('slug', 'legacy-upload')->firstOrFail();

    expect($resource->kind)->toBe('otro')
        ->and($resource->kind_label)->toBe('Otro')
        ->and($resource->category)->toBeNull()
        ->and($resource->tags)->toBe([])
        ->and($resource->cover_url)->toBeNull();
});

test('store rejects invalid taxonomy ids', function () {
    $admin = Landlord::factory()->create();
    $this->actingAs($admin);

    $this->post(route('landlord.resources.store'), [
        'name' => 'Bad Kind',
        'slug' => 'bad-kind',
        'file' => UploadedFile::fake()->create('bad.pdf', 10, 'application/pdf'),
        'kind_id' => 999999,
        'category_id' => 999999,
        'tag_ids' => [999999],
        'is_premium' => false,
        'is_active' => true,
    ])->assertSessionHasErrors(['kind_id', 'category_id', 'tag_ids.0']);

    expect(Resource::query()->where('slug', 'bad-kind')->exists())->toBeFalse();
});

test('store rejects a non-image cover', function () {
    $admin = Landlord::factory()->create();
    $this->actingAs($admin);

    $this->post(route('landlord.resources.store'), [
        'name' => 'Bad Cover',
        'slug' => 'bad-cover',
        'file' => UploadedFile::fake()->create('bad.pdf', 10, 'application/pdf'),
        'cover' => UploadedFile::fake()->create('cover.pdf', 10, 'application/pdf'),
        'is_premium' => false,
        'is_active' => true,
    ])->assertSessionHasErrors(['cover']);

    expect(Resource::query()->where('slug', 'bad-cover')->exists())->toBeFalse();
});

test('store rejects an oversized cover', function () {
    $admin = Landlord::factory()->create();
    $this->actingAs($admin);

    $this->post(route('landlord.resources.store'), [
        'name' => 'Huge Cover',
        'slug' => 'huge-cover',
        'file' => UploadedFile::fake()->create('huge.pdf', 10, 'application/pdf'),
        'cover' => UploadedFile::fake()->image('huge.jpg', 100, 100)->size(5000),
        'is_premium' => false,
        'is_active' => true,
    ])->assertSessionHasErrors(['cover']);

    expect(Resource::query()->where('slug', 'huge-cover')->exists())->toBeFalse();
});

test('admin can update kind, category and tags without replacing the cover', function () {
    $admin = Landlord::factory()->create();
    $this->actingAs($admin);

    $resource = Resource::factory()->create([
        'slug' => 'editable-meta',
    ]);
    $resource->addMediaFromString('old-cover-bytes')
        ->usingFileName('old-cover.jpg')
        ->toMediaCollection('cover');
    $oldMediaId = $resource->getFirstMedia('cover')->id;
    $oldPath = $resource->getFirstMedia('cover')->getPathRelativeToRoot();

    $kind = ResourceKind::findByNameOrSlug('ebook');
    $category = ResourceCategory::findOrCreateByName('Marketing');
    $crm = ResourceTag::findOrCreateByName('crm');
    $ventas = ResourceTag::findOrCreateByName('ventas');

    $this->put(route('landlord.resources.update', $resource), [
        'name' => $resource->name,
        'slug' => 'editable-meta',
        'kind_id' => $kind->id,
        'category_id' => $category->id,
        'tag_ids' => [$crm->id, $ventas->id],
        'is_premium' => false,
        'price_cents' => 0,
        'is_active' => true,
    ])->assertRedirect(route('landlord.resources.index'));

    $resource->refresh();

    expect($resource->kind)->toBe('ebook')
        ->and($resource->kind_id)->toBe($kind->id)
        ->and($resource->category)->toBe('Marketing')
        ->and($resource->category_id)->toBe($category->id)
        ->and($resource->tags)->toBe(['crm', 'ventas'])
        ->and($resource->getFirstMedia('cover')?->id)->toBe($oldMediaId);
    Storage::disk('public')->assertExists($oldPath);
});

test('admin can clear category and tags on update', function () {
    $admin = Landlord::factory()->create();
    $this->actingAs($admin);

    $resource = Resource::factory()
        ->ofKind('ebook')
        ->withCatalogMetadata('Marketing', ['crm'])
        ->create(['slug' => 'clear-meta']);

    $this->put(route('landlord.resources.update', $resource), [
        'name' => $resource->name,
        'slug' => 'clear-meta',
        'is_premium' => false,
        'price_cents' => 0,
        'is_active' => true,
    ])->assertRedirect(route('landlord.resources.index'));

    $resource->refresh();

    expect($resource->kind)->toBe('otro')
        ->and($resource->category)->toBeNull()
        ->and($resource->category_id)->toBeNull()
        ->and($resource->tags)->toBe([]);
});

test('admin can replace the cover on update', function () {
    $admin = Landlord::factory()->create();
    $this->actingAs($admin);

    $resource = Resource::factory()->create([
        'slug' => 'cover-replace',
    ]);
    $resource->addMediaFromString('old-cover-bytes')
        ->usingFileName('old-cover.jpg')
        ->toMediaCollection('cover');
    $oldMedia = $resource->getFirstMedia('cover');
    $oldPath = $oldMedia->getPathRelativeToRoot();

    $this->put(route('landlord.resources.update', $resource), [
        'name' => $resource->name,
        'slug' => 'cover-replace',
        'cover' => UploadedFile::fake()->image('new-cover.png', 400, 300)->size(100),
        'is_premium' => false,
        'price_cents' => 0,
        'is_active' => true,
    ])->assertRedirect(route('landlord.resources.index'));

    $resource->refresh();
    $newMedia = $resource->getFirstMedia('cover');

    expect($resource->getMedia('cover'))->toHaveCount(1);
    expect($newMedia->id)->not->toBe($oldMedia->id);
    Storage::disk('public')->assertMissing($oldPath);
    Storage::disk('public')->assertExists($newMedia->getPathRelativeToRoot());
});

test('admin can remove the cover from the edit endpoint', function () {
    $admin = Landlord::factory()->create();
    $this->actingAs($admin);

    $resource = Resource::factory()->create([
        'slug' => 'cover-remove',
    ]);
    $resource->addMediaFromString('cover-bytes')
        ->usingFileName('cover.jpg')
        ->toMediaCollection('cover');
    $path = $resource->getFirstMedia('cover')->getPathRelativeToRoot();

    $this->delete(route('landlord.resources.cover.destroy', $resource))
        ->assertRedirect(route('landlord.resources.edit', $resource));

    $resource->refresh();

    expect($resource->hasMedia('cover'))->toBeFalse();
    expect($resource->cover_url)->toBeNull();
    Storage::disk('public')->assertMissing($path);
});

test('guest cannot remove a resource cover', function () {
    $resource = Resource::factory()->create();

    $this->delete(route('landlord.resources.cover.destroy', $resource))
        ->assertRedirect(route('login'));
});

test('edit payload exposes catalog metadata, cover url and taxonomy options', function () {
    $admin = Landlord::factory()->create();
    $this->actingAs($admin);

    $resource = Resource::factory()
        ->ofKind('dataset')
        ->withCatalogMetadata('Ventas', ['crm'])
        ->create([
            'slug' => 'edit-meta',
        ]);
    $resource->addMediaFromString('cover-bytes')
        ->usingFileName('cover.jpg')
        ->toMediaCollection('cover');

    $category = ResourceCategory::findByNameOrSlug('Ventas');
    $tag = ResourceTag::findByNameOrSlug('crm');

    $this->get(route('landlord.resources.edit', $resource))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('landlord/resources/edit')
            ->where('resource.kind', 'dataset')
            ->where('resource.kind_id', ResourceKind::findByNameOrSlug('dataset')->id)
            ->where('resource.category', 'Ventas')
            ->where('resource.category_id', $category->id)
            ->where('resource.tags', ['crm'])
            ->where('resource.tag_ids', [$tag->id])
            ->where('resource.cover_url', $resource->cover_url)
            ->has('taxonomyOptions.kinds', 7)
            ->where('taxonomyOptions.kinds.0.slug', 'plantilla')
            ->where('taxonomyOptions.kinds.0.name', 'Plantilla')
            ->has('taxonomyOptions.categories', 1)
            ->where('taxonomyOptions.categories.0.name', 'Ventas')
            ->has('taxonomyOptions.tags', 1)
            ->where('taxonomyOptions.tags.0.name', 'crm'),
        );
});
