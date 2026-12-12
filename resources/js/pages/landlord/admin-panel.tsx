import { Head, Link, usePage } from '@inertiajs/react';
import { Banknote, Bell } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { useAlertPolling } from '@/hooks/use-alert-polling';
import { usePaymentNotificationPolling } from '@/hooks/use-payment-notification-polling';
import { ADMIN_NAV_GROUPS, type AdminNavItem } from '@/lib/admin-nav';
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

    const getItemDescription = (item: AdminNavItem): string => {
        if (item.attention === 'payments') {
            return pendingCount > 0
                ? `${pendingCount} sin procesar`
                : item.description;
        }

        if (item.attention === 'alerts') {
            return newAlerts > 0
                ? `${newAlerts} nuevas`
                : unreadAlerts > 0
                  ? `${unreadAlerts} sin leer`
                  : item.description;
        }

        return item.description;
    };

    const getItemBadge = (item: AdminNavItem) => {
        if (item.attention === 'payments' && pendingCount > 0) {
            return (
                <Badge
                    variant="destructive"
                    className="ml-auto h-5 min-w-5 rounded-full px-1.5 text-xs font-medium"
                    data-testid="admin-card-payment-notifications-badge"
                >
                    {pendingCount > 99 ? '99+' : pendingCount}
                </Badge>
            );
        }

        if (item.attention === 'alerts') {
            return (
                <>
                    {newAlerts > 0 && (
                        <Badge
                            variant="destructive"
                            className="ml-auto h-5 min-w-5 rounded-full px-1.5 text-xs font-medium"
                            data-testid="admin-card-alerts-new-badge"
                        >
                            {newAlerts > 99 ? '99+' : newAlerts}
                        </Badge>
                    )}
                    {unreadAlerts > 0 && (
                        <Badge
                            variant="outline"
                            className="ml-auto h-5 min-w-5 rounded-full border-amber-300 bg-amber-50 px-1.5 text-xs font-medium text-amber-700"
                            data-testid="admin-card-alerts-unread-badge"
                        >
                            {unreadAlerts > 99 ? '99+' : unreadAlerts}
                        </Badge>
                    )}
                </>
            );
        }

        return undefined;
    };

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
            <div className="flex h-full flex-1 flex-col overflow-auto rounded-lg p-4">
                <h1 className="mb-1 text-2xl font-bold">Panel del landlord</h1>
                <p className="mb-4 text-sm text-muted-foreground">
                    Gestiona inquilinos, planes y suscripciones desde un solo
                    lugar.
                </p>
                <section
                    data-testid="attention-section"
                    className="mb-4 space-y-2"
                >
                    <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        Necesita atención
                    </h2>
                    <div className="grid gap-2 sm:grid-cols-2">
                        <Link
                            href="/admin/payment-notifications"
                            data-testid="attention-payments"
                            className={`block rounded-lg border p-3 transition-colors hover:bg-muted/40 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none ${
                                pendingCount > 0
                                    ? 'border-destructive/40 bg-destructive/5'
                                    : 'border-border bg-card'
                            }`}
                        >
                            <div className="flex items-center gap-2">
                                <Banknote className="h-4 w-4 shrink-0" />
                                <span className="text-sm font-medium">
                                    Pagos sin procesar
                                </span>
                                <Badge
                                    variant={
                                        pendingCount > 0
                                            ? 'destructive'
                                            : 'outline'
                                    }
                                    className="ml-auto h-5 min-w-5 rounded-full px-1.5 text-xs font-medium"
                                >
                                    {pendingCount > 99 ? '99+' : pendingCount}
                                </Badge>
                            </div>
                            <p
                                className={`mt-1 text-xs ${
                                    pendingCount > 0
                                        ? 'text-destructive'
                                        : 'text-muted-foreground'
                                }`}
                            >
                                {pendingCount > 0
                                    ? `${pendingCount} sin procesar`
                                    : 'Sin pagos pendientes'}
                            </p>
                        </Link>
                        <Link
                            href="/admin/alerts"
                            data-testid="attention-alerts"
                            className={`block rounded-lg border p-3 transition-colors hover:bg-muted/40 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none ${
                                newAlerts > 0
                                    ? 'border-destructive/40 bg-destructive/5'
                                    : unreadAlerts > 0
                                      ? 'border-amber-300 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/30'
                                      : 'border-border bg-card'
                            }`}
                        >
                            <div className="flex items-center gap-2">
                                <Bell className="h-4 w-4 shrink-0" />
                                <span className="text-sm font-medium">
                                    Alertas
                                </span>
                                <span className="ml-auto flex items-center gap-1">
                                    {newAlerts > 0 && (
                                        <Badge
                                            variant="destructive"
                                            className="h-5 min-w-5 rounded-full px-1.5 text-xs font-medium"
                                        >
                                            {newAlerts > 99 ? '99+' : newAlerts}
                                        </Badge>
                                    )}
                                    {unreadAlerts > 0 && (
                                        <Badge
                                            variant="outline"
                                            className="h-5 min-w-5 rounded-full border-amber-300 bg-amber-50 px-1.5 text-xs font-medium text-amber-700"
                                        >
                                            {unreadAlerts > 99
                                                ? '99+'
                                                : unreadAlerts}
                                        </Badge>
                                    )}
                                </span>
                            </div>
                            <p
                                className={`mt-1 text-xs ${
                                    newAlerts > 0
                                        ? 'text-destructive'
                                        : 'text-muted-foreground'
                                }`}
                            >
                                {alertsSummary}
                            </p>
                        </Link>
                    </div>
                    {pendingCount === 0 &&
                        newAlerts === 0 &&
                        unreadAlerts === 0 && (
                            <Link
                                href="/admin/reconciliation/pending"
                                data-testid="attention-clear"
                                className="block text-sm text-emerald-700 hover:underline dark:text-emerald-400"
                            >
                                Todo está al día — sin pagos pendientes ni
                                alertas nuevas.
                            </Link>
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
                                        const badge = getItemBadge(item);

                                        return (
                                            <Link
                                                key={item.title}
                                                href={item.href}
                                                data-testid={item.testId}
                                                className="block rounded-lg focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none"
                                            >
                                                <Card className="transition-colors hover:bg-muted/40">
                                                    <CardHeader className="p-3">
                                                        <div className="flex items-center gap-2">
                                                            <Icon className="h-4 w-4 shrink-0" />
                                                            <CardTitle className="text-sm">
                                                                {item.title}
                                                            </CardTitle>
                                                            {badge !==
                                                                undefined &&
                                                                badge}
                                                        </div>
                                                        <CardDescription className="text-xs">
                                                            {getItemDescription(
                                                                item,
                                                            )}
                                                        </CardDescription>
                                                    </CardHeader>
                                                </Card>
                                            </Link>
                                        );
                                    })}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </>
    );
}

AdminPanel.layout = {
    breadcrumbs,
};
