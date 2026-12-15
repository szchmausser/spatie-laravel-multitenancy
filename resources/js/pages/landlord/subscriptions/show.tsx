import { Link } from '@inertiajs/react';
import {
    ArrowLeft,
    Building,
    Package,
    Calendar,
    Clock,
    CheckCircle2,
    XCircle,
} from 'lucide-react';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { SectionCard } from '@/components/shared/section-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { featureDisplayLabel } from '@/lib/features';
import {
    resolveStatusConfig,
    SUBSCRIPTION_STATUS_CONFIG,
} from '@/lib/status-labels';
import { formatPrice, formatDateTime, formatDate } from '@/lib/utils';
import { index as subscriptionsIndex } from '@/routes/landlord/subscriptions';
import { show as tenantShow } from '@/routes/landlord/tenants';
import type { BreadcrumbItem, Subscription } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Suscripciones', href: '/admin/subscriptions' },
    { title: 'Detalles', href: '#' },
];

export default function SubscriptionShow({
    subscription,
}: {
    subscription: Subscription;
}) {
    const features = Object.entries(subscription.plan?.features ?? {})
        .filter(([, enabled]) => enabled)
        .map(([key]) => key);
    const statusConfig = resolveStatusConfig(
        SUBSCRIPTION_STATUS_CONFIG,
        subscription.status,
    );

    return (
        <PageShell>
            <PageHeader
                title={`Suscripción #${subscription.id}`}
                actions={
                    <Button variant="outline" asChild>
                        <Link href={subscriptionsIndex().url}>
                            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                            Volver
                        </Link>
                    </Button>
                }
            />

            <div className="flex flex-col gap-4">
                <SectionCard
                    title="Estado"
                    description="Estado actual de la suscripción."
                >
                    <div className="space-y-4">
                        <StatusBadge
                            tone={statusConfig.tone}
                            testId="subscription-status"
                        >
                            {statusConfig.label}
                        </StatusBadge>
                        <dl className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-1">
                                <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <Calendar
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                    Creada
                                </dt>
                                <dd
                                    className="text-sm font-medium"
                                    data-testid="subscription-created"
                                >
                                    {formatDateTime(subscription.created_at)}
                                </dd>
                            </div>
                            {subscription.trial_ends_at && (
                                <div className="grid gap-1">
                                    <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <Clock
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        Fin de prueba
                                    </dt>
                                    <dd className="text-sm font-medium">
                                        {formatDate(subscription.trial_ends_at)}
                                    </dd>
                                </div>
                            )}
                            {subscription.ends_at && (
                                <div className="grid gap-1">
                                    <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <XCircle
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        Termina
                                    </dt>
                                    <dd className="text-sm font-medium">
                                        {formatDate(subscription.ends_at)}
                                    </dd>
                                </div>
                            )}
                        </dl>
                    </div>
                </SectionCard>

                <SectionCard
                    title="Inquilino"
                    description="El inquilino que tiene esta suscripción."
                >
                    {subscription.tenant && (
                        <div className="space-y-2">
                            <div className="flex items-center gap-2">
                                <Building
                                    className="h-4 w-4 text-muted-foreground"
                                    aria-hidden="true"
                                />
                                <Link
                                    href={
                                        tenantShow(subscription.tenant.id).url
                                    }
                                    className="font-medium hover:underline"
                                    data-testid="subscription-tenant-link"
                                >
                                    {subscription.tenant.name}
                                </Link>
                            </div>
                            <p className="text-sm text-muted-foreground">
                                {subscription.tenant.domain} ·{' '}
                                {subscription.tenant.database}
                            </p>
                        </div>
                    )}
                </SectionCard>

                <SectionCard
                    title="Plan"
                    description="El plan asignado a esta suscripción."
                >
                    {subscription.plan && (
                        <div className="space-y-3">
                            <div className="flex flex-wrap items-center gap-2">
                                <Package
                                    className="h-4 w-4 text-muted-foreground"
                                    aria-hidden="true"
                                />
                                <span
                                    className="font-medium"
                                    data-testid="subscription-plan-name"
                                >
                                    {subscription.plan.name}
                                </span>
                                <Badge variant="outline">
                                    {subscription.plan.slug}
                                </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                                {formatPrice(subscription.plan.price_cents)}
                                /mes
                            </p>
                            {subscription.plan.description && (
                                <p className="max-w-2xl text-sm text-muted-foreground">
                                    {subscription.plan.description}
                                </p>
                            )}
                            <div className="pt-2">
                                <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    Funciones habilitadas
                                </p>
                                {features.length === 0 ? (
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        Sin funciones habilitadas.
                                    </p>
                                ) : (
                                    <ul
                                        className="mt-2 space-y-1"
                                        data-testid="subscription-features"
                                    >
                                        {features.map((feature) => (
                                            <li
                                                key={feature}
                                                className="flex items-center gap-2 text-sm"
                                            >
                                                <CheckCircle2
                                                    className="h-4 w-4 text-success"
                                                    aria-hidden="true"
                                                />
                                                {featureDisplayLabel(feature)}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    )}
                </SectionCard>
            </div>
        </PageShell>
    );
}

SubscriptionShow.layout = {
    breadcrumbs,
};
