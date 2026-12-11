import {
    Building,
    Globe,
    Database,
    Plus,
    Save,
    User,
    Mail,
} from 'lucide-react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type TenantFormProps = {
    mode: 'create' | 'edit';
    processing: boolean;
    errors: Record<string, string>;
    onCancel: React.ReactNode;
    defaults?: {
        name?: string;
        domain?: string;
        database?: string;
    };
};

export function TenantForm({
    mode,
    processing,
    errors,
    onCancel,
    defaults,
}: TenantFormProps) {
    return (
        <div className="p-6">
            <div className="mb-6 flex items-center justify-between">
                <h1 className="w-[200px] truncate text-2xl font-bold">
                    {mode === 'create' ? 'Crear inquilino' : 'Editar inquilino'}
                </h1>
                <div className="flex shrink-0 gap-2">
                    {onCancel}
                    <Button
                        type="submit"
                        disabled={processing}
                        data-testid={
                            mode === 'create'
                                ? 'submit-tenant-btn'
                                : 'edit-tenant-submit-btn'
                        }
                    >
                        {mode === 'create' ? (
                            <Plus className="h-4 w-4" />
                        ) : (
                            <Save className="h-4 w-4" />
                        )}
                        {mode === 'create'
                            ? processing
                                ? 'Creando...'
                                : 'Crear inquilino'
                            : processing
                              ? 'Guardando...'
                              : 'Guardar'}
                    </Button>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Datos del inquilino</CardTitle>
                    <CardDescription>
                        {mode === 'create'
                            ? 'Configura la información básica del nuevo inquilino. La base de datos se creará y migrará automáticamente.'
                            : 'Actualiza la información del inquilino. La estructura de la base de datos no se ve afectada por estos cambios.'}
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid gap-2">
                        <Label
                            htmlFor="name"
                            className="flex items-center gap-2"
                        >
                            <Building className="h-4 w-4" />
                            Nombre
                        </Label>
                        <Input
                            id="name"
                            name="name"
                            data-testid={
                                mode === 'create'
                                    ? 'input-name'
                                    : 'edit-input-name'
                            }
                            defaultValue={defaults?.name}
                            placeholder={
                                mode === 'create' ? 'Acme Corp' : undefined
                            }
                        />
                        <InputError message={errors.name} />
                    </div>
                    <div className="grid gap-2">
                        <Label
                            htmlFor="domain"
                            className="flex items-center gap-2"
                        >
                            <Globe className="h-4 w-4" />
                            Dominio
                        </Label>
                        <Input
                            id="domain"
                            name="domain"
                            data-testid={
                                mode === 'create' ? 'input-domain' : undefined
                            }
                            defaultValue={defaults?.domain}
                            placeholder="tenant1.example.com"
                        />
                        <InputError message={errors.domain} />
                    </div>
                    <div className="grid gap-2">
                        <Label
                            htmlFor="database"
                            className="flex items-center gap-2"
                        >
                            <Database className="h-4 w-4" />
                            Base de datos
                        </Label>
                        <Input
                            id="database"
                            name="database"
                            data-testid={
                                mode === 'create' ? 'input-database' : undefined
                            }
                            defaultValue={defaults?.database}
                            placeholder="tenant1_database"
                        />
                        <InputError message={errors.database} />
                    </div>
                </CardContent>
            </Card>
            {mode === 'create' && (
                <Card className="mt-6">
                    <CardHeader>
                        <CardTitle>Cuenta del propietario</CardTitle>
                        <CardDescription>
                            El primer usuario del inquilino se creará
                            automáticamente como propietario y recibirá un
                            correo de bienvenida para fijar su contraseña. El
                            inquilino empieza en el plan gratuito; los planes
                            pagos solo se activan tras un pago verificado.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-2">
                            <Label
                                htmlFor="owner_name"
                                className="flex items-center gap-2"
                            >
                                <User className="h-4 w-4" />
                                Nombre del propietario
                            </Label>
                            <Input
                                id="owner_name"
                                name="owner_name"
                                data-testid="input-owner-name"
                                placeholder="Jane Doe"
                            />
                            <InputError message={errors.owner_name} />
                        </div>
                        <div className="grid gap-2">
                            <Label
                                htmlFor="owner_email"
                                className="flex items-center gap-2"
                            >
                                <Mail className="h-4 w-4" />
                                Correo del propietario
                            </Label>
                            <Input
                                id="owner_email"
                                type="email"
                                name="owner_email"
                                data-testid="input-owner-email"
                                placeholder="owner@example.com"
                            />
                            <InputError message={errors.owner_email} />
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
