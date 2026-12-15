import { Link, Head, router, usePage } from '@inertiajs/react';
import { Eye, Clock, Package, FileText } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { PaymentStatusBadge } from '@/components/payment-status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { EntityCard, EntityGrid } from '@/components/shared/list';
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

                <div className="space-y-3">
                    <div>
                        <h2 className="text-base font-semibold">Your Orders</h2>
                        <p className="text-sm text-muted-foreground">
                            All purchase orders and their payment status.
                        </p>
                    </div>

                    {orders.length === 0 ? (
                        <EmptyState
                            variant="card"
                            title="No orders yet. Purchase a plan or resource to get started."
                        />
                    ) : (
                        <EntityGrid testId="orders-list">
                            {orders.map((order) => {
                                const Icon = order.plan ? Package : FileText;

                                return (
                                    <EntityCard
                                        key={order.id}
                                        testId={`order-row-${order.id}`}
                                        title={
                                            order.plan?.name ??
                                            order.resource?.name ??
                                            'Unknown'
                                        }
                                        icon={Icon}
                                        badges={
                                            <PaymentStatusBadge
                                                status={order.status}
                                            />
                                        }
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
                                                    <Eye
                                                        className="h-4 w-4"
                                                        aria-hidden="true"
                                                    />
                                                    View
                                                </Link>
                                            </Button>
                                        }
                                    >
                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                                            <span>
                                                Total:{' '}
                                                {formatPrice(order.total_cents)}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Clock
                                                    className="h-3 w-3"
                                                    aria-hidden="true"
                                                />
                                                Creada:{' '}
                                                {formatDateTime(
                                                    order.created_at,
                                                )}
                                            </span>
                                            {order.expires_at && (
                                                <span className="flex items-center gap-1">
                                                    <Clock
                                                        className="h-3 w-3"
                                                        aria-hidden="true"
                                                    />
                                                    Expira:{' '}
                                                    {formatDateTime(
                                                        order.expires_at,
                                                    )}
                                                </span>
                                            )}
                                        </div>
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

OrdersIndex.layout = {
    breadcrumbs,
};
