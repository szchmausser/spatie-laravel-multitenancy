<?php

use App\Models\Entitlement;
use App\Models\Landlord;
use App\Models\Resource;
use App\Models\Tenant;
use Carbon\Carbon;

/**
 * Browser tests for manual entitlement management on the landlord
 * tenant detail page.
 */
beforeEach(function () {
    $this->admin = Landlord::factory()->createQuietly();
});

test('tenant show page displays the manual access section', function () {
    $tenant = Tenant::factory()->createQuietly();

    $this->actingAs($this->admin)
        ->visit(route('landlord.tenants.show', $tenant))
        ->assertSee('Accesos manuales')
        ->assertVisible('[data-testid="entitlement-resource-select"]')
        ->assertVisible('[data-testid="grant-entitlement-btn"]')
        ->assertVisible('[data-testid="no-entitlements"]')
        ->assertNoJavaScriptErrors();
});

test('admin can grant manual access with an explicit date range', function () {
    $tenant = Tenant::factory()->createQuietly();
    $resource = Resource::factory()->createQuietly([
        'name' => 'Manual Pack',
        'slug' => 'manual-pack',
    ]);

    $startsAt = now()->subDay()->format('Y-m-d\TH:i');
    $expiresAt = now()->addDays(10)->format('Y-m-d\TH:i');

    $this->actingAs($this->admin)
        ->visit(route('landlord.tenants.show', $tenant))
        ->waitForText('Accesos manuales')
        ->select('[data-testid="entitlement-resource-select"]', (string) $resource->id)
        ->fill('[data-testid="entitlement-starts-at"]', $startsAt)
        ->fill('[data-testid="entitlement-expires-at"]', $expiresAt)
        ->click('[data-testid="grant-entitlement-btn"]')
        ->click('[data-testid="confirm-grant-entitlement-btn"]')
        ->waitForText('Acceso del')
        ->assertSeeIn('[data-testid="entitlements-list"]', 'Manual Pack')
        ->assertVisible('[data-testid^="entitlement-valid-"]')
        ->assertNoJavaScriptErrors();

    $entitlement = Entitlement::query()
        ->where('tenant_id', $tenant->id)
        ->where('resource_id', $resource->id)
        ->first();

    expect($entitlement)->not->toBeNull();
    expect($entitlement->granted_via->value)->toBe('admin');
    expect($entitlement->starts_at->toDateTimeString())
        ->toBe(Carbon::parse($startsAt)->toDateTimeString());
    expect($entitlement->expires_at->toDateTimeString())
        ->toBe(Carbon::parse($expiresAt)->toDateTimeString());
});

test('admin can revoke a manual entitlement from the tenant page', function () {
    $tenant = Tenant::factory()->createQuietly();
    $resource = Resource::factory()->createQuietly([
        'name' => 'Revocable Pack',
        'slug' => 'revocable-pack',
    ]);

    $entitlement = Entitlement::factory()->viaAdmin()->createQuietly([
        'tenant_id' => $tenant->id,
        'resource_id' => $resource->id,
    ]);

    $this->actingAs($this->admin)
        ->visit(route('landlord.tenants.show', $tenant))
        ->waitForText('Revocable Pack')
        ->click("[data-testid=\"revoke-entitlement-trigger-{$entitlement->id}\"]")
        ->click("[data-testid=\"confirm-revoke-entitlement-btn-{$entitlement->id}\"]")
        ->waitForText('Este inquilino no tiene accesos explícitos.')
        ->assertNoJavaScriptErrors();

    expect(Entitlement::query()->whereKey($entitlement->id)->exists())->toBeFalse();
});
