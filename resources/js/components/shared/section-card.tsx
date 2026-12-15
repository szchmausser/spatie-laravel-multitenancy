import type { ComponentProps, ReactNode } from 'react';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function SectionCard({
    title,
    description,
    actions,
    footer,
    children,
    className,
    contentClassName,
    headerClassName,
    footerClassName,
    flush = false,
    dense = false,
    divider,
    ...props
}: {
    title?: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
    footer?: ReactNode;
    children?: ReactNode;
    className?: string;
    contentClassName?: string;
    headerClassName?: string;
    footerClassName?: string;
    flush?: boolean;
    dense?: boolean;
    divider?: boolean;
} & Omit<ComponentProps<'div'>, 'title'>) {
    const hasHeader = Boolean(title || description || actions);

    return (
        <Card
            {...props}
            variant={flush ? 'flush' : 'default'}
            density={dense ? 'dense' : 'comfortable'}
            className={className}
        >
            {hasHeader && (
                <CardHeader divider={divider} className={headerClassName}>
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
            {children && (
                <CardContent className={cn(contentClassName)}>
                    {children}
                </CardContent>
            )}
            {footer && (
                <CardFooter className={cn(footerClassName)}>
                    {footer}
                </CardFooter>
            )}
        </Card>
    );
}
