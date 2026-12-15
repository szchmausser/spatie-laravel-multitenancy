import { Head, router } from '@inertiajs/react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import type { MouseEvent } from 'react';
import { EmptyState } from '@/components/shared/empty-state';
import { ListCard, ListRow } from '@/components/shared/list';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { Button } from '@/components/ui/button';
import { cn, formatDateTime } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Notificaciones', href: '/notifications' },
];

type Notification = {
    id: string;
    type: string;
    data: {
        title?: string;
        message: string;
        url?: string;
        plan_name?: string;
        ends_at?: string;
        days_remaining?: number;
    };
    read_at: string | null;
    created_at: string;
};

type Props = {
    unread: Notification[];
    read: Notification[];
};

function NotificationItem({ notification }: { notification: Notification }) {
    const markAsRead = (e: MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        fetch(`/notifications/${notification.id}`, {
            method: 'PUT',
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                'X-XSRF-TOKEN': decodeURIComponent(
                    document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? '',
                ),
            },
        }).then(() => {
            router.reload({ only: ['unread', 'read'] });
        });
    };

    const handleClick = () => {
        if (notification.data.url) {
            router.visit(`${notification.data.url}?refresh=1`);
        }
    };

    return (
        <ListRow
            className={cn(
                'transition-colors',
                notification.data.url ? 'hover:bg-accent' : '',
                !notification.read_at ? 'bg-muted/30' : '',
            )}
            actions={
                <>
                    {!notification.read_at && (
                        <Button variant="ghost" size="sm" onClick={markAsRead}>
                            <Check className="h-3 w-3" aria-hidden="true" />
                            Leído
                        </Button>
                    )}
                    {notification.data.url && (
                        <span className="text-xs font-medium whitespace-nowrap text-primary">
                            Ver orden →
                        </span>
                    )}
                </>
            }
        >
            <button
                type="button"
                className="flex min-w-0 flex-1 items-center gap-4 text-left"
                onClick={handleClick}
                disabled={!notification.data.url}
            >
                <div className="shrink-0">
                    {notification.type.includes('ExpiringWarning') ? (
                        <div className="h-2.5 w-2.5 rounded-full bg-attention" />
                    ) : notification.type.includes('Expired') ? (
                        <div className="h-2.5 w-2.5 rounded-full bg-destructive" />
                    ) : (
                        <div className="h-2.5 w-2.5 rounded-full bg-info" />
                    )}
                </div>
                <div className="min-w-0 flex-1">
                    {notification.data.title && (
                        <p className="text-sm font-semibold">
                            {notification.data.title}
                        </p>
                    )}
                    <p className="text-sm">{notification.data.message}</p>
                    {notification.data.days_remaining !== undefined && (
                        <p className="text-xs text-muted-foreground">
                            {notification.data.days_remaining} day(s) remaining
                        </p>
                    )}
                    <p className="mt-1 text-xs text-muted-foreground">
                        {formatDateTime(notification.created_at)}
                    </p>
                </div>
            </button>
        </ListRow>
    );
}

export default function NotificationsPage({ unread, read }: Props) {
    const handleMarkAllRead = () => {
        router.put(
            '/notifications/read-all',
            {},
            {
                preserveScroll: true,
            },
        );
    };

    const hasNotifications = unread.length > 0 || read.length > 0;

    return (
        <>
            <Head title="Notificaciones" />

            <PageShell>
                <PageHeader
                    title="Notificaciones"
                    description={
                        unread.length > 0
                            ? `${unread.length} no leída${unread.length !== 1 ? 's' : ''}`
                            : 'Todo al día'
                    }
                    actions={
                        unread.length > 0 ? (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleMarkAllRead}
                            >
                                <CheckCheck
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                                Marcar todo como leído
                            </Button>
                        ) : undefined
                    }
                />

                {!hasNotifications ? (
                    <EmptyState
                        icon={Bell}
                        title="Sin notificaciones"
                        description="No tienes notificaciones por el momento."
                        variant="dashed"
                    />
                ) : (
                    <>
                        {unread.length > 0 && (
                            <div>
                                <h2 className="mb-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                                    No leídas
                                </h2>
                                <ListCard>
                                    {unread.map((notification) => (
                                        <NotificationItem
                                            key={notification.id}
                                            notification={notification}
                                        />
                                    ))}
                                </ListCard>
                            </div>
                        )}

                        {read.length > 0 && (
                            <div>
                                <h2 className="mb-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                                    Leídas
                                </h2>
                                <ListCard>
                                    {read.map((notification) => (
                                        <NotificationItem
                                            key={notification.id}
                                            notification={notification}
                                        />
                                    ))}
                                </ListCard>
                            </div>
                        )}
                    </>
                )}
            </PageShell>
        </>
    );
}

NotificationsPage.layout = {
    breadcrumbs,
};
