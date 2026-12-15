import { Head } from '@inertiajs/react';
import { Banknote, Eye, Search } from 'lucide-react';
import { useState } from 'react';
import { PaymentStatusBadge } from '@/components/payment-status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { ListCard, ListRow } from '@/components/shared/list';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { LabeledActionButton } from '@/components/shared/row-actions';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { formatPrice, formatDateTime } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Pagos', href: '/admin/payments' },
];

type Tenant = {
    id: number;
    name: string;
};

type Plan = { id: number; name: string };
type Resource = { id: number; name: string };
type Order = {
    id: number;
    plan: Plan | null;
    resource: Resource | null;
};

type PagoMovilDetail = {
    phone: string | null;
    bank: string | null;
    rif: string | null;
    payment_date: string | null;
} | null;

type BankTransferDetail = {
    account_number: string | null;
    bank_name: string | null;
    payment_date: string | null;
} | null;

type Verifier = { id: number; name: string; email: string } | null;

type Payment = {
    id: number;
    amount_cents: number;
    status: string;
    payment_method: string | null;
    transaction_id: string | null;
    created_at: string;
    tenant: Tenant;
    order: Order;
    pago_movil_detail: PagoMovilDetail;
    bank_transfer_detail: BankTransferDetail;
    verifier: Verifier;
};

type PaymentsPageProps = {
    payments: Payment[];
};

export default function PaymentsIndexPage({ payments }: PaymentsPageProps) {
    const [filter, setFilter] = useState('');

    const filteredPayments = payments.filter((p) => {
        if (!filter) {
            return true;
        }

        const q = filter.toLowerCase();

        return (
            p.tenant.name.toLowerCase().includes(q) ||
            p.transaction_id?.toLowerCase().includes(q) ||
            p.id.toString().includes(q)
        );
    });

    const paymentMethodLabel = (method: string | null) => {
        if (method === 'pago_movil') {
            return 'PagoMóvil';
        }

        if (method === 'bank_transfer') {
            return 'Transferencia';
        }

        return '—';
    };

    const detailSummary = (payment: Payment) => {
        if (payment.pago_movil_detail) {
            const d = payment.pago_movil_detail;

            return `Tel: ${d.phone ?? '—'} · Banco: ${d.bank ?? '—'}`;
        }

        if (payment.bank_transfer_detail) {
            const d = payment.bank_transfer_detail;

            return `Cta: ${d.account_number ?? '—'} · ${d.bank_name ?? '—'}`;
        }

        return null;
    };

    const buyableLabel = (order: Order) =>
        order.plan?.name ?? order.resource?.name ?? '—';

    return (
        <>
            <Head title="Pagos" />

            <PageShell>
                <PageHeader
                    title="Pagos"
                    description="Todos los pagos reportados por los tenants"
                />

                <ListCard
                    title="Pagos reportados"
                    description={`${filteredPayments.length} pago(s) encontrado(s)`}
                    actions={
                        <div className="flex items-center gap-2">
                            <Search
                                className="h-4 w-4 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <Input
                                aria-label="Buscar pagos"
                                placeholder="Buscar por tenant, referencia o ID..."
                                value={filter}
                                onChange={(e) => setFilter(e.target.value)}
                                className="max-w-sm"
                            />
                        </div>
                    }
                >
                    {filteredPayments.length === 0 ? (
                        <EmptyState
                            icon={Banknote}
                            title="No hay pagos registrados"
                        />
                    ) : (
                        filteredPayments.map((payment) => (
                            <ListRow
                                key={payment.id}
                                actions={
                                    <LabeledActionButton
                                        icon={Eye}
                                        href={`/admin/orders/${payment.order.id}`}
                                    >
                                        Ver orden
                                    </LabeledActionButton>
                                }
                            >
                                <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-medium">
                                            {payment.tenant.name}
                                        </span>
                                        <PaymentStatusBadge
                                            status={payment.status}
                                        />
                                        <Badge
                                            variant="outline"
                                            className="text-xs"
                                        >
                                            {paymentMethodLabel(
                                                payment.payment_method,
                                            )}
                                        </Badge>
                                    </div>

                                    <div className="text-sm text-muted-foreground">
                                        #{payment.id} ·{' '}
                                        {formatPrice(payment.amount_cents)}
                                        {payment.transaction_id && (
                                            <>
                                                {' '}
                                                · Ref: {payment.transaction_id}
                                            </>
                                        )}
                                    </div>

                                    <div className="space-y-0.5 text-xs text-muted-foreground">
                                        <div>
                                            Orden #{payment.order.id} ·{' '}
                                            {buyableLabel(payment.order)}
                                        </div>
                                        <div>
                                            Creado:{' '}
                                            {formatDateTime(payment.created_at)}
                                        </div>
                                        {detailSummary(payment) && (
                                            <div className="text-xs text-muted-foreground/70">
                                                {detailSummary(payment)}
                                            </div>
                                        )}
                                        {payment.verifier && (
                                            <div>
                                                Verificado por:{' '}
                                                {payment.verifier.name}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </ListRow>
                        ))
                    )}
                </ListCard>
            </PageShell>
        </>
    );
}

PaymentsIndexPage.layout = {
    breadcrumbs,
};
