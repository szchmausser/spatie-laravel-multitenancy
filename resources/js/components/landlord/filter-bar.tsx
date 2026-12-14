import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

/**
 * Shared landlord filter shell: titled Card with a wrapping field
 * row. Fields stay page-owned (labels/ids already associated);
 * this component owns the chrome and the action buttons.
 */
export function FilterCard({
    title = 'Filtros',
    actions,
    children,
}: {
    title?: string;
    actions?: ReactNode;
    children: ReactNode;
}) {
    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="flex flex-wrap items-end gap-3">
                    {children}
                    {actions}
                </div>
            </CardContent>
        </Card>
    );
}

export function FilterActions({
    onApply,
    onClear,
    applyTestId,
    clearTestId,
    clearLabel = 'Limpiar',
}: {
    onApply: () => void;
    /** When provided, a Limpiar action is rendered next to Filtrar. */
    onClear?: () => void;
    /** Page-level browser-test hooks (e.g. payment-notifications filter-btn). */
    applyTestId?: string;
    /** Page-level browser-test hooks (e.g. clear-filters-btn). */
    clearTestId?: string;
    clearLabel?: string;
}) {
    return (
        <>
            <Button
                className="min-h-9"
                onClick={onApply}
                data-testid={applyTestId}
            >
                Filtrar
            </Button>
            {onClear && (
                <Button
                    variant="ghost"
                    className="min-h-9"
                    onClick={onClear}
                    data-testid={clearTestId}
                >
                    <X className="mr-1 h-4 w-4" /> {clearLabel}
                </Button>
            )}
        </>
    );
}
