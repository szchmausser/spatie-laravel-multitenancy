import { Head } from '@inertiajs/react';
import { Search, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import { PaymentStatusBadge } from '@/components/payment-status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { ListCard, ListRow } from '@/components/shared/list';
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
                />

                <ListCard
                    title="Órdenes"
                    description={`${filteredOrders.length} orden(es) encontrada(s)`}
                    actions={
                        <div className="flex items-center gap-2">
                            <Search
                                className="h-4 w-4 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <Input
                                data-testid="orders-search"
                                aria-label="Buscar órdenes"
                                placeholder="Buscar por inquilino, plan o ID..."
                                value={filter}
                                onChange={(e) => setFilter(e.target.value)}
                                className="max-w-sm"
                            />
                        </div>
                    }
                >
                    {filteredOrders.length === 0 ? (
                        <EmptyState
                            icon={ShoppingCart}
                            title="No hay órdenes registradas"
                        />
                    ) : (
                        filteredOrders.map((order) => {
                            const hasPendingPayment = order.payments.some(
                                (p) =>
                                    p.status === 'pending' && p.transaction_id,
                            );
                            const hasVerifiedPayment = order.payments.some(
                                (p) => p.status === 'verified',
                            );

                            return (
                                <ListRow
                                    key={order.id}
                                    actions={
                                        <LabeledActionButton
                                            href={`/admin/orders/${order.id}`}
                                        >
                                            Ver detalle
                                        </LabeledActionButton>
                                    }
                                >
                                    <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-medium">
                                                {order.tenant.name}
                                            </span>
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
                                        </div>
                                        <div className="text-sm text-muted-foreground">
                                            #{order.id} ·{' '}
                                            {order.plan?.name ??
                                                order.resource?.name ??
                                                'Unknown'}{' '}
                                            · {formatPrice(order.total_cents)}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            Creada:{' '}
                                            {formatDateTime(order.created_at)}
                                            {order.expires_at &&
                                                ` · Expira: ${formatDateTime(order.expires_at)}`}
                                        </div>
                                    </div>
                                </ListRow>
                            );
                        })
                    )}
                </ListCard>
            </PageShell>
        </>
    );
}

OrdersPage.layout = {
    breadcrumbs,
};
