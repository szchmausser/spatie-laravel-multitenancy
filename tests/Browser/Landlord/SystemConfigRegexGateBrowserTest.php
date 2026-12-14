<?php

use App\Models\Landlord;
use App\Models\SystemConfig;

beforeEach(function () {
    $this->admin = Landlord::factory()->createQuietly();
});

test('regex config edit requires confirmation before persisting', function () {
    $oldValue = '/Pago (?<amount>[0-9]+) Ref (?<reference>[0-9]+)/';
    $newValue = '/PagoMovil (?<amount>[0-9]+) Ref (?<reference>[0-9]+)/i';

    SystemConfig::create([
        'group' => 'regex',
        'key' => 'regex_test_gate',
        'value' => $oldValue,
        'type' => 'string',
        'description' => 'Patrón de prueba para el gate de confirmación.',
    ]);

    $page = $this->actingAs($this->admin)
        ->visit(route('landlord.admin.system-configs'))
        ->click('button[aria-label="Editar regex_test_gate"]')
        ->assertSee('Editar configuración')
        ->fill('[data-testid="input-value"]', $newValue)
        ->click('[data-testid="save-config-btn"]')
        ->waitForText('Advertencia: este cambio afecta')
        ->assertSee($oldValue)
        ->assertSee($newValue);

    // First save must NOT persist: the confirmation gate is showing.
    expect(SystemConfig::where('key', 'regex_test_gate')->first()?->value)
        ->toBe($oldValue);

    $page->click('[data-testid="confirm-save-config-btn"]')
        ->waitForText('Configuración actualizada')
        ->assertNoJavaScriptErrors();

    expect(SystemConfig::where('key', 'regex_test_gate')->first()?->value)
        ->toBe($newValue);
});
