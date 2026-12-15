import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Standard page container. `padded` is the default 24px rhythm;
 * `dense` is reserved for operational pages that need 16px rhythm.
 */
export function PageShell({
    density = 'padded',
    className,
    children,
    ...props
}: ComponentProps<'div'> & {
    density?: 'padded' | 'dense';
}) {
    return (
        <div
            {...props}
            className={cn(
                'flex min-h-full flex-1 flex-col',
                density === 'dense' ? 'gap-4 p-4' : 'gap-6 p-6',
                className,
            )}
        >
            {children}
        </div>
    );
}

/**
 * Single page headline: one h1 with optional description, meta
 * badges and right-aligned actions.
 */
export function PageHeader({
    title,
    description,
    meta,
    actions,
    className,
}: {
    title: ReactNode;
    description?: ReactNode;
    meta?: ReactNode;
    actions?: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'flex flex-wrap items-start justify-between gap-4',
                className,
            )}
        >
            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                    <h1 className="text-2xl font-bold tracking-tight">
                        {title}
                    </h1>
                    {meta}
                </div>
                {description && (
                    <p className="mt-1 text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            {actions && (
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {actions}
                </div>
            )}
        </div>
    );
}
