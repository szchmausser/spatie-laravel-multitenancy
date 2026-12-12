import { Badge } from '@/components/ui/badge';

/**
 * Attention count badges for the Panel queue (DESIGN.md):
 * payments pending render destructive, new alerts destructive,
 * unread alerts amber. Numbers always sit next to a text label
 * in the queue row copy, never alone.
 */
export function PaymentsAttentionBadge({ count }: { count: number }) {
    return (
        <Badge
            variant={count > 0 ? 'destructive' : 'outline'}
            className="ml-auto h-5 min-w-5 rounded-full px-1.5 text-xs font-medium"
        >
            {count > 99 ? '99+' : count}
        </Badge>
    );
}

export function AlertsAttentionBadges({
    newCount,
    unreadCount,
}: {
    newCount: number;
    unreadCount: number;
}) {
    return (
        <>
            {newCount > 0 && (
                <Badge
                    variant="destructive"
                    className="h-5 min-w-5 rounded-full px-1.5 text-xs font-medium"
                >
                    {newCount > 99 ? '99+' : newCount}
                </Badge>
            )}
            {unreadCount > 0 && (
                <Badge
                    variant="outline"
                    className="h-5 min-w-5 rounded-full border-amber-300 bg-amber-50 px-1.5 text-xs font-medium text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300"
                >
                    {unreadCount > 99 ? '99+' : unreadCount}
                </Badge>
            )}
        </>
    );
}
