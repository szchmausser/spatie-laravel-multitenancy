import { Head } from '@inertiajs/react';
import { Search, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import { PaymentStatusBadge } from '@/components/payment-status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { EntityCard, EntityGrid } from '@/components/shared/list';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { LabeledActionButton } from '@/components/shared/row-actions';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/ui/status-badge';
import { formatPrice, formatDateTime } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Órdenes', href: '/admin/orders' },
];

type Tenant = {
    id: number;
    name: string;
};

type Plan = {
    id: number;
    name: string;
};

type Resource = {
    id: number;
    name: string;
};

type Payment = {
    id: number;
    status: string;
    transaction_id: string | null;
};

type Order = {
    id: number;
    total_cents: number;
    status: string;
    created_at: string;
    expires_at: string | null;
    tenant: Tenant;
    plan: Plan | null;
    resource: Resource | null;
    payments: Payment[];
};

type OrdersPageProps = {
    orders: Order[];
};

export default function OrdersPage({ orders }: OrdersPageProps) {
    const [filter, setFilter] = useState('');

    const filteredOrders = orders.filter((order) => {
        if (!filter) {
            return true;
        }

        const search = filter.toLowerCase();

        return (
            order.tenant.name.toLowerCase().includes(search) ||
            order.plan?.name?.toLowerCase().includes(search) ||
            order.resource?.name?.toLowerCase().includes(search) ||
            order.id.toString().includes(search)
        );
    });

    return (
        <>
            <Head title="Órdenes" />

            <PageShell>
                <PageHeader
                    title="Órdenes"
                    description="Órdenes de compra creadas por los tenants"
                    actions={
                        <div className="relative">
                            <Search
                                className="absolute top-1/2 left-2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <Input
                                data-testid="orders-search"
                                aria-label="Buscar órdenes"
                                placeholder="Buscar por inquilino, plan o ID..."
                                value={filter}
                                onChange={(e) => setFilter(e.target.value)}
                                className="w-[280px] pl-8"
                            />
                        </div>
                    }
                />

                <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-base font-semibold">Órdenes</h2>
                        <p className="text-sm text-muted-foreground">
                            {filteredOrders.length} orden(es) encontrada(s)
                        </p>
                    </div>

                    {filteredOrders.length === 0 ? (
                        <EmptyState
                            variant="card"
                            icon={ShoppingCart}
                            title="No hay órdenes registradas"
                        />
                    ) : (
                        <EntityGrid>
                            {filteredOrders.map((order) => {
                                const hasPendingPayment = order.payments.some(
                                    (p) =>
                                        p.status === 'pending' &&
                                        p.transaction_id,
                                );
                                const hasVerifiedPayment = order.payments.some(
                                    (p) => p.status === 'verified',
                                );

                                return (
                                    <EntityCard
                                        key={order.id}
                                        title={order.tenant.name}
                                        icon={ShoppingCart}
                                        badges={
                                            <>
                                                <PaymentStatusBadge
                                                    status={order.status}
                                                />
                                                {hasPendingPayment && (
                                                    <StatusBadge tone="attention">
                                                        Pago reportado
                                                    </StatusBadge>
                                                )}
                                                {hasVerifiedPayment && (
                                                    <StatusBadge tone="success">
                                                        Verificado
                                                    </StatusBadge>
                                                )}
                                            </>
                                        }
                                        actions={
                                            <LabeledActionButton
                                                href={`/admin/orders/${order.id}`}
                                            >
                                                Ver detalle
                                            </LabeledActionButton>
                                        }
                                    >
                                        <p className="text-sm text-muted-foreground">
                                            #{order.id} ·{' '}
                                            {order.plan?.name ??
                                                order.resource?.name ??
                                                'Unknown'}{' '}
                                            · {formatPrice(order.total_cents)}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            Creada:{' '}
                                            {formatDateTime(order.created_at)}
                                            {order.expires_at &&
                                                ` · Expira: ${formatDateTime(order.expires_at)}`}
                                        </p>
                                    </EntityCard>
                                );
                            })}
                        </EntityGrid>
                    )}
                </div>
            </PageShell>
        </>
    );
}

OrdersPage.layout = {
    breadcrumbs,
};
