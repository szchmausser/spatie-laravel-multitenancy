import type { Subscription } from '@/types';

/**
 * Canonical subscription-status-to-badge-variant mapping.
 *
 * Used by landlord subscription index/show AND tenant index pages.
 * Single source of truth for visual treatment of each status.
 */
export function statusVariant(
    status: Subscription['status'],
): 'default' | 'secondary' | 'destructive' | 'outline' {
    switch (status) {
        case 'active':
            return 'default';
        case 'trialing':
            return 'secondary';
        case 'cancelled':
        case 'expired':
            return 'destructive';
        default:
            return 'outline';
    }
}

/**
 * Display labels for subscription statuses (Spanish landlord UI).
 * Keys are the unchanged status values; only the rendered text differs.
 */
export const SUBSCRIPTION_STATUS_LABELS: Record<string, string> = {
    active: 'activo',
    expired: 'expirado',
    cancelled: 'cancelado',
    trialing: 'en prueba',
    unknown: 'desconocido',
};

/**
 * Display labels for order statuses (Spanish landlord UI).
 * Keys are the unchanged status values; only the rendered text differs.
 */
export const ORDER_STATUS_LABELS: Record<string, string> = {
    pending: 'pendiente',
    paid: 'pagada',
    cancelled: 'cancelada',
    expired: 'expirada',
    failed: 'fallida',
};

/**
 * Display labels for subscription history event types (Spanish landlord UI).
 * Keys are the unchanged event_type values; only the rendered text differs.
 */
export const SUBSCRIPTION_EVENT_LABELS: Record<string, string> = {
    subscription_created: 'Creada',
    plan_changed: 'Cambio de plan',
    subscription_expired: 'Expirada',
};
