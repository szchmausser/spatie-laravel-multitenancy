<?php

namespace App\Http\Controllers\Landlord;

use App\Enums\EntitlementGrantVia;
use App\Http\Controllers\Controller;
use App\Models\Entitlement;
use App\Models\Tenant;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

/**
 * Landlord-side management of manual resource entitlements.
 *
 * Entitlements are tenant-level rows in the landlord database. A
 * manual grant lets an operator give a tenant explicit access to a
 * resource with an optional validity window (`starts_at` /
 * `expires_at`). The `(tenant_id, resource_id)` pair is unique, so
 * granting again for the same resource replaces the existing row.
 */
class EntitlementController extends Controller
{
    /**
     * Grant (or replace) a manual entitlement for the tenant and
     * resource with an explicit validity range.
     */
    public function store(Request $request, Tenant $tenant): RedirectResponse
    {
        $validated = $request->validate([
            'resource_id' => ['required', 'integer', 'exists:resources,id'],
            'starts_at' => ['nullable', 'date'],
            'expires_at' => array_values(array_filter([
                'nullable',
                'date',
                $request->filled('starts_at') ? 'after_or_equal:starts_at' : null,
            ])),
        ]);

        Entitlement::updateOrCreate(
            [
                'tenant_id' => $tenant->id,
                'resource_id' => $validated['resource_id'],
            ],
            [
                'granted_via' => EntitlementGrantVia::Admin,
                'granted_at' => now(),
                'starts_at' => isset($validated['starts_at']) ? Carbon::parse($validated['starts_at']) : null,
                'expires_at' => isset($validated['expires_at']) ? Carbon::parse($validated['expires_at']) : null,
            ],
        );

        return redirect()
            ->route('landlord.tenants.show', $tenant)
            ->with('success', "Manual access granted for tenant \"{$tenant->name}\".");
    }

    /**
     * Revoke an entitlement from the tenant.
     */
    public function destroy(Tenant $tenant, Entitlement $entitlement): RedirectResponse
    {
        if ((int) $entitlement->tenant_id !== (int) $tenant->id) {
            abort(404);
        }

        $entitlement->delete();

        return redirect()
            ->route('landlord.tenants.show', $tenant)
            ->with('success', "Access revoked for tenant \"{$tenant->name}\".");
    }
}
