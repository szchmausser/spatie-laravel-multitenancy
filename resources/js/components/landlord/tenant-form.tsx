import {
    Building,
    Globe,
    Database,
    Plus,
    Save,
    User,
    Mail,
} from 'lucide-react';
import { Field } from '@/components/shared/field';
import { SubmitButton } from '@/components/shared/form';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { SectionCard } from '@/components/shared/section-card';
import { Input } from '@/components/ui/input';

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
        <PageShell>
            <PageHeader
                title={
                    mode === 'create' ? 'Crear inquilino' : 'Editar inquilino'
                }
                actions={
                    <>
                        {onCancel}
                        <SubmitButton
                            processing={processing}
                            processingLabel={
                                mode === 'create'
                                    ? 'Creando...'
                                    : 'Guardando...'
                            }
                            data-testid={
                                mode === 'create'
                                    ? 'submit-tenant-btn'
                                    : 'edit-tenant-submit-btn'
                            }
                        >
                            {mode === 'create' ? (
                                <Plus className="h-4 w-4" aria-hidden="true" />
                            ) : (
                                <Save className="h-4 w-4" aria-hidden="true" />
                            )}
                            {mode === 'create' ? 'Crear inquilino' : 'Guardar'}
                        </SubmitButton>
                    </>
                }
            />

            <SectionCard
                title="Datos del inquilino"
                description={
                    mode === 'create'
                        ? 'Configura la información básica del nuevo inquilino. La base de datos se creará y migrará automáticamente.'
                        : 'Actualiza la información del inquilino. La estructura de la base de datos no se ve afectada por estos cambios.'
                }
            >
                <div className="grid gap-4">
                    <Field
                        label="Nombre"
                        id="name"
                        error={errors.name}
                        icon={
                            <Building className="h-4 w-4" aria-hidden="true" />
                        }
                    >
                        <Input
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
                    </Field>
                    <Field
                        label="Dominio"
                        id="domain"
                        error={errors.domain}
                        icon={<Globe className="h-4 w-4" aria-hidden="true" />}
                    >
                        <Input
                            name="domain"
                            data-testid={
                                mode === 'create' ? 'input-domain' : undefined
                            }
                            defaultValue={defaults?.domain}
                            placeholder="tenant1.example.com"
                        />
                    </Field>
                    <Field
                        label="Base de datos"
                        id="database"
                        error={errors.database}
                        icon={
                            <Database className="h-4 w-4" aria-hidden="true" />
                        }
                    >
                        <Input
                            name="database"
                            data-testid={
                                mode === 'create' ? 'input-database' : undefined
                            }
                            defaultValue={defaults?.database}
                            placeholder="tenant1_database"
                        />
                    </Field>
                </div>
            </SectionCard>

            {mode === 'create' && (
                <SectionCard
                    title="Cuenta del propietario"
                    description="El primer usuario del inquilino se creará automáticamente como propietario y recibirá un correo de bienvenida para fijar su contraseña. El inquilino empieza en el plan gratuito; los planes pagos solo se activan tras un pago verificado."
                >
                    <div className="grid gap-4">
                        <Field
                            label="Nombre del propietario"
                            id="owner_name"
                            error={errors.owner_name}
                            icon={
                                <User className="h-4 w-4" aria-hidden="true" />
                            }
                        >
                            <Input
                                name="owner_name"
                                data-testid="input-owner-name"
                                placeholder="Jane Doe"
                            />
                        </Field>
                        <Field
                            label="Correo del propietario"
                            id="owner_email"
                            error={errors.owner_email}
                            icon={
                                <Mail className="h-4 w-4" aria-hidden="true" />
                            }
                        >
                            <Input
                                type="email"
                                name="owner_email"
                                data-testid="input-owner-email"
                                placeholder="owner@example.com"
                            />
                        </Field>
                    </div>
                </SectionCard>
            )}
        </PageShell>
    );
}
