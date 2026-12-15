import { Head, router } from '@inertiajs/react';
import {
    CheckCircle2,
    ClipboardList,
    Receipt,
    TrendingDown,
    TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/shared/empty-state';
import { Field } from '@/components/shared/field';
import { ListCard, ListRow } from '@/components/shared/list';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { SectionCard } from '@/components/shared/section-card';
import {
    Table,
    TableCard,
    TableCell,
    TableHeaderCell,
    TableHeaderRow,
    TableRow,
} from '@/components/shared/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { KpiCard } from '@/components/ui/kpi-card';
import { StatusBadge } from '@/components/ui/status-badge';
import { ORDER_STATUS_CONFIG, resolveStatusConfig } from '@/lib/status-labels';
import { formatPrice, formatDateTime } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Ventas', href: '/admin/sales' },
];

type KpiData = {
    totalRevenue: number;
    paidOrders: number;
    averageOrderValue: number;
    canceledAmount: number;
    totalOrders: number;
    changes: {
        totalRevenue: number;
        paidOrders: number;
        averageOrderValue: number;
        canceledAmount: number;
        totalOrders: number;
    };
};

type RevenueByMethodItem = {
    method: string;
    amount_cents: number;
    percentage: number;
};

type RevenueByTypeItem = {
    type: string;
    amount_cents: number;
    percentage: number;
};

type TopPlanItem = {
    plan: { id: number; name: string };
    order_count: number;
    revenue_cents: number;
};

type TopResourceItem = {
    resource: { id: number; name: string };
    order_count: number;
    revenue_cents: number;
};

type MonthlyEvolutionItem = {
    month: string;
    revenue_cents: number;
};

type RecentOrderItem = {
    id: number;
    total_cents: number;
    status: string;
    created_at: string;
    tenant: { id: number; name: string };
    buyable: { name: string } | null;
    buyable_type: string;
};

type Props = {
    kpis: KpiData;
    revenueByMethod: RevenueByMethodItem[];
    revenueByType: RevenueByTypeItem[];
    topPlans: TopPlanItem[];
    topResources: TopResourceItem[];
    monthlyEvolution: MonthlyEvolutionItem[];
    recentOrders: RecentOrderItem[];
    revenueVsCancellations: { revenue_cents: number; canceled_cents: number };
    filters: { from: string | null; to: string | null };
};

function methodLabel(method: string): string {
    return method === 'pago_movil' ? 'PagoMóvil' : 'Bank Transfer';
}

function trendFromChange(change: number): 'up' | 'down' | 'neutral' {
    if (change > 0) {
        return 'up';
    }

    if (change < 0) {
        return 'down';
    }

    return 'neutral';
}

