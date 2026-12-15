import type { ComponentProps, ReactNode } from 'react';
import { SectionCard } from '@/components/shared/section-card';
import {
    TABLE_CELL_CLASS,
    TABLE_CLASS,
    TABLE_HEADER_CELL_CLASS,
    TABLE_HEADER_RIGHT_CELL_CLASS,
    TABLE_HEADER_ROW_CLASS,
    TABLE_ROW_CLASS,
    TABLE_WRAPPER_CLASS,
} from '@/lib/table-styles';
import { cn } from '@/lib/utils';

export function TableCard({
    title,
    description,
    actions,
    footer,
    children,
    className,
    contentClassName,
    ...props
}: {
    title?: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
    footer?: ReactNode;
    children: ReactNode;
    className?: string;
    contentClassName?: string;
} & Omit<ComponentProps<'div'>, 'title' | 'children'>) {
    return (
        <SectionCard
            {...props}
            flush
            title={title}
            description={description}
            actions={actions}
            footer={footer}
            className={className}
            contentClassName={cn('min-w-0', contentClassName)}
        >
            <div className={TABLE_WRAPPER_CLASS}>{children}</div>
        </SectionCard>
    );
}

export function Table({
    className,
    children,
}: {
    className?: string;
    children: ReactNode;
}) {
    return <table className={cn(TABLE_CLASS, className)}>{children}</table>;
}

export function TableHeaderRow({ children }: { children: ReactNode }) {
    return <tr className={TABLE_HEADER_ROW_CLASS}>{children}</tr>;
}

export function TableHeaderCell({
    children,
    align = 'left',
    className,
    colSpan,
}: {
    children?: ReactNode;
    align?: 'left' | 'right' | 'center';
    className?: string;
    colSpan?: number;
}) {
    return (
        <th
            colSpan={colSpan}
            className={cn(
                align === 'right'
                    ? TABLE_HEADER_RIGHT_CELL_CLASS
                    : align === 'center'
                      ? 'px-4 py-3 text-center text-xs font-semibold tracking-wide uppercase'
                      : TABLE_HEADER_CELL_CLASS,
                className,
            )}
        >
            {children}
        </th>
    );
}

export function TableRow({
    children,
    className,
    testId,
}: {
    children: ReactNode;
    className?: string;
    testId?: string;
}) {
    return (
        <tr data-testid={testId} className={cn(TABLE_ROW_CLASS, className)}>
            {children}
        </tr>
    );
}

export function TableCell({
    children,
    className,
    align = 'left',
    colSpan,
}: {
    children: ReactNode;
    className?: string;
    align?: 'left' | 'right' | 'center';
    colSpan?: number;
}) {
    return (
        <td
            colSpan={colSpan}
            className={cn(
                TABLE_CELL_CLASS,
                align === 'right' && 'text-right',
                align === 'center' && 'text-center',
                className,
            )}
        >
            {children}
        </td>
    );
}

export function TableEmpty({
    colSpan,
    children,
}: {
    colSpan: number;
    children: ReactNode;
}) {
    return (
        <tr>
            <td colSpan={colSpan} className="p-0">
                {children}
            </td>
        </tr>
    );
}
