/**
 * Shared landlord table header styles (DESIGN.md: flat surfaces,
 * muted header row). Apply to <tr> and left-aligned <th> elements;
 * right-aligned header cells keep px-4 py-3 with their alignment.
 */
export const TABLE_HEADER_ROW_CLASS =
    'border-b bg-muted/50 text-muted-foreground';

export const TABLE_HEADER_CELL_CLASS =
    'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide';

export const TABLE_CLASS =
    'w-full text-sm [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-muted/40';
