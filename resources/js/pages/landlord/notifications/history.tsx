import { router, Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, Bell } from 'lucide-react';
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
        <div className="p-6">
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">
                        Historial de notificaciones
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Todas las notificaciones manuales enviadas a usuarios
                        inquilinos.
                    </p>
                </div>
                <div className="flex shrink-0 gap-2">
                    <Button variant="outline" asChild>
                        <Link href={createRoute().url}>
                            <Bell className="mr-2 h-4 w-4" />
                            Enviar nueva
                        </Link>
                    </Button>
                </div>
            </div>

            {logs.data.length === 0 ? (
                <p
                    className="text-sm text-muted-foreground"
                    data-testid="empty-history"
                >
                    Todavía no se enviaron notificaciones.
                </p>
            ) : (
                <>
                    <div
                        className="rounded-lg border"
                        data-testid="history-table"
                    >
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b bg-muted/50">
                                    <th className="px-4 py-3 text-left font-medium">
                                        Fecha
                                    </th>
                                    <th className="px-4 py-3 text-left font-medium">
                                        Título
                                    </th>
                                    <th className="px-4 py-3 text-left font-medium">
                                        Mensaje
                                    </th>
                                    <th className="px-4 py-3 text-right font-medium">
                                        Inquilinos
                                    </th>
                                    <th className="px-4 py-3 text-right font-medium">
                                        Destinatarios
                                    </th>
                                    <th className="px-4 py-3 text-left font-medium">
                                        Enviado por
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {logs.data.map((entry) => (
                                    <tr
                                        key={entry.id}
                                        className="border-b last:border-b-0"
                                        data-testid={`log-entry-${entry.id}`}
                                    >
                                        <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                                            {formatDateTime(entry.created_at)}
                                        </td>
                                        <td className="px-4 py-3 font-medium">
                                            {entry.title ?? (
                                                <span className="text-muted-foreground italic">
                                                    Sin título
                                                </span>
                                            )}
                                        </td>
                                        <td className="max-w-xs truncate px-4 py-3 text-muted-foreground">
                                            {entry.message.length > 100
                                                ? entry.message.substring(
                                                      0,
                                                      100,
                                                  ) + '...'
                                                : entry.message}
                                        </td>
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
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {logs.last_page > 1 && (
                        <div className="mt-4 flex items-center justify-between border-t pt-4">
                            <span className="text-sm text-muted-foreground">
                                Página {logs.current_page} de {logs.last_page} (
                                {logs.total} registros)
                            </span>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={logs.current_page <= 1}
                                    onClick={() =>
                                        handlePageChange(logs.current_page - 1)
                                    }
                                    data-testid="prev-page-btn"
                                    aria-label="Página anterior"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={
                                        logs.current_page >= logs.last_page
                                    }
                                    onClick={() =>
                                        handlePageChange(logs.current_page + 1)
                                    }
                                    data-testid="next-page-btn"
                                    aria-label="Página siguiente"
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

NotificationHistory.layout = {
    breadcrumbs,
};
