<?php

namespace App\Models;

use App\Models\Concerns\HasTaxonomySlug;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Spatie\Multitenancy\Models\Concerns\UsesLandlordConnection;

/**
 * Catalog tag assigned to resources through `resource_resource_tag`.
 */
class ResourceTag extends Model
{
    use HasTaxonomySlug;
    use UsesLandlordConnection;

    protected $fillable = [
        'name',
        'slug',
    ];

    /**
     * Resources tagged with this tag.
     */
    public function resources(): BelongsToMany
    {
        return $this->belongsToMany(
            Resource::class,
            'resource_resource_tag',
            'resource_tag_id',
            'resource_id',
        );
    }
}