export default function SalesPage({
    kpis,
    revenueByMethod,
    revenueByType,
    topPlans,
    topResources,
    monthlyEvolution,
    recentOrders,
    revenueVsCancellations,
    filters,
}: Props) {
    const [from, setFrom] = useState(filters.from ?? '');
    const [to, setTo] = useState(filters.to ?? '');

    const applyFilter = (): void => {
        router.get(
            '/admin/sales',
            { from, to },
            { preserveState: true, replace: true },
        );
    };

    const clearFilter = (): void => {
        setFrom('');
        setTo('');
        router.get('/admin/sales');
    };

    return (
        <>
            <Head title="Panel de ventas" />

            <PageShell>
                <PageHeader
                    title="Panel de ventas"
                    description="KPIs de ingresos, desgloses y tendencias de todos los inquilinos"
                />

                {/* Date Range Filter */}
                <SectionCard
                    title="Rango de fechas"
                    description="Filtra todas las estadísticas por rango de fechas. Déjalo vacío para todo el período."
                >
                    <div className="flex flex-wrap items-end gap-3">
                        <Field label="Desde" id="filter-from" className="w-44">
                            <Input
                                type="date"
                                data-testid="filter-from"
                                value={from}
                                onChange={(e) => setFrom(e.target.value)}
                            />
                        </Field>
                        <Field label="Hasta" id="filter-to" className="w-44">
                            <Input
                                type="date"
                                data-testid="filter-to"
                                value={to}
                                onChange={(e) => setTo(e.target.value)}
                            />
                        </Field>
                        <Button
                            data-testid="filter-apply"
                            onClick={applyFilter}
                        >
                            Aplicar
                        </Button>
                        {(filters.from || filters.to) && (
                            <Button
                                variant="outline"
                                data-testid="filter-clear"
                                onClick={clearFilter}
                            >
                                Limpiar
                            </Button>
                        )}
                    </div>
                </SectionCard>

                {/* KPI Cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                    <KpiCard
                        label="Ingresos totales"
                        value={formatPrice(kpis.totalRevenue)}
                        change={kpis.changes.totalRevenue}
                        trend={trendFromChange(kpis.changes.totalRevenue)}
                        icon={TrendingUp}
                    />
                    <KpiCard
                        label="Órdenes pagadas"
                        value={kpis.paidOrders.toString()}
                        change={kpis.changes.paidOrders}
                        trend={trendFromChange(kpis.changes.paidOrders)}
                        icon={CheckCircle2}
                    />
                    <KpiCard
                        label="Valor promedio por orden"
                        value={formatPrice(kpis.averageOrderValue)}
                        change={kpis.changes.averageOrderValue}
                        trend={trendFromChange(kpis.changes.averageOrderValue)}
                        icon={Receipt}
                    />
                    <KpiCard
                        label="Monto cancelado"
                        value={formatPrice(kpis.canceledAmount)}
                        change={kpis.changes.canceledAmount}
                        trend={trendFromChange(kpis.changes.canceledAmount)}
                        icon={TrendingDown}
                        tone="error"
                    />
                    <KpiCard
                        label="Órdenes totales"
                        value={kpis.totalOrders.toString()}
                        change={kpis.changes.totalOrders}
                        trend={trendFromChange(kpis.changes.totalOrders)}
                        icon={ClipboardList}
                    />
                </div>

                {/* Revenue vs Cancellations */}
                <div className="grid gap-4 sm:grid-cols-2">
                    <KpiCard
                        label="Ingresos verificados"
                        value={formatPrice(
                            revenueVsCancellations.revenue_cents,
                        )}
                        icon={TrendingUp}
                        tone="success"
                        testId="revenue-summary"
                    />
                    <KpiCard
                        label="Monto cancelado"
                        value={formatPrice(
                            revenueVsCancellations.canceled_cents,
                        )}
                        icon={TrendingDown}
                        tone="error"
                        testId="cancelled-summary"
                    />
                </div>

                {/* Revenue Breakdowns */}
                <div className="grid gap-4 lg:grid-cols-2">
                    {/* Revenue by Payment Method */}
                    <TableCard title="Ingresos por método de pago">
                        {revenueByMethod.length === 0 ? (
                            <EmptyState title="Sin datos" />
                        ) : (
                            <div data-testid="revenue-by-method-table">
                                <Table>
                                    <thead>
                                        <TableHeaderRow>
                                            <TableHeaderCell>
                                                Método
                                            </TableHeaderCell>
                                            <TableHeaderCell align="right">
                                                Monto
                                            </TableHeaderCell>
                                            <TableHeaderCell align="right">
                                                %
                                            </TableHeaderCell>
                                        </TableHeaderRow>
                                    </thead>
                                    <tbody>
                                        {revenueByMethod.map((item) => (
                                            <TableRow key={item.method}>
                                                <TableCell>
                                                    {methodLabel(item.method)}
                                                </TableCell>
                                                <TableCell
                                                    align="right"
                                                    className="font-medium"
                                                >
                                                    {formatPrice(
                                                        item.amount_cents,
                                                    )}
                                                </TableCell>
                                                <TableCell
                                                    align="right"
                                                    className="text-muted-foreground"
                                                >
                                                    {item.percentage}%
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>
                        )}
                    </TableCard>

                    {/* Revenue by Type */}
                    <TableCard title="Ingresos por tipo">
                        {revenueByType.length === 0 ? (
                            <EmptyState title="Sin datos" />
                        ) : (
                            <div data-testid="revenue-by-type-table">
                                <Table>
                                    <thead>
                                        <TableHeaderRow>
                                            <TableHeaderCell>
                                                Tipo
                                            </TableHeaderCell>
                                            <TableHeaderCell align="right">
                                                Monto
                                            </TableHeaderCell>
                                            <TableHeaderCell align="right">
                                                %
                                            </TableHeaderCell>
                                        </TableHeaderRow>
                                    </thead>
                                    <tbody>
                                        {revenueByType.map((item) => (
                                            <TableRow key={item.type}>
                                                <TableCell className="capitalize">
                                                    {item.type}
                                                </TableCell>
                                                <TableCell
                                                    align="right"
                                                    className="font-medium"
                                                >
                                                    {formatPrice(
                                                        item.amount_cents,
                                                    )}
                                                </TableCell>
                                                <TableCell
                                                    align="right"
                                                    className="text-muted-foreground"
                                                >
                                                    {item.percentage}%
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>
                        )}
                    </TableCard>
                </div>

                {/* Top Selling Items */}
                <div className="grid gap-4 lg:grid-cols-2">
                    {/* Top Plans */}
                    <TableCard
                        title="Planes principales"
                        description="Por cantidad de órdenes pagadas"
                    >
                        {topPlans.length === 0 ? (
                            <EmptyState title="Sin datos" />
                        ) : (
                            <div data-testid="top-plans-table">
                                <Table>
                                    <thead>
                                        <TableHeaderRow>
                                            <TableHeaderCell>#</TableHeaderCell>
                                            <TableHeaderCell>
                                                Plan
                                            </TableHeaderCell>
                                            <TableHeaderCell align="right">
                                                Órdenes
                                            </TableHeaderCell>
                                            <TableHeaderCell align="right">
                                                Ingresos
                                            </TableHeaderCell>
                                        </TableHeaderRow>
                                    </thead>
                                    <tbody>
                                        {topPlans.map((item, idx) => (
                                            <TableRow key={item.plan.id}>
                                                <TableCell className="text-muted-foreground">
                                                    {idx + 1}
                                                </TableCell>
                                                <TableCell>
                                                    {item.plan.name}
                                                </TableCell>
                                                <TableCell align="right">
                                                    {item.order_count}
                                                </TableCell>
                                                <TableCell
                                                    align="right"
                                                    className="font-medium"
                                                >
                                                    {formatPrice(
                                                        item.revenue_cents,
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>
                        )}
                    </TableCard>

                    {/* Top Resources */}
                    <TableCard
                        title="Recursos principales"
                        description="Por cantidad de órdenes pagadas"
                    >
                        {topResources.length === 0 ? (
                            <EmptyState title="Sin datos" />
                        ) : (
                            <div data-testid="top-resources-table">
                                <Table>
                                    <thead>
                                        <TableHeaderRow>
                                            <TableHeaderCell>#</TableHeaderCell>
                                            <TableHeaderCell>
                                                Recurso
                                            </TableHeaderCell>
                                            <TableHeaderCell align="right">
                                                Órdenes
                                            </TableHeaderCell>
                                            <TableHeaderCell align="right">
                                                Ingresos
                                            </TableHeaderCell>
                                        </TableHeaderRow>
                                    </thead>
                                    <tbody>
                                        {topResources.map((item, idx) => (
                                            <TableRow key={item.resource.id}>
                                                <TableCell className="text-muted-foreground">
                                                    {idx + 1}
                                                </TableCell>
                                                <TableCell>
                                                    {item.resource.name}
                                                </TableCell>
                                                <TableCell align="right">
                                                    {item.order_count}
                                                </TableCell>
                                                <TableCell
                                                    align="right"
                                                    className="font-medium"
                                                >
                                                    {formatPrice(
                                                        item.revenue_cents,
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>
                        )}
                    </TableCard>
                </div>

                {/* Monthly Evolution */}
                <TableCard
                    title="Evolución mensual"
                    description="Ingresos verificados agrupados por mes"
                >
                    {monthlyEvolution.length === 0 ? (
                        <EmptyState title="Sin datos" />
                    ) : (
                        <div data-testid="monthly-evolution-table">
                            <Table>
                                <thead>
                                    <TableHeaderRow>
                                        <TableHeaderCell>Mes</TableHeaderCell>
                                        <TableHeaderCell align="right">
                                            Ingresos
                                        </TableHeaderCell>
                                    </TableHeaderRow>
                                </thead>
                                <tbody>
                                    {monthlyEvolution.map((item) => (
                                        <TableRow key={item.month}>
                                            <TableCell>{item.month}</TableCell>
                                            <TableCell
                                                align="right"
                                                className="font-medium"
                                            >
                                                {formatPrice(
                                                    item.revenue_cents,
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </tbody>
                            </Table>
                        </div>
                    )}
                </TableCard>

                {/* Recent Orders */}
                <ListCard
                    title="Órdenes recientes"
                    description="Últimas 10 órdenes de todos los inquilinos"
                >
                    {recentOrders.length === 0 ? (
                        <EmptyState title="Sin órdenes encontradas" />
                    ) : (
                        <div
                            className="divide-y"
                            data-testid="recent-orders-list"
                        >
                            {recentOrders.map((order) => {
                                const status = resolveStatusConfig(
                                    ORDER_STATUS_CONFIG,
                                    order.status,
                                );

                                return (
                                    <ListRow key={order.id}>
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-medium">
                                                    {order.tenant.name}
                                                </span>
                                                <StatusBadge tone={status.tone}>
                                                    {status.label}
                                                </StatusBadge>
                                            </div>
                                            <div className="text-sm text-muted-foreground">
                                                {order.buyable?.name ??
                                                    'Desconocido'}{' '}
                                                ·{' '}
                                                {formatPrice(order.total_cents)}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {formatDateTime(
                                                    order.created_at,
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

SalesPage.layout = {
    breadcrumbs,
};
