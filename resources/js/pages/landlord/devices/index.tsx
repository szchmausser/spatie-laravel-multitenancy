import { Head, Link, router } from '@inertiajs/react';
import {
    Check,
    Copy,
    Eye,
    Pencil,
    Plus,
    Smartphone,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { IconActionButton } from '@/components/shared/row-actions';
import { TableCard } from '@/components/shared/table';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { FOCUS_RING_CLASS } from '@/lib/focus-styles';
import {
    TABLE_CLASS,
    TABLE_HEADER_CELL_CLASS,
    TABLE_HEADER_ROW_CLASS,
} from '@/lib/table-styles';
import type { Device } from '@/types/models';
import type { BreadcrumbItem } from '@/types/navigation';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Dispositivos', href: '/admin/devices' },
];

type PageProps = {
    devices: Device[];
};

const OFFLINE_THRESHOLD_MINUTES = 15;

function isOnline(lastHeartbeatAt: string | null): boolean {
    if (!lastHeartbeatAt) {
        return false;
    }

    const heartbeat = new Date(lastHeartbeatAt).getTime();
    const now = Date.now();
    const diffMinutes = (now - heartbeat) / 1000 / 60;

    return diffMinutes <= OFFLINE_THRESHOLD_MINUTES;
}

function formatDateTime(dateStr: string | null): string {
    if (!dateStr) {
        return '-';
    }

    const date = new Date(dateStr);

    return date.toLocaleString('es-VE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'America/Caracas',
    });
}

function TokenCell({ token }: { token: string }) {
    const [copied, setCopied] = useState(false);
    const display = token.length > 16 ? `${token.slice(0, 16)}...` : token;

    function handleCopy() {
        navigator.clipboard.writeText(token).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    }

    return (
        <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs" title={token}>
                {display}
            </span>
            <button
                type="button"
                onClick={handleCopy}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition hover:bg-accent hover:text-foreground ${FOCUS_RING_CLASS}`}
                title="Copiar token"
                aria-label="Copiar token"
            >
                {copied ? (
                    <Check
                        className="h-4 w-4 text-success"
                        aria-hidden="true"
                    />
                ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                )}
            </button>
            {copied && (
                <span className="sr-only" aria-live="polite">
                    Copiado
                </span>
            )}
        </div>
    );
}

export default function DeviceIndex({ devices }: PageProps) {
    return (
        <>
            <Head title="Dispositivos" />

            <PageShell>
                <PageHeader
                    title="Dispositivos"
                    description="Gestionar teléfonos que capturan notificaciones bancarias."
                    actions={
                        <Button asChild>
                            <Link href="/admin/devices/create">
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                Nuevo Dispositivo
                            </Link>
                        </Button>
                    }
                />

                {devices.length === 0 ? (
                    <EmptyState
                        variant="card"
                        icon={Smartphone}
                        title="No hay dispositivos registrados."
                    />
                ) : (
                    <TableCard>
                        <div className="overflow-x-auto">
                            <table className={TABLE_CLASS}>
                                <thead>
                                    <tr className={TABLE_HEADER_ROW_CLASS}>
                                        <th className={TABLE_HEADER_CELL_CLASS}>
                                            Nombre
                                        </th>
                                        <th className={TABLE_HEADER_CELL_CLASS}>
                                            Token
                                        </th>
                                        <th className={TABLE_HEADER_CELL_CLASS}>
                                            Android ID
                                        </th>
                                        <th className={TABLE_HEADER_CELL_CLASS}>
                                            Último latido
                                        </th>
                                        <th className={TABLE_HEADER_CELL_CLASS}>
                                            IP
                                        </th>
                                        <th className={TABLE_HEADER_CELL_CLASS}>
                                            Estado
                                        </th>
                                        <th className={TABLE_HEADER_CELL_CLASS}>
                                            Activo
                                        </th>
                                        <th className={TABLE_HEADER_CELL_CLASS}>
                                            Creado
                                        </th>
                                        <th className={TABLE_HEADER_CELL_CLASS}>
                                            Acciones
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {devices.map((device) => (
                                        <tr key={device.id}>
                                            <td className="px-4 py-3 font-medium">
                                                <Link
                                                    href={`/admin/devices/${device.id}`}
                                                    className="hover:underline"
                                                >
                                                    {device.name}
                                                </Link>
                                            </td>
                                            <td className="px-4 py-3">
                                                <TokenCell
                                                    token={device.token}
                                                />
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                                                {device.android_device_id ??
                                                    '-'}
                                            </td>
                                            <td className="px-4 py-3 text-xs text-muted-foreground">
                                                {formatDateTime(
                                                    device.last_heartbeat_at,
                                                )}
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                                                {device.last_heartbeat_ip ??
                                                    '-'}
                                            </td>
                                            <td className="px-4 py-3">
                                                <StatusBadge
                                                    tone={
                                                        isOnline(
                                                            device.last_heartbeat_at,
                                                        )
                                                            ? 'success'
                                                            : 'muted'
                                                    }
                                                >
                                                    {isOnline(
                                                        device.last_heartbeat_at,
                                                    )
                                                        ? 'En línea'
                                                        : 'Sin conexión'}
                                                </StatusBadge>
                                            </td>
                                            <td className="px-4 py-3">
                                                <StatusBadge
                                                    tone={
                                                        device.is_active
                                                            ? 'success'
                                                            : 'muted'
                                                    }
                                                >
                                                    {device.is_active
                                                        ? 'Activo'
                                                        : 'Inactivo'}
                                                </StatusBadge>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-muted-foreground">
                                                {formatDateTime(
                                                    device.created_at,
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    <IconActionButton
                                                        label={`Ver dispositivo ${device.name}`}
                                                        icon={Eye}
                                                        href={`/admin/devices/${device.id}`}
                                                    />
                                                    <IconActionButton
                                                        label={`Editar dispositivo ${device.name}`}
                                                        icon={Pencil}
                                                        href={`/admin/devices/${device.id}/edit`}
                                                    />
                                                    <DeleteDialog
                                                        device={device}
                                                    />
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </TableCard>
                )}
            </PageShell>
        </>
    );
}

function DeleteDialog({ device }: { device: Device }) {
    const [processing, setProcessing] = useState(false);

    return (
        <ConfirmDialog
            trigger={
                <IconActionButton
                    label={`Eliminar dispositivo ${device.name}`}
                    icon={Trash2}
                    tone="destructive"
                    testId={`delete-device-${device.id}`}
                />
            }
            title="¿Eliminar dispositivo?"
            description={
                <>
                    Esta acción no se puede deshacer. El dispositivo &quot;
                    {device.name}&quot; será eliminado permanentemente.
                </>
            }
            confirmLabel="Confirmar"
            confirmingLabel="Eliminando..."
            confirmTestId="confirm-delete-btn"
            processing={processing}
            onConfirm={(close) => {
                setProcessing(true);
                router.delete(`/admin/devices/${device.id}`, {
                    preserveScroll: true,
                    onSuccess: () => close(),
                    onFinish: () => setProcessing(false),
                });
            }}
        />
    );
}

DeviceIndex.layout = {
    breadcrumbs,
};
