import { Head, router } from '@inertiajs/react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import type { MouseEvent } from 'react';
import { EmptyState } from '@/components/shared/empty-state';
import { EntityCard, EntityGrid } from '@/components/shared/list';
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

    const actions =
        !notification.read_at || notification.data.url ? (
            <>
                {!notification.read_at && (
                    <Button variant="ghost" size="sm" onClick={markAsRead}>
                        <Check className="h-3 w-3" aria-hidden="true" />
                        Leído
                    </Button>
                )}
                {notification.data.url && (
                    <button
                        type="button"
                        onClick={handleClick}
                        className="text-xs font-medium whitespace-nowrap text-primary hover:underline"
                    >
                        Ver orden →
                    </button>
                )}
            </>
        ) : undefined;

    return (
        <EntityCard
            className={!notification.read_at ? 'bg-muted/20' : undefined}
            title={
                notification.data.title ? (
                    <button
                        type="button"
                        className="text-left hover:underline disabled:no-underline"
                        onClick={handleClick}
                        disabled={!notification.data.url}
                    >
                        {notification.data.title}
                    </button>
                ) : undefined
            }
            icon={Bell}
            badges={
                <span
                    className={cn(
                        'h-2.5 w-2.5 rounded-full',
                        notification.type.includes('ExpiringWarning')
                            ? 'bg-attention'
                            : notification.type.includes('Expired')
                              ? 'bg-destructive'
                              : 'bg-info',
                    )}
                    aria-hidden="true"
                />
            }
            actions={actions}
        >
            <button
                type="button"
                className="block w-full space-y-1 text-left disabled:cursor-default"
                onClick={handleClick}
                disabled={!notification.data.url}
            >
                <span className="block text-sm">
                    {notification.data.message}
                </span>
                {notification.data.days_remaining !== undefined && (
                    <span className="block text-xs text-muted-foreground">
                        {notification.data.days_remaining} day(s) remaining
                    </span>
                )}
                <span className="mt-1 block text-xs text-muted-foreground">
                    {formatDateTime(notification.created_at)}
                </span>
            </button>
        </EntityCard>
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
                            <div className="space-y-2">
                                <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                                    No leídas
                                </h2>
                                <EntityGrid>
                                    {unread.map((notification) => (
                                        <NotificationItem
                                            key={notification.id}
                                            notification={notification}
                                        />
                                    ))}
                                </EntityGrid>
                            </div>
                        )}

                        {read.length > 0 && (
                            <div className="space-y-2">
                                <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                                    Leídas
                                </h2>
                                <EntityGrid>
                                    {read.map((notification) => (
                                        <NotificationItem
                                            key={notification.id}
                                            notification={notification}
                                        />
                                    ))}
                                </EntityGrid>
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
