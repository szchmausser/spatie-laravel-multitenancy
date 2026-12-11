import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import type { FlashToast } from '@/types/ui';

type ToastPageProps = {
    auth?: { is_admin?: boolean };
    flash?: { toast?: FlashToast | null };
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
 * Shared flash.toast page prop (landlord only, derived in
 * HandleInertiaRequests from session success > warning > error).
 * Must be rendered inside the Inertia page context (AppLayout);
 * gated to landlord admins so tenant pages do not double-toast
 * alongside their own flash handling.
 */
export function SharedFlashToastListener(): null {
    const { auth, flash } = usePage<ToastPageProps>().props;
    const sharedToast = flash?.toast;
    const isAdmin = auth?.is_admin ?? false;
    const lastSharedToastRef = useRef<string | null>(null);

    useEffect(() => {
        if (!sharedToast) {
            lastSharedToastRef.current = null;
            return;
        }

        if (!isAdmin) {
            return;
        }

        const key = `${sharedToast.type}:${sharedToast.message}`;

        if (lastSharedToastRef.current === key) {
            return;
        }

        lastSharedToastRef.current = key;
        toast[sharedToast.type](sharedToast.message);
    }, [isAdmin, sharedToast]);

    return null;
}
