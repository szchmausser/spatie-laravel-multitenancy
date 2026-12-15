<?php

namespace App\Models;

use App\Enums\EntitlementGrantVia;
use Database\Factories\EntitlementFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Spatie\Multitenancy\Models\Concerns\UsesLandlordConnection;

/**
 * Records that a specific tenant is allowed to download a specific
 * resource.
 *
 * Entitlements are tenant-level: one row per (tenant, resource)
 * grants access to ALL users of that tenant. Any authenticated user
 * of the tenant can download a resource the tenant owns.
 *
 * The tenant_id is enforced and cascades on tenant deletion, so
 * wiping a tenant also wipes their entitlements.
 *
 * See EntitlementGrantVia for the meaning of the granted_via value.
 */
class Entitlement extends Model
{
    /** @use HasFactory<EntitlementFactory> */
    use HasFactory;

    use UsesLandlordConnection;

    protected $fillable = [
        'tenant_id',
        'resource_id',
        'granted_via',
        'granted_at',
        'starts_at',
        'expires_at',
    ];

    protected function casts(): array
    {
        return [
            'granted_via' => EntitlementGrantVia::class,
            'granted_at' => 'datetime',
            'starts_at' => 'datetime',
            'expires_at' => 'datetime',
        ];
    }

    /**
     * The resource this entitlement unlocks.
     */
    public function resource(): BelongsTo
    {
        return $this->belongsTo(Resource::class);
    }

    /**
     * The tenant that owns this entitlement.
     */
    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }

    /**
     * Check whether this entitlement is valid at the given moment in
     * time: `starts_at` must be null or in the past, and `expires_at`
     * must be null or in the future.
     */
    public function isValid(?\DateTimeInterface $at = null): bool
    {
        $at = $at ?? now();

        if ($this->starts_at !== null && $this->starts_at->greaterThan($at)) {
            return false;
        }

        if ($this->expires_at !== null && ! $this->expires_at->greaterThan($at)) {
            return false;
        }

        return true;
    }

    /**
     * Scope to entitlements whose validity window contains the given
     * moment (defaults to now).
     */
    public function scopeValid(Builder $query, ?\DateTimeInterface $at = null): Builder
    {
        $at = $at ?? now();

        return $query
            ->where(function (Builder $q) use ($at): void {
                $q->whereNull('starts_at')->orWhere('starts_at', '<=', $at);
            })
            ->where(function (Builder $q) use ($at): void {
                $q->whereNull('expires_at')->orWhere('expires_at', '>', $at);
            });
    }
}
