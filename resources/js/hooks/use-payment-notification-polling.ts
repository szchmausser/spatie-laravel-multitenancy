import { useEffect, useState } from 'react';

/**
 * Polls the lightweight count endpoint at the configured interval and
 * returns the current count of new payment notifications (created since
 * the admin last visited the payment notifications page).
 *
 * The interval is configurable via the `admin.polling_interval_seconds`
 * system config, passed as a shared prop from the server.
 *
 * Fetches immediately on mount and whenever Inertia shared props change
 * (e.g. after a page visit), so the badge is never stale. The polling
 * cadence restarts after each prop change to avoid stale data windows.
 *
 * Only one interval runs at a time — the caller is responsible for
 * mounting/unmounting (React handles this via useEffect cleanup).
 */
export function usePaymentNotificationPolling(
    initialCount: number,
    intervalSeconds: number = 30,
) {
    const [count, setCount] = useState(initialCount);
    const intervalMs = intervalSeconds > 0 ? intervalSeconds * 1000 : 0;

    // Fetch + poll. Dependencies include the initial prop value so that
    // whenever Inertia hands us fresh shared props (e.g. after a page
    // visit) we re-fetch immediately and restart the cadence.
    // Polling disabled: still adopt fresh shared-prop counts on navigation.
    useEffect(() => {
        if (!intervalMs) {
            setCount(initialCount);
        }
    }, [initialCount, intervalMs]);

    useEffect(() => {
        if (!intervalMs) {
            return;
        }

        const fetchCount = async () => {
            try {
                const res = await fetch('/admin/payment-notifications/count');
                const data = await res.json();
                setCount(data.count);
            } catch {
                // Silently ignore — stale count is better than a broken page
            }
        };

        fetchCount();
        const interval = setInterval(fetchCount, intervalMs);

        return () => clearInterval(interval);
    }, [initialCount, intervalMs]);

    return count;
}
