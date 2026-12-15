import { Link } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import type { ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function RowActions({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'flex flex-wrap items-center gap-2 md:justify-end',
                className,
            )}
        >
            {children}
        </div>
    );
}

type IconActionButtonProps = Omit<
    ComponentProps<typeof Button>,
    | 'variant'
    | 'size'
    | 'children'
    | 'className'
    | 'onClick'
    | 'disabled'
    | 'type'
> & {
    label: string;
    icon: LucideIcon;
    href?: string;
    onClick?: () => void;
    tone?: 'default' | 'destructive';
    testId?: string;
    className?: string;
    disabled?: boolean;
};

export function IconActionButton({
    label,
    icon: Icon,
    href,
    onClick,
    tone = 'default',
    testId,
    className,
    disabled,
    ...props
}: IconActionButtonProps) {
    const toneClass =
        tone === 'destructive'
            ? 'text-destructive hover:bg-destructive/10 hover:text-destructive'
            : '';
    const classes = cn(
        'h-9 w-9 text-muted-foreground hover:text-foreground',
        toneClass,
        className,
    );

    if (href) {
        return (
            <Button asChild variant="ghost" size="icon" className={classes}>
                <Link
                    href={href}
                    aria-label={label}
                    title={label}
                    data-testid={testId}
                >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                </Link>
            </Button>
        );
    }

    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            className={classes}
            aria-label={label}
            title={label}
            data-testid={testId}
            onClick={onClick}
            disabled={disabled}
            {...props}
        >
            <Icon className="h-4 w-4" aria-hidden="true" />
        </Button>
    );
}

export function LabeledActionButton({
    children,
    icon: Icon,
    href,
    onClick,
    variant = 'outline',
    testId,
    disabled,
    className,
}: {
    children: ReactNode;
    icon?: LucideIcon;
    href?: string;
    onClick?: () => void;
    variant?: ButtonProps['variant'];
    testId?: string;
    disabled?: boolean;
    className?: string;
}) {
    const content = (
        <>
            {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
            {children}
        </>
    );

    if (href) {
        return (
            <Button asChild variant={variant} size="sm" className={className}>
                <Link href={href} data-testid={testId}>
                    {content}
                </Link>
            </Button>
        );
    }

    return (
        <Button
            type="button"
            variant={variant}
            size="sm"
            data-testid={testId}
            onClick={onClick}
            disabled={disabled}
            className={className}
        >
            {content}
        </Button>
    );
}
