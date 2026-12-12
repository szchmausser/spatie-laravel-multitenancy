import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export type StatusTone = 'error' | 'attention' | 'neutral' | 'muted';

const TONE_VARIANT: Record<
    StatusTone,
    'destructive' | 'outline' | 'default' | 'secondary'
> = {
    error: 'destructive',
    attention: 'outline',
    neutral: 'default',
    muted: 'secondary',
};

const TONE_CLASS: Record<StatusTone, string> = {
    error: '',
    attention:
        'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300',
    neutral: '',
    muted: '',
};

/**
 * Single semantic status badge for the landlord console (DESIGN.md):
 * destructive = error, amber = attention, neutral = verified/info,
 * muted = inactive/unknown. Color always pairs with a text label.
 */
export function StatusBadge({
    tone,
    className,
    children,
    testId,
}: {
    tone: StatusTone;
    className?: string;
    children: ReactNode;
    testId?: string;
}) {
    return (
        <Badge
            variant={TONE_VARIANT[tone]}
            className={cn(TONE_CLASS[tone], className)}
            data-testid={testId}
        >
            {children}
        </Badge>
    );
}
