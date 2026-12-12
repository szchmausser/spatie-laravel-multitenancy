import { Link } from '@inertiajs/react';
import {
    Receipt,
    Search,
    Building,
    Package,
    Eye,
    Calendar,
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    statusVariant,
    SUBSCRIPTION_STATUS_LABELS,
} from '@/lib/subscription-utils';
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
            (SUBSCRIPTION_STATUS_LABELS[sub.status] ?? '')
                .toLowerCase()
                .includes(term)
        );
    });

    return (
        <div className="p-6">
            <div className="mb-6 flex items-center justify-between gap-4">
                <h1 className="text-2xl font-bold">Suscripciones</h1>
                <div className="relative shrink-0">
                    <Search className="absolute top-1/2 left-2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        data-testid="search-subscriptions-input"
                        aria-label="Buscar suscripciones"
                        placeholder="Buscar por inquilino, plan o estado..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-[280px] pl-8"
                    />
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Todas las suscripciones</CardTitle>
                    <CardDescription>
                        Suscripciones activas e históricas de todos los
                        inquilinos.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {filtered.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            {subscriptions.length === 0
                                ? 'Todavía no hay suscripciones. Asigna un plan a un inquilino para crear la primera.'
                                : 'Ninguna suscripción coincide con tu búsqueda.'}
                        </p>
                    ) : (
                        <div
                            className="divide-y"
                            data-testid="subscriptions-list"
                        >
                            {filtered.map((sub) => (
                                <div
                                    key={sub.id}
                                    className="flex items-center justify-between py-4"
                                    data-testid={`subscription-row-${sub.id}`}
                                >
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <Receipt className="h-4 w-4 text-muted-foreground" />
                                            <span
                                                className="font-medium"
                                                data-testid={`subscription-tenant-${sub.id}`}
                                            >
                                                {sub.tenant?.name ??
                                                    'Inquilino desconocido'}
                                            </span>
                                            <Badge
                                                variant={statusVariant(
                                                    sub.status,
                                                )}
                                                data-testid={`subscription-status-${sub.id}`}
                                            >
                                                {SUBSCRIPTION_STATUS_LABELS[
                                                    sub.status
                                                ] ?? sub.status}
                                            </Badge>
                                        </div>
                                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                                            <span className="flex items-center gap-1">
                                                <Package className="h-3 w-3" />
                                                {sub.plan?.name ??
                                                    'Plan desconocido'}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Building className="h-3 w-3" />
                                                {sub.tenant?.domain ?? '—'}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Calendar className="h-3 w-3" />
                                                {formatDateTime(sub.created_at)}
                                            </span>
                                        </div>
                                    </div>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        asChild
                                        data-testid={`view-subscription-btn-${sub.id}`}
                                    >
                                        <Link href={show(sub.id).url}>
                                            <Eye className="h-4 w-4" />
                                            Ver
                                        </Link>
                                    </Button>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

SubscriptionsIndex.layout = {
    breadcrumbs,
};
