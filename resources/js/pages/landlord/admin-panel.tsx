import { Head, Link, usePage } from '@inertiajs/react';
import { AlertTriangle, Banknote } from 'lucide-react';
import {
    AlertsAttentionBadges,
    PaymentsAttentionBadge,
} from '@/components/landlord/attention-badges';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { Card, CardContent } from '@/components/ui/card';
import { useAlertPolling } from '@/hooks/use-alert-polling';
import { usePaymentNotificationPolling } from '@/hooks/use-payment-notification-polling';
import { ADMIN_NAV_GROUPS } from '@/lib/admin-nav';
import { FOCUS_RING_CLASS } from '@/lib/focus-styles';
import { cn } from '@/lib/utils';
import type { Auth, BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Panel', href: '/admin' }];

type Props = {
    /** Count of payment notifications pending or failed (needs attention). */
    unread_payment_notifications_count: number;
};

export default function AdminPanel({
    unread_payment_notifications_count,
}: Props) {
    const { auth, polling_interval_seconds } = usePage<{
        auth: Auth;
        polling_interval_seconds: number;
    }>().props;
    const { newCount: newAlerts, unreadCount: unreadAlerts } = useAlertPolling(
        auth.unread_system_alerts_count ?? 0,
        auth.unread_unread_system_alerts_count ?? 0,
        polling_interval_seconds,
    );
    const pendingCount = usePaymentNotificationPolling(
        unread_payment_notifications_count,
        polling_interval_seconds,
    );

    const alertsIconClass =
        newAlerts > 0
            ? 'text-destructive'
            : unreadAlerts > 0
              ? 'text-attention'
              : '';

    const alertsSummary =
        [
            newAlerts > 0 ? `${newAlerts} nuevas` : null,
            unreadAlerts > 0 ? `${unreadAlerts} sin leer` : null,
        ]
            .filter((part): part is string => part !== null)
            .join(' · ') || 'Sin alertas nuevas';

    return (
        <>
            <Head title="Panel" />
            <PageShell density="dense">
                <PageHeader
                    title="Panel del landlord"
                    description="Gestiona inquilinos, planes y suscripciones desde un solo lugar."
                />

                <section data-testid="attention-section" className="space-y-2">
                    <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        Necesita atención
                    </h2>
                    <div className="grid gap-2 sm:grid-cols-2">
                        <Link
                            href="/admin/payment-notifications"
                            data-testid="attention-payments"
                            className={cn(
                                'block rounded-lg border p-3 transition-colors hover:bg-muted/40',
                                FOCUS_RING_CLASS,
                                pendingCount > 0
                                    ? 'border-destructive-border bg-destructive-surface'
                                    : 'border-border bg-card',
                            )}
                        >
                            <div className="flex items-center gap-2">
                                <Banknote
                                    className={cn(
                                        'h-4 w-4 shrink-0',
                                        pendingCount > 0 && 'text-destructive',
                                    )}
                                    aria-hidden="true"
                                />
                                <span className="text-sm font-medium">
                                    Pagos sin procesar
                                </span>
                                <PaymentsAttentionBadge count={pendingCount} />
                            </div>
                            <p
                                className={cn(
                                    'mt-1 text-xs',
                                    pendingCount > 0
                                        ? 'text-destructive'
                                        : 'text-muted-foreground',
                                )}
                            >
                                {pendingCount > 0
                                    ? `${pendingCount} sin procesar`
                                    : 'Sin pagos pendientes'}
                            </p>
                        </Link>
                        <Link
                            href="/admin/alerts"
                            data-testid="attention-alerts"
                            className={cn(
                                'block rounded-lg border p-3 transition-colors hover:bg-muted/40',
                                FOCUS_RING_CLASS,
                                newAlerts > 0
                                    ? 'border-destructive-border bg-destructive-surface'
                                    : unreadAlerts > 0
                                      ? 'border-attention-border bg-attention-surface'
                                      : 'border-border bg-card',
                            )}
                        >
                            <div className="flex items-center gap-2">
                                <AlertTriangle
                                    className={cn(
                                        'h-4 w-4 shrink-0',
                                        alertsIconClass,
                                    )}
                                    aria-hidden="true"
                                />
                                <span className="text-sm font-medium">
                                    Alertas
                                </span>
                                <span className="ml-auto flex items-center gap-1">
                                    <AlertsAttentionBadges
                                        newCount={newAlerts}
                                        unreadCount={unreadAlerts}
                                    />
                                </span>
                            </div>
                            <p
                                className={cn(
                                    'mt-1 text-xs',
                                    newAlerts > 0
                                        ? 'text-destructive'
                                        : 'text-muted-foreground',
                                )}
                            >
                                {alertsSummary}
                            </p>
                        </Link>
                    </div>
                    {pendingCount === 0 &&
                        newAlerts === 0 &&
                        unreadAlerts === 0 && (
                            <p
                                data-testid="attention-clear"
                                className="text-sm text-muted-foreground"
                            >
                                Todo está al día — sin pagos pendientes ni
                                alertas nuevas.
                            </p>
                        )}
                </section>

                {/* Attention destinations live in the queue above;
                    this grid shows the remaining destinations. */}
                <div className="grid gap-4 xl:grid-cols-2">
                    {ADMIN_NAV_GROUPS.map((group) => (
                        <div key={group.label} className="space-y-2">
                            <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                {group.label}
                            </h2>
                            <div className="grid gap-2 sm:grid-cols-2">
                                {group.items
                                    .filter((item) => !item.attention)
                                    .map((item) => {
                                        const Icon = item.icon;

                                        return (
                                            <Link
                                                key={item.title}
                                                href={item.href}
                                                data-testid={item.testId}
                                                className={cn(
                                                    'block rounded-lg',
                                                    FOCUS_RING_CLASS,
                                                )}
                                            >
                                                <Card
                                                    density="dense"
                                                    className="gap-0 py-0 transition-colors hover:bg-muted/40"
                                                >
                                                    <CardContent className="flex flex-col gap-1 p-4">
                                                        <div className="flex items-center gap-2">
                                                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                                                                <Icon
                                                                    className="h-4 w-4"
                                                                    aria-hidden="true"
                                                                />
                                                            </span>
                                                            <span className="text-sm font-semibold">
                                                                {item.title}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-muted-foreground">
                                                            {item.description}
                                                        </p>
                                                    </CardContent>
                                                </Card>
                                            </Link>
                                        );
                                    })}
                            </div>
                        </div>
                    ))}
                </div>
            </PageShell>
        </>
    );
}

AdminPanel.layout = {
    breadcrumbs,
};
