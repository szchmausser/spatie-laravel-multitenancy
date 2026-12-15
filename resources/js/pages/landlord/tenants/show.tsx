import { Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    Building,
    Calendar,
    Check,
    CreditCard,
    Database,
    Globe,
    History,
    Pencil,
    ShoppingCart,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { ListCard, ListRow } from '@/components/shared/list';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { SectionCard } from '@/components/shared/section-card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { StatusBadge } from '@/components/ui/status-badge';
import { featureDisplayLabel } from '@/lib/features';
import {
    ORDER_STATUS_CONFIG,
    SUBSCRIPTION_STATUS_CONFIG,
    resolveStatusConfig,
} from '@/lib/status-labels';
import { formatPrice, formatDateTime } from '@/lib/utils';
import { assign } from '@/routes/landlord/subscriptions';
import { destroy, edit, index } from '@/routes/landlord/tenants';
import type { BreadcrumbItem, Plan, Subscription } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Inquilinos', href: '/admin/tenants' },
    { title: 'Detalles', href: '#' },
];

export default function TenantShow({
    tenant,
    subscription,
    availablePlans,
    orders = [],
}: {
    tenant: {
        id: number;
        name: string;
        domain: string;
        database: string;
        created_at: string;
    };
    subscription: Subscription;
    availablePlans: Plan[];
    orders?: Array<{
        id: number;
        total_cents: number;
        status: string;
        created_at: string;
        buyable: { name: string } | null;
        buyable_type: string;
    }>;
}) {
    const [selectedPlanId, setSelectedPlanId] = useState<number>(
        subscription?.plan_id ?? 0,
    );
    const [assignProcessing, setAssignProcessing] = useState(false);
    const [deleteProcessing, setDeleteProcessing] = useState(false);

    const handleAssign = (close: () => void): void => {
        if (!selectedPlanId) {
            return;
        }

        router.post(
            assign(tenant.id).url,
            { plan_id: selectedPlanId },
            {
                onStart: () => setAssignProcessing(true),
                onSuccess: () => {
                    close();
                    setAssignProcessing(false);
                },
                onError: (errors) => {
                    setAssignProcessing(false);
                    toast.error(
                        Object.values(errors)[0] ??
                            'No se pudo asignar el plan.',
                    );
                },
                onFinish: () => setAssignProcessing(false),
            },
        );
    };

    const handleDelete = (close: () => void): void => {
        setDeleteProcessing(true);
        router.delete(destroy(tenant.id).url, {
            onError: (errors) => {
                toast.error(
                    Object.values(errors)[0] ??
                        'No se pudo eliminar el inquilino.',
                );
            },
            onSuccess: () => close(),
            onFinish: () => setDeleteProcessing(false),
        });
    };

    const selectedPlan = availablePlans.find((p) => p.id === selectedPlanId);

    const currentPlan = subscription?.plan;
    const statusConfig = resolveStatusConfig(
        SUBSCRIPTION_STATUS_CONFIG,
        subscription?.status ?? 'unknown',
    );
    const enabledFeatures = currentPlan
        ? Object.entries(currentPlan.features)
              .filter(([, on]) => on)
              .map(([k]) => k)
        : [];

    return (
        <PageShell>
            <PageHeader
                title={tenant.name}
                actions={
                    <>
                        <Button variant="outline" asChild>
                            <Link href={index().url}>
                                <ArrowLeft
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                                Volver
                            </Link>
                        </Button>
                        <Button variant="outline" asChild>
                            <Link href={edit(tenant.id).url}>
                                <Pencil
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                                Editar
                            </Link>
                        </Button>
                        <Button variant="outline" asChild>
                            <Link
                                href={`/admin/tenants/${tenant.id}/subscription-history`}
                            >
                                <History
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                                Historial
                            </Link>
                        </Button>
                        <ConfirmDialog
                            trigger={
                                <Button
                                    variant="destructive"
                                    data-testid="delete-tenant-trigger"
                                >
                                    <Trash2
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                    Eliminar
                                </Button>
                            }
                            title={<>Eliminar &quot;{tenant.name}&quot;?</>}
                            description="Esto eliminará permanentemente el inquilino y borrará su base de datos. Esta acción no se puede deshacer."
                            confirmLabel={
                                <>
                                    <Trash2
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                    Eliminar
                                </>
                            }
                            confirmingLabel="Eliminando..."
                            confirmTestId="confirm-delete-btn"
                            processing={deleteProcessing}
                            onConfirm={handleDelete}
                        />
                    </>
                }
            />

            <SectionCard
                title="Datos del inquilino"
                description="Configuración actual del inquilino e información de su base de datos."
            >
                <dl className="grid gap-4 sm:grid-cols-2">
                    <div className="grid gap-1">
                        <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Building className="h-4 w-4" aria-hidden="true" />
                            Nombre
                        </dt>
                        <dd className="text-sm font-medium">{tenant.name}</dd>
                    </div>
                    <div className="grid gap-1">
                        <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Globe className="h-4 w-4" aria-hidden="true" />
                            Dominio
                        </dt>
                        <dd className="text-sm font-medium">{tenant.domain}</dd>
                    </div>
                    <div className="grid gap-1">
                        <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Database className="h-4 w-4" aria-hidden="true" />
                            Base de datos
                        </dt>
                        <dd className="text-sm font-medium">
                            {tenant.database}
                        </dd>
                    </div>
                    <div className="grid gap-1">
                        <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Calendar className="h-4 w-4" aria-hidden="true" />
                            Creado
                        </dt>
                        <dd className="text-sm font-medium">
                            {formatDateTime(tenant.created_at)}
                        </dd>
                    </div>
                </dl>
            </SectionCard>

            <div data-testid="subscription-card">
                <SectionCard
                    title={
                        <span className="flex items-center gap-2">
                            <CreditCard
                                className="h-4 w-4"
                                aria-hidden="true"
                            />
                            Suscripción
                        </span>
                    }
                    description="El plan asignado actualmente a este inquilino. Asignar un plan nuevo lo activa de inmediato y termina cualquier suscripción anterior."
                >
                    <div className="space-y-4">
                        {currentPlan ? (
                            <div
                                className="space-y-3"
                                data-testid="current-subscription"
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <div>
                                        <div className="text-sm text-muted-foreground">
                                            Plan actual
                                        </div>
                                        <div
                                            className="text-lg font-semibold"
                                            data-testid="current-plan-name"
                                        >
                                            {currentPlan.name}
                                        </div>
                                    </div>
                                    <StatusBadge
                                        tone={statusConfig.tone}
                                        testId="subscription-status"
                                    >
                                        {statusConfig.label}
                                    </StatusBadge>
                                </div>
                                <div>
                                    <div className="mb-1 text-sm text-muted-foreground">
                                        Funciones habilitadas
                                    </div>
                                    {enabledFeatures.length > 0 ? (
                                        <ul className="flex flex-wrap gap-2">
                                            {enabledFeatures.map((f) => (
                                                <li
                                                    key={f}
                                                    className="flex items-center gap-1 text-sm"
                                                >
                                                    <Check
                                                        className="h-3.5 w-3.5 text-success"
                                                        aria-hidden="true"
                                                    />
                                                    <span>
                                                        {featureDisplayLabel(f)}
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <div className="text-sm text-muted-foreground">
                                            Sin funciones habilitadas
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div
                                className="text-sm text-muted-foreground"
                                data-testid="no-subscription"
                            >
                                Este inquilino no tiene un plan asignado. Elige
                                uno abajo para activarlo.
                            </div>
                        )}

                        <div className="grid gap-2 border-t pt-2">
                            <Label
                                htmlFor="plan-select"
                                className="flex items-center gap-2"
                            >
                                <CreditCard
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                                Asignar / cambiar plan
                            </Label>
                            <div className="flex gap-2">
                                <NativeSelect
                                    id="plan-select"
                                    data-testid="plan-select"
                                    value={selectedPlanId}
                                    onChange={(e) =>
                                        setSelectedPlanId(
                                            Number(e.target.value),
                                        )
                                    }
                                    className="min-w-0 flex-1"
                                >
                                    {selectedPlanId === 0 && (
                                        <option value={0} disabled>
                                            {availablePlans.length === 0
                                                ? 'No hay planes activos disponibles'
                                                : 'Selecciona un plan'}
                                        </option>
                                    )}
                                    {availablePlans.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.name} — Bs.{' '}
                                            {(p.price_cents / 100).toFixed(2)}
                                        </option>
                                    ))}
                                </NativeSelect>
                                <ConfirmDialog
                                    trigger={
                                        <Button
                                            disabled={!selectedPlanId}
                                            data-testid="assign-plan-btn"
                                        >
                                            Asignar
                                        </Button>
                                    }
                                    title="¿Asignar plan?"
                                    description="Asignar un plan nuevo lo activa de inmediato y termina cualquier suscripción anterior."
                                    confirmLabel="Asignar"
                                    confirmingLabel="Asignando..."
                                    confirmVariant="default"
                                    confirmTestId="confirm-assign-plan-btn"
                                    processing={assignProcessing}
                                    onConfirm={handleAssign}
                                >
                                    <div className="space-y-2 text-sm">
                                        <p>
                                            <span className="text-muted-foreground">
                                                Plan actual:{' '}
                                            </span>
                                            {currentPlan
                                                ? `${currentPlan.name} — ${formatPrice(currentPlan.price_cents)}`
                                                : 'Sin plan actual'}
                                        </p>
                                        <p>
                                            <span className="text-muted-foreground">
                                                Plan nuevo:{' '}
                                            </span>
                                            {selectedPlan
                                                ? `${selectedPlan.name} — ${formatPrice(selectedPlan.price_cents)}`
                                                : 'Selecciona un plan'}
                                        </p>
                                    </div>
                                </ConfirmDialog>
                            </div>
                        </div>
                    </div>
                </SectionCard>
            </div>

            <div data-testid="orders-card">
                <ListCard
                    title={
                        <span className="flex items-center gap-2">
                            <ShoppingCart
                                className="h-4 w-4"
                                aria-hidden="true"
                            />
                            Órdenes
                        </span>
                    }
                    description="Órdenes de compra creadas por este inquilino."
                >
                    {orders.length === 0 ? (
                        <EmptyState
                            icon={ShoppingCart}
                            title="Este inquilino todavía no tiene órdenes."
                            testId="no-orders"
                        />
                    ) : (
                        <div data-testid="orders-list">
                            {orders.map((order) => {
                                const orderStatusConfig = resolveStatusConfig(
                                    ORDER_STATUS_CONFIG,
                                    order.status,
                                );

                                return (
                                    <ListRow key={order.id}>
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <span className="font-medium">
                                                    {order.buyable?.name ??
                                                        'Desconocido'}
                                                </span>
                                                <StatusBadge
                                                    tone={
                                                        orderStatusConfig.tone
                                                    }
                                                >
                                                    {orderStatusConfig.label}
                                                </StatusBadge>
                                            </div>
                                            <div className="text-sm text-muted-foreground">
                                                {formatPrice(order.total_cents)}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {formatDateTime(
                                                    order.created_at,
                                                )}
                                            </div>
                                        </div>
                                    </ListRow>
                                );
                            })}
                        </div>
                    )}
                </ListCard>
            </div>
        </PageShell>
    );
}

TenantShow.layout = {
    breadcrumbs,
};
