<?php

use Inertia\Testing\AssertableInertia as Assert;

/**
 * Tests for the `flash` shared Inertia prop emitted by
 * HandleInertiaRequests.
 *
 * Several landlord pages (tenants index, devices, payment-configs)
 * render a warning banner from `flash.warning`, and controllers flash
 * it via `->with('warning', ...)` (e.g. Landlord\TenantController@store
 * when the welcome email cannot be queued). These tests pin that the
 * middleware actually shares the warning key — without it the banners
 * never render and the admin sees nothing.
 */
test('shared flash prop carries the warning message', function () {
    $response = $this->withSession(['warning' => 'Welcome email could not be queued.'])
        ->get(route('home'));

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->where('flash.warning', 'Welcome email could not be queued.')
    );
});
