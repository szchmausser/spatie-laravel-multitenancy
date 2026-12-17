<?php

namespace App\Http\Controllers\Landlord;

use App\Http\Controllers\Controller;
use App\Models\ResourceCategory;
use App\Models\ResourceKind;
use App\Models\ResourceTag;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

/**
 * Landlord CRUD for normalized resource taxonomies: kinds, categories and tags.
 *
 * A single controller serves the three taxonomy tables through a
 * `taxonomy` route segment (`kinds|categories|tags`). The store
 * endpoint answers JSON requests with the created row so the resource
 * form comboboxes can create values on the fly, while regular form
 * posts redirect back to the management page.
 */
class ResourceTaxonomyController extends Controller
{
    /**
     * @var array<string, array{model: class-string<Model>, label: string, article: string}>
     */
    private const TAXONOMIES = [
        'kinds' => [
            'model' => ResourceKind::class,
            'label' => 'tipo',
            'article' => 'el',
        ],
        'categories' => [
            'model' => ResourceCategory::class,
            'label' => 'categoría',
            'article' => 'la',
        ],
        'tags' => [
            'model' => ResourceTag::class,
            'label' => 'etiqueta',
            'article' => 'la',
        ],
    ];

    /**
     * Display the taxonomy management page.
     */
    public function index(Request $request): InertiaResponse
    {
        $taxonomies = [];

        foreach (array_keys(self::TAXONOMIES) as $taxonomy) {
            $taxonomies[$taxonomy] = $this->serializeCollection($taxonomy);
        }

        $requestedTab = $request->query('tab');
        $activeTab = is_string($requestedTab) && array_key_exists($requestedTab, self::TAXONOMIES)
            ? $requestedTab
            : 'kinds';

        return Inertia::render('landlord/resource-taxonomies/index', [
            'taxonomies' => $taxonomies,
            'activeTab' => $activeTab,
        ]);
    }

    /**
     * Create a taxonomy value.
     *
     * Returns JSON for the resource form quick-create comboboxes and a
     * redirect back to the management page for regular form posts.
     */
    public function store(Request $request, string $taxonomy): JsonResponse|RedirectResponse
    {
        $config = $this->taxonomyConfig($taxonomy);
        $attributes = $this->validateTaxonomy($request, $config['model']);

        $item = $config['model']::create($attributes);

        if ($request->wantsJson()) {
            return response()->json($this->serializeItem($item), 201);
        }

        return redirect()
            ->back()
            ->with('success', "Se agregó {$config['article']} {$config['label']} \"{$item->name}\".");
    }

    /**
     * Update a taxonomy value's name/slug.
     */
    public function update(Request $request, string $taxonomy, int $taxonomyItem): RedirectResponse
    {
        $config = $this->taxonomyConfig($taxonomy);
        $item = $config['model']::query()->findOrFail($taxonomyItem);

        $attributes = $this->validateTaxonomy($request, $config['model'], $item->getKey());

        // Keep the canonical `otro` kind slug stable so legacy fallback
        // semantics and filter URLs continue to resolve to the same kind.
        if ($taxonomy === 'kinds' && $item->slug === 'otro') {
            $attributes['slug'] = 'otro';
        }

        $item->update($attributes);

        return redirect()
            ->back()
            ->with('success', "Se actualizó {$config['article']} {$config['label']} \"{$item->name}\".");
    }

    /**
     * Delete an unused taxonomy value.
     */
    public function destroy(string $taxonomy, int $taxonomyItem): RedirectResponse
    {
        $config = $this->taxonomyConfig($taxonomy);
        $item = $config['model']::query()->findOrFail($taxonomyItem);

        if ($taxonomy === 'kinds' && $item->slug === 'otro') {
            return redirect()
                ->back()
                ->with('error', "No se puede eliminar el tipo predeterminado \"{$item->name}\".");
        }

        $usageCount = $item->resources()->count();

        if ($usageCount > 0) {
            return redirect()
                ->back()
                ->with(
                    'error',
                    "No se puede eliminar {$config['article']} {$config['label']} \"{$item->name}\" porque está en uso por {$usageCount} recurso(s).",
                );
        }

        $item->delete();

        return redirect()
            ->back()
            ->with('success', "Se eliminó {$config['article']} {$config['label']} \"{$item->name}\".");
    }

    /**
     * @return array{model: class-string<Model>, label: string, article: string}
     */
    private function taxonomyConfig(string $taxonomy): array
    {
        if (! array_key_exists($taxonomy, self::TAXONOMIES)) {
            abort(404);
        }

        return self::TAXONOMIES[$taxonomy];
    }

    /**
     * @return list<array{id: int, name: string, slug: string, resources_count: int, is_default: bool}>
     */
    private function serializeCollection(string $taxonomy): array
    {
        $modelClass = self::TAXONOMIES[$taxonomy]['model'];

        $query = $modelClass::query()->withCount('resources');

        if ($taxonomy === 'kinds') {
            $query->orderBy('id');
        } else {
            $query->orderBy('name');
        }

        return $query
            ->get()
            ->map(fn (Model $item): array => [
                ...$this->serializeItem($item),
                'resources_count' => (int) $item->getAttribute('resources_count'),
                'is_default' => $item instanceof ResourceKind && $item->slug === 'otro',
            ])
            ->values()
            ->all();
    }

    /**
     * @return array{id: int, name: string, slug: string}
     */
    private function serializeItem(Model $item): array
    {
        return [
            'id' => (int) $item->getKey(),
            'name' => (string) $item->getAttribute('name'),
            'slug' => (string) $item->getAttribute('slug'),
        ];
    }

    /**
     * Validate and normalize taxonomy name/slug, enforcing uniqueness.
     *
     * @param  class-string<Model>  $modelClass
     * @return array{name: string, slug: string}
     */
    private function validateTaxonomy(Request $request, string $modelClass, ?int $ignoreId = null): array
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'slug' => ['nullable', 'string', 'max:100'],
        ]);

        $name = trim((string) $validated['name']);
        $requestedSlug = isset($validated['slug']) ? trim((string) $validated['slug']) : '';
        $slug = $requestedSlug !== '' ? Str::slug($requestedSlug) : Str::slug($name);

        if ($name === '' || $slug === '') {
            throw ValidationException::withMessages([
                'name' => 'The name must contain at least one letter or number.',
            ]);
        }

        /** @var Builder<Model> $slugQuery */
        $slugQuery = $modelClass::query()->where('slug', $slug);
        /** @var Builder<Model> $nameQuery */
        $nameQuery = $modelClass::query()->whereRaw('lower(name) = ?', [mb_strtolower($name)]);

        if ($ignoreId !== null) {
            $slugQuery->whereKeyNot($ignoreId);
            $nameQuery->whereKeyNot($ignoreId);
        }

        if ($slugQuery->exists() || $nameQuery->exists()) {
            throw ValidationException::withMessages([
                'name' => 'A value with this name already exists.',
            ]);
        }

        return [
            'name' => $name,
            'slug' => $slug,
        ];
    }
}
