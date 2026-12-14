import { Link } from '@inertiajs/react';
import {
    Plus,
    Pencil,
    Eye,
    Building,
    Globe,
    Database,
    CreditCard,
    Calendar,
    Search,
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    statusVariant,
    SUBSCRIPTION_STATUS_LABELS,
} from '@/lib/subscription-utils';
import { formatDate } from '@/lib/utils';
import { create, show, edit } from '@/routes/landlord/tenants';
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
            SUBSCRIPTION_STATUS_LABELS[
                tenant.subscription?.status ?? 'unknown'
            ] ?? '',
            tenant.subscription ? '' : 'sin suscripción',
        ].some((value) => value.toLowerCase().includes(term)),
    );

    return (
        <div className="p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-2xl font-bold">Inquilinos</h1>
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Search className="absolute top-1/2 left-2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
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
                            <Plus className="h-4 w-4" />
                            Crear inquilino
                        </Link>
                    </Button>
                </div>
            </div>
            <Card className="gap-0 overflow-hidden py-0">
                <div className="divide-y">
                    {filtered.length === 0 ? (
                        <p className="p-4 text-gray-500">
                            {tenants.length === 0
                                ? 'Todavía no hay inquilinos.'
                                : 'Ningún inquilino coincide con tu búsqueda.'}
                        </p>
                    ) : (
                        filtered.map((tenant) => {
                            const sub = tenant.subscription ?? null;
                            const plan = sub?.plan;
                            const status = sub?.status ?? 'unknown';
                            const variant = statusVariant(
                                sub?.status ?? 'unknown',
                            );

                            return (
                                <div
                                    key={tenant.id}
                                    className="grid gap-3 p-4 md:grid-cols-[1fr_auto_auto] md:items-center"
                                    data-testid={`tenant-row-${tenant.id}`}
                                >
                                    <div className="space-y-1">
                                        <p
                                            className="flex items-center gap-2 font-medium"
                                            data-testid={`tenant-name-${tenant.id}`}
                                        >
                                            <Building className="h-4 w-4 text-muted-foreground" />
                                            {tenant.name}
                                        </p>
                                        <p
                                            className="flex items-center gap-2 text-sm text-gray-500"
                                            data-testid={`tenant-domain-${tenant.id}`}
                                        >
                                            <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                                            {tenant.domain}
                                        </p>
                                        <p
                                            className="flex items-center gap-2 text-sm text-gray-400"
                                            data-testid={`tenant-database-${tenant.id}`}
                                        >
                                            <Database className="h-3.5 w-3.5 text-muted-foreground" />
                                            {tenant.database}
                                        </p>
                                    </div>

                                    <div
                                        className="flex flex-wrap items-center gap-2 text-sm"
                                        data-testid={`tenant-subscription-${tenant.id}`}
                                    >
                                        <span className="flex items-center gap-1 text-muted-foreground">
                                            <CreditCard className="h-3.5 w-3.5" />
                                            <span
                                                data-testid={`tenant-plan-${tenant.id}`}
                                            >
                                                {plan ? plan.name : 'Sin plan'}
                                            </span>
                                        </span>
                                        {sub ? (
                                            <Badge
                                                variant={variant}
                                                data-testid={`tenant-sub-status-${tenant.id}`}
                                            >
                                                {SUBSCRIPTION_STATUS_LABELS[
                                                    status
                                                ] ?? status}
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline">
                                                sin suscripción
                                            </Badge>
                                        )}
                                        <span
                                            className="flex items-center gap-1 text-xs text-muted-foreground"
                                            data-testid={`tenant-sub-ends-${tenant.id}`}
                                        >
                                            <Calendar className="h-3 w-3" />
                                            {sub?.ends_at
                                                ? formatDate(sub.ends_at)
                                                : 'Sin expiración'}
                                        </span>
                                    </div>

                                    <div className="flex gap-2 md:justify-end">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                            data-testid={`edit-tenant-btn-${tenant.id}`}
                                        >
                                            <Link href={edit(tenant.id).url}>
                                                <Pencil className="h-4 w-4" />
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
                                                <Eye className="h-4 w-4" />
                                                Ver
                                            </Link>
                                        </Button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </Card>
        </div>
    );
}

TenantIndex.layout = {
    breadcrumbs,
};
