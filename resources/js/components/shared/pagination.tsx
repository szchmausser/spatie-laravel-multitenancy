import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FOCUS_RING_CLASS } from '@/lib/focus-styles';
import { cn } from '@/lib/utils';

export type PaginatorLink = {
    url: string | null;
    label: string;
    active: boolean;
};

const PAGE_LINK_CLASS =
    'flex h-9 min-w-9 items-center justify-center rounded-md px-2 text-sm transition-colors';

function PaginationSummary({
    currentPage,
    lastPage,
    total,
}: {
    currentPage: number;
    lastPage: number;
    total?: number;
}) {
    return (
        <span className="text-sm text-muted-foreground">
            Página {currentPage} de {lastPage}
            {total !== undefined && ` (${total} registros)`}
        </span>
    );
}

/**
 * Shared prev/next pagination for landlord history pages.
 * Renders nothing when there is only one page.
 */
export function Pagination({
    currentPage,
    lastPage,
    total,
    onPageChange,
}: {
    currentPage: number;
    lastPage: number;
    total?: number;
    onPageChange: (page: number) => void;
}) {
    if (lastPage <= 1) {
        return null;
    }

    return (
        <div className="mt-4 flex items-center justify-between border-t pt-4">
            <PaginationSummary
                currentPage={currentPage}
                lastPage={lastPage}
                total={total}
            />
            <div className="flex gap-2">
                <Button
                    variant="outline"
                    size="sm"
                    className="min-h-9 min-w-9"
                    disabled={currentPage <= 1}
                    onClick={() => onPageChange(currentPage - 1)}
                    data-testid="prev-page-btn"
                    aria-label="Página anterior"
                >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    className="min-h-9 min-w-9"
                    disabled={currentPage >= lastPage}
                    onClick={() => onPageChange(currentPage + 1)}
                    data-testid="next-page-btn"
                    aria-label="Página siguiente"
                >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
            </div>
        </div>
    );
}

/**
 * Shared pagination for server-rendered Laravel paginators.
 * Uses the paginator's links so active filters stay in the query
 * string, and renders the same footer shell as Pagination.
 */
export function ServerPagination({
    currentPage,
    lastPage,
    total,
    links,
    className,
    onNavigate,
}: {
    currentPage: number;
    lastPage: number;
    total?: number;
    links: PaginatorLink[];
    className?: string;
    onNavigate?: () => void;
}) {
    if (lastPage <= 1) {
        return null;
    }

    return (
        <div
            className={cn(
                'mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-4',
                className,
            )}
        >
            <PaginationSummary
                currentPage={currentPage}
                lastPage={lastPage}
                total={total}
            />
            <nav
                aria-label="Paginación"
                className="flex flex-wrap items-center gap-2"
            >
                {links.map((link, index) => {
                    const isPrevious = link.label.includes('Previous');
                    const isNext = link.label.includes('Next');

                    if (isPrevious || isNext) {
                        const label = isPrevious
                            ? 'Página anterior'
                            : 'Página siguiente';
                        const icon = isPrevious ? (
                            <ChevronLeft
                                className="h-4 w-4"
                                aria-hidden="true"
                            />
                        ) : (
                            <ChevronRight
                                className="h-4 w-4"
                                aria-hidden="true"
                            />
                        );

                        if (!link.url) {
                            return (
                                <span
                                    key={`${link.label}-${index}`}
                                    aria-disabled="true"
                                    className={cn(
                                        PAGE_LINK_CLASS,
                                        'text-muted-foreground/40',
                                    )}
                                >
                                    <span className="sr-only">{label}</span>
                                    {icon}
                                </span>
                            );
                        }

                        return (
                            <Link
                                key={`${link.label}-${link.url}`}
                                href={link.url}
                                preserveScroll
                                preserveState
                                onClick={onNavigate}
                                aria-label={label}
                                className={cn(
                                    PAGE_LINK_CLASS,
                                    FOCUS_RING_CLASS,
                                    'text-muted-foreground hover:bg-muted',
                                )}
                            >
                                {icon}
                            </Link>
                        );
                    }

                    if (!link.url) {
                        return (
                            <span
                                key={`${link.label}-${index}`}
                                className={cn(
                                    PAGE_LINK_CLASS,
                                    'text-muted-foreground/40',
                                )}
                            >
                                {link.label}
                            </span>
                        );
                    }

                    return (
                        <Link
                            key={`${link.label}-${link.url}`}
                            href={link.url}
                            preserveScroll
                            preserveState
                            onClick={onNavigate}
                            aria-current={link.active ? 'page' : undefined}
                            className={cn(
                                PAGE_LINK_CLASS,
                                FOCUS_RING_CLASS,
                                link.active
                                    ? 'bg-primary text-primary-foreground'
                                    : 'text-muted-foreground hover:bg-muted',
                            )}
                        >
                            {link.label}
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}
