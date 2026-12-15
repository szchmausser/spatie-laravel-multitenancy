import { Head } from '@inertiajs/react';
import { Activity, AlertTriangle, Ban, ShieldCheck } from 'lucide-react';
import { ReconTabs } from '@/components/landlord/recon-tabs';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { KpiCard } from '@/components/ui/kpi-card';
import type { BreadcrumbItem } from '@/types';
import type { ReconciliationPageProps } from '@/types/models';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Dashboard de Conciliación', href: '/admin/reconciliation' },
];

export default function ReconciliationDashboard({
    matchRate,
    autoverifiedToday,
    activeAlerts,
    failedNotifications,
}: ReconciliationPageProps) {
    return (
        <>
            <Head title="Dashboard de Conciliación" />
            <PageShell density="dense">
                <PageHeader
                    title="Dashboard de Conciliación"
                    description="KPIs de conciliación, pagos pendientes, conciliados y estadísticas."
                />

                <ReconTabs active="kpis" />

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <KpiCard
                        label="Tasa de conciliación"
                        value={
                            matchRate.total > 0
                                ? `${matchRate.percentage}%`
                                : 'N/A'
                        }
                        testId="kpi-match-rate"
                        href="/admin/reconciliation/stats"
                        linkLabel="Ver estadísticas de conciliación"
                        icon={Activity}
                    >
                        {matchRate.total > 0 && (
                            <>
                                <p className="text-xs font-semibold text-muted-foreground">
                                    {matchRate.matched} de {matchRate.total}{' '}
                                    conciliados
                                </p>
                                <div className="mt-1 space-y-1.5 text-xs">
                                    <div className="flex items-center justify-between text-muted-foreground">
                                        <span className="flex items-center gap-1.5">
                                            <span className="h-1.5 w-1.5 rounded-full bg-success" />
                                            Conciliados
                                        </span>
                                        <span className="font-medium text-foreground">
                                            {matchRate.by_status.matched}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-muted-foreground">
                                        <span className="flex items-center gap-1.5">
                                            <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
                                            Sin coincidencia
                                        </span>
                                        <span className="font-medium text-foreground">
                                            {matchRate.by_status.unmatched}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-muted-foreground">
                                        <span className="flex items-center gap-1.5">
                                            <span className="h-1.5 w-1.5 rounded-full bg-attention" />
                                            Pendientes
                                        </span>
                                        <span className="font-medium text-foreground">
                                            {matchRate.by_status.pending}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-muted-foreground">
                                        <span className="flex items-center gap-1.5">
                                            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground" />
                                            Duplicados
                                        </span>
                                        <span className="font-medium text-foreground">
                                            {matchRate.by_status.duplicate}
                                        </span>
                                    </div>
                                </div>
                            </>
                        )}
                    </KpiCard>

                    <KpiCard
                        label="Autoverificados hoy"
                        value={String(autoverifiedToday)}
                        testId="kpi-autoverified"
                        href="/admin/reconciliation/matched"
                        linkLabel="Ver pagos conciliados"
                        icon={ShieldCheck}
                        tone={autoverifiedToday > 0 ? 'success' : 'neutral'}
                    />

                    <KpiCard
                        label="Alertas activas"
                        value={String(activeAlerts)}
                        testId="kpi-alerts"
                        href="/admin/alerts"
                        linkLabel="Ver alertas activas"
                        icon={AlertTriangle}
                        tone={activeAlerts > 0 ? 'error' : 'neutral'}
                    />

                    <KpiCard
                        label="Notificaciones fallidas"
                        value={String(failedNotifications)}
                        testId="kpi-failed"
                        href="/admin/payment-notifications?parse_status=failed"
                        linkLabel="Ver notificaciones fallidas"
                        icon={Ban}
                        tone={failedNotifications > 0 ? 'attention' : 'neutral'}
                    />
                </div>
            </PageShell>
        </>
    );
}

ReconciliationDashboard.layout = {
    breadcrumbs,
};
