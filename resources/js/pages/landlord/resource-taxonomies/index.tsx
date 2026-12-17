import { Head, Link, router } from '@inertiajs/react';
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { IconActionButton } from '@/components/shared/row-actions';
import {
    Table,
    TableCard,
    TableCell,
    TableHeaderCell,
    TableHeaderRow,
    TableRow,
} from '@/components/shared/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { destroy, index, store, update } from '@/routes/landlord/taxonomies';
import type { BreadcrumbItem } from '@/types';
import type { ResourceTaxonomies, TaxonomyItem } from '@/types/models';

type TaxonomyKey = keyof ResourceTaxonomies;

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Taxonomías', href: '/admin/resource-taxonomies' },
];

const TAXONOMY_TABS: Array<{
    key: TaxonomyKey;
    label: string;
    singular: string;
    description: string;
    emptyTitle: string;
    namePlaceholder: string;
}> = [
    {
        key: 'kinds',
        label: 'Tipos',
        singular: 'tipo',
        description:
            'Clasifican el formato del recurso en el catálogo y la tienda. El tipo "Otro" es el predeterminado y no se puede eliminar.',
        emptyTitle: 'Todavía no hay tipos de recurso.',
        namePlaceholder: 'Nombre del tipo',
    },
    {
        key: 'categories',
        label: 'Categorías',
        singular: 'categoría',
        description:
            'Agrupan recursos por temática (por ejemplo, Finanzas o Marketing).',
        emptyTitle: 'Todavía no hay categorías.',
        namePlaceholder: 'Nombre de la categoría',
    },
    {
        key: 'tags',
        label: 'Etiquetas',
        singular: 'etiqueta',
        description:
            'Palabras clave para filtrar y buscar recursos (por ejemplo, excel o crm).',
        emptyTitle: 'Todavía no hay etiquetas.',
        namePlaceholder: 'Nombre de la etiqueta',
    },
];

type TaxonomyTabConfig = (typeof TAXONOMY_TABS)[number];

function resolveActiveTab(activeTab: string): TaxonomyKey {
    return TAXONOMY_TABS.some((tab) => tab.key === activeTab)
        ? (activeTab as TaxonomyKey)
        : 'kinds';
}

