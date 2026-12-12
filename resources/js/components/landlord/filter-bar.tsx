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
    showClear = false,
    applyTestId,
    clearTestId,
}: {
    onApply: () => void;
    onClear?: () => void;
    showClear?: boolean;
    applyTestId?: string;
    clearTestId?: string;
}) {
    return (
        <>
            <Button onClick={onApply} data-testid={applyTestId}>
                Filtrar
            </Button>
            {showClear && onClear && (
                <Button
                    variant="ghost"
                    onClick={onClear}
                    data-testid={clearTestId}
                >
                    <X className="mr-1 h-4 w-4" /> Limpiar
                </Button>
            )}
        </>
    );
}
