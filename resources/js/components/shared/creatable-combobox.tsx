import { Check, ChevronDown, Plus, X } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, KeyboardEvent } from 'react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { csrfToken } from '@/lib/csrf';
import { FOCUS_RING_CLASS } from '@/lib/focus-styles';
import { cn } from '@/lib/utils';

export type CreatableComboboxOption = {
    id: number;
    name: string;
    slug: string;
};

type CreatableComboboxProps = {
    /** Hidden input name used when the surrounding form submits. */
    name: string;
    options: CreatableComboboxOption[];
    /** Selected id (single) or selected ids (multiple). */
    value: number | number[] | null;
    onChange: (value: number | number[] | null) => void;
    /** POST endpoint accepting `{ name }` and returning the created option. */
    createUrl: string;
    multiple?: boolean;
    clearable?: boolean;
    placeholder?: string;
    searchPlaceholder?: string;
    /** Noun used in the create option label, e.g. "categoría". */
    createNoun?: string;
    testId?: string;
    id?: string;
    disabled?: boolean;
    className?: string;
    'aria-invalid'?: boolean;
    'aria-describedby'?: string;
};

function normalizeText(value: string): string {
    return value
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
}

function slugifyText(value: string): string {
    return normalizeText(value)
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function extractErrorMessage(payload: unknown): string {
    if (typeof payload === 'object' && payload !== null) {
        const data = payload as {
            errors?: Record<string, string[] | string>;
            message?: string;
        };
        const nameError = data.errors?.name;

        if (
            Array.isArray(nameError) &&
            nameError.length > 0 &&
            typeof nameError[0] === 'string'
        ) {
            return nameError[0];
        }

        if (typeof nameError === 'string') {
            return nameError;
        }

        if (typeof data.message === 'string' && data.message !== '') {
            return data.message;
        }
    }

    return 'No se pudo crear el valor.';
}

/**
 * Reusable creatable select.
 *
 * Shared by the resource form taxonomies (kind, category and tags):
 * it filters existing values while typing and offers a create action
 * that posts to the taxonomy JSON quick-create endpoint, selecting the
 * created value immediately.
 */
export function CreatableCombobox({
    name,
    options,
    value,
    onChange,
    createUrl,
    multiple = false,
    clearable = false,
    placeholder,
    searchPlaceholder,
    createNoun = 'valor',
    testId,
    id,
    disabled = false,
    className,
    'aria-invalid': ariaInvalid,
    'aria-describedby': ariaDescribedBy,
}: CreatableComboboxProps) {
    const listboxId = useId();
    const inputId = id ?? `${listboxId}-input`;
    const fieldTestId = testId ?? name;

    const [createdOptions, setCreatedOptions] = useState<
        CreatableComboboxOption[]
    >([]);
    const allOptions = useMemo(() => {
        const seen = new Set(options.map((option) => option.id));

        return [
            ...options,
            ...createdOptions.filter((option) => !seen.has(option.id)),
        ];
    }, [options, createdOptions]);

    const selectedIds = useMemo<number[]>(() => {
        if (multiple) {
            return Array.isArray(value) ? value : [];
        }

        return typeof value === 'number' ? [value] : [];
    }, [multiple, value]);

    const selectedOptions = selectedIds
        .map((selectedId) =>
            allOptions.find((option) => option.id === selectedId),
        )
        .filter(
            (option): option is CreatableComboboxOption => option !== undefined,
        );
    const selectedSingle = multiple ? undefined : selectedOptions[0];

    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [highlightedIndex, setHighlightedIndex] = useState(0);
    const [isCreating, setIsCreating] = useState(false);
    const [createError, setCreateError] = useState<string | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const handleMouseDown = (event: MouseEvent) => {
            if (!containerRef.current?.contains(event.target as Node)) {
                setIsOpen(false);
                setQuery('');
                setCreateError(null);
            }
        };

        document.addEventListener('mousedown', handleMouseDown);

        return () => document.removeEventListener('mousedown', handleMouseDown);
    }, [isOpen]);

    const normalizedQuery = normalizeText(query);
    const trimmedQuery = query.trim();
    const querySlug = slugifyText(trimmedQuery);

    const filteredOptions = useMemo(() => {
        if (normalizedQuery === '') {
            return allOptions;
        }

        return allOptions.filter(
            (option) =>
                normalizeText(option.name).includes(normalizedQuery) ||
                normalizeText(option.slug).includes(normalizedQuery),
        );
    }, [allOptions, normalizedQuery]);

    const canCreate =
        trimmedQuery !== '' &&
        querySlug !== '' &&
        !allOptions.some(
            (option) =>
                normalizeText(option.name) === normalizedQuery ||
                normalizeText(option.slug) === querySlug,
        );

    const totalActions = filteredOptions.length + (canCreate ? 1 : 0);
    const displayValue = isOpen ? query : (selectedSingle?.name ?? '');
    const inputPlaceholder = isOpen
        ? (searchPlaceholder ?? placeholder ?? 'Buscar...')
        : (placeholder ?? 'Selecciona una opción');

    const openList = () => {
        if (disabled || isOpen) {
            return;
        }

        setIsOpen(true);
        setQuery('');
        setHighlightedIndex(0);
        setCreateError(null);
    };

    const closeList = () => {
        setIsOpen(false);
        setQuery('');
        setCreateError(null);
    };

    const handleQueryChange = (event: ChangeEvent<HTMLInputElement>) => {
        setQuery(event.target.value);
        setHighlightedIndex(0);
        setCreateError(null);

        if (!isOpen) {
            setIsOpen(true);
        }
    };

    const selectOption = (option: CreatableComboboxOption) => {
        if (multiple) {
            const next = selectedIds.includes(option.id)
                ? selectedIds.filter((selectedId) => selectedId !== option.id)
                : [...selectedIds, option.id];

            onChange(next);
            setQuery('');
            setHighlightedIndex(0);
            setCreateError(null);
            inputRef.current?.focus();

            return;
        }

        onChange(option.id);
        closeList();
    };

    const removeOption = (optionId: number) => {
        if (multiple) {
            onChange(
                selectedIds.filter((selectedId) => selectedId !== optionId),
            );

            return;
        }

        onChange(null);
    };

    const clearSelection = () => {
        if (multiple) {
            onChange([]);

            return;
        }

        onChange(null);
        setQuery('');
        setCreateError(null);
    };

    const createOption = async (rawName: string) => {
        const trimmedName = rawName.trim();

        if (trimmedName === '' || isCreating) {
            return;
        }

        setIsCreating(true);
        setCreateError(null);

        try {
            const response = await fetch(createUrl, {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-CSRF-TOKEN': csrfToken(),
                },
                body: JSON.stringify({ name: trimmedName }),
            });
            const payload: unknown = await response.json().catch(() => null);

            if (!response.ok) {
                setCreateError(extractErrorMessage(payload));

                return;
            }

            const created = payload as CreatableComboboxOption;

            setCreatedOptions((previous) =>
                previous.some((option) => option.id === created.id)
                    ? previous
                    : [...previous, created],
            );
            setQuery('');
            setHighlightedIndex(0);

            if (multiple) {
                if (!selectedIds.includes(created.id)) {
                    onChange([...selectedIds, created.id]);
                }

                inputRef.current?.focus();

                return;
            }

            onChange(created.id);
            setIsOpen(false);
        } catch {
            setCreateError(
                'No se pudo crear el valor. Revisa tu conexión e inténtalo de nuevo.',
            );
        } finally {
            setIsCreating(false);
        }
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (disabled) {
            return;
        }

        if (event.key === 'ArrowDown') {
            event.preventDefault();

            if (!isOpen) {
                openList();

                return;
            }

            if (totalActions > 0) {
                setHighlightedIndex(
                    (previous) => (previous + 1) % totalActions,
                );
            }

            return;
        }

        if (event.key === 'ArrowUp') {
            event.preventDefault();

            if (totalActions > 0) {
                setHighlightedIndex(
                    (previous) => (previous - 1 + totalActions) % totalActions,
                );
            }

            return;
        }

        if (event.key === 'Enter') {
            if (!isOpen) {
                return;
            }

            event.preventDefault();

            if (highlightedIndex < filteredOptions.length) {
                const option = filteredOptions[highlightedIndex];

                if (option) {
                    selectOption(option);
                }

                return;
            }

            if (canCreate) {
                void createOption(trimmedQuery);
            }

            return;
        }

        if (event.key === 'Escape') {
            if (isOpen) {
                event.preventDefault();
                closeList();
            }

            return;
        }

        if (
            event.key === 'Backspace' &&
            multiple &&
            query === '' &&
            selectedIds.length > 0
        ) {
            const lastId = selectedIds[selectedIds.length - 1];

            if (lastId !== undefined) {
                onChange(
                    selectedIds.filter((selectedId) => selectedId !== lastId),
                );
            }
        }
    };

    const hiddenInputs = multiple ? (
        selectedIds.map((selectedId) => (
            <input
                key={selectedId}
                type="hidden"
                name={name}
                value={selectedId}
            />
        ))
    ) : (
        <input
            type="hidden"
            name={name}
            value={typeof value === 'number' ? value : ''}
        />
    );

    const dropdown = isOpen && (
        <div className="absolute z-50 mt-1 w-full overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md">
            {createError && (
                <p
                    role="alert"
                    data-testid={`${fieldTestId}-create-error`}
                    className="border-b px-2.5 py-2 text-xs text-destructive"
                >
                    {createError}
                </p>
            )}
            <ul
                id={listboxId}
                role="listbox"
                aria-multiselectable={multiple || undefined}
                className="max-h-60 overflow-y-auto p-1"
            >
                {filteredOptions.map((option, index) => {
                    const isSelected = selectedIds.includes(option.id);
                    const isHighlighted = index === highlightedIndex;

                    return (
                        <li key={option.id} role="presentation">
                            <button
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                data-testid={`${fieldTestId}-option-${option.slug}`}
                                className={cn(
                                    'flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-left text-sm outline-none hover:bg-accent hover:text-accent-foreground',
                                    isHighlighted &&
                                        'bg-accent text-accent-foreground',
                                )}
                                onMouseDown={(event) => event.preventDefault()}
                                onMouseEnter={() => setHighlightedIndex(index)}
                                onClick={() => selectOption(option)}
                            >
                                <span>{option.name}</span>
                                {isSelected && (
                                    <Check
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                )}
                            </button>
                        </li>
                    );
                })}
                {canCreate && (
                    <li role="presentation">
                        <button
                            type="button"
                            data-testid={`${fieldTestId}-create-option`}
                            disabled={isCreating}
                            className={cn(
                                'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm outline-none hover:bg-accent hover:text-accent-foreground',
                                highlightedIndex === filteredOptions.length &&
                                    'bg-accent text-accent-foreground',
                                isCreating && 'opacity-60',
                            )}
                            onMouseDown={(event) => event.preventDefault()}
                            onMouseEnter={() =>
                                setHighlightedIndex(filteredOptions.length)
                            }
                            onClick={() => void createOption(trimmedQuery)}
                        >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            <span>
                                {isCreating
                                    ? 'Creando...'
                                    : `Crear ${createNoun} "${trimmedQuery}"`}
                            </span>
                        </button>
                    </li>
                )}
                {filteredOptions.length === 0 && !canCreate && (
                    <li className="px-2 py-1.5 text-sm text-muted-foreground">
                        Sin resultados.
                    </li>
                )}
            </ul>
        </div>
    );

    if (multiple) {
        return (
            <div ref={containerRef} className={cn('relative', className)}>
                {hiddenInputs}
                <div
                    className={cn(
                        'flex min-h-9 w-full flex-wrap items-center gap-1.5 rounded-md border border-input bg-transparent px-2 py-1.5 text-sm shadow-xs transition-[color,box-shadow]',
                        FOCUS_RING_CLASS,
                        'focus-within:ring-2',
                        disabled && 'pointer-events-none opacity-50',
                        ariaInvalid && 'border-destructive',
                    )}
                >
                    {selectedOptions.map((option) => (
                        <Badge
                            key={option.id}
                            variant="secondary"
                            className="gap-1 pr-1"
                            data-testid={`${fieldTestId}-selected-${option.slug}`}
                        >
                            {option.name}
                            <button
                                type="button"
                                onClick={() => removeOption(option.id)}
                                aria-label={`Quitar ${option.name}`}
                                data-testid={`${fieldTestId}-remove-${option.slug}`}
                                className="rounded-full p-0.5 hover:bg-background/40"
                            >
                                <X className="h-3 w-3" aria-hidden="true" />
                            </button>
                        </Badge>
                    ))}
                    <input
                        ref={inputRef}
                        id={inputId}
                        type="text"
                        role="combobox"
                        aria-expanded={isOpen}
                        aria-controls={listboxId}
                        aria-autocomplete="list"
                        aria-invalid={ariaInvalid}
                        aria-describedby={ariaDescribedBy}
                        data-testid={fieldTestId}
                        className="min-w-[8rem] flex-1 bg-transparent px-1 py-0.5 text-sm outline-none placeholder:text-muted-foreground"
                        value={query}
                        placeholder={
                            selectedIds.length === 0
                                ? (placeholder ?? 'Buscar o crear...')
                                : (searchPlaceholder ?? 'Agregar...')
                        }
                        disabled={disabled}
                        autoComplete="off"
                        onFocus={openList}
                        onClick={openList}
                        onChange={handleQueryChange}
                        onKeyDown={handleKeyDown}
                    />
                </div>
                {dropdown}
            </div>
        );
    }

    return (
        <div ref={containerRef} className={cn('relative', className)}>
            {hiddenInputs}
            <Input
                ref={inputRef}
                id={inputId}
                type="text"
                role="combobox"
                aria-expanded={isOpen}
                aria-controls={listboxId}
                aria-autocomplete="list"
                aria-invalid={ariaInvalid}
                aria-describedby={ariaDescribedBy}
                data-testid={fieldTestId}
                className="pr-14"
                value={displayValue}
                placeholder={inputPlaceholder}
                disabled={disabled}
                autoComplete="off"
                onFocus={openList}
                onClick={openList}
                onChange={handleQueryChange}
                onKeyDown={handleKeyDown}
            />
            <div className="absolute inset-y-0 right-1 flex items-center gap-0.5">
                {clearable && selectedSingle && !disabled && (
                    <button
                        type="button"
                        aria-label="Limpiar selección"
                        data-testid={`${fieldTestId}-clear`}
                        className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                        onClick={clearSelection}
                    >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                )}
                <button
                    type="button"
                    tabIndex={-1}
                    aria-label={isOpen ? 'Cerrar opciones' : 'Abrir opciones'}
                    data-testid={`${fieldTestId}-toggle`}
                    className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    disabled={disabled}
                    onClick={() => {
                        if (isOpen) {
                            closeList();
                        } else {
                            openList();
                            inputRef.current?.focus();
                        }
                    }}
                >
                    <ChevronDown
                        className={cn(
                            'h-4 w-4 transition-transform',
                            isOpen && 'rotate-180',
                        )}
                        aria-hidden="true"
                    />
                </button>
            </div>
            {dropdown}
        </div>
    );
}
