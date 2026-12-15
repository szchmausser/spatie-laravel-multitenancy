<?php

namespace App\Http\Controllers\Landlord;

use App\Http\Controllers\Controller;
use App\Models\Entitlement;
use App\Models\Order;
use App\Models\Plan;
use App\Models\Resource;
use App\Models\Tenant;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;

/**
 * Tenant management controller for the admin panel.
 *
 * Provides CRUD operations for tenants. The store() method uses the Tenant
 * model's Eloquent lifecycle callback (creating) to automatically provision
 * the tenant database and run migrations. If provisioning fails, the
 * controller handles rollback by dropping the created database.
 *
 * This controller is protected by EnsureUserIsAdmin middleware and never
 * enters tenant context.
 */
class TenantController extends Controller
{
    /**
     * List all tenants.
     */
    public function index()
    {
        $tenants = Tenant::query()
            ->with('subscription.plan')
            ->orderBy('id')
            ->get();

        return Inertia::render('landlord/tenants/index', [
            'tenants' => $tenants,
        ]);
    }

    /**
     * Show the create tenant form.
     */
    public function create()
    {
        return Inertia::render('landlord/tenants/create');
    }

    /**
     * Create a new tenant.
     *
     * The Tenant model's `creating` lifecycle callback handles:
     * 1. Creating the physical database
     * 2. Configuring the tenant connection
     * 3. Running migrations
     *
     * If any step fails, the orphaned database is dropped (unless a
     * tenant row owns that name) and the admin sees a form error.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'domain' => ['required', 'string', 'max:255', 'unique:tenants,domain'],
            'database' => ['required', 'string', 'max:63', 'regex:/^[a-zA-Z_][a-zA-Z0-9_-]*$/', 'unique:tenants,database'],
            'owner_name' => ['required', 'string', 'max:255'],
            'owner_email' => ['required', 'email', 'max:255'],
        ]);

        $tenant = new Tenant([
            'name' => $validated['name'],
            'domain' => $validated['domain'],
            'database' => $validated['database'],
        ]);
        $tenant->ownerData = [
            'name' => $validated['owner_name'],
            'email' => $validated['owner_email'],
        ];

        try {
            $tenant->save();
        } catch (\Exception $e) {
            $this->rollbackFailedProvisioning($tenant, $validated['database']);

            Log::error(
                'Tenant provisioning failed for '.$validated['domain'].': '.$e->getMessage()
            );

            return redirect()->back()
                ->withErrors(['database' => 'The tenant could not be provisioned. Please check the data and try again.'])
                ->withInput();
        }

        // The welcome email is best-effort: a mail failure must not
        // roll back a successfully provisioned tenant. Never log the
        // signed URL — it is a credential.
        $welcomeQueued = false;
        try {
            $welcomeQueued = $tenant->sendWelcomeEmail($request->getScheme()) !== null;
        } catch (\Exception $e) {
            Log::warning(
                'Welcome email could not be queued for tenant '.$tenant->domain.': '.$e->getMessage()
            );
        }

        return redirect()
            ->route('landlord.tenants.index')
            ->with(
                $welcomeQueued ? 'success' : 'warning',
                $welcomeQueued
                    ? 'Tenant created. A welcome email was queued for '.$validated['owner_email'].'.'
                    : 'Tenant created, but the welcome email could not be queued. Check the mail configuration and resend the invitation.',
            );
    }

    /**
     * Show tenant details.
     */
    public function show(Tenant $tenant)
    {
        $tenant->load('subscription.plan');

        $orders = Order::with(['plan', 'resource'])
            ->where('tenant_id', $tenant->id)
            ->orderByDesc('created_at')
            ->limit(20)
            ->get()
            ->map(fn (Order $order) => [
                'id' => $order->id,
                'total_cents' => $order->total_cents,
                'status' => $order->status->value,
                'created_at' => $order->created_at->toIso8601String(),
                'buyable' => $order->buyable ? ['name' => $order->buyable->name] : null,
                'buyable_type' => $order->buyable_type,
            ]);

        $entitlements = Entitlement::query()
            ->with('resource:id,name,slug')
            ->where('tenant_id', $tenant->id)
            ->orderByDesc('granted_at')
            ->get()
            ->map(fn (Entitlement $entitlement) => [
                'id' => $entitlement->id,
                'resource_id' => $entitlement->resource_id,
                'resource_name' => $entitlement->resource?->name,
                'resource_slug' => $entitlement->resource?->slug,
                'granted_via' => $entitlement->granted_via->value,
                'granted_at' => $entitlement->granted_at?->toIso8601String(),
                'starts_at' => $entitlement->starts_at?->toIso8601String(),
                'expires_at' => $entitlement->expires_at?->toIso8601String(),
                'is_valid' => $entitlement->isValid(),
            ]);

        $availableResources = Resource::query()
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'is_active']);

        return Inertia::render('landlord/tenants/show', [
            'tenant' => $tenant,
            'subscription' => $tenant->subscription,
            'availablePlans' => Plan::query()->where('is_active', true)->orderBy('price_cents')->get(),
            'availableResources' => $availableResources,
            'entitlements' => $entitlements,
            'orders' => $orders,
        ]);
    }

    /**
     * Show the edit tenant form.
     */
    public function edit(Tenant $tenant)
    {
        return Inertia::render('landlord/tenants/edit', [
            'tenant' => $tenant,
        ]);
    }

    /**
     * Update an existing tenant.
     *
     * All fields are editable since this is an admin-only operation.
     * The provisioning (DB creation, migrations) is NOT re-run:
     * the tenant database already exists and is left untouched.
     */
    public function update(Request $request, Tenant $tenant)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'domain' => ['required', 'string', 'max:255', 'unique:tenants,domain,'.$tenant->id],
            'database' => ['required', 'string', 'max:255', 'unique:tenants,database,'.$tenant->id],
        ]);

        $tenant->update($validated);

        return redirect()->route('landlord.tenants.index');
    }

    /**
     * Delete a tenant and its database.
     *
     * Drops the physical PostgreSQL database first, then removes
     * the tenant record from the landlord database.
     */
    public function destroy(Tenant $tenant)
    {
        $this->dropDatabase($tenant->database);

        $tenant->delete();

        return redirect()->route('landlord.tenants.index');
    }

    /**
     * Roll back a failed alta: delete the tenant row when this request
     * already inserted it (failure in the `created` callbacks), then
     * drop its database unless another tenant owns that name.
     */
    protected function rollbackFailedProvisioning(Tenant $tenant, string $database): void
    {
        if ($tenant->exists) {
            try {
                $tenant->delete();
            } catch (\Exception $e) {
                // Never let compensation mask the original failure:
                // the row still owns the database name, so the guarded
                // drop below will (correctly) refuse to drop it.
                Log::warning('Could not delete tenant row during rollback for '.$database.': '.$e->getMessage());
            }
        }

        $this->dropDatabaseIfUnowned($database);
    }

    /**
     * Drop a database orphaned by a failed alta, unless a tenant row
     * owns that name — the compensation of a losing concurrent request
     * must never drop the winner's database. When ownership cannot be
     * verified, do not drop (fail safe).
     */
    protected function dropDatabaseIfUnowned(string $database): void
    {
        try {
            $owned = Tenant::where('database', $database)->exists();
        } catch (\Exception) {
            $owned = true;
        }

        if (! $owned) {
            try {
                $this->dropDatabase($database);
            } catch (\Exception $e) {
                Log::warning('Could not drop orphaned tenant database '.$database.': '.$e->getMessage());
            }
        }
    }

    /**
     * Drop a tenant's physical PostgreSQL database.
     *
     * Extracted to a protected method so tests can mock it and avoid
     * running DDL (DROP DATABASE cannot execute inside a transaction).
     */
    protected function dropDatabase(string $database): void
    {
        DB::statement('DROP DATABASE IF EXISTS "'.$database.'"');
    }
}
