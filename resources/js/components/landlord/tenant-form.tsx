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
                    {mode === 'create' ? 'Create Tenant' : 'Edit Tenant'}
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
                                ? 'Creating...'
                                : 'Create Tenant'
                            : processing
                              ? 'Saving...'
                              : 'Save'}
                    </Button>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Tenant details</CardTitle>
                    <CardDescription>
                        {mode === 'create'
                            ? 'Configure the basic information for the new tenant. The database will be created and migrated automatically.'
                            : 'Update the tenant information. The database structure is not affected by these changes.'}
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid gap-2">
                        <Label
                            htmlFor="name"
                            className="flex items-center gap-2"
                        >
                            <Building className="h-4 w-4" />
                            Name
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
                            Domain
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
                            Database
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
                        <CardTitle>Owner account</CardTitle>
                        <CardDescription>
                            The first user of the tenant will be created
                            automatically as its owner and will receive a
                            welcome email to set their password. The tenant
                            starts on the free plan; paid plans are only
                            activated after a verified payment.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-2">
                            <Label
                                htmlFor="owner_name"
                                className="flex items-center gap-2"
                            >
                                <User className="h-4 w-4" />
                                Owner name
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
                                Owner email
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
