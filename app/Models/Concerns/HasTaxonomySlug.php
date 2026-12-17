<?php

namespace App\Models\Concerns;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Str;

/**
 * Shared behavior for resource taxonomy models (kinds, categories, tags).
 */
trait HasTaxonomySlug
{
    public static function bootHasTaxonomySlug(): void
    {
        static::saving(function (Model $model): void {
            if (is_string($model->name)) {
                $model->name = trim($model->name);
            }

            if (! is_string($model->slug) || trim($model->slug) === '') {
                $model->slug = Str::slug((string) $model->name);
            } else {
                $model->slug = Str::slug($model->slug);
            }
        });
    }

    /**
     * Find a taxonomy row by slug or case-insensitive name.
     */
    public static function findByNameOrSlug(string $value): ?self
    {
        $value = trim($value);

        if ($value === '') {
            return null;
        }

        return static::query()
            ->where(function ($query) use ($value): void {
                $query
                    ->where('slug', Str::slug($value))
                    ->orWhereRaw('lower(name) = ?', [mb_strtolower($value)]);
            })
            ->first();
    }

    /**
     * Find an existing taxonomy row or create it from a display name.
     */
    public static function findOrCreateByName(string $value, ?string $fallbackSlug = null): self
    {
        $value = trim($value);
        $existing = static::findByNameOrSlug($value);

        if ($existing !== null) {
            return $existing;
        }

        $slug = Str::slug($value) ?: $fallbackSlug ?: Str::random(8);

        try {
            return static::create([
                'name' => $value,
                'slug' => $slug,
            ]);
        } catch (UniqueConstraintViolationException) {
            return static::findByNameOrSlug($value)
                ?? static::query()->where('slug', $slug)->firstOrFail();
        }
    }
}
