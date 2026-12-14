import type { StatusTone } from '@/components/landlord/status-badge';

export type StatusConfig = {
    label: string;
    tone: StatusTone;
};

/**
 * Shared landlord status vocabularies (single source of truth for
 * labels + StatusBadge tones). Keys are unchanged enum values; only
 * the rendered text differs.
 */
export const PAYMENT_STATUS_CONFIG: Record<string, StatusConfig> = {
    pending: { label: 'Pendientes', tone: 'attention' },
    verified: { label: 'Verificados', tone: 'neutral' },
    cancelled: { label: 'Cancelados', tone: 'error' },
};

export const PAYMENT_NOTIFICATION_STATUS_CONFIG: Record<string, StatusConfig> =
    {
        pending: { label: 'Pendiente', tone: 'attention' },
        parsed: { label: 'Parseado', tone: 'neutral' },
        failed: { label: 'Fallido', tone: 'error' },
    };

export const ALERT_SEVERITY_CONFIG: Record<string, StatusConfig> = {
    critical: { label: 'Crítica', tone: 'error' },
    warning: { label: 'Advertencia', tone: 'attention' },
    info: { label: 'Información', tone: 'neutral' },
};

export const MATCH_STATUS_CONFIG: Record<string, StatusConfig> = {
    matched: { label: 'Conciliado', tone: 'neutral' },
    unmatched: { label: 'Sin coincidencia', tone: 'error' },
    pending: { label: 'Pendiente', tone: 'attention' },
    duplicate_attempt: { label: 'Duplicado', tone: 'muted' },
};

/**
 * Resolves a status config for a value, falling back to the raw value
 * with a muted tone so unexpected enum values stay visible.
 */
export function resolveStatusConfig(
    configs: Record<string, StatusConfig>,
    value: string,
): StatusConfig {
    return configs[value] ?? { label: value, tone: 'muted' };
}
