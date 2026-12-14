<?php

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Landlord;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\Tenant;

beforeEach(function () {
    $this->admin = Landlord::factory()->createQuietly();
});

test('sales dashboard renders KPIs and Spanish order status', function () {
    $plan = Plan::factory()->create(['name' => 'Plan Ventas']);
    $tenant = Tenant::factory()->createQuietly(['name' => 'Ventas Corp']);
    $order = Order::factory()->create([
        'tenant_id' => $tenant->id,
        'plan_id' => $plan->id,
        'status' => OrderStatus::Paid,
        'total_cents' => 5500,
    ]);
    Payment::factory()->create([
        'tenant_id' => $tenant->id,
        'order_id' => $order->id,
        'amount_cents' => 5500,
        'payment_method' => 'pago_movil',
        'status' => PaymentStatus::Verified,
        'created_at' => now(),
    ]);

    $this->actingAs($this->admin)
        ->visit(route('landlord.sales.index'))
        ->waitForText('Panel de ventas')
        ->assertSee('Ingresos totales')
        ->assertSee('Órdenes pagadas')
        ->waitForText('Ventas Corp')
        ->assertSeeIn('[data-testid="recent-orders-list"]', 'Ventas Corp')
        ->assertSeeIn('[data-testid="recent-orders-list"]', 'Plan Ventas')
        ->assertSeeIn('[data-testid="recent-orders-list"]', 'pagada')
        ->assertDontSee('paid')
        ->assertNoJavaScriptErrors();
});
