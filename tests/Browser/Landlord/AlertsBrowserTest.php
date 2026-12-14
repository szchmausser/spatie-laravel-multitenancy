<?php

use App\Models\Landlord;
use Illuminate\Support\Str;

beforeEach(function () {
    $this->admin = Landlord::factory()->createQuietly();
});

function createSystemAlertForBrowserTest(Landlord $admin, array $data): string
{
    return $admin->notifications()->create([
        'id' => Str::uuid(),
        'type' => 'App\Notifications\SystemAlert',
        'notifiable_type' => Landlord::class,
        'notifiable_id' => $admin->id,
        'data' => array_merge([
            'category' => 'system',
            'type' => 'test_alert',
        ], $data),
    ])->id;
}

test('bulk selection is cleared when filters change and does not resurface', function () {
    $criticalId = createSystemAlertForBrowserTest($this->admin, [
        'title' => 'Alerta crítica',
        'message' => 'Detalle crítico',
        'severity' => 'critical',
    ]);
    createSystemAlertForBrowserTest($this->admin, [
        'title' => 'Alerta informativa',
        'message' => 'Detalle informativo',
        'severity' => 'info',
    ]);

    $page = $this->actingAs($this->admin)
        ->visit(route('landlord.alerts.index'))
        ->waitForText('Alerta crítica')
        ->click("[data-testid=\"alert-select-{$criticalId}\"]")
        ->waitForText('Marcar leídas (1)')
        ->assertSee('Marcar leídas (1)')
        ->click('#filter-severity')
        ->click('[role="option"]:has-text("Información")')
        ->click('button:has-text("Filtrar")')
        ->waitForText('Alerta informativa')
        ->assertDontSee('Alerta crítica')
        ->assertDontSee('Marcar leídas (1)');

    $page->click('[data-testid="clear-filters-btn"]')
        ->waitForText('Alerta crítica')
        ->assertDontSee('Marcar leídas (1)')
        ->assertNoJavaScriptErrors();
});
