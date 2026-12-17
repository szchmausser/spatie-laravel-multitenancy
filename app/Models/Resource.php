<?php

namespace App\Models;

use Database\Factories\ResourceFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;
use Spatie\Multitenancy\Models\Concerns\UsesLandlordConnection;

/**
 * A downloadable resource published by the SaaS owner.
 *
 * Resources are global — they live in the landlord database and are
 * NOT scoped to any tenant. A tenant gains access to a resource
 * either implicitly (its plan includes the resource in the
 * `plan_resource` pivot) or explicitly (an `Entitlement` row
 * exists for the tenant+user+resource triple).
 *
 * The `file_path` column stores a path relative to the landlord's
 * default storage disk; the controller uses `Storage::download()`
 * to stream the file. We keep `file_size_bytes` and `mime_type` as
 * denormalised columns so the index page can render file
 * information without touching the filesystem.
 */
class Resource extends Model implements HasMedia
{
    /** @use HasFactory<ResourceFactory> */
    use HasFactory;

    use InteractsWithMedia;
    use UsesLandlordConnection;

    protected $fillable = [
        'name',
        'slug',
        'description',
        'file_path',
        'file_size_bytes',
        'mime_type',
        'is_premium',
        'price_cents',
        'access_days',
        'is_active',
        'kind_id',
        'category_id',
    ];

    /**
     * The accessors to append.
     *
     * Defaults to empty so list queries do not trigger N+1 relation/media
     * queries during serialization; callers opt in via `->append(...)`
     * after eager-loading `resourceKind`, `resourceCategory`, `resourceTags`,
     * and `media`.
     *
     * @var list<string>
     */
    protected $appends = [];

    /**
     * Hide normalized relation objects and raw media from array/JSON
     * serialization; the flat `kind`/`category`/`tags`/`cover_url`
     * accessors are the public shape.
     *
     * @var list<string>
     */
    protected $hidden = [
        'media',
        'resourceKind',
        'resourceCategory',
        'resourceTags',
        'resource_kind',
        'resource_category',
        'resource_tags',
    ];

    /**
     * Temporary appends for the landlord resource index.
     * These are set by the controller before serialization.
     */
    public bool $has_plans_assigned = false;

    public array $included_in_plan_names = [];

    public function getHasPlansAssignedAttribute(): bool
    {
        return $this->plans()->exists();
    }

    public function getIncludedInPlanNamesAttribute(): array
    {
        return $this->plans()->pluck('plans.name')->toArray();
    }

    protected function casts(): array
    {
        return [
            'is_premium' => 'boolean',
            'is_active' => 'boolean',
            'price_cents' => 'integer',
            'access_days' => 'integer',
            'file_size_bytes' => 'integer',
            'kind_id' => 'integer',
            'category_id' => 'integer',
        ];
    }

    /**
     * Single-file cover image managed by spatie/laravel-medialibrary.
     */
    public function registerMediaCollections(): void
    {
        $this->addMediaCollection('cover')->singleFile();
    }

    /**
     * Normalized catalog kind relation.
     */
    public function resourceKind(): BelongsTo
    {
        return $this->belongsTo(ResourceKind::class, 'kind_id');
    }

    /**
     * Normalized catalog category relation.
     */
    public function resourceCategory(): BelongsTo
    {
        return $this->belongsTo(ResourceCategory::class, 'category_id');
    }

    /**
     * Normalized catalog tag relation.
     */
    public function resourceTags(): BelongsToMany
    {
        return $this->belongsToMany(
            ResourceTag::class,
            'resource_resource_tag',
            'resource_id',
            'resource_tag_id',
        )->orderBy('resource_tags.name');
    }

    /**
     * Kind slug (legacy/missing defaults to `otro`).
     */
    public function getKindAttribute(): string
    {
        return $this->resourceKind?->slug ?? 'otro';
    }

    /**
     * Human-readable label of the catalog kind (legacy null defaults to `Otro`).
     */
    public function getKindLabelAttribute(): string
    {
        return $this->resourceKind?->name ?? 'Otro';
    }

    /**
     * Category display name.
     */
    public function getCategoryAttribute(): ?string
    {
        return $this->resourceCategory?->name;
    }

    /**
     * Tag display names in deterministic order.
     *
     * @return list<string>
     */
    public function getTagsAttribute(): array
    {
        return $this->resourceTags
            ->pluck('name')
            ->values()
            ->all();
    }

    /**
     * Tag IDs for the edit form combobox.
     *
     * @return list<int>
     */
    public function getTagIdsAttribute(): array
    {
        return $this->resourceTags
            ->pluck('id')
            ->map(fn (mixed $id): int => (int) $id)
            ->values()
            ->all();
    }

    /**
     * Public URL of the resource cover, or null when none uploaded.
     */
    public function getCoverUrlAttribute(): ?string
    {
        return $this->getFirstMedia('cover')?->getUrl();
    }