export default function ResourceTaxonomiesIndex({
    taxonomies,
    activeTab,
}: {
    taxonomies: ResourceTaxonomies;
    activeTab: string;
}) {
    const currentTab = resolveActiveTab(activeTab);
    const currentConfig =
        TAXONOMY_TABS.find((tab) => tab.key === currentTab) ?? TAXONOMY_TABS[0];
    const items = taxonomies[currentTab] ?? [];

    return (
        <>
            <Head title="Taxonomías" />

            <PageShell>
                <PageHeader
                    title="Taxonomías del catálogo"
                    description="Administra los tipos, categorías y etiquetas disponibles al publicar recursos. Estos valores alimentan los selects del formulario de recursos y los filtros del catálogo."
                />

                <nav
                    aria-label="Secciones de taxonomías"
                    className="flex flex-wrap gap-2 border-b pb-2"
                >
                    {TAXONOMY_TABS.map((tab) => {
                        const isActive = tab.key === currentTab;

                        return (
                            <Link
                                key={tab.key}
                                href={index({ query: { tab: tab.key } }).url}
                                preserveScroll
                                data-testid={`taxonomy-tab-${tab.key}`}
                                aria-current={isActive ? 'page' : undefined}
                                className={cn(
                                    'inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                                    isActive
                                        ? 'bg-primary text-primary-foreground'
                                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                                )}
                            >
                                {tab.label}
                                <Badge
                                    variant={isActive ? 'secondary' : 'outline'}
                                    size="count"
                                >
                                    {taxonomies[tab.key]?.length ?? 0}
                                </Badge>
                            </Link>
                        );
                    })}
                </nav>

                <div
                    className="space-y-4"
                    data-testid={`taxonomy-panel-${currentTab}`}
                >
                    <p className="text-sm text-muted-foreground">
                        {currentConfig?.description}
                    </p>

                    <CreateTaxonomyForm
                        key={currentTab}
                        taxonomy={currentTab}
                        config={currentConfig}
                    />

                    {items.length === 0 ? (
                        <EmptyState
                            variant="card"
                            icon={Tags}
                            title={currentConfig.emptyTitle}
                        />
                    ) : (
                        <TableCard
                            title={currentConfig.label}
                            description={`${items.length} valor(es) registrado(s).`}
                        >
                            <Table>
                                <thead>
                                    <TableHeaderRow>
                                        <TableHeaderCell>
                                            Nombre
                                        </TableHeaderCell>
                                        <TableHeaderCell>Slug</TableHeaderCell>
                                        <TableHeaderCell align="right">
                                            Recursos
                                        </TableHeaderCell>
                                        <TableHeaderCell align="right">
                                            Acciones
                                        </TableHeaderCell>
                                    </TableHeaderRow>
                                </thead>
                                <tbody>
                                    {items.map((item) => (
                                        <TableRow
                                            key={item.id}
                                            testId={`taxonomy-row-${item.slug}`}
                                        >
                                            <TableCell className="font-medium">
                                                <span className="flex items-center gap-2">
                                                    <span
                                                        data-testid={`taxonomy-name-${item.slug}`}
                                                    >
                                                        {item.name}
                                                    </span>
                                                    {item.is_default && (
                                                        <Badge variant="secondary">
                                                            Predeterminado
                                                        </Badge>
                                                    )}
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                <span className="font-mono text-xs text-muted-foreground">
                                                    {item.slug}
                                                </span>
                                            </TableCell>
                                            <TableCell align="right">
                                                <span
                                                    data-testid={`taxonomy-count-${item.slug}`}
                                                >
                                                    {item.resources_count}
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center justify-end gap-1">
                                                    <RenameTaxonomyDialog
                                                        taxonomy={currentTab}
                                                        config={currentConfig}
                                                        item={item}
                                                    />
                                                    <DeleteTaxonomyDialog
                                                        taxonomy={currentTab}
                                                        item={item}
                                                    />
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </tbody>
                            </Table>
                        </TableCard>
                    )}
                </div>
            </PageShell>
        </>
    );
}

function CreateTaxonomyForm({
    taxonomy,
    config,
}: {
    taxonomy: TaxonomyKey;
    config: TaxonomyTabConfig;
}) {
    const [name, setName] = useState('');
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();

        if (processing) {
            return;
        }

        setProcessing(true);
        setError(null);

        router.post(
            store(taxonomy).url,
            { name },
            {
                preserveScroll: true,
                onSuccess: () => setName(''),
                onError: (errors) =>
                    setError(
                        errors.name ?? `No se pudo crear ${config.singular}.`,
                    ),
                onFinish: () => setProcessing(false),
            },
        );
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-2 rounded-lg border bg-card p-4 sm:flex-row sm:items-start"
        >
            <div className="flex-1 space-y-1.5">
                <Label htmlFor="taxonomy-create-name" className="sr-only">
                    {config.namePlaceholder}
                </Label>
                <Input
                    id="taxonomy-create-name"
                    data-testid="taxonomy-create-input"
                    value={name}
                    onChange={(event) => {
                        setName(event.target.value);
                        setError(null);
                    }}
                    placeholder={config.namePlaceholder}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={
                        error ? 'taxonomy-create-error' : undefined
                    }
                    disabled={processing}
                />
                {error && (
                    <p
                        id="taxonomy-create-error"
                        role="alert"
                        data-testid="taxonomy-create-error"
                        className="text-sm text-destructive"
                    >
                        {error}
                    </p>
                )}
            </div>
            <Button
                type="submit"
                loading={processing}
                loadingText="Agregando..."
                data-testid="taxonomy-create-submit"
            >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Agregar {config.singular}
            </Button>
        </form>
    );
}

function RenameTaxonomyDialog({
    taxonomy,
    config,
    item,
}: {
    taxonomy: TaxonomyKey;
    config: TaxonomyTabConfig;
    item: TaxonomyItem;
}) {
    const [open, setOpen] = useState(false);
    const [name, setName] = useState(item.name);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleOpenChange = (nextOpen: boolean) => {
        if (processing) {
            return;
        }

        setOpen(nextOpen);

        if (nextOpen) {
            setName(item.name);
            setError(null);
        }
    };

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();

        if (processing) {
            return;
        }

        setProcessing(true);
        setError(null);

        router.put(
            update({ taxonomy, taxonomyItem: item.id }).url,
            { name },
            {
                preserveScroll: true,
                onSuccess: () => setOpen(false),
                onError: (errors) =>
                    setError(
                        errors.name ??
                            `No se pudo actualizar ${config.singular}.`,
                    ),
                onFinish: () => setProcessing(false),
            },
        );
    };

    const inputId = `taxonomy-rename-input-${item.id}`;

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <IconActionButton
                    label={`Renombrar ${item.name}`}
                    icon={Pencil}
                    testId={`taxonomy-edit-${item.slug}`}
                />
            </DialogTrigger>
            <DialogContent closeLabel="Cerrar">
                <form onSubmit={handleSubmit} className="grid gap-4">
                    <DialogHeader>
                        <DialogTitle>Renombrar {config.singular}</DialogTitle>
                        <DialogDescription>
                            Actualiza el nombre visible en los selects del
                            formulario de recursos y en los filtros del
                            catálogo.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-1.5">
                        <Label htmlFor={inputId}>Nombre</Label>
                        <Input
                            id={inputId}
                            data-testid={`taxonomy-rename-input-${item.slug}`}
                            value={name}
                            onChange={(event) => {
                                setName(event.target.value);
                                setError(null);
                            }}
                            aria-invalid={error ? true : undefined}
                            aria-describedby={
                                error
                                    ? `taxonomy-rename-error-${item.slug}`
                                    : undefined
                            }
                            disabled={processing}
                            autoFocus
                        />
                        {error && (
                            <p
                                id={`taxonomy-rename-error-${item.slug}`}
                                role="alert"
                                data-testid={`taxonomy-rename-error-${item.slug}`}
                                className="text-sm text-destructive"
                            >
                                {error}
                            </p>
                        )}
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => handleOpenChange(false)}
                            disabled={processing}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="submit"
                            loading={processing}
                            loadingText="Guardando..."
                            data-testid={`taxonomy-rename-submit-${item.slug}`}
                        >
                            Guardar
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function DeleteTaxonomyDialog({
    taxonomy,
    item,
}: {
    taxonomy: TaxonomyKey;
    item: TaxonomyItem;
}) {
    const [processing, setProcessing] = useState(false);
    const isDefault = item.is_default;

    return (
        <ConfirmDialog
            trigger={
                <IconActionButton
                    label={
                        isDefault
                            ? 'El tipo predeterminado no se puede eliminar'
                            : `Eliminar ${item.name}`
                    }
                    icon={Trash2}
                    tone="destructive"
                    disabled={isDefault}
                    testId={`taxonomy-delete-${item.slug}`}
                />
            }
            title={<>¿Eliminar &quot;{item.name}&quot;?</>}
            description={
                item.resources_count > 0 ? (
                    <>
                        Este valor está en uso por {item.resources_count}{' '}
                        recurso(s). El servidor rechazará la eliminación hasta
                        que dejes de utilizarlo.
                    </>
                ) : (
                    <>
                        Esta acción no se puede deshacer. El valor &quot;
                        {item.name}&quot; se eliminará permanentemente.
                    </>
                )
            }
            confirmLabel="Eliminar"
            confirmingLabel="Eliminando..."
            confirmTestId={`taxonomy-delete-confirm-${item.slug}`}
            processing={processing}
            onConfirm={(close) => {
                setProcessing(true);
                router.delete(
                    destroy({ taxonomy, taxonomyItem: item.id }).url,
                    {
                        preserveScroll: true,
                        onSuccess: () => close(),
                        onFinish: () => setProcessing(false),
                    },
                );
            }}
        />
    );
}

ResourceTaxonomiesIndex.layout = {
    breadcrumbs,
};
