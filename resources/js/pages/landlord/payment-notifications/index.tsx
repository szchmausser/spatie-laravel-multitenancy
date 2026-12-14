import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Banknote,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    RefreshCw,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import {
    TABLE_HEADER_CELL_CLASS,
    TABLE_HEADER_ROW_CLASS,
} from '@/lib/table-styles';
import {
    StatusBadge,
    type StatusTone,
} from '@/components/landlord/status-badge';
import { FilterActions, FilterCard } from '@/components/landlord/filter-bar';
import { FOCUS_RING_CLASS } from '@/lib/focus-styles';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
} from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { usePaymentNotificationPolling } from '@/hooks/use-payment-notification-polling';
import { cn, formatDateTime } from '@/lib/utils';
import type { Auth, BreadcrumbItem } from '@/types';
import type { PaymentNotificationPageProps } from '@/types/models';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Notificaciones Bancarias', href: '/admin/payment-notifications' },
];

const STATUS_CONFIG: Record<string, { label: string; tone: StatusTone }> = {
    pending: { label: 'Pendiente', tone: 'attention' },
    parsed: { label: 'Parseado', tone: 'neutral' },
    failed: { label: 'Fallido', tone: 'error' },
};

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
    const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);
    const [bulkProcessing, setBulkProcessing] = useState(false);
    const failedIdsOnPage = notifications.data
        .filter((item) => item.parse_status === 'failed')
        .map((item) => item.id);
    const allFailedSelected =
        failedIdsOnPage.length > 0 &&
        failedIdsOnPage.every((id) => selectedIds.has(id));

    function toggleSelected(id: number, checked: boolean) {
        setSelectedIds((prev) => {
            const next = new Set(prev);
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

    // Drop selections that are no longer visible (filter/pagination changed).
    useEffect(() => {
        setSelectedIds((prev) => {
            const next = new Set(
                [...prev].filter((id) => failedIdsOnPage.includes(id)),
            );
            return next.size === prev.size ? prev : next;
        });
    }, [notifications.data]); // eslint-disable-line react-hooks/exhaustive-deps

    function handleBulkReprocess() {
        if (bulkProcessing) {
            return;
        }

        router.post(
            '/admin/payment-notifications/reprocess-bulk',
            { ids: [...selectedIds] },
            {
                preserveScroll: true,
                onStart: () => setBulkProcessing(true),
                onFinish: () => setBulkProcessing(false),
                onSuccess: () => {
                    setBulkConfirmOpen(false);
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
            <div className="flex h-full flex-1 flex-col gap-4 overflow-x-auto rounded-lg p-4">
                <div className="flex items-center gap-3">
                    <h1 className="text-2xl font-bold">
                        Notificaciones Bancarias
                    </h1>
                    {pendingCount > 0 && (
                        <Badge
                            variant="default"
                            className="h-6 min-w-6 rounded-full px-2 text-xs font-medium"
                        >
                            {pendingCount > 99 ? '99+' : pendingCount} sin
                            procesar
                        </Badge>
                    )}
                </div>
                <p className="text-sm text-muted-foreground">
                    Monitorear notificaciones bancarias entrantes del sistema de
                    conciliación.
                </p>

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
                                <SelectItem value="pending">
                                    Pendiente
                                </SelectItem>
                                <SelectItem value="parsed">Parseado</SelectItem>
                                <SelectItem value="failed">Fallido</SelectItem>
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
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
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
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {isEmpty ? (
                            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                                <Banknote className="h-12 w-12 text-muted-foreground/40" />
                                <p className="text-base font-medium text-muted-foreground">
                                    No hay notificaciones bancarias
                                </p>
                                <p className="text-sm text-muted-foreground/60">
                                    No se encontraron notificaciones con los
                                    filtros seleccionados.
                                </p>
                            </div>
                        ) : (
                            <>
                                {selectedIds.size > 0 && (
                                    <div className="mb-3 flex items-center justify-between">
                                        <p className="text-sm text-muted-foreground">
                                            {selectedIds.size} seleccionada(s)
                                        </p>
                                        <Button
                                            size="sm"
                                            onClick={() =>
                                                setBulkConfirmOpen(true)
                                            }
                                            data-testid="bulk-reprocess-btn"
                                        >
                                            Reprocesar seleccionadas
                                        </Button>
                                    </div>
                                )}
                                <Dialog
                                    open={bulkConfirmOpen}
                                    onOpenChange={setBulkConfirmOpen}
                                >
                                    <DialogContent>
                                        <DialogTitle>
                                            Reprocesar seleccionadas
                                        </DialogTitle>
                                        <DialogDescription>
                                            Se encolarán {selectedIds.size}{' '}
                                            notificaciones fallidas para
                                            reprocesar.
                                        </DialogDescription>
                                        <DialogFooter className="gap-2">
                                            <DialogClose asChild>
                                                <Button variant="secondary">
                                                    Cancelar
                                                </Button>
                                            </DialogClose>
                                            <Button
                                                onClick={handleBulkReprocess}
                                                disabled={bulkProcessing}
                                                data-testid="confirm-bulk-reprocess-btn"
                                            >
                                                Reprocesar
                                            </Button>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead>
                                            <tr
                                                className={
                                                    TABLE_HEADER_ROW_CLASS
                                                }
                                            >
                                                <th className="w-10 px-4 py-3">
                                                    <Checkbox
                                                        aria-label="Seleccionar fallidas visibles"
                                                        checked={
                                                            allFailedSelected
                                                        }
                                                        onCheckedChange={(
                                                            checked,
                                                        ) =>
                                                            toggleSelectAllFailed(
                                                                checked ===
                                                                    true,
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
                                            {notifications.data.flatMap(
                                                (item) => {
                                                    const statusConfig =
                                                        STATUS_CONFIG[
                                                            item.parse_status
                                                        ] ?? {
                                                            label: item.parse_status,
                                                            tone: 'muted' as StatusTone,
                                                        };
                                                    const isExpanded =
                                                        expandedIds.has(
                                                            item.id,
                                                        );
                                                    const isSubmitting =
                                                        submittingId ===
                                                        item.id;
                                                    const isFailed =
                                                        item.parse_status ===
                                                        'failed';

                                                    const rows = [
                                                        <tr
                                                            key={item.id}
                                                            className="border-b last:border-0"
                                                        >
                                                            <td className="py-3 pr-4">
                                                                {isFailed && (
                                                                    <Checkbox
                                                                        aria-label={`Seleccionar notificación ${item.id}`}
                                                                        checked={selectedIds.has(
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
                                                                    {
                                                                        statusConfig.label
                                                                    }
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
                                                                        disabled={
                                                                            isSubmitting
                                                                        }
                                                                    >
                                                                        <RefreshCw
                                                                            className={cn(
                                                                                'mr-1 h-3 w-3',
                                                                                isSubmitting &&
                                                                                    'animate-spin',
                                                                            )}
                                                                        />
                                                                        {isSubmitting
                                                                            ? 'Reprocesando...'
                                                                            : 'Reprocesar'}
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
                                                                                <h4 className="mb-1 text-xs font-semibold text-red-500">
                                                                                    Error
                                                                                    de
                                                                                    parseo
                                                                                </h4>
                                                                                <pre className="max-h-20 overflow-auto rounded bg-red-50 p-2 text-xs break-words whitespace-pre-wrap text-red-700">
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
                                                },
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>

                {/* Pagination */}
                {notifications.last_page > 1 && (
                    <div className="flex items-center justify-center gap-2">
                        {notifications.links.map((link) => {
                            const isDisabled = link.url === null;

                            if (isDisabled) {
                                return (
                                    <span
                                        key={link.label}
                                        className="flex h-9 w-9 items-center justify-center text-sm text-muted-foreground/40"
                                    >
                                        {link.label.includes('Previous') ? (
                                            <ChevronLeft className="h-4 w-4" />
                                        ) : link.label.includes('Next') ? (
                                            <ChevronRight className="h-4 w-4" />
                                        ) : (
                                            <span
                                                dangerouslySetInnerHTML={{
                                                    __html: link.label,
                                                }}
                                            />
                                        )}
                                    </span>
                                );
                            }

                            return (
                                <Link
                                    key={`${link.label}-${link.url}`}
                                    href={link.url!}
                                    preserveScroll
                                    preserveState
                                    className={cn(
                                        'flex h-9 min-w-9 items-center justify-center rounded-md px-2 text-sm transition-colors',
                                        FOCUS_RING_CLASS,
                                        link.active
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-muted-foreground hover:bg-muted',
                                    )}
                                >
                                    <span
                                        dangerouslySetInnerHTML={{
                                            __html: link.label,
                                        }}
                                    />
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>
        </>
    );
}

PaymentNotificationsIndex.layout = {
    breadcrumbs,
};
