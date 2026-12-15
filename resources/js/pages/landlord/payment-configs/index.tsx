import { Head, Link, router } from '@inertiajs/react';
import { CreditCard, Pencil, Plus, Trash2 } from 'lucide-react';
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
import type { PaymentMethodConfig } from '@/types/models';
import type { BreadcrumbItem } from '@/types/navigation';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Cuentas Bancarias', href: '/admin/payment-configs' },
];

type ConfigsByType = {
    pago_movil: PaymentMethodConfig[];
    bank_transfer: PaymentMethodConfig[];
};

type PageProps = {
    configsByType: ConfigsByType;
};

const typeLabel: Record<string, string> = {
    pago_movil: 'PagoMóvil',
    bank_transfer: 'Transferencia Bancaria',
};

export default function PaymentConfigIndex({ configsByType }: PageProps) {
    const hasAnyConfig = Object.values(configsByType).some(
        (configs) => configs.length > 0,
    );

    return (
        <>
            <Head title="Cuentas Bancarias" />

            <PageShell>
                <PageHeader
                    title="Cuentas Bancarias"
                    description="Gestionar cuentas receptoras PagoMóvil y Transferencia Bancaria"
                    actions={
                        <Button asChild>
                            <Link href="/admin/payment-configs/create">
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                Nueva Cuenta
                            </Link>
                        </Button>
                    }
                />

                {!hasAnyConfig ? (
                    <EmptyState
                        variant="card"
                        icon={CreditCard}
                        title="No hay cuentas bancarias configuradas."
                    />
                ) : (
                    Object.entries(configsByType)
                        .filter(([, configs]) => configs.length > 0)
                        .map(([type, configs]) => (
                            <TableCard
                                key={type}
                                title={typeLabel[type] ?? type}
                            >
                                <Table>
                                    <thead>
                                        <TableHeaderRow>
                                            <TableHeaderCell>
                                                Label
                                            </TableHeaderCell>
                                            <TableHeaderCell>
                                                Banco
                                            </TableHeaderCell>
                                            <TableHeaderCell>
                                                {type === 'pago_movil'
                                                    ? 'Teléfono'
                                                    : 'Nro Cuenta'}
                                            </TableHeaderCell>
                                            <TableHeaderCell>
                                                Titular
                                            </TableHeaderCell>
                                            <TableHeaderCell>
                                                RIF
                                            </TableHeaderCell>
                                            <TableHeaderCell>
                                                Activo
                                            </TableHeaderCell>
                                            <TableHeaderCell>
                                                Acciones
                                            </TableHeaderCell>
                                        </TableHeaderRow>
                                    </thead>
                                    <tbody>
                                        {configs.map((config) => (
                                            <TableRow key={config.id}>
                                                <TableCell className="font-medium">
                                                    {config.label}
                                                </TableCell>
                                                <TableCell className="text-muted-foreground">
                                                    {config.bank_name}
                                                </TableCell>
                                                <TableCell className="font-mono text-muted-foreground">
                                                    {config.account_number}
                                                </TableCell>
                                                <TableCell className="text-muted-foreground">
                                                    {config.account_holder}
                                                </TableCell>
                                                <TableCell className="font-mono text-muted-foreground">
                                                    {config.holder_id}
                                                </TableCell>
                                                <TableCell>
                                                    <StatusBadge
                                                        tone={
                                                            config.is_active
                                                                ? 'success'
                                                                : 'muted'
                                                        }
                                                    >
                                                        {config.is_active
                                                            ? 'Activa'
                                                            : 'Inactiva'}
                                                    </StatusBadge>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <IconActionButton
                                                            label={`Editar cuenta ${config.label}`}
                                                            icon={Pencil}
                                                            href={`/admin/payment-configs/${config.id}/edit`}
                                                        />
                                                        <DeleteDialog
                                                            config={config}
                                                        />
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </tbody>
                                </Table>
                            </TableCard>
                        ))
                )}
            </PageShell>
        </>
    );
}

function DeleteDialog({ config }: { config: PaymentMethodConfig }) {
    const [processing, setProcessing] = useState(false);

    return (
        <ConfirmDialog
            trigger={
                <IconActionButton
                    label={`Eliminar cuenta ${config.label}`}
                    icon={Trash2}
                    tone="destructive"
                    testId={`delete-config-${config.id}`}
                />
            }
            title="¿Eliminar cuenta?"
            description={
                <>
                    Esta acción no se puede deshacer. La cuenta &quot;
                    {config.label}&quot; será eliminada permanentemente.
                </>
            }
            confirmLabel="Confirmar"
            confirmingLabel="Eliminando..."
            confirmTestId="confirm-delete-btn"
            processing={processing}
            onConfirm={(close) => {
                setProcessing(true);
                router.delete(`/admin/payment-configs/${config.id}`, {
                    preserveScroll: true,
                    onSuccess: () => close(),
                    onFinish: () => setProcessing(false),
                });
            }}
        />
    );
}

PaymentConfigIndex.layout = {
    breadcrumbs,
};
