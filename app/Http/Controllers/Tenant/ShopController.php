<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\Entitlement;
use App\Models\Plan;
use App\Models\Resource;
use App\Models\Tenant;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class ShopController extends Controller
{
    public function index(Request $request): InertiaResponse
    {
        $tenant = Tenant::current();
        $subscription = $tenant?->subscription;
        $currentPlan = $subscription?->plan;
        $activeSubscription = $subscription?->isCurrentlyValid() ? $subscription : null;

        $plans = Plan::query()
            ->active()
            ->orderBy('price_cents')
            ->get();

        $filters = $this->catalogFilters($request);

        $resources = Resource::query()
            ->active()
            ->with(['media', 'resourceKind', 'resourceCategory', 'resourceTags'])
            ->withCatalogFilters($filters)
            ->get()
            ->map(function (Resource $r) use ($tenant, $activeSubscription) {
                $validEntitlement = $tenant
                    ? Entitlement::query()
                        ->where('tenant_id', $tenant->id)
                        ->where('resource_id', $r->id)
                        ->valid()
                        ->first()
                    : null;
                $hasEntitlement = $validEntitlement !== null;

                $isIncludedInPlan = $activeSubscription !== null
                    && $activeSubscription->plan !== null
                    && $activeSubscription->plan->resources()
                        ->where('resource_id', $r->id)
                        ->exists();

                $hasPlansAssigned = $r->plans()->exists();

                $accessStartsAt = $validEntitlement?->starts_at;
                $accessExpiresAt = $validEntitlement?->expires_at;

                if ($validEntitlement === null && $isIncludedInPlan) {
                    $accessStartsAt = $activeSubscription->created_at;
                    $accessExpiresAt = $activeSubscription->ends_at;
                }

                $canDownload = $hasEntitlement || $isIncludedInPlan
                    || (! $r->is_premium && ! $hasPlansAssigned);

                $accessExpiredAt = null;

                if (! $canDownload && $tenant) {
                    $accessExpiredAt = Entitlement::query()
                        ->where('tenant_id', $tenant->id)
                        ->where('resource_id', $r->id)
                        ->whereNotNull('expires_at')
                        ->where('expires_at', '<=', now())
                        ->orderByDesc('expires_at')
                        ->first()?->expires_at;
                }

                return [
                    'id' => $r->id,
                    'name' => $r->name,
                    'slug' => $r->slug,
                    'description' => $r->description,
                    'is_premium' => $r->is_premium,
                    'has_plans_assigned' => $hasPlansAssigned,
                    'price_cents' => $r->price_cents,
                    'access_days' => $r->access_days,
                    'file_size_bytes' => $r->file_size_bytes,
                    'formatted_file_size' => $r->formattedFileSize(),
                    'mime_type' => $r->mime_type,
                    'has_entitlement' => $hasEntitlement,
                    'is_included_in_plan' => $isIncludedInPlan,
                    'access_starts_at' => $accessStartsAt?->toIso8601String(),
                    'access_expires_at' => $accessExpiresAt?->toIso8601String(),
                    'access_expired_at' => $accessExpiredAt?->toIso8601String(),
                    'included_in_plan_names' => $r->plans()
                        ->pluck('plans.name')
                        ->values()
                        ->all(),
                    'can_download' => $canDownload,
                    'kind' => $r->kind,
                    'kind_label' => $r->kind_label,
                    'category' => $r->category,
                    'tags' => $r->tags,
                    'cover_url' => $r->cover_url,
                ];
            })
            ->all();

        return Inertia::render('shop/index', [
            'currentPlan' => $currentPlan,
            'plans' => $plans,
            'resources' => $resources,
            'filters' => $filters,
            'filterOptions' => Resource::catalogFilterOptions(),
        ]);
    }

    /**
     * Normalize catalog query filters from the request.
     *
     * @return array{kind: ?string, category: ?string, tag: ?string, search: ?string}
     */
    private function catalogFilters(Request $request): array
    {
        $extract = static function (string $key) use ($request): ?string {
            $value = $request->query($key);

            return is_string($value) && trim($value) !== '' ? trim($value) : null;
        };

        return [
            'kind' => $extract('kind'),
            'category' => $extract('category'),
            'tag' => $extract('tag'),
            'search' => $extract('search'),
        ];
    }
}
