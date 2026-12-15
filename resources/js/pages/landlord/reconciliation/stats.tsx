import { Head, router, usePoll } from '@inertiajs/react';
import { Banknote, BarChart3 } from 'lucide-react';
import { useState } from 'react';
import { FilterActions, FilterCard } from '@/components/landlord/filter-bar';
import { ReconTabs } from '@/components/landlord/recon-tabs';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { PollingIndicator } from '@/components/shared/polling-indicator';
import { SectionCard } from '@/components/shared/section-card';
import {
    Table,
    TableCard,
    TableCell,
    TableHeaderCell,
    TableHeaderRow,
    TableRow,
} from '@/components/shared/table';
import { Input } from '@/components/ui/input';
import { KpiCard } from '@/components/ui/kpi-card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    PAYMENT_STATUS_CONFIG,
    resolveStatusConfig,
} from '@/lib/status-labels';
import { formatPrice } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';
import type { ReconciliationStats } from '@/types/models';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Dashboard de Conciliación', href: '/admin/reconciliation' },
    { title: 'Estadísticas', href: '/admin/reconciliation/stats' },
];

const BANK_OPTIONS = [
    { value: '_all', label: 'Todos los bancos' },
    { value: 'bdv', label: 'Banco de Venezuela (BDV)' },
    { value: 'bnc', label: 'Banco Nacional de Crédito (BNC)' },
];

type StatsPageProps = {
    stats: ReconciliationStats;
    filters: {
        from: string | null;
        to: string | null;
        bank_code: string | null;
        tenant_id: string | null;
    };
    tenants: Record<string, string>;
    pollingInterval: number;
};

