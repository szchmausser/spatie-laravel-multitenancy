import { Link } from '@inertiajs/react';
import {
    Building,
    Calendar,
    CreditCard,
    Database,
    Eye,
    Globe,
    Pencil,
    Plus,
    Search,
} from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/shared/empty-state';
import { EntityCard, EntityGrid } from '@/components/shared/list';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    resolveStatusConfig,
    SUBSCRIPTION_STATUS_CONFIG,
} from '@/lib/status-labels';
import { formatDate } from '@/lib/utils';
import { create, edit, show } from '@/routes/landlord/tenants';
import type { BreadcrumbItem, Subscription } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Inquilinos', href: '/admin/tenants' },
];

type TenantRow = {
    id: number;
    name: string;
    domain: string;
    database: string;
    subscription?: Subscription;
};

export default function TenantIndex({ tenants }: { tenants: TenantRow[] }) {
    const [search, setSearch] = useState('');
    const term = search.toLowerCase();
    const filtered = tenants.filter((tenant) =>
        [
            tenant.name,
            tenant.domain,
            tenant.database,
            tenant.subscription?.plan?.name ?? '',
            tenant.subscription?.status ?? '',
            SUBSCRIPTION_STATUS_CONFIG[tenant.subscription?.status ?? 'unknown']
                ?.label ?? '',
            tenant.subscription ? '' : 'sin suscripción',
        ].some((value) => value.toLowerCase().includes(term)),
    );

    return (
        <PageShell>
            <PageHeader
                title="Inquilinos"
                actions={
                    <>
                        <div className="relative">
                            <Search
                                className="absolute top-1/2 left-2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <Input
                                data-testid="tenant-search-input"
                                aria-label="Buscar inquilinos"
                                placeholder="Buscar inquilinos..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-[240px] pl-8"
                            />
                        </div>
                        <Button asChild data-testid="create-tenant-btn">
                            <Link href={create().url}>
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                Crear inquilino
                            </Link>
                        </Button>
                    </>
                }
            />

            {filtered.length === 0 ? (
                <EmptyState
                    variant="card"
                    icon={tenants.length === 0 ? Building : Search}
                    title={
                        tenants.length === 0
                            ? 'Todavía no hay inquilinos.'
                            : 'Ningún inquilino coincide con tu búsqueda.'
                    }
                />
            ) : (
                <EntityGrid>
                    {filtered.map((tenant) => {
                        const sub = tenant.subscription ?? null;
                        const plan = sub?.plan;
                        const status = sub?.status ?? 'unknown';
                        const statusConfig = resolveStatusConfig(
                            SUBSCRIPTION_STATUS_CONFIG,
                            status,
                        );

                        return (
                            <EntityCard
                                key={tenant.id}
                                testId={`tenant-row-${tenant.id}`}
                                title={tenant.name}
                                titleTestId={`tenant-name-${tenant.id}`}
                                icon={Building}
                                badges={
                                    sub ? (
                                        <StatusBadge
                                            tone={statusConfig.tone}
                                            testId={`tenant-sub-status-${tenant.id}`}
                                        >
                                            {statusConfig.label}
                                        </StatusBadge>
                                    ) : (
                                        <StatusBadge tone="muted">
                                            sin suscripción
                                        </StatusBadge>
                                    )
                                }
                                actions={
                                    <>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                            data-testid={`edit-tenant-btn-${tenant.id}`}
                                        >
                                            <Link href={edit(tenant.id).url}>
                                                <Pencil
                                                    className="h-4 w-4"
                                                    aria-hidden="true"
                                                />
                                                Editar
                                            </Link>
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                            data-testid={`view-tenant-btn-${tenant.id}`}
                                        >
                                            <Link href={show(tenant.id).url}>
                                                <Eye
                                                    className="h-4 w-4"
                                                    aria-hidden="true"
                                                />
                                                Ver
                                            </Link>
                                        </Button>
                                    </>
                                }
                            >
                                <div
                                    className="space-y-2"
                                    data-testid={`tenant-subscription-${tenant.id}`}
                                >
                                    <div className="flex flex-wrap items-center gap-2 text-sm">
                                        <CreditCard
                                            className="h-3.5 w-3.5 text-muted-foreground"
                                            aria-hidden="true"
                                        />
                                        <span
                                            data-testid={`tenant-plan-${tenant.id}`}
                                        >
                                            {plan ? plan.name : 'Sin plan'}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
                                        <span
                                            className="flex items-center gap-1.5"
                                            data-testid={`tenant-domain-${tenant.id}`}
                                        >
                                            <Globe
                                                className="h-3 w-3"
                                                aria-hidden="true"
                                            />
                                            {tenant.domain}
                                        </span>
                                        <span
                                            className="flex items-center gap-1.5"
                                            data-testid={`tenant-database-${tenant.id}`}
                                        >
                                            <Database
                                                className="h-3 w-3"
                                                aria-hidden="true"
                                            />
                                            {tenant.database}
                                        </span>
                                        <span
                                            className="flex items-center gap-1.5"
                                            data-testid={`tenant-sub-ends-${tenant.id}`}
                                        >
                                            <Calendar
                                                className="h-3 w-3"
                                                aria-hidden="true"
                                            />
                                            {sub?.ends_at
                                                ? formatDate(sub.ends_at)
                                                : 'Sin expiración'}
                                        </span>
                                    </div>
                                </div>
                            </EntityCard>
                        );
                    })}
                </EntityGrid>
            )}
        </PageShell>
    );
}

TenantIndex.layout = {
    breadcrumbs,
};
