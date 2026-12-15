import { Link, Head, router, usePage } from '@inertiajs/react';
import { Eye, Clock, Package, FileText } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { PaymentStatusBadge } from '@/components/payment-status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { ListCard, ListRow } from '@/components/shared/list';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { Button } from '@/components/ui/button';
import { formatPrice, formatDateTime } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';

type Order = {
    id: number;
    total_cents: number;
    status: string;
    expires_at: string | null;
    created_at: string;
    buyable_type: string;
    plan?: { id: number; name: string } | null;
    resource?: { id: number; name: string } | null;
    payments: Array<{
        id: number;
        amount_cents: number;
        status: string;
        payment_method: string;
    }>;
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Billing', href: '/billing' },
    { title: 'Orders', href: '/billing/orders' },
];

export default function OrdersIndex({ orders }: { orders: Order[] }) {
    const { url } = usePage();
    const hasReloaded = useRef(false);

    useEffect(() => {
        if (!hasReloaded.current && url.includes('refresh=1')) {
            hasReloaded.current = true;
            router.reload({ only: ['orders'] });
        }
    }, [url]);

    return (
        <>
            <Head title="Orders" />
            <PageShell>
                <PageHeader
                    title="Orders"
                    description="View your orders and payment history."
                />

                <ListCard
                    title="Your Orders"
                    description="All purchase orders and their payment status."
                >
                    {orders.length === 0 ? (
                        <EmptyState title="No orders yet. Purchase a plan or resource to get started." />
                    ) : (
                        <div className="divide-y" data-testid="orders-list">
                            {orders.map((order) => {
                                return (
                                    <ListRow
                                        key={order.id}
                                        testId={`order-row-${order.id}`}
                                        actions={
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                asChild
                                                data-testid={`view-order-btn-${order.id}`}
                                            >
                                                <Link
                                                    href={`/billing/orders/${order.id}`}
                                                >
                                                    <Eye className="h-4 w-4" />
                                                    View
                                                </Link>
                                            </Button>
                                        }
                                    >
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                {order.plan ? (
                                                    <Package className="h-4 w-4 text-muted-foreground" />
                                                ) : (
                                                    <FileText className="h-4 w-4 text-muted-foreground" />
                                                )}
                                                <span className="font-medium">
                                                    {order.plan?.name ??
                                                        order.resource?.name ??
                                                        'Unknown'}
                                                </span>
                                                <PaymentStatusBadge
                                                    status={order.status}
                                                />
                                            </div>
                                            <div className="flex items-center gap-3 text-sm text-muted-foreground">
                                                <span>
                                                    Total:{' '}
                                                    {formatPrice(
                                                        order.total_cents,
                                                    )}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <Clock className="h-3 w-3" />
                                                    Creada:{' '}
                                                    {formatDateTime(
                                                        order.created_at,
                                                    )}
                                                </span>
                                                {order.expires_at && (
                                                    <span className="flex items-center gap-1">
                                                        <Clock className="h-3 w-3" />
                                                        Expira:{' '}
                                                        {formatDateTime(
                                                            order.expires_at,
                                                        )}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </ListRow>
                                );
                            })}
                        </div>
                    )}
                </ListCard>
            </PageShell>
        </>
    );
}

OrdersIndex.layout = {
    breadcrumbs,
};
