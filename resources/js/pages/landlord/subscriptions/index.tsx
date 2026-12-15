import { Link } from '@inertiajs/react';
import {
    Building,
    Calendar,
    Eye,
    Package,
    Receipt,
    Search,
} from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/shared/empty-state';
import { ListCard, ListRow } from '@/components/shared/list';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    resolveStatusConfig,
    SUBSCRIPTION_STATUS_CONFIG,
} from '@/lib/status-labels';
import { formatDateTime } from '@/lib/utils';
import { show } from '@/routes/landlord/subscriptions';
import type { BreadcrumbItem, Subscription } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Suscripciones', href: '/admin/subscriptions' },
];

export default function SubscriptionsIndex({
    subscriptions,
}: {
    subscriptions: Subscription[];
}) {
    const [search, setSearch] = useState('');

    const filtered = subscriptions.filter((sub) => {
        const term = search.toLowerCase();

        return (
            (sub.tenant?.name ?? '').toLowerCase().includes(term) ||
            (sub.plan?.name ?? '').toLowerCase().includes(term) ||
            sub.status.toLowerCase().includes(term) ||
            (SUBSCRIPTION_STATUS_CONFIG[sub.status]?.label ?? '')
                .toLowerCase()
                .includes(term)
        );
    });

    return (
        <PageShell>
            <PageHeader
                title="Suscripciones"
                description="Suscripciones activas e históricas de todos los inquilinos."
                actions={
                    <div className="relative">
                        <Search
                            className="absolute top-1/2 left-2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden="true"
                        />
                        <Input
                            data-testid="search-subscriptions-input"
                            aria-label="Buscar suscripciones"
                            placeholder="Buscar por inquilino, plan o estado..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-[280px] pl-8"
                        />
                    </div>
                }
            />

            <ListCard>
                {filtered.length === 0 ? (
                    <EmptyState
                        icon={subscriptions.length === 0 ? Receipt : Search}
                        title={
                            subscriptions.length === 0
                                ? 'Todavía no hay suscripciones. Asigna un plan a un inquilino para crear la primera.'
                                : 'Ninguna suscripción coincide con tu búsqueda.'
                        }
                    />
                ) : (
                    <div data-testid="subscriptions-list">
                        {filtered.map((sub) => {
                            const statusConfig = resolveStatusConfig(
                                SUBSCRIPTION_STATUS_CONFIG,
                                sub.status,
                            );

                            return (
                                <ListRow
                                    key={sub.id}
                                    testId={`subscription-row-${sub.id}`}
                                    actions={
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                            data-testid={`view-subscription-btn-${sub.id}`}
                                        >
                                            <Link href={show(sub.id).url}>
                                                <Eye
                                                    className="h-4 w-4"
                                                    aria-hidden="true"
                                                />
                                                Ver
                                            </Link>
                                        </Button>
                                    }
                                >
                                    <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Receipt
                                                className="h-4 w-4 text-muted-foreground"
                                                aria-hidden="true"
                                            />
                                            <span
                                                className="font-medium"
                                                data-testid={`subscription-tenant-${sub.id}`}
                                            >
                                                {sub.tenant?.name ??
                                                    'Inquilino desconocido'}
                                            </span>
                                            <StatusBadge
                                                tone={statusConfig.tone}
                                                testId={`subscription-status-${sub.id}`}
                                            >
                                                {statusConfig.label}
                                            </StatusBadge>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                                            <span className="flex items-center gap-1">
                                                <Package
                                                    className="h-3 w-3"
                                                    aria-hidden="true"
                                                />
                                                {sub.plan?.name ??
                                                    'Plan desconocido'}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Building
                                                    className="h-3 w-3"
                                                    aria-hidden="true"
                                                />
                                                {sub.tenant?.domain ?? '—'}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Calendar
                                                    className="h-3 w-3"
                                                    aria-hidden="true"
                                                />
                                                {formatDateTime(sub.created_at)}
                                            </span>
                                        </div>
                                    </div>
                                </ListRow>
                            );
                        })}
                    </div>
                )}
            </ListCard>
        </PageShell>
    );
}

SubscriptionsIndex.layout = {
    breadcrumbs,
};
