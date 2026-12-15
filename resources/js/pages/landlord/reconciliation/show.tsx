import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { PaymentDetailsCard } from '@/components/payment-details-card';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { Button } from '@/components/ui/button';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Dashboard de Conciliación', href: '/admin/reconciliation' },
    { title: 'Detalle del Pago', href: '' },
];

type PaymentShowProps = {
    payment: Record<string, unknown> & { id: number; amount_cents: number };
};

export default function PaymentDetail({ payment }: PaymentShowProps) {
    return (
        <>
            <Head title={`Pago #${payment.id}`} />
            <PageShell density="dense">
                <PageHeader
                    title={`Pago #${payment.id}`}
                    actions={
                        <Button asChild variant="outline">
                            <Link
                                href="/admin/reconciliation"
                                aria-label="Volver al dashboard de conciliación"
                            >
                                <ArrowLeft
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                                Volver
                            </Link>
                        </Button>
                    }
                />

                <PaymentDetailsCard
                    payment={
                        payment as Parameters<
                            typeof PaymentDetailsCard
                        >[0]['payment']
                    }
                    title={`Pago #${payment.id}`}
                />
            </PageShell>
        </>
    );
}

PaymentDetail.layout = {
    breadcrumbs,
};
