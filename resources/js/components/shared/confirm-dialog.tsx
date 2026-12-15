import { useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

export function ConfirmDialog({
    trigger,
    title,
    description,
    children,
    confirmLabel = 'Confirmar',
    confirmingLabel = 'Procesando...',
    cancelLabel = 'Cancelar',
    onConfirm,
    processing = false,
    confirmVariant = 'destructive',
    confirmTestId,
    closeLabel,
    onOpenChange,
}: {
    trigger: ReactNode;
    title: ReactNode;
    description?: ReactNode;
    children?: ReactNode;
    confirmLabel?: ReactNode;
    confirmingLabel?: ReactNode;
    cancelLabel?: ReactNode;
    onConfirm: (close: () => void) => void;
    processing?: boolean;
    confirmVariant?: 'destructive' | 'default';
    confirmTestId?: string;
    closeLabel?: string;
    onOpenChange?: (open: boolean) => void;
}) {
    const [open, setOpen] = useState(false);

    function handleOpenChange(nextOpen: boolean) {
        setOpen(nextOpen);
        onOpenChange?.(nextOpen);
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent closeLabel={closeLabel}>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    {description && (
                        <DialogDescription>{description}</DialogDescription>
                    )}
                </DialogHeader>
                {children}
                <DialogFooter className="gap-2">
                    <Button
                        variant="outline"
                        onClick={() => handleOpenChange(false)}
                        disabled={processing}
                    >
                        {cancelLabel}
                    </Button>
                    <Button
                        variant={confirmVariant}
                        loading={processing}
                        loadingText={confirmingLabel}
                        onClick={() => onConfirm(() => handleOpenChange(false))}
                        data-testid={confirmTestId}
                    >
                        {confirmLabel}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
