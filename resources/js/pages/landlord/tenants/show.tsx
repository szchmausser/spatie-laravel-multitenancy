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
    KeyRound,
    Pencil,
    ShoppingCart,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { EntityCard, EntityGrid } from '@/components/shared/list';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { SectionCard } from '@/components/shared/section-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { StatusBadge } from '@/components/ui/status-badge';
import { featureDisplayLabel } from '@/lib/features';
import {
    ORDER_STATUS_CONFIG,
    SUBSCRIPTION_STATUS_CONFIG,
    resolveStatusConfig,
} from '@/lib/status-labels';
import { formatDate, formatPrice, formatDateTime } from '@/lib/utils';
import {
    destroy as destroyEntitlement,
    store as storeEntitlement,
} from '@/routes/landlord/entitlements';
import { assign } from '@/routes/landlord/subscriptions';
import { destroy, edit, index } from '@/routes/landlord/tenants';
import type {
    BreadcrumbItem,
    Entitlement,
    Plan,
    Subscription,
} from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Inquilinos', href: '/admin/tenants' },
    { title: 'Detalles', href: '#' },
];

function entitlementRangeLabel(entitlement: Entitlement): string {
    if (entitlement.starts_at && entitlement.expires_at) {
        return `Acceso del ${formatDate(entitlement.starts_at)} al ${formatDate(entitlement.expires_at)}`;
    }

    if (entitlement.expires_at) {
        return `Acceso hasta el ${formatDate(entitlement.expires_at)}`;
    }

    if (entitlement.starts_at) {
        return `Acceso desde el ${formatDate(entitlement.starts_at)}`;
    }

    return 'Acceso permanente';
}

function entitlementViaLabel(grantedVia: Entitlement['granted_via']): string {
    if (grantedVia === 'admin') {
        return 'Manual';
    }

    if (grantedVia === 'purchase') {
        return 'Compra';
    }

    return 'Plan';
}

