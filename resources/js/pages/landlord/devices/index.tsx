import { Head, Link, router } from '@inertiajs/react';
import { Check, Copy, Eye, Plus, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import {
    TABLE_HEADER_CELL_CLASS,
    TABLE_HEADER_ROW_CLASS,
} from '@/lib/table-styles';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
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
        <div className="group flex items-center gap-1.5">
            <span className="font-mono text-xs" title={token}>
                {display}
            </span>
            <button
                type="button"
                onClick={handleCopy}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none"
                title="Copiar token"
                aria-label="Copiar token"
            >
                {copied ? (
                    <Check className="h-4 w-4 text-green-500" />
                ) : (
                    <Copy className="h-4 w-4" />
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

            <div className="flex h-full flex-1 flex-col gap-6 p-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold">Dispositivos</h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Gestionar teléfonos que capturan notificaciones
                            bancarias.
                        </p>
                    </div>
                    <Button asChild>
                        <Link href="/admin/devices/create">
                            <Plus className="h-4 w-4" />
                            Nuevo Dispositivo
                        </Link>
                    </Button>
                </div>

                {devices.length === 0 ? (
                    <Card>
                        <CardContent className="py-8 text-center text-muted-foreground">
                            No hay dispositivos registrados.
                        </CardContent>
                    </Card>
                ) : (
                    <Card>
                        <CardContent className="p-0">
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-muted/40">
                                    <thead>
                                        <tr className={TABLE_HEADER_ROW_CLASS}>
                                            <th
                                                className={
                                                    TABLE_HEADER_CELL_CLASS
                                                }
                                            >
                                                Nombre
                                            </th>
                                            <th
                                                className={
                                                    TABLE_HEADER_CELL_CLASS
                                                }
                                            >
                                                Token
                                            </th>
                                            <th
                                                className={
                                                    TABLE_HEADER_CELL_CLASS
                                                }
                                            >
                                                Android ID
                                            </th>
                                            <th
                                                className={
                                                    TABLE_HEADER_CELL_CLASS
                                                }
                                            >
                                                Último latido
                                            </th>
                                            <th
                                                className={
                                                    TABLE_HEADER_CELL_CLASS
                                                }
                                            >
                                                IP
                                            </th>
                                            <th
                                                className={
                                                    TABLE_HEADER_CELL_CLASS
                                                }
                                            >
                                                Estado
                                            </th>
                                            <th
                                                className={
                                                    TABLE_HEADER_CELL_CLASS
                                                }
                                            >
                                                Activo
                                            </th>
                                            <th
                                                className={
                                                    TABLE_HEADER_CELL_CLASS
                                                }
                                            >
                                                Creado
                                            </th>
                                            <th
                                                className={
                                                    TABLE_HEADER_CELL_CLASS
                                                }
                                            >
                                                Acciones
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {devices.map((device) => (
                                            <tr
                                                key={device.id}
                                                className="hover:bg-muted/40"
                                            >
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
                                                    <Badge
                                                        variant={
                                                            isOnline(
                                                                device.last_heartbeat_at,
                                                            )
                                                                ? 'default'
                                                                : 'secondary'
                                                        }
                                                    >
                                                        {isOnline(
                                                            device.last_heartbeat_at,
                                                        )
                                                            ? 'En línea'
                                                            : 'Sin conexión'}
                                                    </Badge>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <Badge
                                                        variant={
                                                            device.is_active
                                                                ? 'default'
                                                                : 'secondary'
                                                        }
                                                    >
                                                        {device.is_active
                                                            ? 'Activo'
                                                            : 'Inactivo'}
                                                    </Badge>
                                                </td>
                                                <td className="px-4 py-3 text-xs text-muted-foreground">
                                                    {formatDateTime(
                                                        device.created_at,
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-2">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="min-h-9 min-w-9"
                                                            asChild
                                                        >
                                                            <Link
                                                                href={`/admin/devices/${device.id}`}
                                                                aria-label={`Ver dispositivo ${device.name}`}
                                                            >
                                                                <Eye className="h-4 w-4" />
                                                            </Link>
                                                        </Button>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="min-h-9 min-w-9"
                                                            asChild
                                                        >
                                                            <Link
                                                                href={`/admin/devices/${device.id}/edit`}
                                                                aria-label={`Editar dispositivo ${device.name}`}
                                                            >
                                                                <Pencil className="h-4 w-4" />
                                                            </Link>
                                                        </Button>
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
                        </CardContent>
                    </Card>
                )}
            </div>
        </>
    );
}

function DeleteDialog({ device }: { device: Device }) {
    const [open, setOpen] = useState(false);
    const [processing, setProcessing] = useState(false);

    function handleDelete() {
        setProcessing(true);
        router.delete(`/admin/devices/${device.id}`, {
            preserveScroll: true,
            onSuccess: () => setOpen(false),
            onFinish: () => setProcessing(false),
        });
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    variant="outline"
                    size="sm"
                    className="min-h-9 min-w-9"
                    data-testid={`delete-device-${device.id}`}
                    aria-label={`Eliminar dispositivo ${device.name}`}
                >
                    <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogTitle>¿Eliminar dispositivo?</DialogTitle>
                <DialogDescription>
                    Esta acción no se puede deshacer. El dispositivo &quot;
                    {device.name}&quot; será eliminado permanentemente.
                </DialogDescription>
                <DialogFooter className="gap-2">
                    <DialogClose asChild>
                        <Button variant="secondary">Cancelar</Button>
                    </DialogClose>
                    <Button
                        variant="destructive"
                        onClick={handleDelete}
                        disabled={processing}
                        data-testid="confirm-delete-btn"
                    >
                        {processing ? 'Eliminando...' : 'Confirmar'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

DeviceIndex.layout = {
    breadcrumbs,
};
