import type { ComponentProps, ReactNode } from 'react';
import {
    Card,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function ListCard({
    title,
    description,
    actions,
    children,
    footer,
    className,
    contentClassName,
    dense = false,
    ...props
}: {
    title?: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
    className?: string;
    contentClassName?: string;
    dense?: boolean;
} & Omit<ComponentProps<'div'>, 'title' | 'children'>) {
    const hasHeader = Boolean(title || description || actions);

    return (
        <Card variant="flush" {...props} className={className}>
            {hasHeader && (
                <CardHeader>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                            {title && <CardTitle>{title}</CardTitle>}
                            {description && (
                                <CardDescription>{description}</CardDescription>
                            )}
                        </div>
                        {actions && (
                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                                {actions}
                            </div>
                        )}
                    </div>
                </CardHeader>
            )}
            <div className={cn('divide-y', contentClassName)}>{children}</div>
            {footer && (
                <div
                    className={cn(
                        'border-t',
                        dense ? 'px-4 py-3' : 'px-4 py-4',
                        'text-sm text-muted-foreground',
                    )}
                >
                    {footer}
                </div>
            )}
        </Card>
    );
}

export function ListRow({
    children,
    actions,
    className,
    testId,
    dense = false,
}: {
    children: ReactNode;
    actions?: ReactNode;
    className?: string;
    testId?: string;
    dense?: boolean;
}) {
    return (
        <div
            data-testid={testId}
            className={cn(
                'grid gap-3 md:grid-cols-[1fr_auto] md:items-center',
                dense ? 'px-4 py-3' : 'p-4',
                className,
            )}
        >
            <div className="min-w-0">{children}</div>
            {actions && (
                <div className="flex flex-wrap items-center gap-2 md:justify-end">
                    {actions}
                </div>
            )}
        </div>
    );
}
