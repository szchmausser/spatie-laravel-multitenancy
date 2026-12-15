export type StatusTone =
    'error' | 'attention' | 'success' | 'info' | 'neutral' | 'muted';

export type StatusBadgeVariant =
    'destructive' | 'attention' | 'success' | 'info' | 'default' | 'secondary';

export const STATUS_TONE_VARIANT: Record<StatusTone, StatusBadgeVariant> = {
    error: 'destructive',
    attention: 'attention',
    success: 'success',
    info: 'info',
    neutral: 'default',
    muted: 'secondary',
};
