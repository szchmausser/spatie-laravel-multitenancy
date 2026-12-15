<?php

use App\Enums\EntitlementGrantVia;
use App\Models\Entitlement;
use App\Models\Landlord;
use App\Models\Resource;
use App\Models\Tenant;
use Illuminate\Foundation\Http\Middleware\VerifyCsrfToken;

/**
 * Tests for the Landlord\EntitlementController.
 *
 * Covers manual grants with an explicit validity range, overwriting the
 * unique (tenant_id, resource_id) pair, validation, and revocation.
 */
beforeEach(function () {
    $this->withoutMiddleware(VerifyCsrfToken::class);
});

test('guest is redirected to login when granting an entitlement', function () {
    $tenant = Tenant::factory()->createQuietly();
    $resource = Resource::factory()->createQuietly();

    $this->post(route('landlord.entitlements.store', $tenant), [
        'resource_id' => $resource->id,
    ])->assertRedirect(route('login'));
});

test('admin can grant a manual entitlement with an explicit date range', function () {
    $admin = Landlord::factory()->createQuietly();
    $tenant = Tenant::factory()->createQuietly();
    $resource = Resource::factory()->createQuietly();

    $this->actingAs($admin)
        ->post(route('landlord.entitlements.store', $tenant), [
            'resource_id' => $resource->id,
            'starts_at' => '2026-12-20 10:00:00',
            'expires_at' => '2026-12-31 18:00:00',
        ])
        ->assertRedirect(route('landlord.tenants.show', $tenant))
        ->assertSessionHas('success');

    $entitlement = Entitlement::query()
        ->where('tenant_id', $tenant->id)
        ->where('resource_id', $resource->id)
        ->first();

    expect($entitlement)->not->toBeNull();
    expect($entitlement->granted_via)->toBe(EntitlementGrantVia::Admin);
    expect($entitlement->granted_at)->not->toBeNull();
    expect($entitlement->starts_at->toDateTimeString())->toBe('2026-12-20 10:00:00');
    expect($entitlement->expires_at->toDateTimeString())->toBe('2026-12-31 18:00:00');
});

test('admin can grant a permanent entitlement without a validity range', function () {
    $admin = Landlord::factory()->createQuietly();
    $tenant = Tenant::factory()->createQuietly();
    $resource = Resource::factory()->createQuietly();

    $this->actingAs($admin)
        ->post(route('landlord.entitlements.store', $tenant), [
            'resource_id' => $resource->id,
        ])
        ->assertRedirect(route('landlord.tenants.show', $tenant));

    $entitlement = Entitlement::query()
        ->where('tenant_id', $tenant->id)
        ->where('resource_id', $resource->id)
        ->first();

    expect($entitlement)->not->toBeNull();
    expect($entitlement->starts_at)->toBeNull();
    expect($entitlement->expires_at)->toBeNull();
    expect($entitlement->isValid())->toBeTrue();
});

test('granting again replaces the existing entitlement for the same resource', function () {
    $admin = Landlord::factory()->createQuietly();
    $tenant = Tenant::factory()->createQuietly();
    $resource = Resource::factory()->createQuietly();

    $existing = Entitlement::factory()->expired()->createQuietly([
        'tenant_id' => $tenant->id,
        'resource_id' => $resource->id,
        'granted_via' => EntitlementGrantVia::Purchase,
    ]);

    $this->actingAs($admin)
        ->post(route('landlord.entitlements.store', $tenant), [
            'resource_id' => $resource->id,
            'starts_at' => '2026-12-01 00:00:00',
            'expires_at' => '2026-12-31 23:59:59',
        ])
        ->assertRedirect(route('landlord.tenants.show', $tenant));

    $entitlements = Entitlement::query()
        ->where('tenant_id', $tenant->id)
        ->where('resource_id', $resource->id)
        ->get();

    expect($entitlements)->toHaveCount(1);
    expect($entitlements->first()->id)->toBe($existing->id);
    expect($entitlements->first()->granted_via)->toBe(EntitlementGrantVia::Admin);
    expect($entitlements->first()->starts_at->toDateTimeString())->toBe('2026-12-01 00:00:00');
    expect($entitlements->first()->expires_at->toDateTimeString())->toBe('2026-12-31 23:59:59');
});

test('grant validates resource_id and date ordering', function () {
    $admin = Landlord::factory()->createQuietly();
    $tenant = Tenant::factory()->createQuietly();
    $resource = Resource::factory()->createQuietly();

    $this->actingAs($admin)
        ->post(route('landlord.entitlements.store', $tenant), [
            'resource_id' => 999999,
            'starts_at' => '2026-12-31 00:00:00',
            'expires_at' => '2026-12-01 00:00:00',
        ])
        ->assertSessionHasErrors(['resource_id', 'expires_at']);

    $this->actingAs($admin)
        ->post(route('landlord.entitlements.store', $tenant), [
            'resource_id' => $resource->id,
            'starts_at' => '2026-12-31 00:00:00',
            'expires_at' => '2026-12-01 00:00:00',
        ])
        ->assertSessionHasErrors(['expires_at']);

    expect(Entitlement::query()->where('tenant_id', $tenant->id)->count())->toBe(0);
});

test('admin can revoke an entitlement', function () {
    $admin = Landlord::factory()->createQuietly();
    $tenant = Tenant::factory()->createQuietly();
    $resource = Resource::factory()->createQuietly();

    $entitlement = Entitlement::factory()->viaAdmin()->createQuietly([
        'tenant_id' => $tenant->id,
        'resource_id' => $resource->id,
    ]);

    $this->actingAs($admin)
        ->delete(route('landlord.entitlements.destroy', [$tenant, $entitlement]))
        ->assertRedirect(route('landlord.tenants.show', $tenant))
        ->assertSessionHas('success');

    expect(Entitlement::query()->whereKey($entitlement->id)->exists())->toBeFalse();
});

test('revoking an entitlement that belongs to another tenant returns 404', function () {
    $admin = Landlord::factory()->createQuietly();
    $tenant = Tenant::factory()->createQuietly();
    $otherTenant = Tenant::factory()->createQuietly();
    $resource = Resource::factory()->createQuietly();

    $entitlement = Entitlement::factory()->viaAdmin()->createQuietly([
        'tenant_id' => $otherTenant->id,
        'resource_id' => $resource->id,
    ]);

    $this->actingAs($admin)
        ->delete(route('landlord.entitlements.destroy', [$tenant, $entitlement]))
        ->assertNotFound();

    expect(Entitlement::query()->whereKey($entitlement->id)->exists())->toBeTrue();
});
