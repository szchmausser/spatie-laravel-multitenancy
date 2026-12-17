import { router, Link } from '@inertiajs/react';
import {
    FileText,
    Pencil,
    Plus,
    Power,
    Search,
    ShoppingCart,
    Users,
    Globe,
} from 'lucide-react';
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
import { FOCUS_RING_CLASS } from '@/lib/focus-styles';
import {
    TABLE_HEADER_CELL_CLASS,
    TABLE_HEADER_ROW_CLASS,
} from '@/lib/table-styles';
import { formatPrice } from '@/lib/utils';
import { create, destroy, edit } from '@/routes/landlord/resources';
import type { BreadcrumbItem, Resource } from '@/types';

/**
 * Semantic badge for a resource's purchase model.
 *
 * is_premium  → comprable por separado (con o sin plan)
 * has_plans   → incluido en plan(es)
 *
 * | is_premium | plans      | Meaning               |
 * |------------|------------|-----------------------|
 * | false      | none       | Gratis para todos     |
 * | false      | assigned   | Solo por plan         |
 * | true       | none       | Solo comprable        |
 * | true       | assigned   | Comprable y por plan   |
 */
function AccessBadge({
    isPremium,
    hasPlans,
}: {
    isPremium: boolean;
    hasPlans: boolean;
}) {
    if (isPremium) {
        return (
            <Badge variant="default" data-testid={`resource-premium-badge`}>
                <ShoppingCart className="h-3 w-3" aria-hidden="true" />
                Comprable
            </Badge>
        );
    }

    if (hasPlans) {
        return (
            <Badge variant="secondary" data-testid={`resource-plan-badge`}>
                <Users className="h-3 w-3" aria-hidden="true" />
                Solo por plan
            </Badge>
        );
    }

    return (
        <Badge variant="outline" data-testid={`resource-free-badge`}>
            <Globe className="h-3 w-3" aria-hidden="true" />
            Gratis
        </Badge>
    );
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Recursos', href: '/admin/resources' },
];

