import { RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

export function PollingIndicator({
    seconds,
    label,
    className,
}: {
    seconds: number;
    label?: string;
    className?: string;
}) {
    return (
        <div
            role="status"
            aria-live="polite"
            className={cn(
                'flex items-center gap-1.5 text-xs text-muted-foreground',
                className,
            )}
        >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            <span>{label ?? `Actualizando cada ${seconds}s`}</span>
        </div>
    );
}
