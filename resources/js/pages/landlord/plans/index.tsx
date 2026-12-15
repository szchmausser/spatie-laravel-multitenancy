import { router, Link } from '@inertiajs/react';
import { Plus, Pencil, Power, Package, Search } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { ListCard } from '@/components/shared/list';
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

            <ListCard>
                {filtered.length === 0 ? (
                    <EmptyState
                        icon={plans.length === 0 ? Package : Search}
                        title={
                            plans.length === 0
                                ? 'Todavía no hay planes. Crea tu primer plan para empezar a asignar suscripciones.'
                                : 'Ningún plan coincide con tu búsqueda.'
                        }
                    />
                ) : (
                    <div data-testid="plans-list">
                        {filtered.map((plan) => (
                            <div
                                key={plan.id}
                                className="flex flex-wrap items-center justify-between gap-4 p-4"
                                data-testid={`plan-row-${plan.id}`}
                            >
                                <div className="min-w-0 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Package
                                            className="h-4 w-4 text-muted-foreground"
                                            aria-hidden="true"
                                        />
                                        <span
                                            className="font-medium"
                                            data-testid={`plan-name-${plan.id}`}
                                        >
                                            {plan.name}
                                        </span>
                                        <StatusBadge
                                            tone={
                                                plan.is_active
                                                    ? 'success'
                                                    : 'muted'
                                            }
                                            testId={`plan-status-${plan.id}`}
                                        >
                                            {plan.is_active
                                                ? 'Activo'
                                                : 'Inactivo'}
                                        </StatusBadge>
                                    </div>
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
                                        <p className="max-w-2xl text-sm text-muted-foreground">
                                            {plan.description}
                                        </p>
                                    )}
                                    <div className="flex flex-wrap gap-1 pt-1">
                                        {Object.entries(plan.features)
                                            .filter(([, enabled]) => enabled)
                                            .map(([feature]) => (
                                                <Badge
                                                    key={feature}
                                                    variant="outline"
                                                    className="text-xs"
                                                >
                                                    {featureDisplayLabel(
                                                        feature,
                                                    )}
                                                </Badge>
                                            ))}
                                    </div>
                                </div>
                                <div className="flex shrink-0 gap-2">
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
                                                    is_active: !plan.is_active,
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
                                                    onSuccess: () => close(),
                                                    onFinish: () =>
                                                        setProcessingPlanId(
                                                            null,
                                                        ),
                                                },
                                            )
                                        }
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </ListCard>
        </PageShell>
    );
}

PlansIndex.layout = {
    breadcrumbs,
};
