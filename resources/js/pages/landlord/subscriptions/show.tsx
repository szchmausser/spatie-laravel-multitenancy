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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
    statusVariant,
    SUBSCRIPTION_STATUS_LABELS,
} from '@/lib/subscription-utils';
import { formatPrice, formatDateTime, formatDate } from '@/lib/utils';
import { featureDisplayLabel } from '@/lib/features';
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

    return (
        <div className="p-6">
            <div className="mb-6 flex items-center justify-between">
                <h1 className="text-2xl font-bold">
                    Suscripción #{subscription.id}
                </h1>
                <div className="flex shrink-0 gap-2">
                    <Button variant="outline" asChild>
                        <Link href={subscriptionsIndex().url}>
                            <ArrowLeft className="h-4 w-4" />
                            Volver
                        </Link>
                    </Button>
                </div>
            </div>

            <div className="space-y-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Estado</CardTitle>
                        <CardDescription>
                            Estado actual de la suscripción.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="flex items-center gap-2">
                            <Badge
                                variant={statusVariant(subscription.status)}
                                data-testid="subscription-status"
                            >
                                {SUBSCRIPTION_STATUS_LABELS[
                                    subscription.status
                                ] ?? subscription.status}
                            </Badge>
                        </div>
                        <div className="grid gap-2">
                            <Label className="flex items-center gap-2">
                                <Calendar className="h-4 w-4" />
                                Creada
                            </Label>
                            <div
                                className="flex h-9 w-full items-center rounded-md border border-input bg-muted/30 px-3 text-sm"
                                data-testid="subscription-created"
                            >
                                {formatDateTime(subscription.created_at)}
                            </div>
                        </div>
                        {subscription.trial_ends_at && (
                            <div className="grid gap-2">
                                <Label className="flex items-center gap-2">
                                    <Clock className="h-4 w-4" />
                                    Fin de prueba
                                </Label>
                                <div className="flex h-9 w-full items-center rounded-md border border-input bg-muted/30 px-3 text-sm">
                                    {formatDate(subscription.trial_ends_at)}
                                </div>
                            </div>
                        )}
                        {subscription.ends_at && (
                            <div className="grid gap-2">
                                <Label className="flex items-center gap-2">
                                    <XCircle className="h-4 w-4" />
                                    Termina
                                </Label>
                                <div className="flex h-9 w-full items-center rounded-md border border-input bg-muted/30 px-3 text-sm">
                                    {formatDate(subscription.ends_at)}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Inquilino</CardTitle>
                        <CardDescription>
                            El inquilino que tiene esta suscripción.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {subscription.tenant && (
                            <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                    <Building className="h-4 w-4 text-muted-foreground" />
                                    <a
                                        href={
                                            tenantShow(subscription.tenant.id)
                                                .url
                                        }
                                        className="font-medium hover:underline"
                                        data-testid="subscription-tenant-link"
                                    >
                                        {subscription.tenant.name}
                                    </a>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    {subscription.tenant.domain} ·{' '}
                                    {subscription.tenant.database}
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Plan</CardTitle>
                        <CardDescription>
                            El plan asignado a esta suscripción.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {subscription.plan && (
                            <>
                                <div className="flex items-center gap-2">
                                    <Package className="h-4 w-4 text-muted-foreground" />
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
                                    <Label className="text-xs tracking-wide text-muted-foreground uppercase">
                                        Funciones habilitadas
                                    </Label>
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
                                                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                                                    {featureDisplayLabel(
                                                        feature,
                                                    )}
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

SubscriptionShow.layout = {
    breadcrumbs,
};
