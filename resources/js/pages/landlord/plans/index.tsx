import { router, Link } from '@inertiajs/react';
import { Plus, Pencil, Power, Package, Search } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { formatPrice } from '@/lib/utils';
import { featureDisplayLabel } from '@/lib/features';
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
        <div className="p-6">
            <div className="mb-6 flex items-center justify-between gap-4">
                <h1 className="text-2xl font-bold">Planes</h1>
                <div className="flex shrink-0 gap-2">
                    <div className="relative">
                        <Search className="absolute top-1/2 left-2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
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
                            <Plus className="h-4 w-4" />
                            Crear plan
                        </Link>
                    </Button>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Planes de suscripción</CardTitle>
                    <CardDescription>
                        Gestiona los planes disponibles para inquilinos. Cada
                        plan define un conjunto de funciones y un precio.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {filtered.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            {plans.length === 0
                                ? 'Todavía no hay planes. Crea tu primer plan para empezar a asignar suscripciones.'
                                : 'Ningún plan coincide con tu búsqueda.'}
                        </p>
                    ) : (
                        <div className="divide-y" data-testid="plans-list">
                            {filtered.map((plan) => (
                                <div
                                    key={plan.id}
                                    className="flex items-center justify-between py-4"
                                    data-testid={`plan-row-${plan.id}`}
                                >
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <Package className="h-4 w-4 text-muted-foreground" />
                                            <span
                                                className="font-medium"
                                                data-testid={`plan-name-${plan.id}`}
                                            >
                                                {plan.name}
                                            </span>
                                            <Badge
                                                variant={
                                                    plan.is_active
                                                        ? 'default'
                                                        : 'secondary'
                                                }
                                                data-testid={`plan-status-${plan.id}`}
                                            >
                                                {plan.is_active
                                                    ? 'Activo'
                                                    : 'Inactivo'}
                                            </Badge>
                                        </div>
                                        <p className="text-sm text-muted-foreground">
                                            {plan.slug} ·{' '}
                                            {formatPrice(plan.price_cents)}/mes
                                            {plan.resources_count !==
                                                undefined && (
                                                <span>
                                                    {' '}
                                                    · {
                                                        plan.resources_count
                                                    }{' '}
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
                                                .filter(
                                                    ([, enabled]) => enabled,
                                                )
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
                                                <Pencil className="h-4 w-4" />
                                                Editar
                                            </Link>
                                        </Button>
                                        <Dialog>
                                            <DialogTrigger asChild>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    data-testid={`toggle-plan-trigger-${plan.id}`}
                                                >
                                                    <Power className="h-4 w-4" />
                                                    {plan.is_active
                                                        ? 'Desactivar'
                                                        : 'Activar'}
                                                </Button>
                                            </DialogTrigger>
                                            <DialogContent>
                                                <DialogTitle>
                                                    {plan.is_active
                                                        ? 'Desactivar'
                                                        : 'Activar'}{' '}
                                                    "{plan.name}"?
                                                </DialogTitle>
                                                <DialogDescription>
                                                    {plan.is_active
                                                        ? 'El plan dejará de estar disponible para suscripciones nuevas. Las suscripciones existentes no se ven afectadas.'
                                                        : 'El plan volverá a estar disponible para suscripciones nuevas.'}
                                                </DialogDescription>
                                                <DialogFooter className="gap-2">
                                                    <DialogClose asChild>
                                                        <Button variant="secondary">
                                                            Cancelar
                                                        </Button>
                                                    </DialogClose>
                                                    <Button
                                                        onClick={() =>
                                                            router.put(
                                                                update(plan.id),
                                                                {
                                                                    ...plan,
                                                                    features:
                                                                        plan.features,
                                                                    is_active:
                                                                        !plan.is_active,
                                                                },
                                                                {
                                                                    onStart:
                                                                        () =>
                                                                            setProcessingPlanId(
                                                                                plan.id,
                                                                            ),
                                                                    onError: (
                                                                        errors,
                                                                    ) => {
                                                                        toast.error(
                                                                            Object.values(
                                                                                errors,
                                                                            )[0] ??
                                                                                'No se pudo actualizar el plan.',
                                                                        );
                                                                    },
                                                                    onFinish:
                                                                        () =>
                                                                            setProcessingPlanId(
                                                                                null,
                                                                            ),
                                                                },
                                                            )
                                                        }
                                                        disabled={
                                                            processingPlanId ===
                                                            plan.id
                                                        }
                                                        data-testid={`confirm-toggle-plan-btn-${plan.id}`}
                                                    >
                                                        Confirmar
                                                    </Button>
                                                </DialogFooter>
                                            </DialogContent>
                                        </Dialog>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

PlansIndex.layout = {
    breadcrumbs,
};
