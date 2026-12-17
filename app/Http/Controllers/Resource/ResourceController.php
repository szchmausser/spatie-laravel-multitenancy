<?php

namespace App\Http\Controllers\Resource;

use App\Http\Controllers\Controller;
use App\Models\Entitlement;
use App\Models\Plan;
use App\Models\Resource;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Services\Payment\PaymentService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Tenant-side resource catalog and download endpoints.
 *
 * Access control is per-resource, NOT per-tenant, so the controller
 * gates inside each method rather than at the route:
 *
 *   - Free resources (is_premium = false) are visible to every
 *     authenticated tenant, including free tier.
 *   - Premium resources are reachable when the tenant's plan
 *     includes the resource in the `plan_resource` pivot, or when
 *     the user has an explicit (non-expired) Entitlement row.
 *
 * Phase 1.5F: the catalog and show page show EVERY active resource
 * to every authenticated tenant. The `can_download` flag in the
 * response payload drives the UI button (Download vs Buy). The
 * `request()` endpoint is open to every authenticated tenant; the
 * Buy dialog posts there and the controller creates a
 * purchase-flavoured entitlement. The download endpoint then 403s
 * for tenants without an entitlement or plan-included access,
 * but the slug is no longer secret — we want the user to
 * be able to see premium entries and buy them.
 *
 * The sidebar stays in sync with the catalog via the
 * `has_free_resources` flag on the shared `tenant` prop, see
 * HandleInertiaRequests. The Buy flow is a Phase 1.5F placeholder
 * for the Phase 2 payment gateway — the comment marker
 * "// Phase 2: replace this simulated purchase" sits in the
 * frontend `BuyResourceDialog` component.
 */
class ResourceController extends Controller
{
    public function __construct(
        private readonly PaymentService $paymentService,
    ) {}

    /**
     * Display the catalog of active resources.
     *
     * The page lists every active resource and decorates each
     * entry with the current user's access state (`can_download`)
     * so the React side can render the right button (Download,
     * Buy) without re-deriving the rules client-side.
     *
     * Phase 1.5F: free-tier tenants see the same catalog as paid
     * tenants. Premium entries show with `can_download = false`
     * (no entitlement, not in plan), which the UI renders as a
     * "Buy" button.
     */
    public function index(Request $request): InertiaResponse
    {
        $tenant = Tenant::current();
        $activeSubscription = $tenant?->activeSubscription();
        $filters = $this->catalogFilters($request);

        $resources = Resource::query()
            ->active()
            ->with(['media', 'resourceKind', 'resourceCategory', 'resourceTags'])
            ->withCatalogFilters($filters)
            ->orderBy('is_premium') // free first, premium last
            ->orderBy('name')
            ->get()
            ->map(fn (Resource $r): array => $this->serializeResource($r, $tenant, $activeSubscription))
            ->all();

        return Inertia::render('resources/index', [
            'resources' => $resources,
            'filters' => $filters,
            'filterOptions' => Resource::catalogFilterOptions(),
        ]);
    }

    /**
     * Display the detail page for a single resource.
     *
     * Phase 1.5F: every authenticated tenant can view the show
     * page for any active resource, including premium slugs. The
     * `can_download` flag on the response drives the action
     * button (Download vs Buy).
     */
    public function show(Request $request, string $slug): InertiaResponse
    {
        $tenant = Tenant::current();

        $resource = Resource::query()
            ->active()
            ->with(['media', 'resourceKind', 'resourceCategory', 'resourceTags'])
            ->where('slug', $slug)
            ->firstOrFail();

        return Inertia::render('resources/show', [
            'resource' => $this->serializeResource($resource, $tenant, $tenant?->activeSubscription()),
        ]);
    }

    /**
     * Simulated "buy" endpoint: creates a purchase entitlement
     * for the (tenant, user, resource) triple.
     *
     * Phase 1.5F: this endpoint is open to every authenticated
     * tenant. The Buy dialog posts here and the controller creates
     * a `granted_via = 'purchase'` entitlement on the fly. Phase 2
     * will replace this with a real payment + webhook confirmation
     * — the comment marker for the swap lives in the
     * `BuyResourceDialog` React component (frontend).
     *
     * `updateOrCreate` keeps double-clicks idempotent; the
     * UNIQUE(tenant_id, resource_id) constraint is the
     * second layer of defence. The flash message gives the UI
     * something to display after the dialog closes.
     */
    public function request(Request $request, string $slug): RedirectResponse
    {
        $resource = Resource::query()
            ->active()
            ->where('slug', $slug)
            ->firstOrFail();

        $tenant = Tenant::current();
        $user = $request->user();

        if (! $tenant || ! $user) {
            abort(403, 'Tenant and authenticated user are required.');
        }

        $result = $this->paymentService->createOrder(
            tenantId: $tenant->id,
            buyableType: 'resource',
            buyableId: $resource->id,
            totalCents: $resource->price_cents,
            paymentData: ['amount_cents' => $resource->price_cents],
        );

        return redirect()->route('billing.orders.show', $result['order']);
    }

    /**
     * Stream the resource's file as a download, gated by the
     * access rules in `userCanAccess()`. The 404 from `firstOrFail`
     * still protects against unknown slugs; a 403 (not a 404)
     * protects against known slugs the user cannot download.
     */
    public function download(Request $request, string $slug): StreamedResponse
    {
        $tenant = Tenant::current();

        $resource = Resource::query()
            ->active()
            ->where('slug', $slug)
            ->firstOrFail();

        if (! $this->userCanAccess($tenant, $resource)) {
            abort(403, 'You do not have access to this resource.');
        }

        if (! Storage::disk($this->disk())->exists($resource->file_path)) {
            abort(404, 'The file for this resource is missing.');
        }

        return Storage::disk($this->disk())->download(
            $resource->file_path,
            $resource->slug.'.'.$this->extensionFromMime($resource->mime_type),
        );
    }

