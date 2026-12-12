import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Shared expand/collapse toggle for reconciliation payment rows:
 * 36px target, announces state via aria-expanded and a per-row label.
 */
export function ExpandToggleButton({
    expanded,
    onToggle,
    ariaLabel,
    testId,
}: {
    expanded: boolean;
    onToggle: () => void;
    ariaLabel: string;
    testId?: string;
}) {
    return (
        <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            onClick={onToggle}
            data-testid={testId}
            aria-label={ariaLabel}
            aria-expanded={expanded}
        >
            {expanded ? (
                <ChevronUp className="h-4 w-4" />
            ) : (
                <ChevronDown className="h-4 w-4" />
            )}
        </Button>
    );
}
