import { Badge } from '@/components/ui/badge';

export const ATTENTION_COUNT_CAP = 99;

export const ATTENTION_AMBER_BADGE_CLASS =
    'border-attention-border bg-attention-surface text-attention-foreground';

export function formatAttentionCount(count: number): string {
    return count > ATTENTION_COUNT_CAP ? '99+' : String(count);
}

export function PaymentsAttentionBadge({ count }: { count: number }) {
    return (
        <Badge
            variant={count > 0 ? 'destructive' : 'outline'}
            size="count"
            className="ml-auto"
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
                <Badge variant="destructive" size="count">
                    {formatAttentionCount(newCount)}
                </Badge>
            )}
            {unreadCount > 0 && (
                <Badge variant="attention" size="count">
                    {formatAttentionCount(unreadCount)}
                </Badge>
            )}
        </>
    );
}
