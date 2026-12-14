import { Head, Link, router, usePage } from '@inertiajs/react';
import { Bell, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
    StatusBadge,
    type StatusTone,
} from '@/components/landlord/status-badge';
import { FilterActions, FilterCard } from '@/components/landlord/filter-bar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { useAlertPolling } from '@/hooks/use-alert-polling';
import { cn, formatDateTime } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';
import type { Auth } from '@/types/auth';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Alertas', href: '/admin/alerts' },
];

interface AlertItem {
    id: string;
    type: string;
    data: {
        category: 'system';
        type: string;
        title?: string;
        message: string;
        severity: 'critical' | 'warning' | 'info';
    };
    read_at: string | null;
    created_at: string;
}

interface AlertPageProps {
    alerts: {
        data: AlertItem[];
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        from: number | null;
        to: number | null;
        links: Array<{
            url: string | null;
            label: string;
            active: boolean;
        }>;
    };
    filters: {
        severity: string | null;
        read: string | null;
        from: string | null;
        to: string | null;
    };
}

const SEVERITY_CONFIG: Record<string, { label: string; tone: StatusTone }> = {
    critical: { label: 'Crítica', tone: 'error' },
    warning: { label: 'Advertencia', tone: 'attention' },
    info: { label: 'Información', tone: 'neutral' },
};

function timeAgo(dateStr: string): string {
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);

    if (diffMin < 1) {
        return 'hace un momento';
    }

    if (diffMin < 60) {
        return `hace ${diffMin} min`;
    }

    const diffHours = Math.floor(diffMin / 60);

    if (diffHours < 24) {
        return `hace ${diffHours}h`;
    }

    const diffDays = Math.floor(diffHours / 24);

    if (diffDays < 7) {
        return `hace ${diffDays}d`;
    }

    return formatDateTime(dateStr);
}

