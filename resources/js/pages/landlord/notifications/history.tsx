import { Head, Link, router } from '@inertiajs/react';
import { Bell } from 'lucide-react';
import { Pagination } from '@/components/landlord/pagination';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import {
    Table,
    TableCard,
    TableCell,
    TableHeaderCell,
    TableHeaderRow,
    TableRow,
} from '@/components/shared/table';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/utils';
import { create as createRoute } from '@/routes/landlord/notifications';
import type { BreadcrumbItem } from '@/types';

interface NotificationLogEntry {
    id: number;
    title: string | null;
    message: string;
    tenant_ids: number[];
    total_recipients: number;
    sent_by: number;
    created_at: string;
    sender: {
        id: number;
        name: string;
        email: string;
    } | null;
}

interface PaginatedLogs {
    data: NotificationLogEntry[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}

interface HistoryProps {
    logs: PaginatedLogs;
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Anuncios', href: '#' },
];

export default function NotificationHistory({ logs }: HistoryProps) {
    const handlePageChange = (page: number) => {
        router.get(
            '/admin/notifications/history',
            { page },
            { preserveState: true },
        );
    };

    return (
        <>
            <Head title="Historial de notificaciones" />

            <PageShell>
                <PageHeader
                    title="Historial de notificaciones"
                    description="Todas las notificaciones manuales enviadas a usuarios inquilinos."
                    actions={
                        <Button variant="outline" asChild>
                            <Link href={createRoute().url}>
                                <Bell className="h-4 w-4" aria-hidden="true" />
                                Enviar nueva
                            </Link>
                        </Button>
                    }
                />

                {logs.data.length === 0 ? (
                    <EmptyState
                        variant="card"
                        icon={Bell}
                        title="Todavía no se enviaron notificaciones."
                        testId="empty-history"
                    />
                ) : (
                    <>
                        <div data-testid="history-table">
                            <TableCard>
                                <Table>
                                    <thead>
                                        <TableHeaderRow>
                                            <TableHeaderCell>
                                                Fecha
                                            </TableHeaderCell>
                                            <TableHeaderCell>
                                                Título
                                            </TableHeaderCell>
                                            <TableHeaderCell>
                                                Mensaje
                                            </TableHeaderCell>
                                            <TableHeaderCell align="right">
                                                Inquilinos
                                            </TableHeaderCell>
                                            <TableHeaderCell align="right">
                                                Destinatarios
                                            </TableHeaderCell>
                                            <TableHeaderCell>
                                                Enviado por
                                            </TableHeaderCell>
                                        </TableHeaderRow>
                                    </thead>
                                    <tbody>
                                        {logs.data.map((entry) => (
                                            <TableRow
                                                key={entry.id}
                                                testId={`log-entry-${entry.id}`}
                                            >
                                                <TableCell className="whitespace-nowrap text-muted-foreground">
                                                    {formatDateTime(
                                                        entry.created_at,
                                                    )}
                                                </TableCell>
                                                <TableCell className="font-medium">
                                                    {entry.title ?? (
                                                        <span className="text-muted-foreground italic">
                                                            Sin título
                                                        </span>
                                                    )}
                                                </TableCell>
                                                <TableCell className="max-w-xs truncate text-muted-foreground">
                                                    {entry.message.length > 100
                                                        ? entry.message.substring(
                                                              0,
                                                              100,
                                                          ) + '...'
                                                        : entry.message}
                                                </TableCell>
                                                <td
                                                    className="px-4 py-3 text-right"
                                                    data-testid={`log-tenants-${entry.id}`}
                                                >
                                                    {entry.tenant_ids.length}
                                                </td>
                                                <td
                                                    className="px-4 py-3 text-right font-medium"
                                                    data-testid={`log-recipients-${entry.id}`}
                                                >
                                                    {entry.total_recipients}
                                                </td>
                                                <td
                                                    className="px-4 py-3 text-muted-foreground"
                                                    data-testid={`log-sender-${entry.id}`}
                                                >
                                                    {entry.sender?.name ??
                                                        'Desconocido'}
                                                </td>
                                            </TableRow>
                                        ))}
                                    </tbody>
                                </Table>
                            </TableCard>
                        </div>

                        <Pagination
                            currentPage={logs.current_page}
                            lastPage={logs.last_page}
                            total={logs.total}
                            onPageChange={handlePageChange}
                        />
                    </>
                )}
            </PageShell>
        </>
    );
}

NotificationHistory.layout = {
    breadcrumbs,
};