export default function ResourcesIndex({
    resources,
}: {
    resources: Resource[];
}) {
    const [search, setSearch] = useState('');
    const [processingResourceId, setProcessingResourceId] = useState<
        number | null
    >(null);

    const filtered = resources.filter((resource) => {
        const term = search.toLowerCase();

        return (
            resource.name.toLowerCase().includes(term) ||
            resource.slug.toLowerCase().includes(term) ||
            (resource.description ?? '').toLowerCase().includes(term) ||
            (resource.category ?? '').toLowerCase().includes(term) ||
            (resource.tags ?? []).some((tag) =>
                tag.toLowerCase().includes(term),
            )
        );
    });

    return (
        <PageShell>
            <PageHeader
                title="Recursos"
                description="Los archivos publicados aquí son visibles en la página de Recursos de cada inquilino (filtrados por los permisos de cada plan). Las filas retiradas siguen visibles para no romper los accesos ya adquiridos."
                actions={
                    <>
                        <div className="relative">
                            <Search
                                className="absolute top-1/2 left-2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <Input
                                data-testid="search-resources-input"
                                aria-label="Buscar recursos"
                                placeholder="Buscar recursos..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-[200px] pl-8"
                            />
                        </div>
                        <Button asChild data-testid="create-resource-btn">
                            <Link href={create().url}>
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                Publicar recurso
                            </Link>
                        </Button>
                    </>
                }
            />

            <details className="rounded-lg border bg-card px-6 py-4">
                <summary
                    className={`cursor-pointer rounded-md text-base font-semibold ${FOCUS_RING_CLASS}`}
                >
                    Semántica de acceso a recursos
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                        ¿Qué significa cada acceso?
                    </span>
                </summary>
                <p className="mt-2 text-sm text-muted-foreground">
                    <code>is_premium = true</code> significa que el recurso se
                    puede comprar individualmente. Los planes dan acceso
                    explícito — no hay jerarquía de planes.
                </p>
                <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className={TABLE_HEADER_ROW_CLASS}>
                                <th className={TABLE_HEADER_CELL_CLASS}>
                                    is_premium
                                </th>
                                <th className={TABLE_HEADER_CELL_CLASS}>
                                    Tiene plan(es)
                                </th>
                                <th className={TABLE_HEADER_CELL_CLASS}>
                                    Significado
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr className="border-b">
                                <td className="px-4 py-3 font-mono text-xs">
                                    false
                                </td>
                                <td className="px-4 py-3 font-mono text-xs">
                                    false
                                </td>
                                <td className="px-4 py-3">Gratis para todos</td>
                            </tr>
                            <tr className="border-b">
                                <td className="px-4 py-3 font-mono text-xs">
                                    false
                                </td>
                                <td className="px-4 py-3 font-mono text-xs">
                                    true
                                </td>
                                <td className="px-4 py-3">
                                    Solo por plan (no comprable)
                                </td>
                            </tr>
                            <tr className="border-b">
                                <td className="px-4 py-3 font-mono text-xs">
                                    true
                                </td>
                                <td className="px-4 py-3 font-mono text-xs">
                                    false
                                </td>
                                <td className="px-4 py-3">Solo comprable</td>
                            </tr>
                            <tr>
                                <td className="px-4 py-3 font-mono text-xs">
                                    true
                                </td>
                                <td className="px-4 py-3 font-mono text-xs">
                                    true
                                </td>
                                <td className="px-4 py-3">
                                    Comprable y por plan
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </details>

            {filtered.length === 0 ? (
                <EmptyState
                    variant="card"
                    icon={resources.length === 0 ? FileText : Search}
                    title={
                        resources.length === 0
                            ? 'Todavía no hay recursos. Publica el primero para hacerlo disponible a inquilinos pagos.'
                            : 'Ningún recurso coincide con tu búsqueda.'
                    }
                />
            ) : (
                <EntityGrid testId="resources-list">
                    {filtered.map((resource) => (
                        <EntityCard
                            key={resource.id}
                            testId={`resource-row-${resource.id}`}
                            title={resource.name}
                            titleTestId={`resource-name-${resource.id}`}
                            icon={FileText}
                            badges={
                                <>
                                    <Badge
                                        variant="outline"
                                        data-testid={`landlord-resource-kind-${resource.id}`}
                                    >
                                        {resource.kind_label ?? 'Otro'}
                                    </Badge>
                                    <AccessBadge
                                        isPremium={resource.is_premium}
                                        hasPlans={
                                            resource.has_plans_assigned ?? false
                                        }
                                    />
                                    {resource.is_active ? (
                                        <StatusBadge
                                            tone="success"
                                            testId={`resource-active-badge-${resource.id}`}
                                        >
                                            Activo
                                        </StatusBadge>
                                    ) : (
                                        <StatusBadge
                                            tone="muted"
                                            testId={`resource-retired-badge-${resource.id}`}
                                        >
                                            Retirado
                                        </StatusBadge>
                                    )}
                                </>
                            }
                            actions={
                                <>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        asChild
                                        data-testid={`edit-resource-btn-${resource.id}`}
                                    >
                                        <Link href={edit(resource.id).url}>
                                            <Pencil
                                                className="h-4 w-4"
                                                aria-hidden="true"
                                            />
                                            Editar
                                        </Link>
                                    </Button>
                                    {resource.is_active && (
                                        <ConfirmDialog
                                            trigger={
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    data-testid={`retire-resource-trigger-${resource.id}`}
                                                >
                                                    <Power
                                                        className="h-4 w-4"
                                                        aria-hidden="true"
                                                    />
                                                    Retirar
                                                </Button>
                                            }
                                            title={
                                                <>
                                                    Retirar &quot;
                                                    {resource.name}&quot;?
                                                </>
                                            }
                                            description="El recurso se ocultará de todos los catálogos de inquilinos. Los accesos existentes y el historial de descargas se conservan — puedes reactivarlo editando el recurso."
                                            confirmLabel="Confirmar"
                                            confirmingLabel="Retirando..."
                                            confirmTestId={`confirm-retire-resource-btn-${resource.id}`}
                                            processing={
                                                processingResourceId ===
                                                resource.id
                                            }
                                            onConfirm={(close) =>
                                                router.delete(
                                                    destroy(resource.id).url,
                                                    {
                                                        onStart: () =>
                                                            setProcessingResourceId(
                                                                resource.id,
                                                            ),
                                                        onError: (errors) => {
                                                            toast.error(
                                                                Object.values(
                                                                    errors,
                                                                )[0] ??
                                                                    'No se pudo retirar el recurso.',
                                                            );
                                                        },
                                                        onSuccess: () =>
                                                            close(),
                                                        onFinish: () =>
                                                            setProcessingResourceId(
                                                                null,
                                                            ),
                                                    },
                                                )
                                            }
                                        />
                                    )}
                                </>
                            }
                        >
                            {resource.cover_url && (
                                <img
                                    src={resource.cover_url}
                                    alt={resource.name}
                                    data-testid={`landlord-resource-cover-${resource.id}`}
                                    className="aspect-[16/9] w-full rounded-md border object-cover"
                                    loading="lazy"
                                />
                            )}
                            {(resource.category ||
                                (resource.tags?.length ?? 0) > 0) && (
                                <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                                    {resource.category && (
                                        <span
                                            data-testid={`landlord-resource-category-${resource.id}`}
                                        >
                                            {resource.category}
                                        </span>
                                    )}
                                    {resource.tags?.map((tag) => (
                                        <Badge
                                            key={tag}
                                            variant="outline"
                                            className="text-xs"
                                        >
                                            #{tag}
                                        </Badge>
                                    ))}
                                </div>
                            )}
                            {resource.included_in_plan_names &&
                                resource.included_in_plan_names.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                        {resource.included_in_plan_names.map(
                                            (name) => (
                                                <Badge
                                                    key={name}
                                                    variant="outline"
                                                    className="text-xs"
                                                >
                                                    {name}
                                                </Badge>
                                            ),
                                        )}
                                    </div>
                                )}
                            <p className="text-sm text-muted-foreground">
                                {resource.slug} · {resource.mime_type} ·{' '}
                                {resource.formatted_file_size ?? '—'}
                            </p>
                            {resource.description && (
                                <p className="line-clamp-2 text-sm text-muted-foreground">
                                    {resource.description}
                                </p>
                            )}
                            {resource.is_premium &&
                                resource.price_cents > 0 && (
                                    <p
                                        className="text-sm font-medium"
                                        data-testid={`resource-price-${resource.id}`}
                                    >
                                        {formatPrice(resource.price_cents)}
                                    </p>
                                )}
                        </EntityCard>
                    ))}
                </EntityGrid>
            )}
        </PageShell>
    );
}

ResourcesIndex.layout = {
    breadcrumbs,
};
