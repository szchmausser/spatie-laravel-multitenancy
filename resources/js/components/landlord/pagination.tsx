import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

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
            <span className="text-sm text-muted-foreground">
                Página {currentPage} de {lastPage}
                {total !== undefined && ` (${total} registros)`}
            </span>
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
                    <ChevronLeft className="h-4 w-4" />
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
                    <ChevronRight className="h-4 w-4" />
                </Button>
            </div>
        </div>
    );
}
