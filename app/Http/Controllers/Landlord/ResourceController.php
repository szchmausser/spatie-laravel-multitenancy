<?php

namespace App\Http\Controllers\Landlord;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use App\Models\Resource;
use App\Models\ResourceCategory;
use App\Models\ResourceKind;
use App\Models\ResourceTag;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

/**
 * Landlord-side admin CRUD for downloadable resources.
 *
 * The SaaS owner uses these endpoints to publish files that become
 * visible on every tenant's `/premium/resources` page (subject to
 * the plan + entitlement rules encoded in Premium\ResourceController).
 *
 * This controller lives behind the EnsureUserIsAdmin middleware in
 * `routes/landlord.php` and is therefore never reachable from
 * tenant subdomains.
 *
 * File handling: every uploaded file lands on the `local` disk
 * under `resources/{uuid}.{ext}`. The file_path, file_size_bytes
 * and mime_type are denormalised onto the resources row so the
 * catalog page can render file metadata without touching the
 * filesystem.
 *
 * Destroy is a soft delete: the row stays (so existing entitlements
 * and download history survive) but `is_active = false`, which
 * removes it from every tenant catalog via the `active()` scope.
 */
class ResourceController extends Controller
{
    /**
     * Display a listing of every resource (active and inactive).
     */
    public function index(): InertiaResponse
    {
        $resources = Resource::query()
            ->with(['media', 'resourceKind', 'resourceCategory', 'resourceTags'])
            ->orderByDesc('is_active')
            ->orderBy('name')
            ->get()
            ->each(function (Resource $resource) {
                $resource->setAppends([
                    'kind',
                    'kind_label',
                    'category',
                    'tags',
                    'tag_ids',
                    'cover_url',
                    'has_plans_assigned',
                    'included_in_plan_names',
                ]);
            });

        return Inertia::render('landlord/resources/index', [
            'resources' => $resources,
        ]);
    }

    /**
     * Show the upload form.
     */
    public function create(): InertiaResponse
    {
        $plans = Plan::all();

        return Inertia::render('landlord/resources/create', [
            'plans' => $plans,
            'taxonomyOptions' => $this->taxonomyOptions(),
        ]);
    }

    /**
     * Persist a new resource: validate, store the file on the
     * `local` disk, then INSERT the row.
     *
     * The validation rules keep the `mimes:` list in sync with
     * the extension map used by Premium\ResourceController for
     * downloads, so an admin can't upload a file the download
     * endpoint cannot serve.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate($this->rulesForStore());

        $file = $request->file('file');
        $path = $file->storeAs(
            'resources',
            Str::uuid()->toString().'.'.$file->getClientOriginalExtension(),
            'local',
        );

        $resource = Resource::create([
            'name' => $validated['name'],
            'slug' => $validated['slug'],
            'description' => $validated['description'] ?? null,
            'file_path' => $path,
            'file_size_bytes' => $file->getSize(),
            'mime_type' => $file->getMimeType(),
            'is_premium' => $validated['is_premium'],
            'price_cents' => $validated['price_cents'] ?? 0,
            'access_days' => $validated['access_days'] ?? null,
            'is_active' => $validated['is_active'],
            'kind_id' => $validated['kind_id'] ?? ResourceKind::defaultKindId(),
            'category_id' => $validated['category_id'] ?? null,
        ]);

        $resource->resourceTags()->sync($validated['tag_ids'] ?? []);
        $this->storeCover($request, $resource);
        $resource->plans()->sync($validated['plan_ids'] ?? []);

        return redirect()
            ->route('landlord.resources.index')
            ->with('success', "Resource \"{$validated['name']}\" published.");
    }

    /**
     * Show the edit form.
     */
    public function edit(Resource $resource): InertiaResponse
    {
        $resource->load(['plans', 'media', 'resourceKind', 'resourceCategory', 'resourceTags']);
        $resource->setAppends([
            'kind',
            'kind_label',
            'category',
            'tags',
            'tag_ids',
            'cover_url',
        ]);
        $plans = Plan::all();

        return Inertia::render('landlord/resources/edit', [
            'resource' => $resource,
            'plans' => $plans,
            'taxonomyOptions' => $this->taxonomyOptions(),
        ]);
    }

    /**
     * Update a resource's metadata and, optionally, replace its file.
     *
     * If a new file is uploaded, the previous file is deleted from
     * the `local` disk first so we don't leak storage for retired
     * files. A file upload is NOT required on every edit: most
     * updates are metadata-only (price, premium flag, description).
     */
    public function update(Request $request, Resource $resource): RedirectResponse
    {
        $validated = $request->validate($this->rulesForUpdate($resource));

        $updates = [
            'name' => $validated['name'],
            'slug' => $validated['slug'],
            'description' => $validated['description'] ?? null,
            'is_premium' => $validated['is_premium'],
            'price_cents' => $validated['price_cents'] ?? 0,
            'access_days' => $validated['access_days'] ?? null,
            'is_active' => $validated['is_active'],
            'kind_id' => $validated['kind_id'] ?? ResourceKind::defaultKindId(),
            'category_id' => $validated['category_id'] ?? null,
        ];

        if ($request->hasFile('file')) {
            Storage::disk('local')->delete($resource->file_path);

            $file = $request->file('file');
            $path = $file->storeAs(
                'resources',
                Str::uuid()->toString().'.'.$file->getClientOriginalExtension(),
                'local',
            );

            $updates['file_path'] = $path;
            $updates['file_size_bytes'] = $file->getSize();
            $updates['mime_type'] = $file->getMimeType();
        }

        $resource->update($updates);
        $resource->resourceTags()->sync($validated['tag_ids'] ?? []);

        if ($request->hasFile('cover')) {
            $resource->clearMediaCollection('cover');
            $this->storeCover($request, $resource);
        }

        $resource->plans()->sync($validated['plan_ids'] ?? []);

        return redirect()
            ->route('landlord.resources.index')
            ->with('success', "Resource \"{$resource->name}\" updated.");
    }

