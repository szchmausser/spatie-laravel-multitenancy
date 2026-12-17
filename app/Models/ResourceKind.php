<?php

namespace App\Models;

use App\Models\Concerns\HasTaxonomySlug;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\Multitenancy\Models\Concerns\UsesLandlordConnection;

/**
 * Catalog type assigned to a resource (e.g. Plantilla, E-book, Guía).
 */
class ResourceKind extends Model
{
    use HasTaxonomySlug;
    use UsesLandlordConnection;

    protected $fillable = [
        'name',
        'slug',
    ];

    /**
     * Resources using this kind.
     */
    public function resources(): HasMany
    {
        return $this->hasMany(Resource::class, 'kind_id');
    }

    /**
     * The fallback kind used when a resource has no explicit kind.
     */
    public static function defaultKind(): ?self
    {
        return static::query()->where('slug', 'otro')->first()
            ?? static::query()->orderBy('id')->first();
    }

    public static function defaultKindId(): ?int
    {
        return static::defaultKind()?->getKey();
    }
}
