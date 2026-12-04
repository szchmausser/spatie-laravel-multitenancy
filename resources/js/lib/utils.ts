import type { InertiaLinkProps } from '@inertiajs/react';
import { clsx } from 'clsx';
import type { ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function toUrl(url: NonNullable<InertiaLinkProps['href']>): string {
    return typeof url === 'string' ? url : url.url;
}

export function formatPrice(cents: number): string {
    return `Bs. ${(cents / 100).toFixed(2)}`;
}

export function formatDate(date: string): string {
    const d = new Date(date);

    return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'America/Caracas',
    });
}

export function formatDateTime(date: string): string {
    const d = new Date(date);

    return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'America/Caracas',
    });
}

function pad(num: number): string {
    return num.toString().padStart(2, '0');
}

export function formatDateShort(date: string): string {
    const d = new Date(date);

    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function timeAgo(dateStr: string): string {
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);

    if (diffMin < 1) {
        return 'hace un momento';
    }

    if (diffMin < 60) {
        return `hace ${diffMin} min`;
    }

    const diffHours = Math.floor(diffMin / 60);

    if (diffHours < 24) {
        return `hace ${diffHours}h`;
    }

    const diffDays = Math.floor(diffHours / 24);

    if (diffDays < 7) {
        return `hace ${diffDays}d`;
    }

    return formatDateShort(dateStr);
}