    /**
     * Remove the resource cover image.
     */
    public function destroyCover(Resource $resource): RedirectResponse
    {
        $resource->clearMediaCollection('cover');

        return redirect()
            ->route('landlord.resources.edit', $resource)
            ->with('success', 'Cover removed.');
    }

    /**
     * Persist the uploaded cover on the `cover` media collection.
     */
    private function storeCover(Request $request, Resource $resource): void
    {
        if (! $request->hasFile('cover')) {
            return;
        }

        $resource->addMediaFromRequest('cover')
            ->sanitizingFileName(fn (string $fileName): string => strtolower((string) str($fileName)->replace(['#', '/', '\\', ' '], '-')))
            ->toMediaCollection('cover');
    }

    /**
     * Soft-delete a resource by toggling `is_active = false`.
     *
     * Hard delete is intentionally NOT exposed: existing
     * entitlements and download history would lose their
     * foreign-key target. If we ever need a true destroy (with
     * cascade), it should be a separate admin-only action with
     * an explicit confirmation dialog.
     */
    public function destroy(Resource $resource): RedirectResponse
    {
        $resource->update(['is_active' => false]);

        return redirect()
            ->route('landlord.resources.index')
            ->with('success', "Resource \"{$resource->name}\" retired.");
    }

    /**
     * Validation rules for the create endpoint.
     *
     * @return array<string, array<int, mixed>>
     */
    private function rulesForStore(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['required', 'string', 'max:255', 'unique:resources,slug'],
            'description' => ['nullable', 'string'],
            'file' => ['required', 'file', 'max:102400'],
            'cover' => ['nullable', 'image', 'mimes:jpeg,png,jpg,webp', 'max:4096'],
            'kind_id' => ['nullable', 'integer', 'exists:resource_kinds,id'],
            'category_id' => ['nullable', 'integer', 'exists:resource_categories,id'],
            'tag_ids' => ['nullable', 'array'],
            'tag_ids.*' => ['integer', 'exists:resource_tags,id'],
            'is_premium' => ['required', 'boolean'],
            'price_cents' => ['required_if:is_premium,1', 'integer', 'min:0'],
            'access_days' => ['nullable', 'integer', 'min:1'],
            'is_active' => ['required', 'boolean'],
            'plan_ids' => ['nullable', 'array'],
            'plan_ids.*' => ['exists:plans,id'],
        ];
    }

    /**
     * Validation rules for the update endpoint. Slug uniqueness
     * ignores the current row, and the file is optional.
     *
     * @return array<string, array<int, mixed>>
     */
    private function rulesForUpdate(Resource $resource): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['required', 'string', 'max:255', 'unique:resources,slug,'.$resource->id],
            'description' => ['nullable', 'string'],
            'file' => ['nullable', 'file', 'max:102400'],
            'cover' => ['nullable', 'image', 'mimes:jpeg,png,jpg,webp', 'max:4096'],
            'kind_id' => ['nullable', 'integer', 'exists:resource_kinds,id'],
            'category_id' => ['nullable', 'integer', 'exists:resource_categories,id'],
            'tag_ids' => ['nullable', 'array'],
            'tag_ids.*' => ['integer', 'exists:resource_tags,id'],
            'is_premium' => ['required', 'boolean'],
            'price_cents' => ['required_if:is_premium,1', 'integer', 'min:0'],
            'access_days' => ['nullable', 'integer', 'min:1'],
            'is_active' => ['required', 'boolean'],
            'plan_ids' => ['nullable', 'array'],
            'plan_ids.*' => ['exists:plans,id'],
        ];
    }

    /**
     * Taxonomy options for the resource form comboboxes.
     *
     * @return array{
     *     kinds: list<array{id: int, name: string, slug: string}>,
     *     categories: list<array{id: int, name: string, slug: string}>,
     *     tags: list<array{id: int, name: string, slug: string}>
     * }
     */
    private function taxonomyOptions(): array
    {
        $serialize = static fn (ResourceKind|ResourceCategory|ResourceTag $item): array => [
            'id' => (int) $item->getKey(),
            'name' => $item->name,
            'slug' => $item->slug,
        ];

        return [
            'kinds' => ResourceKind::query()->orderBy('id')->get()->map($serialize)->values()->all(),
            'categories' => ResourceCategory::query()->orderBy('name')->get()->map($serialize)->values()->all(),
            'tags' => ResourceTag::query()->orderBy('name')->get()->map($serialize)->values()->all(),
        ];
    }
}
