<?php

namespace App\Models;

use App\Models\Concerns\HasTaxonomySlug;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\Multitenancy\Models\Concerns\UsesLandlordConnection;

/**
 * Catalog category assigned to a resource (e.g. Finanzas, Marketing).
 */
class ResourceCategory extends Model
{
    use HasTaxonomySlug;
    use UsesLandlordConnection;

    protected $fillable = [
        'name',
        'slug',
    ];

    /**
     * Resources using this category.
     */
    public function resources(): HasMany
    {
        return $this->hasMany(Resource::class, 'category_id');
    }
}
