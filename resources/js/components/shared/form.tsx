import { Link } from '@inertiajs/react';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { Button } from '@/components/ui/button';
import type { ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function SubmitButton({
    processing,
    processingLabel,
    children,
    ...props
}: Omit<ButtonProps, 'loading' | 'loadingText'> & {
    processing: boolean;
    processingLabel?: ReactNode;
}) {
    return (
        <Button
            type="submit"
            loading={processing}
            loadingText={processingLabel}
            {...props}
        >
            {children}
        </Button>
    );
}

export function FormActions({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end',
                className,
            )}
        >
            {children}
        </div>
    );
}

export function FormPage({
    title,
    description,
    backHref,
    backLabel = 'Cancelar',
    submit,
    children,
    className,
    contentClassName,
}: {
    title: ReactNode;
    description?: ReactNode;
    backHref?: string;
    backLabel?: string;
    submit?: ReactNode;
    children: ReactNode;
    className?: string;
    contentClassName?: string;
}) {
    const actions =
        backHref || submit ? (
            <>
                {backHref && (
                    <Button variant="outline" asChild>
                        <Link href={backHref}>
                            <X className="h-4 w-4" aria-hidden="true" />
                            {backLabel}
                        </Link>
                    </Button>
                )}
                {submit}
            </>
        ) : undefined;

    return (
        <PageShell className={className}>
            <PageHeader
                title={title}
                description={description}
                actions={actions}
            />
            <div className={cn('flex flex-col gap-6', contentClassName)}>
                {children}
            </div>
        </PageShell>
    );
}
