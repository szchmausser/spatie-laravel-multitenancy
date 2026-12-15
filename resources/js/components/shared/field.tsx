import { cloneElement, isValidElement } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

/**
 * Compound form field: label, control (clone-injected id/aria props),
 * hint and error. Errors always accompany color with text and are
 * linked through aria-describedby.
 */
export function Field({
    label,
    id,
    error,
    hint,
    icon,
    required,
    children,
    className,
    labelClassName,
}: {
    label: ReactNode;
    id: string;
    error?: ReactNode;
    hint?: ReactNode;
    icon?: ReactNode;
    required?: boolean;
    children: ReactElement;
    className?: string;
    labelClassName?: string;
}) {
    const errorId = error ? `${id}-error` : undefined;
    const hintId = hint && !error ? `${id}-hint` : undefined;
    const describedBy =
        [hintId, errorId].filter(Boolean).join(' ') || undefined;

    const control = isValidElement(children)
        ? cloneElement(children as ReactElement<Record<string, unknown>>, {
              id,
              'aria-invalid': error ? true : undefined,
              'aria-describedby': describedBy,
          })
        : children;

    return (
        <div className={cn('grid gap-1.5', className)}>
            <Label
                htmlFor={id}
                className={cn(
                    'flex items-center gap-1.5 text-sm font-medium',
                    labelClassName,
                )}
            >
                {icon}
                {label}
                {required && (
                    <span className="text-destructive" aria-hidden="true">
                        *
                    </span>
                )}
            </Label>
            {control}
            {hintId && (
                <p id={hintId} className="text-xs text-muted-foreground">
                    {hint}
                </p>
            )}
            {error && (
                <p
                    id={errorId}
                    role="alert"
                    className="text-sm text-destructive"
                >
                    {error}
                </p>
            )}
        </div>
    );
}
