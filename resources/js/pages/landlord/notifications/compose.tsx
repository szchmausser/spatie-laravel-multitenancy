import { useForm } from '@inertiajs/react';
import { ArrowLeft, Bell, Eye, Send, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import InputError from '@/components/input-error';
import { Field } from '@/components/shared/field';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { SectionCard } from '@/components/shared/section-card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    preview as previewRoute,
    send as sendRoute,
} from '@/routes/landlord/notifications';
import type { BreadcrumbItem } from '@/types';

interface Tenant {
    id: number;
    name: string;
}

interface PreviewEntry {
    tenant_id: number;
    tenant_name: string;
    recipient_count: number;
}

interface ComposeProps {
    tenants: Tenant[];
    preview?: PreviewEntry[];
    form?: {
        title?: string;
        message: string;
        tenant_ids: number[];
        roles?: string[];
        send_to_all?: boolean;
    };
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Anuncios', href: '#' },
];

const AVAILABLE_ROLES = [
    { value: 'owner', label: 'Propietario' },
    { value: 'tenant-admin', label: 'Administrador del inquilino' },
];

export default function ComposeNotification({
    tenants,
    preview,
    form: initialForm,
}: ComposeProps) {
    const [isPreviewMode, setIsPreviewMode] = useState(!!preview);
    const { data, setData, post, processing, errors } = useForm({
        title: initialForm?.title ?? '',
        message: initialForm?.message ?? '',
        tenant_ids: initialForm?.tenant_ids ?? [],
        roles: initialForm?.roles ?? ['owner', 'tenant-admin'],
        send_to_all: initialForm?.send_to_all ?? false,
    });

    const allSelected = data.tenant_ids.length === tenants.length;

    const totalRecipients = useMemo(() => {
        if (!preview) {
            return 0;
        }

        return preview.reduce((sum, entry) => sum + entry.recipient_count, 0);
    }, [preview]);

    const handleSelectAll = (checked: boolean) => {
        if (checked) {
            setData(
                'tenant_ids',
                tenants.map((t) => t.id),
            );
            setData('send_to_all', true);
        } else {
            setData('tenant_ids', []);
            setData('send_to_all', false);
        }
    };

    const handleTenantToggle = (tenantId: number, checked: boolean) => {
        const newIds = checked
            ? [...data.tenant_ids, tenantId]
            : data.tenant_ids.filter((id) => id !== tenantId);
        setData('tenant_ids', newIds);
        setData('send_to_all', newIds.length === tenants.length);
    };

    const handleRoleToggle = (role: string, checked: boolean) => {
        const newRoles = checked
            ? [...data.roles, role]
            : data.roles.filter((r) => r !== role);
        setData('roles', newRoles);
    };

    const handlePreview = () => {
        post(previewRoute().url, {
            preserveState: true,
            onSuccess: () => setIsPreviewMode(true),
        });
    };

    const handleSend = () => {
        post(sendRoute().url, {
            onSuccess: () => {
                // Redirect happens via Inertia
            },
        });
    };

    const handleEdit = () => {
        setIsPreviewMode(false);
    };

    const previewDisabledReason =
        data.tenant_ids.length === 0
            ? 'Selecciona al menos un inquilino para previsualizar.'
            : !data.message
              ? 'Escribe un mensaje para previsualizar.'
              : null;

    return (
        <PageShell>
            <PageHeader
                title={
                    isPreviewMode
                        ? 'Vista previa de la notificación'
                        : 'Enviar notificación'
                }
                description={
                    isPreviewMode
                        ? 'Revisa los conteos de destinatarios antes de enviar.'
                        : 'Redacta y envía una notificación a usuarios inquilinos.'
                }
            />

            <SectionCard
                title={
                    <span className="flex items-center gap-2">
                        <Bell className="h-5 w-5" aria-hidden="true" />
                        {isPreviewMode
                            ? 'Vista previa de la notificación'
                            : 'Redactar mensaje'}
                    </span>
                }
                description={
                    isPreviewMode
                        ? 'Vista previa de solo lectura de la notificación.'
                        : 'Escribe el mensaje de la notificación y selecciona los destinatarios.'
                }
            >
                <div className="space-y-6">
                    {/* Title */}
                    <Field
                        label="Título (opcional)"
                        id="title"
                        error={errors.title}
                    >
                        <Input
                            value={data.title}
                            onChange={(e) => setData('title', e.target.value)}
                            placeholder="Título de la notificación..."
                            disabled={isPreviewMode}
                            data-testid="notification-title"
                        />
                    </Field>

                    {/* Message */}
                    <div className="space-y-2">
                        <Field
                            label="Mensaje *"
                            id="message"
                            error={errors.message}
                        >
                            <Textarea
                                value={data.message}
                                onChange={(
                                    e: React.ChangeEvent<HTMLTextAreaElement>,
                                ) => setData('message', e.target.value)}
                                placeholder="Escribe tu mensaje de notificación..."
                                rows={5}
                                maxLength={5000}
                                disabled={isPreviewMode}
                                data-testid="notification-message"
                            />
                        </Field>
                        <div className="flex justify-end text-xs text-muted-foreground">
                            <span>{data.message.length}/5000</span>
                        </div>
                    </div>

                    {/* Tenant Selection */}
                    <div className="space-y-3">
                        <Label>Seleccionar inquilinos *</Label>
                        <InputError message={errors.tenant_ids} />
                        <div className="space-y-3 rounded-lg border p-4">
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id="select-all"
                                    checked={allSelected}
                                    onCheckedChange={handleSelectAll}
                                    disabled={isPreviewMode}
                                    data-testid="select-all-tenants"
                                />
                                <Label
                                    htmlFor="select-all"
                                    className="font-medium"
                                >
                                    Seleccionar todos ({tenants.length})
                                </Label>
                            </div>
                            <div className="grid gap-2 sm:grid-cols-2">
                                {tenants.map((tenant) => (
                                    <div
                                        key={tenant.id}
                                        className="flex items-center gap-2 rounded-md px-2 py-1 hover:bg-muted/40"
                                    >
                                        <Checkbox
                                            id={`tenant-${tenant.id}`}
                                            checked={data.tenant_ids.includes(
                                                tenant.id,
                                            )}
                                            onCheckedChange={(checked) =>
                                                handleTenantToggle(
                                                    tenant.id,
                                                    !!checked,
                                                )
                                            }
                                            disabled={isPreviewMode}
                                            data-testid={`tenant-checkbox-${tenant.id}`}
                                        />
                                        <Label
                                            htmlFor={`tenant-${tenant.id}`}
                                            className="text-sm"
                                        >
                                            {tenant.name}
                                        </Label>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Role Filter */}
                    <div className="space-y-3">
                        <Label>Filtrar por rol</Label>
                        <div className="flex flex-wrap gap-4">
                            {AVAILABLE_ROLES.map((role) => (
                                <div
                                    key={role.value}
                                    className="flex items-center gap-2"
                                >
                                    <Checkbox
                                        id={`role-${role.value}`}
                                        checked={data.roles.includes(
                                            role.value,
                                        )}
                                        onCheckedChange={(checked) =>
                                            handleRoleToggle(
                                                role.value,
                                                !!checked,
                                            )
                                        }
                                        disabled={isPreviewMode}
                                        data-testid={`role-checkbox-${role.value}`}
                                    />
                                    <Label
                                        htmlFor={`role-${role.value}`}
                                        className="text-sm"
                                    >
                                        {role.label}
                                    </Label>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Action Buttons */}
                    {isPreviewMode && (
                        <div className="space-y-2">
                            <p
                                className="text-sm text-muted-foreground"
                                data-testid="preview-total"
                            >
                                Total de destinatarios: {totalRecipients}
                            </p>
                            {totalRecipients === 0 && (
                                <Alert variant="attention">
                                    <AlertDescription>
                                        Ningún destinatario recibirá esta
                                        notificación.
                                    </AlertDescription>
                                </Alert>
                            )}
                        </div>
                    )}
                    <div className="flex gap-3 border-t pt-4">
                        {!isPreviewMode ? (
                            <Button
                                onClick={handlePreview}
                                loading={processing}
                                loadingText="Vista previa"
                                disabled={
                                    data.tenant_ids.length === 0 ||
                                    !data.message
                                }
                                data-testid="preview-btn"
                            >
                                <Eye className="h-4 w-4" aria-hidden="true" />
                                Vista previa
                            </Button>
                        ) : (
                            <>
                                <Button
                                    onClick={handleSend}
                                    loading={processing}
                                    loadingText="Enviar"
                                    disabled={totalRecipients === 0}
                                    data-testid="send-btn"
                                >
                                    <Send
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                    Enviar
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={handleEdit}
                                    data-testid="edit-btn"
                                >
                                    <ArrowLeft
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                    Editar
                                </Button>
                            </>
                        )}
                    </div>
                    {!isPreviewMode && previewDisabledReason && (
                        <p className="text-xs text-muted-foreground">
                            {previewDisabledReason}
                        </p>
                    )}
                </div>
            </SectionCard>

            {/* Preview Results */}
            {isPreviewMode && preview && preview.length > 0 && (
                <SectionCard
                    title={
                        <span className="flex items-center gap-2">
                            <Users className="h-5 w-5" aria-hidden="true" />
                            Conteo de destinatarios
                        </span>
                    }
                    description="Número de usuarios que recibirán esta notificación por inquilino."
                >
                    <div className="overflow-x-auto rounded-lg border">
                        <table
                            className="w-full text-sm"
                            data-testid="preview-table"
                        >
                            <thead>
                                <tr className="border-b bg-muted/50">
                                    <th className="px-4 py-2 text-left font-medium">
                                        Inquilino
                                    </th>
                                    <th className="px-4 py-2 text-right font-medium">
                                        Destinatarios
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {preview.map((entry) => (
                                    <tr
                                        key={entry.tenant_id}
                                        className="border-b last:border-b-0"
                                        data-testid={`preview-row-${entry.tenant_id}`}
                                    >
                                        <td className="px-4 py-2">
                                            {entry.tenant_name}
                                        </td>
                                        <td className="px-4 py-2 text-right">
                                            {entry.recipient_count}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr className="bg-muted/30 font-medium">
                                    <td className="px-4 py-2">Total</td>
                                    <td className="px-4 py-2 text-right">
                                        {totalRecipients}
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </SectionCard>
            )}
        </PageShell>
    );
}

ComposeNotification.layout = {
    breadcrumbs,
};
