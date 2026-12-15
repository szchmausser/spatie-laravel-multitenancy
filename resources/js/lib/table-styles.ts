/**
 * Shared table styles (DESIGN.md: flat surfaces, muted header row,
 * uppercase micro-labels, hairline row separators).
 */
export const TABLE_WRAPPER_CLASS = 'overflow-x-auto';

export const TABLE_HEADER_ROW_CLASS = 'border-b bg-muted text-muted-foreground';

export const TABLE_HEADER_CELL_CLASS =
    'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide';

export const TABLE_HEADER_RIGHT_CELL_CLASS =
    'px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide';

export const TABLE_CELL_CLASS = 'px-4 py-3';

export const TABLE_ROW_CLASS =
    'border-b transition-colors last:border-0 hover:bg-muted/40';

export const TABLE_CLASS =
    'w-full text-sm [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-muted/40';
