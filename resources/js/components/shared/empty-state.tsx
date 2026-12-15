import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Shared empty state. Copy is always page-owned.
 */
export function EmptyState({
    icon: Icon,
    title,
    description,
    action,
    variant = 'inline',
    testId,
    className,
}: {
    icon?: LucideIcon;
    title: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
    variant?: 'inline' | 'card' | 'dashed';
    testId?: string;
    className?: string;
}) {
    return (
        <div
            data-testid={testId}
            className={cn(
                'flex flex-col items-center justify-center gap-2 text-center',
                variant === 'inline' && 'py-10',
                variant === 'card' && 'rounded-lg border bg-card p-8',
                variant === 'dashed' && 'rounded-lg border border-dashed p-8',
                className,
            )}
        >
            {Icon && (
                <Icon
                    className="h-10 w-10 text-muted-foreground/50"
                    aria-hidden="true"
                />
            )}
            <p className="text-sm font-medium text-foreground">{title}</p>
            {description && (
                <p className="max-w-sm text-sm text-muted-foreground">
                    {description}
                </p>
            )}
            {action && <div className="mt-2">{action}</div>}
        </div>
    );
}
