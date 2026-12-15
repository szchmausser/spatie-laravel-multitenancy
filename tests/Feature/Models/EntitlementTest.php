<?php

use App\Enums\EntitlementGrantVia;
use App\Models\Entitlement;
use App\Models\Resource;
use App\Models\Tenant;

/**
 * Entitlement model tests.
 *
 * Focus on the cast for `granted_via` and the validity window
 * helper. The wiring between entitlement, tenant, and resource is
 * exercised by the controller tests; this file pins the model
 * itself.
 */
test('granted_via is cast to the enum', function () {
    $resource = Resource::factory()->create();
    $tenant = Tenant::factory()->createQuietly();

    $entitlement = Entitlement::factory()->create([
        'granted_via' => 'purchase',
        'resource_id' => $resource->id,
        'tenant_id' => $tenant->id,
    ]);

    expect($entitlement->granted_via)->toBeInstanceOf(EntitlementGrantVia::class)
        ->and($entitlement->granted_via)->toBe(EntitlementGrantVia::Purchase);
});

test('grant_via factories map to the right enum cases', function () {
    $resource = Resource::factory()->create();
    $tenant = Tenant::factory()->createQuietly();

    $plan = Entitlement::factory()->viaPlan()->create([
        'resource_id' => $resource->id,
        'tenant_id' => $tenant->id,
    ]);
    // Different resource so the UNIQUE(tenant_id, resource_id)
    // constraint does not collide with the previous insert.
    $otherResource = Resource::factory()->create();
    $admin = Entitlement::factory()->viaAdmin()->create([
        'resource_id' => $otherResource->id,
        'tenant_id' => $tenant->id,
    ]);

    expect($plan->granted_via)->toBe(EntitlementGrantVia::Plan);
    expect($admin->granted_via)->toBe(EntitlementGrantVia::Admin);
});

test('isValid returns true when expires_at is null', function () {
    $resource = Resource::factory()->create();
    $tenant = Tenant::factory()->createQuietly();

    $entitlement = Entitlement::factory()->create([
        'expires_at' => null,
        'resource_id' => $resource->id,
        'tenant_id' => $tenant->id,
    ]);

    expect($entitlement->isValid())->toBeTrue();
});

test('isValid returns true when expires_at is in the future', function () {
    $resource = Resource::factory()->create();
    $tenant = Tenant::factory()->createQuietly();

    $entitlement = Entitlement::factory()->create([
        'expires_at' => now()->addDay(),
        'resource_id' => $resource->id,
        'tenant_id' => $tenant->id,
    ]);

    expect($entitlement->isValid())->toBeTrue();
});

test('isValid returns false when expires_at is in the past', function () {
    $resource = Resource::factory()->create();
    $tenant = Tenant::factory()->createQuietly();

    $entitlement = Entitlement::factory()->expired()->create([
        'resource_id' => $resource->id,
        'tenant_id' => $tenant->id,
    ]);

    expect($entitlement->isValid())->toBeFalse();
});

test('isValid accepts an explicit reference moment', function () {
    $resource = Resource::factory()->create();
    $tenant = Tenant::factory()->createQuietly();

    $entitlement = Entitlement::factory()->create([
        'expires_at' => '2026-06-01 00:00:00',
        'resource_id' => $resource->id,
        'tenant_id' => $tenant->id,
    ]);

    expect($entitlement->isValid(new DateTimeImmutable('2026-05-31 23:59:59')))->toBeTrue();
    expect($entitlement->isValid(new DateTimeImmutable('2026-06-01 00:00:01')))->toBeFalse();
});

test('isValid returns false when starts_at is in the future', function () {
    $resource = Resource::factory()->create();
    $tenant = Tenant::factory()->createQuietly();

    $entitlement = Entitlement::factory()->future()->create([
        'resource_id' => $resource->id,
        'tenant_id' => $tenant->id,
    ]);

    expect($entitlement->isValid())->toBeFalse();
});

test('isValid returns true when the validity window contains now', function () {
    $resource = Resource::factory()->create();
    $tenant = Tenant::factory()->createQuietly();

    $entitlement = Entitlement::factory()->forDays(30)->create([
        'resource_id' => $resource->id,
        'tenant_id' => $tenant->id,
    ]);

    expect($entitlement->isValid())->toBeTrue();
});

test('isValid accepts an explicit reference moment against starts_at', function () {
    $resource = Resource::factory()->create();
    $tenant = Tenant::factory()->createQuietly();

    $entitlement = Entitlement::factory()->create([
        'starts_at' => '2026-06-01 00:00:00',
        'expires_at' => '2026-06-30 00:00:00',
        'resource_id' => $resource->id,
        'tenant_id' => $tenant->id,
    ]);

    expect($entitlement->isValid(new DateTimeImmutable('2026-05-31 23:59:59')))->toBeFalse();
    expect($entitlement->isValid(new DateTimeImmutable('2026-06-01 00:00:00')))->toBeTrue();
    expect($entitlement->isValid(new DateTimeImmutable('2026-06-29 23:59:59')))->toBeTrue();
});

test('valid scope returns only entitlements whose window contains now', function () {
    $tenant = Tenant::factory()->createQuietly();
    $resources = Resource::factory()->count(4)->create();

    $permanent = Entitlement::factory()->create([
        'tenant_id' => $tenant->id,
        'resource_id' => $resources[0]->id,
    ]);
    $windowed = Entitlement::factory()->forDays(10)->create([
        'tenant_id' => $tenant->id,
        'resource_id' => $resources[1]->id,
    ]);
    $future = Entitlement::factory()->future()->create([
        'tenant_id' => $tenant->id,
        'resource_id' => $resources[2]->id,
    ]);
    $expired = Entitlement::factory()->expired()->create([
        'tenant_id' => $tenant->id,
        'resource_id' => $resources[3]->id,
    ]);

    $ids = Entitlement::query()
        ->where('tenant_id', $tenant->id)
        ->valid()
        ->pluck('id')
        ->all();

    expect($ids)->toContain($permanent->id, $windowed->id);
    expect($ids)->not->toContain($future->id, $expired->id);
});

test('valid scope accepts an explicit reference moment', function () {
    $resource = Resource::factory()->create();
    $tenant = Tenant::factory()->createQuietly();

    $entitlement = Entitlement::factory()->create([
        'starts_at' => '2026-06-01 00:00:00',
        'expires_at' => '2026-06-30 00:00:00',
        'tenant_id' => $tenant->id,
        'resource_id' => $resource->id,
    ]);

    $query = fn (string $moment) => Entitlement::query()
        ->whereKey($entitlement->id)
        ->valid(new DateTimeImmutable($moment))
        ->exists();

    expect($query('2026-05-31 23:59:59'))->toBeFalse();
    expect($query('2026-06-15 00:00:00'))->toBeTrue();
    expect($query('2026-07-01 00:00:00'))->toBeFalse();
});

test('entitlement belongs to a resource and a tenant', function () {
    $resource = Resource::factory()->create();
    $tenant = Tenant::factory()->createQuietly();

    $entitlement = Entitlement::factory()->create([
        'resource_id' => $resource->id,
        'tenant_id' => $tenant->id,
    ]);

    expect($entitlement->resource->is($resource))->toBeTrue();
    expect($entitlement->tenant->is($tenant))->toBeTrue();
});
