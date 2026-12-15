import { StatusBadge } from '@/components/ui/status-badge';
import type { StatusTone } from '@/lib/status-styles';

type PaymentStatusBadgeProps = {
    status: string;
};

const statusConfig: Record<string, { tone: StatusTone; label: string }> = {
    pending: { tone: 'attention', label: 'Pendiente' },
    verified: { tone: 'success', label: 'Verificado' },
    cancelled: { tone: 'error', label: 'Cancelado' },
    paid: { tone: 'success', label: 'Pagado' },
    active: { tone: 'success', label: 'Activo' },
    trialing: { tone: 'info', label: 'Prueba' },
    expired: { tone: 'error', label: 'Expirado' },
};

export function PaymentStatusBadge({ status }: PaymentStatusBadgeProps) {
    const config = statusConfig[status] ?? {
        tone: 'muted' as const,
        label: status,
    };

    return (
        <StatusBadge tone={config.tone} testId={`status-badge-${status}`}>
            {config.label}
        </StatusBadge>
    );
}