    /**
     * Whether the given user can access the given resource.
     *
     * Rules (evaluated in order, short-circuit on first true):
     *  1. The resource is not premium — anyone authenticated can
     *     download it.
     *  2. The tenant's current plan includes this specific resource
     *     via the `plan_resource` pivot table.
     *  3. The tenant has an explicit (non-expired) entitlement row
     *     for the resource — the per-resource purchase grants
     *     access to ALL users of that tenant.
     *
     * Anything else (no tenant, expired entitlement) is denied.
     */
    private function userCanAccess(?Tenant $tenant, Resource $resource): bool
    {
        // If the resource is assigned to any plan, it's gated — treat as premium
        // regardless of the is_premium flag.
        if ($resource->is_premium || $resource->plans()->exists()) {
            if ($this->planIncludesResource($tenant?->activeSubscription()?->plan, $resource)) {
                return true;
            }

            return $this->validEntitlement($tenant, $resource) !== null;
        }

        // Truly free resource — no plan assignment, not marked premium.
        return true;
    }

    /**
     * The tenant's currently valid explicit entitlement for the
     * resource, if any. Entitlements are tenant-level — one row per
     * (tenant, resource) grants access to ALL users of that tenant.
     */
    private function validEntitlement(?Tenant $tenant, Resource $resource): ?Entitlement
    {
        if (! $tenant) {
            return null;
        }

        return Entitlement::query()
            ->where('tenant_id', $tenant->id)
            ->where('resource_id', $resource->id)
            ->valid()
            ->first();
    }

    /**
     * The tenant's most recent expired explicit entitlement for the
     * resource, if any. Used only to explain why access is no longer
     * available; it never grants access.
     */
    private function expiredEntitlement(?Tenant $tenant, Resource $resource): ?Entitlement
    {
        if (! $tenant) {
            return null;
        }

        return Entitlement::query()
            ->where('tenant_id', $tenant->id)
            ->where('resource_id', $resource->id)
            ->whereNotNull('expires_at')
            ->where('expires_at', '<=', now())
            ->orderByDesc('expires_at')
            ->first();
    }

    /**
     * Whether the given plan includes the resource. Access through a
     * plan is only valid while the subscription itself is valid.
     */
    private function planIncludesResource(?Plan $plan, Resource $resource): bool
    {
        return $plan !== null
            && $plan->resources()
                ->where('resource_id', $resource->id)
                ->exists();
    }

    /**
     * Serialize a Resource model for the Inertia response.
     *
     * Single source of truth for the resource array shape.
     * Used by both index() (via map) and show() (single item).
     */
    private function serializeResource(Resource $r, ?Tenant $tenant, ?Subscription $activeSubscription = null): array
    {
        $validEntitlement = $this->validEntitlement($tenant, $r);
        $isIncludedInPlan = $this->planIncludesResource($activeSubscription?->plan, $r);
        $hasPlansAssigned = $r->plans()->exists();

        $accessStartsAt = $validEntitlement?->starts_at;
        $accessExpiresAt = $validEntitlement?->expires_at;

        if ($validEntitlement === null && $isIncludedInPlan && $activeSubscription !== null) {
            $accessStartsAt = $activeSubscription->created_at;
            $accessExpiresAt = $activeSubscription->ends_at;
        }

        $canDownload = ! ($r->is_premium || $hasPlansAssigned)
            || $validEntitlement !== null
            || $isIncludedInPlan;

        $accessExpiredAt = $canDownload
            ? null
            : $this->expiredEntitlement($tenant, $r)?->expires_at;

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
            'can_download' => $canDownload,
            'has_explicit_entitlement' => $validEntitlement !== null,
            'is_included_in_plan' => $isIncludedInPlan,
            'access_starts_at' => $accessStartsAt?->toIso8601String(),
            'access_expires_at' => $accessExpiresAt?->toIso8601String(),
            'access_expired_at' => $accessExpiredAt?->toIso8601String(),
            'included_in_plan_names' => $r->plans()
                ->pluck('plans.name')
                ->values()
                ->all(),
            'kind' => $r->kind,
            'kind_label' => $r->kind_label,
            'category' => $r->category,
            'tags' => $r->tags,
            'cover_url' => $r->cover_url,
        ];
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

    /**
     * The storage disk where resource files live. Files are
     * stored on the landlord's default disk (private), since the
     * catalog is global and never per-tenant.
     */
    private function disk(): string
    {
        return 'local';
    }

    /**
     * Derive a file extension from a stored mime_type. Used so the
     * download response picks a sane filename when the slug does
     * not include an extension.
     */
    private function extensionFromMime(?string $mime): string
    {
        return match ($mime) {
            'application/pdf' => 'pdf',
            'application/zip' => 'zip',
            'application/x-tar', 'application/gzip' => 'tar.gz',
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/gif' => 'gif',
            'image/webp' => 'webp',
            'image/svg+xml' => 'svg',
            'audio/mpeg' => 'mp3',
            'audio/wav' => 'wav',
            'audio/ogg' => 'ogg',
            'video/mp4' => 'mp4',
            'video/webm' => 'webm',
            'text/plain' => 'txt',
            'text/csv' => 'csv',
            'application/json' => 'json',
            'application/octet-stream' => 'bin',
            default => 'bin',
        };
    }
}
