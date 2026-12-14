import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import type { FlashToast } from '@/types/ui';

type ToastPageProps = {
    auth?: { is_admin?: boolean };
    flash?: {
        toasts?: (FlashToast & { id?: string })[] | null;
    };
};

/**
 * Inertia flash-data toasts (page.flash, e.g. Inertia::flash('toast', ...)).
 * Called from the Toaster component, which renders outside the Inertia
 * page context, so this must not use usePage().
 */
export function useFlashToast(): void {
    useEffect(() => {
        return router.on('flash', (event) => {
            const flash = (event as CustomEvent).detail?.flash;
            const data = flash?.toast as FlashToast | undefined;

            if (!data) {
                return;
            }

            toast[data.type](data.message);
        });
    }, []);
}

/**
 * Shared flash.toasts page prop (landlord only, derived in
 * HandleInertiaRequests from session error/warning/success flash).
 * Must be rendered inside the Inertia page context (AppLayout);
 * gated to landlord admins so tenant pages do not double-toast
 * alongside their own flash handling. Each toast carries a
 * per-response id from the middleware, so repeating the same
 * action toasts again while unchanged props do not re-fire.
 */
export function SharedFlashToastListener(): null {
    const { auth, flash } = usePage<ToastPageProps>().props;
    const sharedToasts = flash?.toasts;
    const isAdmin = auth?.is_admin ?? false;
    const lastSharedToastsRef = useRef<string | null>(null);

    useEffect(() => {
        if (!sharedToasts?.length) {
            lastSharedToastsRef.current = null;

            return;
        }

        if (!isAdmin) {
            return;
        }

        const key = sharedToasts
            .map(
                (toastItem) =>
                    toastItem.id ?? `${toastItem.type}:${toastItem.message}`,
            )
            .join('|');

        if (lastSharedToastsRef.current === key) {
            return;
        }

        lastSharedToastsRef.current = key;
        sharedToasts.forEach((toastItem) =>
            toast[toastItem.type](toastItem.message),
        );
    }, [isAdmin, sharedToasts]);

    return null;
}
