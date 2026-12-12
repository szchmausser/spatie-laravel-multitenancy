import { Badge } from '@/components/ui/badge';

/**
 * Attention count badges for the Panel queue (DESIGN.md).
 *
 * Contracts (differ per component, by design):
 * - PaymentsAttentionBadge: right-aligned (ml-auto built in) and
 *   always renders, with an outline zero when nothing is pending.
 * - AlertsAttentionBadges: no alignment of its own (the caller
 *   wrapper provides ml-auto) and renders nothing at zero counts.
 *
 * Tones: payments/new alerts are destructive (act now), unread
 * alerts are amber (attention). Counts carry the 99+ cap below.
 */
export const ATTENTION_COUNT_CAP = 99;

export const ATTENTION_AMBER_BADGE_CLASS =
    'border border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300';

export function formatAttentionCount(count: number): string {
    return count > ATTENTION_COUNT_CAP ? '99+' : String(count);
}

export function PaymentsAttentionBadge({ count }: { count: number }) {
    return (
        <Badge
            variant={count > 0 ? 'destructive' : 'outline'}
            className="ml-auto h-5 min-w-5 rounded-full px-1.5 text-xs font-medium"
        >
            {formatAttentionCount(count)}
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
                    {formatAttentionCount(newCount)}
                </Badge>
            )}
            {unreadCount > 0 && (
                <Badge
                    variant="outline"
                    className={`h-5 min-w-5 rounded-full px-1.5 text-xs font-medium ${ATTENTION_AMBER_BADGE_CLASS}`}
                >
                    {formatAttentionCount(unreadCount)}
                </Badge>
            )}
        </>
    );
}
