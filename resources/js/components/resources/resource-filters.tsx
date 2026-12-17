import { router } from '@inertiajs/react';
import { FilterX, Search, X } from 'lucide-react';
import type { FormEvent } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import type { ResourceFilterOptions, ResourceFilters } from '@/types';

export const EMPTY_RESOURCE_FILTERS: ResourceFilters = {
    kind: null,
    category: null,
    tag: null,
    search: null,
};

export const EMPTY_RESOURCE_FILTER_OPTIONS: ResourceFilterOptions = {
    kinds: [],
    categories: [],
    tags: [],
};

export function hasActiveResourceFilters(filters: ResourceFilters): boolean {
    return Boolean(
        filters.kind || filters.category || filters.tag || filters.search,
    );
}

type ResourceFiltersBarProps = {
    baseUrl: string;
    filters: ResourceFilters;
    filterOptions: ResourceFilterOptions;
    testIdPrefix?: string;
};

function buildQuery(values: Partial<ResourceFilters>): Record<string, string> {
    const query: Record<string, string> = {};

    (Object.keys(values) as Array<keyof ResourceFilters>).forEach((key) => {
        const value = values[key];

        if (typeof value === 'string' && value.trim() !== '') {
            query[key] = value.trim();
        }
    });

    return query;
}

export function ResourceFiltersBar({
    baseUrl,
    filters,
    filterOptions,
    testIdPrefix = 'resource',
}: ResourceFiltersBarProps) {
    const navigate = (next: Partial<ResourceFilters>) => {
        router.get(baseUrl, buildQuery({ ...filters, ...next }), {
            preserveScroll: true,
            preserveState: true,
            replace: true,
        });
    };

    const applySearch = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const formData = new FormData(event.currentTarget);
        const rawSearch = formData.get('search');
        const search = typeof rawSearch === 'string' ? rawSearch.trim() : '';

        navigate({
            search: search !== '' ? search : null,
        });
    };

    const toggleTag = (tag: string) => {
        navigate({ tag: filters.tag === tag ? null : tag });
    };

    const activeFilters = [
        {
            key: 'kind' as const,
            label:
                filterOptions.kinds.find((kind) => kind.value === filters.kind)
                    ?.label ??
                filters.kind ??
                '',
            value: filters.kind,
        },
        {
            key: 'category' as const,
            label: filters.category ?? '',
            value: filters.category,
        },
        {
            key: 'tag' as const,
            label: filters.tag ? `#${filters.tag}` : '',
            value: filters.tag,
        },
        {
            key: 'search' as const,
            label: filters.search ? `"${filters.search}"` : '',
            value: filters.search,
        },
    ].filter((item) => item.value !== null && item.value !== '');

    const hasActiveFilters = activeFilters.length > 0;

    return (
        <div
            className="space-y-3 rounded-lg border bg-card p-4"
            data-testid={`${testIdPrefix}-filters`}
        >
            <form
                onSubmit={applySearch}
                className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_180px_auto]"
            >
                <div className="relative">
                    <Search
                        className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                    />
                    <Input
                        key={filters.search ?? 'empty-search'}
                        name="search"
                        data-testid={`${testIdPrefix}-filter-search`}
                        aria-label="Buscar recursos"
                        placeholder="Buscar por nombre, descripción..."
                        defaultValue={filters.search ?? ''}
                        className="pl-8"
                    />
                </div>

                <NativeSelect
                    data-testid={`${testIdPrefix}-filter-kind`}
                    aria-label="Filtrar por tipo"
                    value={filters.kind ?? ''}
                    onChange={(event) =>
                        navigate({ kind: event.target.value || null })
                    }
                >
                    <option value="">Todos los tipos</option>
                    {filterOptions.kinds.map((kind) => (
                        <option key={kind.value} value={kind.value}>
                            {kind.label} ({kind.count})
                        </option>
                    ))}
                </NativeSelect>

                <NativeSelect
                    data-testid={`${testIdPrefix}-filter-category`}
                    aria-label="Filtrar por categoría"
                    value={filters.category ?? ''}
                    onChange={(event) =>
                        navigate({ category: event.target.value || null })
                    }
                >
                    <option value="">Todas las categorías</option>
                    {filterOptions.categories.map((category) => (
                        <option key={category} value={category}>
                            {category}
                        </option>
                    ))}
                </NativeSelect>

                <Button
                    type="submit"
                    variant="secondary"
                    data-testid={`${testIdPrefix}-filter-apply`}
                >
                    <Search className="h-4 w-4" aria-hidden="true" />
                    Buscar
                </Button>
            </form>

            {filterOptions.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                        Etiquetas:
                    </span>
                    {filterOptions.tags.map((tag) => {
                        const isActive = filters.tag === tag;

                        return (
                            <button
                                key={tag}
                                type="button"
                                onClick={() => toggleTag(tag)}
                                data-testid={`${testIdPrefix}-filter-tag-${tag}`}
                                aria-pressed={isActive}
                                className={`rounded-full border px-2.5 py-0.5 text-xs transition-colors ${
                                    isActive
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-border bg-background hover:bg-muted'
                                }`}
                            >
                                #{tag}
                            </button>
                        );
                    })}
                </div>
            )}

            {hasActiveFilters && (
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                        Filtros activos:
                    </span>
                    {activeFilters.map((item) => (
                        <Badge
                            key={item.key}
                            variant="secondary"
                            className="gap-1 pr-1"
                            data-testid={`${testIdPrefix}-active-filter-${item.key}`}
                        >
                            {item.label}
                            <button
                                type="button"
                                onClick={() =>
                                    navigate({
                                        [item.key]: null,
                                    } as Partial<ResourceFilters>)
                                }
                                aria-label={`Quitar filtro ${item.key}`}
                                data-testid={`${testIdPrefix}-active-filter-remove-${item.key}`}
                                className="rounded-full p-0.5 hover:bg-background/40"
                            >
                                <X className="h-3 w-3" aria-hidden="true" />
                            </button>
                        </Badge>
                    ))}
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                            router.get(
                                baseUrl,
                                {},
                                {
                                    preserveScroll: true,
                                    preserveState: true,
                                    replace: true,
                                },
                            )
                        }
                        data-testid={`${testIdPrefix}-filter-clear`}
                    >
                        <FilterX className="h-4 w-4" aria-hidden="true" />
                        Limpiar filtros
                    </Button>
                </div>
            )}
        </div>
    );
}
