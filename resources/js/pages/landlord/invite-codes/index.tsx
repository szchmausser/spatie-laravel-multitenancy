import { Head, Link, router } from '@inertiajs/react';
import { KeyRound, PenLine, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { IconActionButton } from '@/components/shared/row-actions';
import {
    Table,
    TableCard,
    TableCell,
    TableHeaderCell,
    TableHeaderRow,
    TableRow,
} from '@/components/shared/table';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import type { DeviceInviteCode } from '@/types/models';
import type { BreadcrumbItem } from '@/types/navigation';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Códigos de Invitación', href: '/admin/invite-codes' },
];

type PageProps = {
    codes: DeviceInviteCode[];
};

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

export default function InviteCodeIndex({ codes }: PageProps) {
    return (
        <>
            <Head title="Códigos de Invitación" />

            <PageShell>
                <PageHeader
                    title="Códigos de Invitación"
                    description="Códigos de un solo uso para registro de dispositivos Android."
                    actions={
                        <Button asChild>
                            <Link href="/admin/invite-codes/create">
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                Nuevo Código
                            </Link>
                        </Button>
                    }
                />

                {codes.length === 0 ? (
                    <EmptyState
                        variant="card"
                        icon={KeyRound}
                        title="No hay códigos de invitación."
                    />
                ) : (
                    <TableCard>
                        <Table>
                            <thead>
                                <TableHeaderRow>
                                    <TableHeaderCell>Código</TableHeaderCell>
                                    <TableHeaderCell>Creado</TableHeaderCell>
                                    <TableHeaderCell>Expira</TableHeaderCell>
                                    <TableHeaderCell>Estado</TableHeaderCell>
                                    <TableHeaderCell>
                                        Dispositivo
                                    </TableHeaderCell>
                                    <TableHeaderCell>Usado</TableHeaderCell>
                                    <TableHeaderCell>Acciones</TableHeaderCell>
                                </TableHeaderRow>
                            </thead>
                            <tbody>
                                {codes.map((code) => (
                                    <TableRow key={code.id}>
                                        <TableCell className="font-mono text-xs font-semibold">
                                            {code.code}
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground">
                                            {formatDateTime(code.created_at)}
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground">
                                            {formatDateTime(code.expires_at)}
                                        </TableCell>
                                        <TableCell>
                                            {code.used_at ? (
                                                <StatusBadge tone="muted">
                                                    Usado
                                                </StatusBadge>
                                            ) : code.expires_at &&
                                              new Date(code.expires_at) <
                                                  new Date() ? (
                                                <StatusBadge tone="error">
                                                    Expirado
                                                </StatusBadge>
                                            ) : (
                                                <StatusBadge tone="success">
                                                    Válido
                                                </StatusBadge>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground">
                                            {code.device ? (
                                                <span>{code.device.name}</span>
                                            ) : (
                                                <span className="italic">
                                                    —
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground">
                                            {formatDateTime(code.used_at)}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <IconActionButton
                                                    label={`Editar código ${code.code}`}
                                                    icon={PenLine}
                                                    href={`/admin/invite-codes/${code.id}/edit`}
                                                />
                                                <DeleteDialog code={code} />
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </tbody>
                        </Table>
                    </TableCard>
                )}
            </PageShell>
        </>
    );
}

function DeleteDialog({ code }: { code: DeviceInviteCode }) {
    const [processing, setProcessing] = useState(false);

    return (
        <ConfirmDialog
            trigger={
                <IconActionButton
                    label={`Eliminar código ${code.code}`}
                    icon={Trash2}
                    tone="destructive"
                />
            }
            title="¿Eliminar código?"
            description={
                <>
                    Esta acción no se puede deshacer. El código &quot;
                    {code.code}&quot; será eliminado permanentemente.
                </>
            }
            confirmLabel="Confirmar"
            confirmingLabel="Eliminando..."
            processing={processing}
            onConfirm={(close) => {
                setProcessing(true);
                router.delete(`/admin/invite-codes/${code.id}`, {
                    preserveScroll: true,
                    onSuccess: () => close(),
                    onFinish: () => setProcessing(false),
                });
            }}
        />
    );
}

InviteCodeIndex.layout = {
    breadcrumbs,
};
