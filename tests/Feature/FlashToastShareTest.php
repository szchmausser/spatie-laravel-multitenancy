<?php

use App\Http\Middleware\HandleInertiaRequests;
use App\Models\Landlord;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Http\Request;
use Illuminate\Session\ArraySessionHandler;
use Illuminate\Session\Store;
use Inertia\Testing\AssertableInertia;

test('landlord flash messages become toasts in error warning success order', function () {
    $admin = Landlord::factory()->create();
    $this->actingAs($admin);

    $this->withSession([
        'success' => 'saved ok',
        'warning' => 'careful now',
        'error' => 'something broke',
    ])
        ->get(route('landlord.admin-panel'))
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->where('flash.success', 'saved ok')
            ->where('flash.warning', 'careful now')
            ->where('flash.error', 'something broke')
            ->has('flash.toasts', 3)
            ->where('flash.toasts.0.type', 'error')
            ->where('flash.toasts.0.message', 'something broke')
            ->where('flash.toasts.1.type', 'warning')
            ->where('flash.toasts.1.message', 'careful now')
            ->where('flash.toasts.2.type', 'success')
            ->where('flash.toasts.2.message', 'saved ok')
            ->where('flash.toasts.0.id', fn ($id) => is_string($id) && $id !== '')
        );
});

test('landlord single flash message becomes a one item toast list', function () {
    $admin = Landlord::factory()->create();
    $this->actingAs($admin);

    $this->withSession(['success' => 'saved ok'])
        ->get(route('landlord.admin-panel'))
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->has('flash.toasts', 1)
            ->where('flash.toasts.0.type', 'success')
            ->where('flash.toasts.0.message', 'saved ok')
        );
});

test('landlord toast ids are present and differ across responses', function () {
    $admin = Landlord::factory()->create();

    $store = new Store('test-session', new ArraySessionHandler(120));
    $store->start();
    $store->put('success', 'saved ok');

    $request = Request::create('/');
    $request->setLaravelSession($store);
    $request->setUserResolver(fn () => $admin);

    $middleware = app(HandleInertiaRequests::class);
    $firstId = $middleware->share($request)['flash']['toasts'][0]['id'];
    $secondId = $middleware->share($request)['flash']['toasts'][0]['id'];

    expect($firstId)->toBeString()->not->toBeEmpty()
        ->and($secondId)->toBeString()->not->toBeEmpty()
        ->and($firstId)->not->toBe($secondId);
});

test('non landlord user receives no toasts but keeps flash messages', function () {
    $store = new Store('test-session', new ArraySessionHandler(120));
    $store->start();
    $store->put('success', 'saved ok');
    $store->put('error', 'something broke');

    $request = Request::create('/');
    $request->setLaravelSession($store);
    $request->setUserResolver(fn () => Mockery::mock(Authenticatable::class));

    $shared = app(HandleInertiaRequests::class)->share($request);

    expect($shared['flash']['toasts'])->toBe([])
        ->and($shared['flash']['success'])->toBe('saved ok')
        ->and($shared['flash']['error'])->toBe('something broke');
});
