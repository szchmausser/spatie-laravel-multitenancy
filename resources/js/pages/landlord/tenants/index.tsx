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
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { statusVariant } from '@/lib/subscription-utils';
import { formatDate } from '@/lib/utils';
import { create, show, edit } from '@/routes/landlord/tenants';
import type { BreadcrumbItem, Subscription } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Inquilinos', href: '/admin/tenants' },
];

const STATUS_LABELS: Record<string, string> = {
    active: 'activo',
    expired: 'expirado',
    cancelled: 'cancelado',
    trialing: 'en prueba',
};

type TenantRow = {
    id: number;
    name: string;
    domain: string;
    database: string;
    subscription?: Subscription;
};

export default function TenantIndex({
    tenants,
}: {
    tenants: TenantRow[];
}) {
    return (
        <div className="p-6">
            <div className="mb-6 flex items-center justify-between">
                <h1 className="text-2xl font-bold">Inquilinos</h1>
                <Button asChild data-testid="create-tenant-btn">
                    <Link href={create().url}>
                        <Plus className="h-4 w-4" />
                        Crear inquilino
                    </Link>
                </Button>
            </div>
            <div className="divide-y rounded-lg border">
                {tenants.length === 0 ? (
                    <p className="p-4 text-gray-500">Todavía no hay inquilinos.</p>
                ) : (
                    tenants.map((tenant) => {
                        const sub = tenant.subscription ?? null;
                        const plan = sub?.plan;
                        const status = sub?.status ?? 'unknown';
                        const variant = statusVariant(sub?.status ?? 'unknown');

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
                                            {STATUS_LABELS[status] ?? status}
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
        </div>
    );
}

TenantIndex.layout = {
    breadcrumbs,
};
