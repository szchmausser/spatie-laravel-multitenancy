import { router, Link } from '@inertiajs/react';
import { Plus, Pencil, Power, Package, Search } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { EntityCard, EntityGrid } from '@/components/shared/list';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/ui/status-badge';
import { featureDisplayLabel } from '@/lib/features';
import { formatPrice } from '@/lib/utils';
import { create, edit, update } from '@/routes/landlord/plans';
import type { BreadcrumbItem, Plan } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Planes', href: '/admin/plans' },
];

export default function PlansIndex({ plans }: { plans: Plan[] }) {
    const [search, setSearch] = useState('');
    const [processingPlanId, setProcessingPlanId] = useState<number | null>(
        null,
    );

    const filtered = plans.filter((plan) => {
        const term = search.toLowerCase();

        return (
            plan.name.toLowerCase().includes(term) ||
            plan.slug.toLowerCase().includes(term)
        );
    });

    return (
        <PageShell>
            <PageHeader
                title="Planes"
                description="Gestiona los planes disponibles para inquilinos. Cada plan define un conjunto de funciones y un precio."
                actions={
                    <>
                        <div className="relative">
                            <Search
                                className="absolute top-1/2 left-2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <Input
                                data-testid="search-plans-input"
                                aria-label="Buscar planes"
                                placeholder="Buscar planes..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-[200px] pl-8"
                            />
                        </div>
                        <Button asChild data-testid="create-plan-btn">
                            <Link href={create().url}>
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                Crear plan
                            </Link>
                        </Button>
                    </>
                }
            />

            {filtered.length === 0 ? (
                <EmptyState
                    variant="card"
                    icon={plans.length === 0 ? Package : Search}
                    title={
                        plans.length === 0
                            ? 'Todavía no hay planes. Crea tu primer plan para empezar a asignar suscripciones.'
                            : 'Ningún plan coincide con tu búsqueda.'
                    }
                />
            ) : (
                <EntityGrid testId="plans-list">
                    {filtered.map((plan) => {
                        const enabledFeatures = Object.entries(
                            plan.features,
                        ).filter(([, enabled]) => enabled);

                        return (
                            <EntityCard
                                key={plan.id}
                                testId={`plan-row-${plan.id}`}
                                title={plan.name}
                                titleTestId={`plan-name-${plan.id}`}
                                icon={Package}
                                badges={
                                    <StatusBadge
                                        tone={
                                            plan.is_active ? 'success' : 'muted'
                                        }
                                        testId={`plan-status-${plan.id}`}
                                    >
                                        {plan.is_active ? 'Activo' : 'Inactivo'}
                                    </StatusBadge>
                                }
                                actions={
                                    <>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                            data-testid={`edit-plan-btn-${plan.id}`}
                                        >
                                            <Link href={edit(plan.id).url}>
                                                <Pencil
                                                    className="h-4 w-4"
                                                    aria-hidden="true"
                                                />
                                                Editar
                                            </Link>
                                        </Button>
                                        <ConfirmDialog
                                            trigger={
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    data-testid={`toggle-plan-trigger-${plan.id}`}
                                                >
                                                    <Power
                                                        className="h-4 w-4"
                                                        aria-hidden="true"
                                                    />
                                                    {plan.is_active
                                                        ? 'Desactivar'
                                                        : 'Activar'}
                                                </Button>
                                            }
                                            title={
                                                <>
                                                    {plan.is_active
                                                        ? 'Desactivar'
                                                        : 'Activar'}{' '}
                                                    &quot;{plan.name}&quot;?
                                                </>
                                            }
                                            description={
                                                plan.is_active
                                                    ? 'El plan dejará de estar disponible para suscripciones nuevas. Las suscripciones existentes no se ven afectadas.'
                                                    : 'El plan volverá a estar disponible para suscripciones nuevas.'
                                            }
                                            confirmLabel="Confirmar"
                                            confirmingLabel="Actualizando..."
                                            confirmVariant={
                                                plan.is_active
                                                    ? 'destructive'
                                                    : 'default'
                                            }
                                            confirmTestId={`confirm-toggle-plan-btn-${plan.id}`}
                                            processing={
                                                processingPlanId === plan.id
                                            }
                                            onConfirm={(close) =>
                                                router.put(
                                                    update(plan.id),
                                                    {
                                                        ...plan,
                                                        features: plan.features,
                                                        is_active:
                                                            !plan.is_active,
                                                    },
                                                    {
                                                        onStart: () =>
                                                            setProcessingPlanId(
                                                                plan.id,
                                                            ),
                                                        onError: (errors) => {
                                                            toast.error(
                                                                Object.values(
                                                                    errors,
                                                                )[0] ??
                                                                    'No se pudo actualizar el plan.',
                                                            );
                                                        },
                                                        onSuccess: () =>
                                                            close(),
                                                        onFinish: () =>
                                                            setProcessingPlanId(
                                                                null,
                                                            ),
                                                    },
                                                )
                                            }
                                        />
                                    </>
                                }
                            >
                                <p className="text-sm text-muted-foreground">
                                    {plan.slug} ·{' '}
                                    {formatPrice(plan.price_cents)}/mes
                                    {plan.resources_count !== undefined && (
                                        <span>
                                            {' '}
                                            · {plan.resources_count}{' '}
                                            {plan.resources_count === 1
                                                ? 'recurso'
                                                : 'recursos'}
                                        </span>
                                    )}
                                </p>
                                {plan.description && (
                                    <p className="text-sm text-muted-foreground">
                                        {plan.description}
                                    </p>
                                )}
                                {enabledFeatures.length > 0 && (
                                    <div className="flex flex-wrap gap-1 pt-1">
                                        {enabledFeatures.map(([feature]) => (
                                            <Badge
                                                key={feature}
                                                variant="outline"
                                                className="text-xs"
                                            >
                                                {featureDisplayLabel(feature)}
                                            </Badge>
                                        ))}
                                    </div>
                                )}
                            </EntityCard>
                        );
                    })}
                </EntityGrid>
            )}
        </PageShell>
    );
}

PlansIndex.layout = {
    breadcrumbs,
};