    /**
     * Scope to only active (published) resources.
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    /**
     * Apply combined catalog filters: kind, category, tag and text.
     *
     * @param  array{kind?: ?string, category?: ?string, tag?: ?string, search?: ?string}  $filters
     */
    public function scopeWithCatalogFilters(Builder $query, array $filters): Builder
    {
        $kind = $filters['kind'] ?? null;

        if (is_string($kind) && $kind !== '') {
            $kindSlug = Str::slug($kind) ?: $kind;

            $query->whereHas('resourceKind', function (Builder $kindQuery) use ($kind, $kindSlug): void {
                $kindQuery->where(function (Builder $nested) use ($kind, $kindSlug): void {
                    $nested
                        ->where('slug', $kind)
                        ->orWhere('slug', $kindSlug)
                        ->orWhereRaw('lower(name) = ?', [mb_strtolower($kind)]);
                });
            });
        }

        $category = $filters['category'] ?? null;

        if (is_string($category) && $category !== '') {
            $categorySlug = Str::slug($category);

            $query->whereHas('resourceCategory', function (Builder $categoryQuery) use ($category, $categorySlug): void {
                $categoryQuery->where(function (Builder $nested) use ($category, $categorySlug): void {
                    $nested->where('name', $category);

                    if ($categorySlug !== '') {
                        $nested->orWhere('slug', $categorySlug);
                    }
                });
            });
        }

        $tag = $filters['tag'] ?? null;

        if (is_string($tag) && $tag !== '') {
            $tagSlug = Str::slug($tag);

            $query->whereHas('resourceTags', function (Builder $tagQuery) use ($tag, $tagSlug): void {
                $tagQuery->where(function (Builder $nested) use ($tag, $tagSlug): void {
                    $nested->where('name', $tag);

                    if ($tagSlug !== '') {
                        $nested->orWhere('slug', $tagSlug);
                    }
                });
            });
        }

        $search = $filters['search'] ?? null;

        if (is_string($search) && trim($search) !== '') {
            $like = '%'.mb_strtolower(trim($search)).'%';

            $query->where(function (Builder $catalogQuery) use ($like): void {
                $catalogQuery
                    ->whereRaw('lower(name) like ?', [$like])
                    ->orWhereRaw('lower(description) like ?', [$like])
                    ->orWhereRaw('lower(slug) like ?', [$like])
                    ->orWhereHas('resourceCategory', fn (Builder $categoryQuery) => $categoryQuery->whereRaw('lower(name) like ?', [$like]))
                    ->orWhereHas('resourceTags', fn (Builder $tagQuery) => $tagQuery->whereRaw('lower(name) like ?', [$like]))
                    ->orWhereHas('resourceKind', fn (Builder $kindQuery) => $kindQuery->whereRaw('lower(name) like ?', [$like]));
            });
        }

        return $query;
    }

    /**
     * Available filter options computed from every active resource.
     *
     * @return array{
     *     kinds: list<array{value: string, label: string, count: int}>,
     *     categories: list<string>,
     *     tags: list<string>
     * }
     */
    public static function catalogFilterOptions(): array
    {
        $kindCounts = static::query()
            ->active()
            ->whereNotNull('kind_id')
            ->selectRaw('kind_id, count(*) as aggregate')
            ->groupBy('kind_id')
            ->pluck('aggregate', 'kind_id');

        $kinds = ResourceKind::query()
            ->whereIn('id', $kindCounts->keys()->all())
            ->orderBy('id')
            ->get()
            ->map(fn (ResourceKind $kind): array => [
                'value' => $kind->slug,
                'label' => $kind->name,
                'count' => (int) $kindCounts[$kind->id],
            ])
            ->values()
            ->all();

        $categories = ResourceCategory::query()
            ->whereHas('resources', fn (Builder $resourceQuery) => $resourceQuery->active())
            ->orderBy('name')
            ->pluck('name')
            ->values()
            ->all();

        $tags = ResourceTag::query()
            ->whereHas('resources', fn (Builder $resourceQuery) => $resourceQuery->active())
            ->orderBy('name')
            ->pluck('name')
            ->values()
            ->all();

        return [
            'kinds' => $kinds,
            'categories' => $categories,
            'tags' => $tags,
        ];
    }

    /**
     * Scope to only premium resources.
     */
    public function scopePremium(Builder $query): Builder
    {
        return $query->where('is_premium', true);
    }

    /**
     * Entitlements that have been granted for this resource.
     */
    public function entitlements(): HasMany
    {
        return $this->hasMany(Entitlement::class);
    }

    /**
     * The plans that include this resource.
     */
    public function plans(): BelongsToMany
    {
        return $this->belongsToMany(Plan::class);
    }

    /**
     * Human-readable file size (e.g. "4.2 MB", "512 B").
     *
     * Uses number_format with a fixed number of decimals so the
     * output is stable for the tests and the UI (round() drops
     * trailing zeros, which produced "2 KB" instead of "2.0 KB"
     * for 2048 bytes).
     */
    public function formattedFileSize(): ?string
    {
        if ($this->file_size_bytes === null) {
            return null;
        }

        $units = ['B', 'KB', 'MB', 'GB'];
        $bytes = (float) $this->file_size_bytes;
        $i = 0;

        while ($bytes >= 1024 && $i < count($units) - 1) {
            $bytes /= 1024;
            $i++;
        }

        $decimals = $i === 0 ? 0 : 1;

        return number_format($bytes, $decimals).' '.$units[$i];
    }
}
