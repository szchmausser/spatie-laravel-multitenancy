/**
 * Read the Laravel CSRF token exposed by the root Blade template.
 *
 * Inertia submissions include the token automatically, but raw
 * `fetch()` calls (used by the combobox quick-create actions) need
 * the explicit meta token in the `X-CSRF-TOKEN` header.
 */
export function csrfToken(): string {
    if (typeof document === 'undefined') {
        return '';
    }

    return (
        document
            .querySelector<HTMLMetaElement>('meta[name="csrf-token"]')
            ?.getAttribute('content') ?? ''
    );
}
