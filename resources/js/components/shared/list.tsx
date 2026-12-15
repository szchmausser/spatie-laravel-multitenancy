import type { LucideIcon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function EntityGrid({
    children,
    className,
    columns = 2,
    testId,
    ...props
}: {
    children: ReactNode;
    className?: string;
    columns?: 1 | 2 | 3;
    testId?: string;
} & Omit<ComponentProps<'div'>, 'children'>) {
    const columnsClass =
        columns === 1
            ? 'grid-cols-1'
            : columns === 3
              ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
              : 'grid-cols-1 lg:grid-cols-2';

    return (
        <div
            {...props}
            data-testid={testId}
            className={cn('grid gap-4', columnsClass, className)}
        >
            {children}
        </div>
    );
}

export function EntityCard({
    title,
    titleTestId,
    subtitle,
    icon: Icon,
    badges,
    actions,
    children,
    testId,
    className,
    contentClassName,
    interactive = true,
}: {
    title?: ReactNode;
    titleTestId?: string;
    subtitle?: ReactNode;
    icon?: LucideIcon;
    badges?: ReactNode;
    actions?: ReactNode;
    children?: ReactNode;
    testId?: string;
    className?: string;
    contentClassName?: string;
    interactive?: boolean;
}) {
    const hasHeader = Boolean(Icon || title || subtitle || badges);

    return (
        <Card
            variant="flush"
            data-testid={testId}
            className={cn(
                'h-full',
                interactive && 'transition-colors hover:border-primary/30',
                className,
            )}
        >
            <CardContent className="flex h-full flex-col gap-3 p-4">
                {hasHeader && (
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-2.5">
                            {Icon && (
                                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                                    <Icon
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                </span>
                            )}
                            {(title || subtitle) && (
                                <div className="min-w-0 space-y-0.5">
                                    {title && (
                                        <p
                                            className="text-sm leading-snug font-semibold break-words"
                                            data-testid={titleTestId}
                                        >
                                            {title}
                                        </p>
                                    )}
                                    {subtitle && (
                                        <div className="text-xs text-muted-foreground">
                                            {subtitle}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                        {badges && (
                            <div className="flex max-w-[55%] shrink-0 flex-wrap items-center justify-end gap-1.5">
                                {badges}
                            </div>
                        )}
                    </div>
                )}
                {children && (
                    <div
                        className={cn(
                            'flex-1 space-y-2 text-sm',
                            contentClassName,
                        )}
                    >
                        {children}
                    </div>
                )}
                {actions && (
                    <div className="mt-auto flex flex-wrap items-center gap-2 border-t pt-3">
                        {actions}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
