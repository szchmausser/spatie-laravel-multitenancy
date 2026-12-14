<?php

use App\Models\Landlord;
use App\Models\Plan;
use App\Models\Tenant;

/**
 * Browser tests for tenant CRUD operations.
 *
 * These tests use Playwright via pest-browser to exercise the actual UI.
 * The Tenant model's `creating` callback provisions real PostgreSQL databases
 * via DDL (CREATE DATABASE), which cannot run inside a transaction. The
 * browser test HTTP server handles each request independently (no wrapping
 * transaction), so DDL operations execute unfettered.
 *
 * Keep the test database clean by running these tests against a disposable
 * CI database, or be prepared to drop leftover tenant databases after
 * running this test suite.
 */
beforeEach(function () {
    $this->admin = Landlord::factory()->createQuietly();

    // Ensure the 'free' plan exists for Tenant::created → ensureDefaultSubscription()
    Plan::factory()->create([
        'slug' => 'free',
        'name' => 'Free',
        'price_cents' => 0,
    ]);
});

test('index page shows tenant list', function () {
    $tenant = Tenant::factory()->createQuietly();

    $this->actingAs($this->admin)
        ->visit(route('landlord.tenants.index'))
        ->assertSee('Inquilinos')
        ->assertSee($tenant->name)
        ->assertNoJavaScriptErrors();
});

test('create page loads with form fields', function () {
    $this->actingAs($this->admin)
        ->visit(route('landlord.tenants.create'))
        ->assertSee('Crear inquilino')
        ->assertSee('Nombre')
        ->assertSee('Dominio')
        ->assertSee('Base de datos')
        ->assertNoJavaScriptErrors();
});

test('tenant creation flow', function () {
    $tenantName = 'Browser Test Tenant';
    $tenantDomain = 'browser-test.example.com';
    $tenantDatabase = 'browser_test_tenant';

    $this->actingAs($this->admin)
        ->visit(route('landlord.tenants.create'))
        ->type('@input-name', $tenantName)
        ->type('@input-domain', $tenantDomain)
        ->type('@input-database', $tenantDatabase)
        ->type('@input-owner-name', 'Browser Owner')
        ->type('@input-owner-email', 'browser-owner@example.com')
        ->click('@submit-tenant-btn')
        ->waitForText('welcome email was queued')
        ->waitForText($tenantName)
        ->assertNoJavaScriptErrors();
});

test('shows validation errors when required fields are empty', function () {
    $this->actingAs($this->admin)
        ->visit(route('landlord.tenants.create'))
        ->click('@submit-tenant-btn')
        ->waitForText('required')
        ->assertNoJavaScriptErrors();
});

test('detail page shows tenant information', function () {
    $tenant = Tenant::factory()->createQuietly();

    $this->actingAs($this->admin)
        ->visit(route('landlord.tenants.show', $tenant))
        ->assertSee($tenant->name)
        ->assertSee($tenant->domain)
        ->assertSee($tenant->database)
        ->assertNoJavaScriptErrors();
});

test('edit page loads with tenant data', function () {
    $tenant = Tenant::factory()->createQuietly();

    $this->actingAs($this->admin)
        ->visit(route('landlord.tenants.edit', $tenant))
        ->assertSee('Edit')
        ->assertValue('@edit-input-name', $tenant->name)
        ->assertNoJavaScriptErrors();
});

test('edit flow updates tenant name', function () {
    $tenant = Tenant::factory()->createQuietly();
    $updatedName = 'Updated Browser Name';

    $this->actingAs($this->admin)
        ->visit(route('landlord.tenants.edit', $tenant))
        ->type('@edit-input-name', $updatedName)
        ->click('@edit-tenant-submit-btn')
        ->waitForText($updatedName)
        ->assertNoJavaScriptErrors();
});

test('delete flow removes tenant from list', function () {
    $admin = Landlord::factory()->createQuietly();
    $tenant = Tenant::factory()->createQuietly();

    // No transaction wrapping in browser tests, and createQuietly() means
    // no physical database was provisioned, so DROP DATABASE IF EXISTS
    // on a non-existent database is harmless — no mock needed.

    $this->actingAs($admin)
        ->visit(route('landlord.tenants.show', $tenant))
        ->click('@delete-tenant-trigger')
        ->click('@confirm-delete-btn')
        ->assertDontSee($tenant->name)
        ->assertNoJavaScriptErrors();
});

test('unauthenticated access redirects to login', function () {
    $this->visit(route('landlord.tenants.index'))
        ->assertPathIs('/login')
        ->assertSee('Log in');
});
