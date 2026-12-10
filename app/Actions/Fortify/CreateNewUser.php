<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Concerns\ResolvesUserModel;
use App\Models\Auth\Role;
use App\Models\Landlord;
use Illuminate\Foundation\Auth\User as BaseUser;
use Illuminate\Support\Facades\Validator;
use Laravel\Fortify\Contracts\CreatesNewUsers;
use Spatie\Permission\Traits\HasRoles;

/**
 * Acción de Fortify para crear nuevos usuarios.
 * Ahora usa resolución dinámica de modelos y cumple exactamente
 * con el tipo de retorno esperado por el contrato de Fortify.
 */
class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules, ProfileValidationRules, ResolvesUserModel; // ← AGREGADO: ResolvesUserModel

    /**
     * Valida y crea un nuevo usuario registrado.
     *
     * @param  array<string, string>  $input  Datos de entrada del formulario de registro
     * @return User Instancia del usuario creado (Landlord o User según tenancy)
     */
    public function create(array $input): BaseUser
    {
        // La validación ahora usa ProfileValidationRules corregido (Fase 2)
        Validator::make($input, [
            ...$this->profileRules(),
            'password' => $this->passwordRules(),
        ])->validate();

        // ← RESOLUCIÓN DINÁMICA: Obtiene el modelo correcto según tenancy
        $userModel = $this->resolveUserModel();

        // Block landlord registration — landlord users are created
        // via seeder or the future admin panel, never through the
        // public registration form. This prevents anyone from
        // self-promoting to platform admin.
        if ($userModel === Landlord::class) {
            abort(403, 'Landlord registration is not allowed.');
        }

        // ← CREACIÓN DINÁMICA: Usa el modelo resuelto para crear el usuario
        $user = $userModel::create([
            'name' => $input['name'],
            'email' => $input['email'],
            'password' => $input['password'],
        ]);

        // Assign the owner role to the first user of each tenant
        // (archived 1.5G.0 decision: first user is the owner).
        // The full permission catalog (owner / tenant-admin / member
        // roles) is seeded by Tenant::seedPermissions() when the
        // tenant is created.
        $this->assignRoleToFirstUserIfTenant($user);

        return $user;
    }

    /**
     * Assign the owner role to the first user of a tenant.
     *
     * Only runs when the user model uses the HasRoles trait (i.e.,
     * tenant context — not landlord). Checks the user count on the
     * tenant connection: if this is the first user, they receive
     * the tenant-admin role automatically.
     *
     * The tenant-admin role and change-plan permission must already
     * exist in the tenant database (seeded by Tenant::seedPermissions()
     * when the tenant was created).
     */
    private function assignRoleToFirstUserIfTenant(BaseUser $user): void
    {
        if (! in_array(HasRoles::class, class_uses_recursive($user))) {
            return;
        }

        $userCount = $user->on('tenant')->count();

        if ($userCount === 1) {
            // Legacy tenants provisioned before the full catalog was
            // seeded may only have tenant-admin; fall back to it rather
            // than failing the registration.
            $firstRole = Role::on('tenant')->where('name', 'owner')->exists()
                ? 'owner'
                : 'tenant-admin';
            $user->assignRole($firstRole);
        } else {
            // All subsequent users get the member role by default
            $user->assignRole('member');
        }
    }
}
