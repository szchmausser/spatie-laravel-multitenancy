import { Head, router, usePage } from '@inertiajs/react';
import { Banknote, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { FilterActions, FilterCard } from '@/components/landlord/filter-bar';
import { ServerPagination } from '@/components/landlord/pagination';
import { StatusBadge } from '@/components/landlord/status-badge';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { TableCard } from '@/components/shared/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { usePaymentNotificationPolling } from '@/hooks/use-payment-notification-polling';
import {
    PAYMENT_NOTIFICATION_STATUS_CONFIG,
    resolveStatusConfig,
} from '@/lib/status-labels';
import {
    TABLE_HEADER_CELL_CLASS,
    TABLE_HEADER_ROW_CLASS,
} from '@/lib/table-styles';
import { formatDateTime } from '@/lib/utils';
import type { Auth, BreadcrumbItem } from '@/types';
import type { PaymentNotificationPageProps } from '@/types/models';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Notificaciones Bancarias', href: '/admin/payment-notifications' },
];

export default function PaymentNotificationsIndex({
    notifications,
    filters,
    bank_codes,
}: PaymentNotificationPageProps) {
    const { auth, polling_interval_seconds } = usePage<{
        auth: Auth;
        polling_interval_seconds: number;
    }>().props;
    const pendingCount = usePaymentNotificationPolling(
        auth.unread_payment_notifications_count ?? 0,
        polling_interval_seconds,
    );
    const [parseStatus, setParseStatus] = useState(filters.parse_status ?? '');
    const [bankCode, setBankCode] = useState(filters.bank_code ?? '');
    const [reference, setReference] = useState(filters.reference ?? '');
    const [from, setFrom] = useState(filters.from ?? '');
    const [to, setTo] = useState(filters.to ?? '');
    const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
    const [submittingId, setSubmittingId] = useState<number | null>(null);
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [bulkProcessing, setBulkProcessing] = useState(false);
    const failedIdsOnPage = notifications.data
        .filter((item) => item.parse_status === 'failed')
        .map((item) => item.id);
    // Selections only count while still visible (filter/pagination changes).
    const visibleSelectedIds = new Set(
        [...selectedIds].filter((id) => failedIdsOnPage.includes(id)),
    );
    const allFailedSelected =
        failedIdsOnPage.length > 0 &&
        failedIdsOnPage.every((id) => selectedIds.has(id));

    function toggleSelected(id: number, checked: boolean) {
        setSelectedIds((prev) => {
            const next = new Set(
                [...prev].filter((selectedId) =>
                    failedIdsOnPage.includes(selectedId),
                ),
            );

            if (checked) {
                next.add(id);
            } else {
                next.delete(id);
            }

            return next;
        });
    }

    function toggleSelectAllFailed(checked: boolean) {
        setSelectedIds(checked ? new Set(failedIdsOnPage) : new Set<number>());
    }

    function handleBulkReprocess(close: () => void) {
        if (bulkProcessing) {
            return;
        }

        router.post(
            '/admin/payment-notifications/reprocess-bulk',
            { ids: [...visibleSelectedIds] },
            {
                preserveScroll: true,
                onStart: () => setBulkProcessing(true),
                onFinish: () => setBulkProcessing(false),
                onSuccess: () => {
                    close();
                    setSelectedIds(new Set());
                },
            },
        );
    }

    function applyFilters() {
        const params: Record<string, string> = {};

        if (parseStatus && parseStatus !== 'all') {
            params.parse_status = parseStatus;
        }

        if (bankCode && bankCode !== 'all') {
            params.bank_code = bankCode;
        }

        if (reference) {
            params.reference = reference;
        }

        if (from) {
            params.from = from;
        }

        if (to) {
            params.to = to;
        }

        setSelectedIds(new Set());

        router.get('/admin/payment-notifications', params, {
            preserveState: true,
            preserveScroll: true,
        });
    }

    function clearFilters() {
        setParseStatus('');
        setBankCode('');
        setReference('');
        setFrom('');
        setTo('');
        setSelectedIds(new Set());

        router.get(
            '/admin/payment-notifications',
            {},
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    }

    function reprocess(id: number) {
        setSubmittingId(id);

        router.post(
            `/admin/payment-notifications/${id}/reprocess`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setSubmittingId(null),
            },
        );
    }

    function toggleExpand(id: number) {
        setExpandedIds((prev) => {
            const next = new Set(prev);

            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }

            return next;
        });
    }

    const isEmpty = notifications.data.length === 0;

    return (
        <>
            <Head title="Notificaciones Bancarias" />
            <PageShell density="dense">
                <PageHeader
                    title="Notificaciones Bancarias"
                    description="Monitorear notificaciones bancarias entrantes del sistema de conciliación."
                    meta={
                        pendingCount > 0 ? (
                            <StatusBadge tone="attention">
                                {pendingCount > 99 ? '99+' : pendingCount} sin
                                procesar
                            </StatusBadge>
                        ) : undefined
                    }
                />

                {/* Filters */}
                <FilterCard
                    actions={
                        <FilterActions
                            onApply={applyFilters}
                            onClear={clearFilters}
                            applyTestId="filter-btn"
                            clearTestId="clear-filters-btn"
                            clearLabel="Limpiar filtros"
                        />
                    }
                >
                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor="filter-parse-status"
                            className="text-xs font-medium text-muted-foreground"
                        >
                            Estado
                        </label>
                        <Select
                            value={parseStatus}
                            onValueChange={(val) => {
                                setParseStatus(val);
                            }}
                        >
                            <SelectTrigger
                                id="filter-parse-status"
                                data-testid="filter-parse-status"
                                className="w-[160px]"
                            >
                                <SelectValue placeholder="Todas" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todas</SelectItem>
                                {Object.entries(
                                    PAYMENT_NOTIFICATION_STATUS_CONFIG,
                                ).map(([value, config]) => (
                                    <SelectItem key={value} value={value}>
                                        {config.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor="filter-bank-code"
                            className="text-xs font-medium text-muted-foreground"
                        >
                            Banco
                        </label>
                        <Select
                            value={bankCode}
                            onValueChange={(val) => {
                                setBankCode(val);
                            }}
                        >
                            <SelectTrigger
                                id="filter-bank-code"
                                data-testid="filter-bank-code"
                                className="w-[180px]"
                            >
                                <SelectValue placeholder="Todos" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todos</SelectItem>
                                {bank_codes.map((code) => (
                                    <SelectItem key={code} value={code}>
                                        {code}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor="filter-reference"
                            className="text-xs font-medium text-muted-foreground"
                        >
                            Referencia
                        </label>
                        <Input
                            id="filter-reference"
                            data-testid="filter-reference"
                            type="text"
                            value={reference}
                            onChange={(e) => setReference(e.target.value)}
                            placeholder="Ref. bancaria"
                            className="w-[180px]"
                        />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor="filter-from"
                            className="text-xs font-medium text-muted-foreground"
                        >
                            Desde
                        </label>
                        <Input
                            id="filter-from"
                            data-testid="filter-from"
                            type="date"
                            value={from}
                            onChange={(e) => setFrom(e.target.value)}
                            className="w-[180px]"
                        />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor="filter-to"
                            className="text-xs font-medium text-muted-foreground"
                        >
                            Hasta
                        </label>
                        <Input
                            id="filter-to"
                            data-testid="filter-to"
                            type="date"
                            value={to}
                            onChange={(e) => setTo(e.target.value)}
                            className="w-[180px]"
                        />
                    </div>
                </FilterCard>

                {/* Notification list */}
                <TableCard
                    title={
                        <>
                            Notificaciones
                            {notifications.total > 0 && (
                                <span className="ml-2 text-sm font-normal text-muted-foreground">
                                    ({notifications.total}{' '}
                                    {notifications.total === 1
                                        ? 'registrada'
                                        : 'registradas'}
                                    )
                                </span>
                            )}
                        </>
                    }
                >
                    {isEmpty ? (
                        <EmptyState
                            icon={Banknote}
                            title="No hay notificaciones bancarias"
                            description="No se encontraron notificaciones con los filtros seleccionados."
                        />
                    ) : (
                        <>
                            {visibleSelectedIds.size > 0 && (
                                <div className="flex items-center justify-between px-4 py-3">
                                    <p className="text-sm text-muted-foreground">
                                        {visibleSelectedIds.size}{' '}
                                        seleccionada(s)
                                    </p>
                                    <ConfirmDialog
                                        trigger={
                                            <Button
                                                size="sm"
                                                data-testid="bulk-reprocess-btn"
                                            >
                                                Reprocesar seleccionadas
                                            </Button>
                                        }
                                        title="Reprocesar seleccionadas"
                                        description={`Se encolarán ${visibleSelectedIds.size} notificaciones fallidas para reprocesar.`}
                                        confirmLabel="Reprocesar"
                                        confirmingLabel="Reprocesando..."
                                        confirmVariant="default"
                                        confirmTestId="confirm-bulk-reprocess-btn"
                                        processing={bulkProcessing}
                                        onConfirm={(close) =>
                                            handleBulkReprocess(close)
                                        }
                                    />
                                </div>
                            )}
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm [&_tbody_td]:pl-4 [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-muted/40">
                                    <thead>
                                        <tr className={TABLE_HEADER_ROW_CLASS}>
                                            <th className="w-10 px-4 py-3">
                                                <Checkbox
                                                    aria-label="Seleccionar fallidas visibles"
                                                    checked={allFailedSelected}
                                                    onCheckedChange={(
                                                        checked,
                                                    ) =>
                                                        toggleSelectAllFailed(
                                                            checked === true,
                                                        )
                                                    }
                                                    data-testid="select-all-failed"
                                                />
                                            </th>
                                            <th
                                                className={
                                                    TABLE_HEADER_CELL_CLASS
                                                }
                                            >
                                                ID
                                            </th>
                                            <th
                                                className={
                                                    TABLE_HEADER_CELL_CLASS
                                                }
                                            >
                                                Banco
                                            </th>
                                            <th
                                                className={
                                                    TABLE_HEADER_CELL_CLASS
                                                }
                                            >
                                                Estado
                                            </th>
                                            <th
                                                className={
                                                    TABLE_HEADER_CELL_CLASS
                                                }
                                            >
                                                Parseado
                                            </th>
                                            <th
                                                className={
                                                    TABLE_HEADER_CELL_CLASS
                                                }
                                            >
                                                Creado
                                            </th>
                                            <th
                                                className={
                                                    TABLE_HEADER_CELL_CLASS
                                                }
                                            >
                                                Acciones
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {notifications.data.flatMap((item) => {
                                            const statusConfig =
                                                resolveStatusConfig(
                                                    PAYMENT_NOTIFICATION_STATUS_CONFIG,
                                                    item.parse_status,
                                                );
                                            const isExpanded = expandedIds.has(
                                                item.id,
                                            );
                                            const isSubmitting =
                                                submittingId === item.id;
                                            const isFailed =
                                                item.parse_status === 'failed';

                                            const rows = [
                                                <tr
                                                    key={item.id}
                                                    className="border-b last:border-0"
                                                >
                                                    <td className="py-3 pr-4">
                                                        {isFailed && (
                                                            <Checkbox
                                                                aria-label={`Seleccionar notificación ${item.id}`}
                                                                checked={visibleSelectedIds.has(
                                                                    item.id,
                                                                )}
                                                                onCheckedChange={(
                                                                    checked,
                                                                ) =>
                                                                    toggleSelected(
                                                                        item.id,
                                                                        checked ===
                                                                            true,
                                                                    )
                                                                }
                                                                data-testid={`select-failed-${item.id}`}
                                                            />
                                                        )}
                                                    </td>
                                                    <td className="py-3 pr-4">
                                                        <button
                                                            type="button"
                                                            data-testid={`expand-btn-${item.id}`}
                                                            onClick={() =>
                                                                toggleExpand(
                                                                    item.id,
                                                                )
                                                            }
                                                            className="flex items-center gap-1 text-left font-mono text-xs text-muted-foreground hover:text-foreground"
                                                        >
                                                            {isExpanded ? (
                                                                <ChevronUp className="h-3 w-3" />
                                                            ) : (
                                                                <ChevronDown className="h-3 w-3" />
                                                            )}
                                                            #{item.id}
                                                        </button>
                                                    </td>
                                                    <td className="py-3 pr-4 font-medium">
                                                        {item.bank_code}
                                                    </td>
                                                    <td className="py-3 pr-4">
                                                        <StatusBadge
                                                            tone={
                                                                statusConfig.tone
                                                            }
                                                        >
                                                            {statusConfig.label}
                                                        </StatusBadge>
                                                    </td>
                                                    <td className="py-3 pr-4 text-xs text-muted-foreground">
                                                        {item.parsed_at
                                                            ? formatDateTime(
                                                                  item.parsed_at,
                                                              )
                                                            : '—'}
                                                    </td>
                                                    <td className="py-3 pr-4 text-xs text-muted-foreground">
                                                        {formatDateTime(
                                                            item.created_at,
                                                        )}
                                                    </td>
                                                    <td className="py-3 pr-4">
                                                        {isFailed && (
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                data-testid={`reprocess-btn-${item.id}`}
                                                                onClick={() =>
                                                                    reprocess(
                                                                        item.id,
                                                                    )
                                                                }
                                                                loading={
                                                                    isSubmitting
                                                                }
                                                                loadingText="Reprocesando..."
                                                            >
                                                                Reprocesar
                                                            </Button>
                                                        )}
                                                    </td>
                                                </tr>,
                                            ];

                                            if (isExpanded) {
                                                rows.push(
                                                    <tr
                                                        key={`${item.id}-expanded`}
                                                        className="border-b"
                                                    >
                                                        <td
                                                            colSpan={7}
                                                            className="bg-muted/30 px-4 pt-0 pb-4"
                                                        >
                                                            <div className="space-y-3 pt-3">
                                                                {/* raw_text */}
                                                                <div>
                                                                    <h4 className="mb-1 text-xs font-semibold text-muted-foreground">
                                                                        Texto
                                                                        original
                                                                    </h4>
                                                                    <pre className="max-h-none rounded bg-background p-2 text-xs break-words whitespace-pre-wrap">
                                                                        {
                                                                            item.raw_text
                                                                        }
                                                                    </pre>
                                                                </div>

                                                                {/* parsed_data */}
                                                                {item.parsed_data && (
                                                                    <div>
                                                                        <h4 className="mb-1 text-xs font-semibold text-muted-foreground">
                                                                            Datos
                                                                            parseados
                                                                        </h4>
                                                                        <pre className="rounded bg-background p-2 text-xs break-words whitespace-pre-wrap">
                                                                            {JSON.stringify(
                                                                                item.parsed_data_display ??
                                                                                    item.parsed_data,
                                                                                null,
                                                                                2,
                                                                            )}
                                                                        </pre>
                                                                    </div>
                                                                )}

                                                                {/* parse_error */}
                                                                {item.parse_error && (
                                                                    <div>
                                                                        <h4 className="mb-1 text-xs font-semibold text-destructive">
                                                                            Error
                                                                            de
                                                                            parseo
                                                                        </h4>
                                                                        <pre className="max-h-20 overflow-auto rounded border border-destructive-border bg-destructive-surface p-2 text-xs break-words whitespace-pre-wrap text-destructive">
                                                                            {
                                                                                item.parse_error
                                                                            }
                                                                        </pre>
                                                                    </div>
                                                                )}

                                                                {/* match info */}
                                                                {item.match ? (
                                                                    <div>
                                                                        <h4 className="mb-1 text-xs font-semibold text-muted-foreground">
                                                                            Match
                                                                        </h4>
                                                                        <div className="rounded bg-background p-2 text-xs">
                                                                            <p>
                                                                                Referencia:{' '}
                                                                                <span className="font-mono">
                                                                                    {
                                                                                        item
                                                                                            .match
                                                                                            .parsed_reference
                                                                                    }
                                                                                </span>
                                                                            </p>
                                                                            <p>
                                                                                Monto:{' '}
                                                                                {(
                                                                                    item
                                                                                        .match
                                                                                        .parsed_amount_cents /
                                                                                    100
                                                                                ).toLocaleString(
                                                                                    'es-VE',
                                                                                    {
                                                                                        style: 'currency',
                                                                                        currency:
                                                                                            'VES',
                                                                                    },
                                                                                )}
                                                                            </p>
                                                                            <p>
                                                                                Estado:{' '}
                                                                                <Badge
                                                                                    variant="outline"
                                                                                    className="text-xs"
                                                                                >
                                                                                    {
                                                                                        item
                                                                                            .match
                                                                                            .match_status
                                                                                    }
                                                                                </Badge>
                                                                            </p>
                                                                            {item
                                                                                .match
                                                                                .payment && (
                                                                                <div className="mt-1 border-t pt-1">
                                                                                    <p className="text-muted-foreground">
                                                                                        Pago
                                                                                        vinculado
                                                                                    </p>
                                                                                    <p>
                                                                                        ID:{' '}
                                                                                        <span className="font-mono">
                                                                                            {
                                                                                                item
                                                                                                    .match
                                                                                                    .payment
                                                                                                    .id
                                                                                            }
                                                                                        </span>
                                                                                    </p>
                                                                                    <p>
                                                                                        Estado:{' '}
                                                                                        <Badge
                                                                                            variant="outline"
                                                                                            className="text-xs"
                                                                                        >
                                                                                            {
                                                                                                item
                                                                                                    .match
                                                                                                    .payment
                                                                                                    .status
                                                                                            }
                                                                                        </Badge>
                                                                                    </p>
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                ) : (
                                                                    <div>
                                                                        <h4 className="mb-1 text-xs font-semibold text-muted-foreground">
                                                                            Match
                                                                        </h4>
                                                                        <p className="text-xs text-muted-foreground italic">
                                                                            Sin
                                                                            match
                                                                        </p>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>,
                                                );
                                            }

                                            return rows;
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </TableCard>

                {/* Pagination */}
                <ServerPagination
                    currentPage={notifications.current_page}
                    lastPage={notifications.last_page}
                    total={notifications.total}
                    links={notifications.links}
                    onNavigate={() => setSelectedIds(new Set())}
                />
            </PageShell>
        </>
    );
}

PaymentNotificationsIndex.layout = {
    breadcrumbs,
};
