import { AlertTriangle, CalendarClock } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { cn, formatDate } from '@/lib/utils';
import type { Resource } from '@/types';

type AccessValidityProps = {
    resource: Pick<
        Resource,
        | 'slug'
        | 'access_days'
        | 'access_starts_at'
        | 'access_expires_at'
        | 'access_expired_at'
    >;
    testIdPrefix?: string;
    className?: string;
};

/**
 * Renders the resource's access validity in tenant-facing pages.
 *
 * When the tenant has an active access window (explicit entitlement
 * or plan-included access), shows the date range. When access is
 * inactive because an explicit entitlement expired, shows an
 * informational notice with the expiration date. Otherwise, when the
 * resource grants a fixed number of days per purchase, shows the
 * duration so the tenant knows what they are buying.
 */
export function AccessValidity({
    resource,
    testIdPrefix = 'resource',
    className,
}: AccessValidityProps) {
    const startsAt = resource.access_starts_at ?? null;
    const expiresAt = resource.access_expires_at ?? null;
    const expiredAt = resource.access_expired_at ?? null;

    let label: string | null = null;
    let testId = `${testIdPrefix}-access-window-${resource.slug}`;

    if (startsAt && expiresAt) {
        label = `Acceso del ${formatDate(startsAt)} al ${formatDate(expiresAt)}`;
    } else if (startsAt) {
        label = `Acceso desde el ${formatDate(startsAt)}`;
        testId = `${testIdPrefix}-access-window-${resource.slug}`;
    } else if (expiresAt) {
        label = `Acceso hasta el ${formatDate(expiresAt)}`;
        testId = `${testIdPrefix}-access-window-${resource.slug}`;
    } else if (
        resource.access_days !== null &&
        resource.access_days !== undefined
    ) {
        label = `Acceso por ${resource.access_days} días`;
        testId = `${testIdPrefix}-access-days-${resource.slug}`;
    }

    if (!expiredAt && !label) {
        return null;
    }

    return (
        <>
            {expiredAt && (
                <Alert
                    variant="attention"
                    className="px-3 py-2 text-xs"
                    data-testid={`${testIdPrefix}-access-expired-${resource.slug}`}
                >
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    <AlertDescription className="text-xs">
                        {`Tu acceso expiró el ${formatDate(expiredAt)}. Puedes comprarlo nuevamente.`}
                    </AlertDescription>
                </Alert>
            )}
            {label && (
                <p
                    className={cn(
                        'flex items-center gap-1 text-xs text-muted-foreground',
                        className,
                    )}
                    data-testid={testId}
                >
                    <CalendarClock
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                    />
                    <span>{label}</span>
                </p>
            )}
        </>
    );
}
