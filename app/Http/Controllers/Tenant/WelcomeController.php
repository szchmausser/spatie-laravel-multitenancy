<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Password;

class WelcomeController extends Controller
{
    /**
     * Hand a validated signed welcome link off to the standard
     * password-reset flow with a freshly minted broker token.
     *
     * The signed URL (7 days) is the onboarding credential; the broker
     * token then governs the actual reset with the usual expiry.
     * Route-model binding resolves the user on the current tenant
     * connection, so a link minted for another tenant cannot match.
     *
     * The {hash} segment binds the link to the password hash the
     * owner had when the email was sent (an unusable random secret):
     * once the owner sets a real password the hash changes and the
     * link dies with a 404, even inside its validity window.
     */
    public function accept(User $user, string $hash): RedirectResponse
    {
        abort_unless(
            hash_equals(sha1($user->getAuthPassword()), $hash),
            404,
        );

        $token = Password::broker()->createToken($user);

        return redirect()->route('password.reset', [
            'token' => $token,
            'email' => $user->email,
        ]);
    }
}
