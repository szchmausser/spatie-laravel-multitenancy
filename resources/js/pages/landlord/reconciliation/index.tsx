import { Head, Link, router } from '@inertiajs/react';
import { Activity, AlertTriangle, Ban, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ReconTabs } from '@/components/landlord/recon-tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';
import type { ReconciliationPageProps } from '@/types/models';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Dashboard de Conciliación', href: '/admin/reconciliation' },
];

const KPI_ICON_CHIP_CLASS =
    'flex h-7 w-7 items-center justify-center rounded-md bg-muted text-foreground';

const KPI_CARD_LINK_CLASS =
    'block rounded-lg border border-transparent transition-colors hover:border-primary/30 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none';

export default function ReconciliationDashboard({
    matchRate,
    autoverifiedToday,
    activeAlerts,
    failedNotifications,
}: ReconciliationPageProps) {
    return (
        <>
            <Head title="Dashboard de Conciliación" />
            <div className="flex h-full flex-1 flex-col gap-4 overflow-x-auto rounded-lg p-4">
                <h1 className="text-2xl font-bold">
                    Dashboard de Conciliación
                </h1>
                <p className="text-sm text-muted-foreground">
                    KPIs de conciliación, pagos pendientes, matcheados y
                    estadísticas.
                </p>

                <ReconTabs active="kpis" />

                {/* ───── KPI Cards ───── */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    {/* Tasa de conciliación */}
                    <Link
                        href="/admin/reconciliation/stats"
                        className={KPI_CARD_LINK_CLASS}
                        aria-label="Ver estadísticas de conciliación"
                    >
                        <Card data-testid="kpi-match-rate">
                            <CardHeader className="pb-2">
                                <CardTitle className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                                    <span className={KPI_ICON_CHIP_CLASS}>
                                        <Activity className="h-4 w-4" />
                                    </span>
                                    Tasa de conciliación
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {matchRate.total > 0 ? (
                                    <>
                                        <p className="text-3xl font-bold">
                                            {matchRate.percentage}%
                                        </p>
                                        <p className="mt-1 text-xs font-semibold text-muted-foreground">
                                            {matchRate.matched} de{' '}
                                            {matchRate.total} conciliados
                                        </p>
                                        <div className="mt-3 space-y-1.5 text-xs">
                                            <div className="flex items-center justify-between text-muted-foreground">
                                                <span className="flex items-center gap-1.5">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                                                    Conciliados
                                                </span>
                                                <span className="font-medium text-foreground">
                                                    {
                                                        matchRate.by_status
                                                            .matched
                                                    }
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between text-muted-foreground">
                                                <span className="flex items-center gap-1.5">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
                                                    Sin coincidencia
                                                </span>
                                                <span className="font-medium text-foreground">
                                                    {
                                                        matchRate.by_status
                                                            .unmatched
                                                    }
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between text-muted-foreground">
                                                <span className="flex items-center gap-1.5">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                                                    Pendientes
                                                </span>
                                                <span className="font-medium text-foreground">
                                                    {
                                                        matchRate.by_status
                                                            .pending
                                                    }
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between text-muted-foreground">
                                                <span className="flex items-center gap-1.5">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground" />
                                                    Duplicados
                                                </span>
                                                <span className="font-medium text-foreground">
                                                    {
                                                        matchRate.by_status
                                                            .duplicate
                                                    }
                                                </span>
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <p className="text-3xl font-bold">N/A</p>
                                )}
                            </CardContent>
                        </Card>
                    </Link>

                    {/* Autoverificados hoy */}
                    <Link
                        href="/admin/reconciliation/matched"
                        className={KPI_CARD_LINK_CLASS}
                        aria-label="Ver pagos matcheados"
                    >
                        <Card data-testid="kpi-autoverified">
                            <CardHeader className="pb-2">
                                <CardTitle className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                                    <span className={KPI_ICON_CHIP_CLASS}>
                                        <ShieldCheck className="h-4 w-4" />
                                    </span>
                                    Autoverificados hoy
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-3xl font-bold">
                                    {autoverifiedToday}
                                </p>
                            </CardContent>
                        </Card>
                    </Link>

                    {/* Alertas activas */}
                    <Link
                        href="/admin/alerts"
                        className={KPI_CARD_LINK_CLASS}
                        aria-label="Ver alertas activas"
                    >
                        <Card
                            data-testid="kpi-alerts"
                            className={cn(
                                activeAlerts > 0 &&
                                    'border-l-4 border-l-destructive',
                            )}
                        >
                            <CardHeader className="pb-2">
                                <CardTitle className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                                    <span className={KPI_ICON_CHIP_CLASS}>
                                        <AlertTriangle className="h-4 w-4" />
                                    </span>
                                    Alertas activas
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p
                                    className={cn(
                                        'text-3xl font-bold',
                                        activeAlerts > 0 && 'text-destructive',
                                    )}
                                >
                                    {activeAlerts}
                                </p>
                            </CardContent>
                        </Card>
                    </Link>

                    {/* Notificaciones fallidas */}
                    <Link
                        href="/admin/payment-notifications?parse_status=failed"
                        className={KPI_CARD_LINK_CLASS}
                        aria-label="Ver notificaciones fallidas"
                    >
                        <Card
                            data-testid="kpi-failed"
                            className={cn(
                                failedNotifications > 0 &&
                                    'border-l-4 border-l-amber-500',
                            )}
                        >
                            <CardHeader className="pb-2">
                                <CardTitle className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                                    <span className={KPI_ICON_CHIP_CLASS}>
                                        <Ban className="h-4 w-4" />
                                    </span>
                                    Notificaciones fallidas
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p
                                    className={cn(
                                        'text-3xl font-bold',
                                        failedNotifications > 0 &&
                                            'text-amber-600 dark:text-amber-400',
                                    )}
                                >
                                    {failedNotifications}
                                </p>
                            </CardContent>
                        </Card>
                    </Link>
                </div>
            </div>
        </>
    );
}

ReconciliationDashboard.layout = {
    breadcrumbs,
};