export default function AlertsIndex({ alerts, filters }: AlertPageProps) {
    const { auth, polling_interval_seconds } = usePage<{
        auth: Auth;
        polling_interval_seconds: number;
    }>().props;
    const { newCount, unreadCount } = useAlertPolling(
        auth.unread_system_alerts_count ?? 0,
        auth.unread_unread_system_alerts_count ?? 0,
        polling_interval_seconds,
    );
    const [severity, setSeverity] = useState(filters.severity ?? '');
    const [readFilter, setReadFilter] = useState(filters.read ?? '');
    const [from, setFrom] = useState(filters.from ?? '');
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const unreadIdsOnPage = alerts.data
        .filter((alert) => alert.read_at === null)
        .map((alert) => alert.id);
    const allUnreadSelected =
        unreadIdsOnPage.length > 0 &&
        unreadIdsOnPage.every((id) => selectedIds.has(id));

    function toggleSelected(id: string, checked: boolean) {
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

    function toggleSelectAllUnread(checked: boolean) {
        setSelectedIds(checked ? new Set(unreadIdsOnPage) : new Set<string>());
    }

    const [bulkProcessing, setBulkProcessing] = useState(false);

    // Drop selections that are no longer visible (filter/pagination changed).
    useEffect(() => {
        setSelectedIds((prev) => {
            const next = new Set(
                [...prev].filter((id) => unreadIdsOnPage.includes(id)),
            );
            return next.size === prev.size ? prev : next;
        });
    }, [alerts.data]); // eslint-disable-line react-hooks/exhaustive-deps

    function handleBulkMarkRead() {
        if (bulkProcessing) {
            return;
        }

        router.post(
            '/admin/alerts/read-bulk',
            { ids: [...selectedIds] },
            {
                preserveScroll: true,
                onStart: () => setBulkProcessing(true),
                onFinish: () => setBulkProcessing(false),
                onSuccess: () => setSelectedIds(new Set()),
            },
        );
    }
    const [to, setTo] = useState(filters.to ?? '');

    function applyFilters() {
        const params: Record<string, string> = {};

        if (severity && severity !== 'all') {
            params.severity = severity;
        }

        if (readFilter && readFilter !== 'all') {
            params.read = readFilter;
        }

        if (from) {
            params.from = from;
        }

        if (to) {
            params.to = to;
        }

        router.get('/admin/alerts', params, {
            preserveState: true,
            preserveScroll: true,
        });
    }

    function clearFilters() {
        setSeverity('all');
        setReadFilter('all');
        setFrom('');
        setTo('');

        router.get(
            '/admin/alerts',
            {},
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    }

    function markAsRead(notificationId: string) {
        router.post(`/admin/alerts/${notificationId}/read`, undefined, {
            preserveScroll: true,
        });
    }

    function getSeverityConfig(severity: string) {
        return (
            SEVERITY_CONFIG[severity] ?? {
                label: severity,
                tone: 'muted' as StatusTone,
            }
        );
    }

    const isEmpty = alerts.data.length === 0;

    return (
        <>
            <Head title="Alertas del Sistema" />
            <div className="flex h-full flex-1 flex-col gap-4 overflow-x-auto rounded-lg p-4">
                <div className="flex items-center gap-3">
                    <h1 className="text-2xl font-bold">Alertas del Sistema</h1>
                    {newCount > 0 && (
                        <Badge variant="destructive">{newCount} nuevas</Badge>
                    )}
                    {unreadCount > 0 && (
                        <Badge
                            variant="outline"
                            className="border-amber-300 bg-amber-50 text-amber-700"
                        >
                            {unreadCount} sin leer
                        </Badge>
                    )}
                </div>
                <p className="text-sm text-muted-foreground">
                    Monitoreo de incidentes automáticos del sistema de
                    conciliación.
                </p>

                {/* Filters */}
                <FilterCard
                    actions={
                        <FilterActions
                            onApply={applyFilters}
                            onClear={clearFilters}
                            clearTestId="clear-filters-btn"
                        />
                    }
                >
                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor="filter-severity"
                            className="text-xs font-medium text-muted-foreground"
                        >
                            Severidad
                        </label>
                        <Select
                            value={severity}
                            onValueChange={(val) => {
                                setSeverity(val);
                            }}
                        >
                            <SelectTrigger
                                id="filter-severity"
                                className="w-[160px]"
                            >
                                <SelectValue placeholder="Todas" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todas</SelectItem>
                                <SelectItem value="critical">
                                    Crítica
                                </SelectItem>
                                <SelectItem value="warning">
                                    Advertencia
                                </SelectItem>
                                <SelectItem value="info">
                                    Información
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor="filter-read"
                            className="text-xs font-medium text-muted-foreground"
                        >
                            Estado
                        </label>
                        <Select
                            value={readFilter}
                            onValueChange={(val) => {
                                setReadFilter(val);
                            }}
                        >
                            <SelectTrigger
                                id="filter-read"
                                className="w-[160px]"
                            >
                                <SelectValue placeholder="Todas" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todas</SelectItem>
                                <SelectItem value="false">No leídas</SelectItem>
                                <SelectItem value="true">Leídas</SelectItem>
                            </SelectContent>
                        </Select>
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
                            type="date"
                            value={to}
                            onChange={(e) => setTo(e.target.value)}
                            className="w-[180px]"
                        />
                    </div>
                </FilterCard>

                {/* Alert list */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            Alertas
                            {alerts.total > 0 && (
                                <span className="ml-2 text-sm font-normal text-muted-foreground">
                                    ({alerts.total}{' '}
                                    {alerts.total === 1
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
                                <Bell className="h-12 w-12 text-muted-foreground/40" />
                                <p className="text-base font-medium text-muted-foreground">
                                    No hay alertas de sistema
                                </p>
                                <p className="text-sm text-muted-foreground/60">
                                    Cuando ocurran incidentes automáticos,
                                    aparecerán aquí.
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y" data-testid="alerts-list">
                                <div className="mb-3 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Checkbox
                                            aria-label="Seleccionar no leídas visibles"
                                            checked={allUnreadSelected}
                                            onCheckedChange={(checked) =>
                                                toggleSelectAllUnread(
                                                    checked === true,
                                                )
                                            }
                                            data-testid="select-all-unread"
                                        />
                                        <span className="text-sm text-muted-foreground">
                                            Seleccionar no leídas
                                        </span>
                                    </div>
                                    {selectedIds.size > 0 && (
                                        <Button
                                            size="sm"
                                            onClick={handleBulkMarkRead}
                                            disabled={bulkProcessing}
                                            data-testid="bulk-mark-read-btn"
                                        >
                                            Marcar leídas ({selectedIds.size})
                                        </Button>
                                    )}
                                </div>
                                {alerts.data.map((alert) => {
                                    const severityConfig = getSeverityConfig(
                                        alert.data.severity,
                                    );
                                    const title =
                                        alert.data.title ?? alert.data.type;

                                    return (
                                        <div
                                            key={alert.id}
                                            className="flex items-start justify-between gap-4 py-4"
                                            data-testid={`alert-row-${alert.id}`}
                                        >
                                            <div className="min-w-0 flex-1 space-y-2">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    {alert.read_at === null && (
                                                        <Checkbox
                                                            aria-label={`Marcar para leer: ${title}`}
                                                            checked={selectedIds.has(
                                                                alert.id,
                                                            )}
                                                            onCheckedChange={(
                                                                checked,
                                                            ) =>
                                                                toggleSelected(
                                                                    alert.id,
                                                                    checked ===
                                                                        true,
                                                                )
                                                            }
                                                            data-testid={`alert-select-${alert.id}`}
                                                        />
                                                    )}
                                                    <StatusBadge
                                                        tone={
                                                            severityConfig.tone
                                                        }
                                                    >
                                                        {severityConfig.label}
                                                    </StatusBadge>
                                                    <span className="font-medium">
                                                        {title}
                                                    </span>
                                                    {alert.read_at === null && (
                                                        <span className="h-2 w-2 rounded-full bg-amber-500" />
                                                    )}
                                                </div>
                                                <p className="line-clamp-2 text-sm text-muted-foreground">
                                                    {alert.data.message}
                                                </p>
                                                <p className="text-xs text-muted-foreground/60">
                                                    {timeAgo(alert.created_at)}
                                                </p>
                                            </div>
                                            {alert.read_at === null && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        markAsRead(alert.id)
                                                    }
                                                    data-testid={`mark-read-btn-${alert.id}`}
                                                    className="shrink-0"
                                                >
                                                    <Check className="mr-1 h-4 w-4" />
                                                    Leída
                                                </Button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Pagination */}
                {alerts.last_page > 1 && (
                    <div className="flex items-center justify-center gap-2">
                        {alerts.links.map((link) => {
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

AlertsIndex.layout = {
    breadcrumbs,
};