export default function ReconciliationStatsPage({
    stats,
    filters,
    tenants,
    pollingInterval,
}: StatsPageProps) {
    const [from, setFrom] = useState(filters.from ?? '');
    const [to, setTo] = useState(filters.to ?? '');
    const [bankCode, setBankCode] = useState(filters.bank_code ?? '');
    const [tenantId, setTenantId] = useState(filters.tenant_id ?? '');

    const resolvedTenantId = tenantId === '_all' ? '' : tenantId;
    const resolvedBankCode = bankCode === '_all' ? '' : bankCode;

    usePoll(pollingInterval > 0 ? pollingInterval * 1000 : 0, {
        only: ['stats', 'filters'],
    });

    function applyFilters() {
        const params: Record<string, string> = {};

        if (from) {
            params.from = from;
        }

        if (to) {
            params.to = to;
        }

        if (resolvedBankCode) {
            params.bank_code = resolvedBankCode;
        }

        if (resolvedTenantId) {
            params.tenant_id = resolvedTenantId;
        }

        router.get('/admin/reconciliation/stats', params, {
            preserveState: true,
            preserveScroll: true,
        });
    }

    function clearFilters() {
        setFrom('');
        setTo('');
        setBankCode('');
        setTenantId('');

        router.get(
            '/admin/reconciliation/stats',
            {},
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    }

    const hasFilters = from || to || bankCode || tenantId;

    return (
        <>
            <Head title="Estadísticas de Conciliación" />
            <PageShell density="dense">
                <PageHeader
                    title="Estadísticas"
                    description="Resumen agregado de pagos y conciliaciones."
                    actions={
                        pollingInterval > 0 ? (
                            <PollingIndicator seconds={pollingInterval} />
                        ) : undefined
                    }
                />

                <ReconTabs active="stats" />

                <FilterCard
                    actions={
                        <FilterActions
                            onApply={applyFilters}
                            onClear={hasFilters ? clearFilters : undefined}
                        />
                    }
                >
                    <div className="w-[160px]">
                        <label
                            htmlFor="filter-from"
                            className="mb-1 block text-xs font-medium text-muted-foreground"
                        >
                            Desde
                        </label>
                        <Input
                            id="filter-from"
                            type="date"
                            value={from}
                            onChange={(e) => setFrom(e.target.value)}
                        />
                    </div>
                    <div className="w-[160px]">
                        <label
                            htmlFor="filter-to"
                            className="mb-1 block text-xs font-medium text-muted-foreground"
                        >
                            Hasta
                        </label>
                        <Input
                            id="filter-to"
                            type="date"
                            value={to}
                            onChange={(e) => setTo(e.target.value)}
                        />
                    </div>
                    <div className="w-[180px]">
                        <label
                            htmlFor="filter-bank"
                            className="mb-1 block text-xs font-medium text-muted-foreground"
                        >
                            Banco
                        </label>
                        <Select value={bankCode} onValueChange={setBankCode}>
                            <SelectTrigger id="filter-bank">
                                <SelectValue placeholder="Todos los bancos" />
                            </SelectTrigger>
                            <SelectContent>
                                {BANK_OPTIONS.map((opt) => (
                                    <SelectItem
                                        key={opt.value}
                                        value={opt.value}
                                    >
                                        {opt.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="w-[180px]">
                        <label
                            htmlFor="filter-tenant"
                            className="mb-1 block text-xs font-medium text-muted-foreground"
                        >
                            Inquilino
                        </label>
                        <Select value={tenantId} onValueChange={setTenantId}>
                            <SelectTrigger id="filter-tenant">
                                <SelectValue placeholder="Todos los inquilinos" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="_all">
                                    Todos los inquilinos
                                </SelectItem>
                                {Object.entries(tenants).map(([id, name]) => (
                                    <SelectItem key={id} value={id}>
                                        {name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </FilterCard>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <KpiCard
                        label="Total Pagos"
                        value={String(stats.total_payments)}
                        icon={Banknote}
                    />
                    <KpiCard
                        label="Monto Total"
                        value={formatPrice(stats.total_amount_cents)}
                        icon={BarChart3}
                    />
                    <SectionCard dense title="Por Estado">
                        <div className="space-y-2 text-sm">
                            {Object.entries(stats.by_status).length > 0 ? (
                                Object.entries(stats.by_status).map(
                                    ([status, count]) => {
                                        const cfg = resolveStatusConfig(
                                            PAYMENT_STATUS_CONFIG,
                                            status,
                                        );

                                        return (
                                            <div
                                                key={status}
                                                className="flex items-center justify-between"
                                            >
                                                <StatusBadge tone={cfg.tone}>
                                                    {cfg.label}
                                                </StatusBadge>
                                                <span className="font-semibold tabular-nums">
                                                    {count}
                                                </span>
                                            </div>
                                        );
                                    },
                                )
                            ) : (
                                <p className="text-xs text-muted-foreground">
                                    Sin datos
                                </p>
                            )}
                        </div>
                    </SectionCard>
                </div>

                <TableCard title="Por Banco">
                    {stats.by_bank.length > 0 ? (
                        <Table>
                            <thead>
                                <TableHeaderRow>
                                    <TableHeaderCell>Banco</TableHeaderCell>
                                    <TableHeaderCell>Cantidad</TableHeaderCell>
                                    <TableHeaderCell>
                                        Monto Total
                                    </TableHeaderCell>
                                </TableHeaderRow>
                            </thead>
                            <tbody>
                                {stats.by_bank.map((bank) => (
                                    <TableRow key={bank.bank_code}>
                                        <TableCell className="font-medium">
                                            {bank.bank_code}
                                        </TableCell>
                                        <TableCell className="tabular-nums">
                                            {bank.count}
                                        </TableCell>
                                        <TableCell className="tabular-nums">
                                            {formatPrice(bank.total_cents)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </tbody>
                        </Table>
                    ) : (
                        <EmptyState
                            icon={BarChart3}
                            title="No hay datos estadísticos en este rango"
                        />
                    )}
                </TableCard>
            </PageShell>
        </>
    );
}

ReconciliationStatsPage.layout = {
    breadcrumbs,
};