export default function TenantShow({
    tenant,
    subscription,
    availablePlans,
    availableResources = [],
    entitlements = [],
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
    availableResources?: Array<{
        id: number;
        name: string;
        slug: string;
        is_active: boolean;
    }>;
    entitlements?: Entitlement[];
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
    const [selectedResourceId, setSelectedResourceId] = useState<number>(0);
    const [entitlementStartsAt, setEntitlementStartsAt] = useState('');
    const [entitlementExpiresAt, setEntitlementExpiresAt] = useState('');
    const [grantProcessing, setGrantProcessing] = useState(false);
    const [revokeProcessingId, setRevokeProcessingId] = useState<number | null>(
        null,
    );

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

    const handleGrant = (close: () => void): void => {
        if (!selectedResourceId) {
            return;
        }

        router.post(
            storeEntitlement(tenant.id).url,
            {
                resource_id: selectedResourceId,
                starts_at: entitlementStartsAt || null,
                expires_at: entitlementExpiresAt || null,
            },
            {
                preserveScroll: true,
                onStart: () => setGrantProcessing(true),
                onSuccess: () => {
                    close();
                    setSelectedResourceId(0);
                    setEntitlementStartsAt('');
                    setEntitlementExpiresAt('');
                },
                onError: (errors) => {
                    toast.error(
                        Object.values(errors)[0] ??
                            'No se pudo otorgar el acceso.',
                    );
                },
                onFinish: () => setGrantProcessing(false),
            },
        );
    };

    const handleRevoke = (entitlement: Entitlement): void => {
        setRevokeProcessingId(entitlement.id);
        router.delete(destroyEntitlement([tenant.id, entitlement.id]).url, {
            preserveScroll: true,
            onError: (errors) => {
                toast.error(
                    Object.values(errors)[0] ??
                        'No se pudo revocar el acceso.',
                );
            },
            onFinish: () => setRevokeProcessingId(null),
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

            <div data-testid="entitlements-card">
                <SectionCard
                    title={
                        <span className="flex items-center gap-2">
                            <KeyRound className="h-4 w-4" aria-hidden="true" />
                            Accesos manuales
                        </span>
                    }
                    description="Otorga a este inquilino acceso explícito a un recurso con un rango de fechas opcional, o revoca accesos existentes."
                >
                    <div className="space-y-4">
                        <div className="grid gap-3 sm:grid-cols-3">
                            <div className="grid gap-1.5">
                                <Label htmlFor="entitlement-resource-select">
                                    Recurso
                                </Label>
                                <NativeSelect
                                    id="entitlement-resource-select"
                                    data-testid="entitlement-resource-select"
                                    value={selectedResourceId}
                                    onChange={(e) =>
                                        setSelectedResourceId(
                                            Number(e.target.value),
                                        )
                                    }
                                >
                                    <option value={0} disabled>
                                        {availableResources.length === 0
                                            ? 'No hay recursos disponibles'
                                            : 'Selecciona un recurso'}
                                    </option>
                                    {availableResources.map((resource) => (
                                        <option
                                            key={resource.id}
                                            value={resource.id}
                                        >
                                            {resource.name}
                                            {resource.is_active
                                                ? ''
                                                : ' (retirado)'}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </div>
                            <div className="grid gap-1.5">
                                <Label htmlFor="entitlement-starts-at">
                                    Inicio
                                </Label>
                                <Input
                                    id="entitlement-starts-at"
                                    data-testid="entitlement-starts-at"
                                    type="datetime-local"
                                    value={entitlementStartsAt}
                                    onChange={(e) =>
                                        setEntitlementStartsAt(e.target.value)
                                    }
                                />
                            </div>
                            <div className="grid gap-1.5">
                                <Label htmlFor="entitlement-expires-at">
                                    Fin
                                </Label>
                                <Input
                                    id="entitlement-expires-at"
                                    data-testid="entitlement-expires-at"
                                    type="datetime-local"
                                    value={entitlementExpiresAt}
                                    onChange={(e) =>
                                        setEntitlementExpiresAt(
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Si dejas las fechas vacías, el acceso no tiene
                            vencimiento.
                        </p>
                        <div>
                            <ConfirmDialog
                                trigger={
                                    <Button
                                        disabled={!selectedResourceId}
                                        data-testid="grant-entitlement-btn"
                                    >
                                        Otorgar acceso
                                    </Button>
                                }
                                title="¿Otorgar acceso manual?"
                                description="El inquilino podrá descargar este recurso durante el rango de fechas indicado (o de forma permanente si no indicas fechas)."
                                confirmLabel="Otorgar"
                                confirmingLabel="Otorgando..."
                                confirmVariant="default"
                                confirmTestId="confirm-grant-entitlement-btn"
                                processing={grantProcessing}
                                onConfirm={handleGrant}
                            />
                        </div>
                        {entitlements.length === 0 ? (
                            <EmptyState
                                variant="card"
                                icon={KeyRound}
                                title="Este inquilino no tiene accesos explícitos."
                                testId="no-entitlements"
                            />
                        ) : (
                            <EntityGrid testId="entitlements-list">
                                {entitlements.map((entitlement) => (
                                    <EntityCard
                                        key={entitlement.id}
                                        testId={`entitlement-row-${entitlement.id}`}
                                        title={
                                            entitlement.resource_name ??
                                            `Recurso #${entitlement.resource_id}`
                                        }
                                        icon={KeyRound}
                                        badges={
                                            <>
                                                <StatusBadge tone="info">
                                                    {entitlementViaLabel(
                                                        entitlement.granted_via,
                                                    )}
                                                </StatusBadge>
                                                {entitlement.is_valid ? (
                                                    <StatusBadge
                                                        tone="success"
                                                        testId={`entitlement-valid-${entitlement.id}`}
                                                    >
                                                        Vigente
                                                    </StatusBadge>
                                                ) : (
                                                    <StatusBadge
                                                        tone="muted"
                                                        testId={`entitlement-expired-${entitlement.id}`}
                                                    >
                                                        No vigente
                                                    </StatusBadge>
                                                )}
                                            </>
                                        }
                                        actions={
                                            <ConfirmDialog
                                                trigger={
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        data-testid={`revoke-entitlement-trigger-${entitlement.id}`}
                                                    >
                                                        <Trash2
                                                            className="h-4 w-4"
                                                            aria-hidden="true"
                                                        />
                                                        Revocar
                                                    </Button>
                                                }
                                                title={
                                                    <>
                                                        ¿Revocar acceso a &quot;
                                                        {entitlement.resource_name ??
                                                            'recurso'}
                                                        &quot;?
                                                    </>
                                                }
                                                description="El inquilino dejará de tener acceso explícito a este recurso."
                                                confirmLabel="Revocar"
                                                confirmingLabel="Revocando..."
                                                confirmTestId={`confirm-revoke-entitlement-btn-${entitlement.id}`}
                                                processing={
                                                    revokeProcessingId ===
                                                    entitlement.id
                                                }
                                                onConfirm={() =>
                                                    handleRevoke(entitlement)
                                                }
                                            />
                                        }
                                    >
                                        <p className="text-sm text-muted-foreground">
                                            {entitlementRangeLabel(
                                                entitlement,
                                            )}
                                        </p>
                                    </EntityCard>
                                ))}
                            </EntityGrid>
                        )}
                    </div>
                </SectionCard>
            </div>

            <div data-testid="orders-card" className="space-y-3">
                <div>
                    <h2 className="flex items-center gap-2 text-base font-semibold">
                        <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                        Órdenes
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Órdenes de compra creadas por este inquilino.
                    </p>
                </div>
                {orders.length === 0 ? (
                    <EmptyState
                        variant="card"
                        icon={ShoppingCart}
                        title="Este inquilino todavía no tiene órdenes."
                        testId="no-orders"
                    />
                ) : (
                    <EntityGrid testId="orders-list">
                        {orders.map((order) => {
                            const orderStatusConfig = resolveStatusConfig(
                                ORDER_STATUS_CONFIG,
                                order.status,
                            );

                            return (
                                <EntityCard
                                    key={order.id}
                                    title={order.buyable?.name ?? 'Desconocido'}
                                    icon={ShoppingCart}
                                    badges={
                                        <StatusBadge
                                            tone={orderStatusConfig.tone}
                                        >
                                            {orderStatusConfig.label}
                                        </StatusBadge>
                                    }
                                >
                                    <p className="text-sm font-medium">
                                        {formatPrice(order.total_cents)}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {formatDateTime(order.created_at)}
                                    </p>
                                </EntityCard>
                            );
                        })}
                    </EntityGrid>
                )}
            </div>
        </PageShell>
    );
}

TenantShow.layout = {
    breadcrumbs,
};
