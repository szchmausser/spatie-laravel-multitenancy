import { router } from '@inertiajs/react';
import { FileText, Plus, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { CreatableCombobox } from '@/components/shared/creatable-combobox';
import { Field } from '@/components/shared/field';
import { SubmitButton } from '@/components/shared/form';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { store as createTaxonomy } from '@/routes/landlord/taxonomies';
import type { Plan, TaxonomyOptions } from '@/types';

const EMPTY_TAXONOMY_OPTIONS: TaxonomyOptions = {
    kinds: [],
    categories: [],
    tags: [],
};

type ResourceFormProps = {
    mode: 'create' | 'edit';
    processing: boolean;
    errors: Record<string, string>;
    onCancel: React.ReactNode;
    defaults?: {
        name?: string;
        slug?: string;
        description?: string;
        is_premium?: boolean;
        price_cents?: number;
        access_days?: number | null;
        is_active?: boolean;
        kind_id?: number | null;
        category_id?: number | null;
        tag_ids?: number[] | null;
    };
    /** Edit-only: current file info to display */
    currentFile?: {
        path: string;
        mime_type: string | null;
        formatted_file_size: string | null;
    };
    /** Available plans for multi-select assignment. */
    plans?: Plan[];
    /** Plan IDs currently assigned to this resource (for edit mode). */
    selectedPlanIds?: number[];
    /** Normalized taxonomy options for the creatable comboboxes. */
    taxonomyOptions?: TaxonomyOptions;
    /** Edit-only: current cover URL to preview and optionally delete. */
    currentCoverUrl?: string | null;
    /** Edit-only: endpoint that removes the current cover. */
    coverDestroyUrl?: string;
};

export function ResourceForm({
    mode,
    processing,
    errors,
    onCancel,
    defaults,
    currentFile,
    plans = [],
    selectedPlanIds = [],
    taxonomyOptions = EMPTY_TAXONOMY_OPTIONS,
    currentCoverUrl,
    coverDestroyUrl,
}: ResourceFormProps) {
    const [isPremium, setIsPremium] = useState(defaults?.is_premium ?? false);
    const [priceBs, setPriceBs] = useState(
        defaults?.price_cents ? defaults.price_cents / 100 : 0,
    );
    const [selectedPlanIdsState, setSelectedPlanIdsState] =
        useState<number[]>(selectedPlanIds);
    const [kindId, setKindId] = useState<number | null>(
        defaults?.kind_id ??
            taxonomyOptions.kinds.find((kind) => kind.slug === 'otro')?.id ??
            null,
    );
    const [categoryId, setCategoryId] = useState<number | null>(
        defaults?.category_id ?? null,
    );
    const [tagIds, setTagIds] = useState<number[]>(defaults?.tag_ids ?? []);

    const handleKindChange = (value: number | number[] | null) => {
        setKindId(typeof value === 'number' ? value : null);
    };

    const handleCategoryChange = (value: number | number[] | null) => {
        setCategoryId(typeof value === 'number' ? value : null);
    };

    const handleTagsChange = (value: number | number[] | null) => {
        setTagIds(Array.isArray(value) ? value : []);
    };

    const togglePlan = (id: number, checked: boolean) => {
        setSelectedPlanIdsState((prev) => {
            const next = checked
                ? [...prev, id]
                : prev.filter((pid) => pid !== id);

            // Selecting a plan implies the resource is premium.
            // Auto-enable premium when the first plan is added.
            if (next.length > 0 && !isPremium) {
                setIsPremium(true);
            }

            return next;
        });
    };

    return (
        <PageShell>
            <PageHeader
                title={
                    mode === 'create' ? 'Publicar recurso' : 'Editar recurso'
                }
                actions={
                    <>
                        {onCancel}
                        <SubmitButton
                            processing={processing}
                            processingLabel={
                                mode === 'create'
                                    ? 'Publicando...'
                                    : 'Guardando...'
                            }
                            data-testid="submit-resource-btn"
                        >
                            {mode === 'create' ? (
                                <Plus className="h-4 w-4" aria-hidden="true" />
                            ) : (
                                <Save className="h-4 w-4" aria-hidden="true" />
                            )}
                            {mode === 'create' ? 'Publicar' : 'Guardar cambios'}
                        </SubmitButton>
                    </>
                }
            />

            <input
                type="hidden"
                name="is_premium"
                value={isPremium ? '1' : '0'}
            />
            <input
                type="hidden"
                name="is_active"
                value={(defaults?.is_active ?? true) ? '1' : '0'}
            />
            <input
                type="hidden"
                name="price_cents"
                value={Math.round(priceBs * 100)}
            />
            {selectedPlanIdsState.map((id) => (
                <input key={id} type="hidden" name="plan_ids[]" value={id} />
            ))}

            <div className="space-y-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Datos del recurso</CardTitle>
                        <CardDescription>
                            Cómo se identifica el recurso en el catálogo y en su
                            página de detalle.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Field
                            label="Nombre"
                            id="name"
                            error={errors.name}
                            icon={
                                <FileText
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                            }
                        >
                            <Input
                                name="name"
                                data-testid="input-name"
                                defaultValue={defaults?.name}
                                placeholder={
                                    mode === 'create'
                                        ? 'Welcome Guide'
                                        : undefined
                                }
                            />
                        </Field>
                        <Field
                            label="Slug"
                            id="slug"
                            error={errors.slug}
                            hint={
                                mode === 'create' ? (
                                    <>
                                        Usado en la URL pública:
                                        <span className="font-mono">
                                            /resources/
                                            {defaults?.slug || 'slug'}
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        URL pública:{' '}
                                        <span className="font-mono">
                                            /resources/{defaults?.slug}
                                        </span>
                                    </>
                                )
                            }
                        >
                            <Input
                                name="slug"
                                data-testid="input-slug"
                                defaultValue={defaults?.slug}
                                placeholder={
                                    mode === 'create'
                                        ? 'welcome-guide'
                                        : undefined
                                }
                            />
                        </Field>
                        <Field
                            label="Descripción"
                            id="description"
                            error={errors.description}
                        >
                            <Textarea
                                name="description"
                                data-testid="input-description"
                                defaultValue={defaults?.description}
                                placeholder={
                                    mode === 'create'
                                        ? '¿Qué contiene este recurso?'
                                        : undefined
                                }
                                rows={3}
                            />
                        </Field>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field
                                label="Tipo"
                                id="kind_id"
                                error={errors.kind_id}
                                hint="Escribe para buscar un tipo existente o crear uno nuevo."
                            >
                                <CreatableCombobox
                                    id="kind_id"
                                    name="kind_id"
                                    testId="input-kind"
                                    options={taxonomyOptions.kinds}
                                    value={kindId}
                                    onChange={handleKindChange}
                                    createUrl={createTaxonomy('kinds').url}
                                    createNoun="tipo"
                                    placeholder="Selecciona un tipo"
                                    searchPlaceholder="Buscar o crear tipo..."
                                />
                            </Field>
                            <Field
                                label="Categoría"
                                id="category_id"
                                error={errors.category_id}
                                hint="Escribe para buscar una categoría existente o crear una nueva."
                            >
                                <CreatableCombobox
                                    id="category_id"
                                    name="category_id"
                                    testId="input-category"
                                    options={taxonomyOptions.categories}
                                    value={categoryId}
                                    onChange={handleCategoryChange}
                                    createUrl={createTaxonomy('categories').url}
                                    createNoun="categoría"
                                    clearable
                                    placeholder="Sin categoría"
                                    searchPlaceholder="Buscar o crear categoría..."
                                />
                            </Field>
                        </div>
                        <Field
                            label="Etiquetas"
                            id="tag_ids"
                            error={errors.tag_ids}
                            hint="Escribe para buscar etiquetas existentes o crear una nueva y seleccionarla."
                        >
                            <CreatableCombobox
                                id="tag_ids"
                                name="tag_ids[]"
                                testId="input-tags"
                                options={taxonomyOptions.tags}
                                value={tagIds}
                                onChange={handleTagsChange}
                                createUrl={createTaxonomy('tags').url}
                                createNoun="etiqueta"
                                multiple
                                placeholder="Buscar o crear etiquetas..."
                                searchPlaceholder="Agregar etiqueta..."
                            />
                        </Field>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Archivo</CardTitle>
                        <CardDescription>
                            {mode === 'create' ? (
                                <>
                                    El archivo real que descargarán los
                                    inquilinos. Tamaño máximo: 100 MB. Formatos
                                    admitidos: PDF, ZIP, imágenes, audio y video
                                    comunes, texto plano, CSV, JSON.
                                </>
                            ) : (
                                <>
                                    Archivo actual:{' '}
                                    <span
                                        className="font-mono text-xs"
                                        data-testid="current-file-path"
                                    >
                                        {currentFile?.path}
                                    </span>{' '}
                                    ({currentFile?.mime_type},{' '}
                                    {currentFile?.formatted_file_size ?? '—'}).
                                    Sube un nuevo archivo para reemplazarlo o
                                    deja el input vacío para conservar el
                                    archivo actual.
                                </>
                            )}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Field
                            label={
                                mode === 'create'
                                    ? 'Subir archivo'
                                    : 'Reemplazar archivo'
                            }
                            id="file"
                            error={errors.file}
                            hint={
                                mode === 'create' ? (
                                    <>
                                        Se guarda en el disco <code>local</code>{' '}
                                        bajo <code>resources/</code>.
                                    </>
                                ) : (
                                    <>
                                        Opcional. Si se proporciona, el archivo
                                        anterior se elimina del disco{' '}
                                        <code>local</code> antes de guardar el
                                        nuevo.
                                    </>
                                )
                            }
                        >
                            <Input
                                name="file"
                                data-testid="input-file"
                                type="file"
                            />
                        </Field>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Portada</CardTitle>
                        <CardDescription>
                            Imagen que se muestra en el catálogo, la tienda y la
                            página de detalle. Formatos: JPG, PNG o WebP. Tamaño
                            máximo: 4 MB.
                            {mode === 'edit' &&
                                ' Si subes una nueva portada, reemplazará la actual.'}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {mode === 'edit' && currentCoverUrl && (
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                                <div className="overflow-hidden rounded-md border bg-muted">
                                    <img
                                        src={currentCoverUrl}
                                        alt="Portada actual"
                                        data-testid="current-cover-preview"
                                        className="h-32 w-48 object-cover"
                                    />
                                </div>
                                {coverDestroyUrl && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            router.delete(coverDestroyUrl, {
                                                preserveScroll: true,
                                            })
                                        }
                                        data-testid="remove-cover-btn"
                                    >
                                        <Trash2
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        Eliminar portada
                                    </Button>
                                )}
                            </div>
                        )}
                        <Field
                            label={
                                mode === 'create'
                                    ? 'Subir portada'
                                    : 'Reemplazar portada'
                            }
                            id="cover"
                            error={errors.cover}
                            hint={
                                mode === 'create'
                                    ? 'Opcional. Se mostrará en las tarjetas del catálogo.'
                                    : 'Opcional. Deja el input vacío para conservar la portada actual.'
                            }
                        >
                            <Input
                                name="cover"
                                data-testid="input-cover"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                            />
                        </Field>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Acceso</CardTitle>
                        <CardDescription>
                            Quién puede descargar el archivo. Los recursos
                            premium requieren que el recurso esté incluido en el
                            plan del inquilino (pivote plan_resource) o tengan
                            un derecho explícito.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="is_premium_check"
                                data-testid="input-premium"
                                checked={isPremium}
                                onCheckedChange={(checked) =>
                                    setIsPremium(checked === true)
                                }
                            />
                            <Label htmlFor="is_premium_check">
                                Premium (de pago)
                            </Label>
                        </div>
                        {isPremium && (
                            <Field
                                label="Precio (Bs.)"
                                id="price_bs"
                                error={errors.price_cents}
                                hint={
                                    <>
                                        Ingresa el precio en bolívares (p. ej.
                                        29 = Bs. 29,00).
                                        {mode === 'create' &&
                                            ' Se guarda ahora; la pasarela de la Fase 2 lo usará para cobrar por descarga.'}
                                    </>
                                }
                            >
                                <Input
                                    data-testid="input-price"
                                    type="number"
                                    min={0}
                                    step={1}
                                    value={priceBs}
                                    placeholder={
                                        mode === 'create' ? '29' : undefined
                                    }
                                    onChange={(e) =>
                                        setPriceBs(Number(e.target.value || 0))
                                    }
                                />
                            </Field>
                        )}
                        <Field
                            label="Días de acceso (opcional)"
                            id="access_days"
                            error={errors.access_days}
                            hint="Días de acceso que recibe el inquilino al comprar este recurso. Déjalo vacío para acceso permanente."
                        >
                            <Input
                                name="access_days"
                                data-testid="input-access-days"
                                type="number"
                                min={1}
                                step={1}
                                defaultValue={defaults?.access_days ?? ''}
                                placeholder="Ej. 30"
                            />
                        </Field>
                    </CardContent>
                </Card>

                {plans.length > 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Asignar a planes</CardTitle>
                            <CardDescription>
                                Selecciona qué planes deben incluir este recurso
                                para acceso automático.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {plans.map((plan) => {
                                const inputId = `resource-plan-${plan.id}`;

                                return (
                                    <div
                                        key={plan.id}
                                        className="flex items-start gap-3 rounded-md border p-3 hover:bg-muted/30"
                                        data-testid={`resource-plan-row-${plan.id}`}
                                    >
                                        <Checkbox
                                            id={inputId}
                                            data-testid={`input-resource-plan-${plan.id}`}
                                            checked={selectedPlanIdsState.includes(
                                                plan.id,
                                            )}
                                            onCheckedChange={(checked) =>
                                                togglePlan(
                                                    plan.id,
                                                    checked === true,
                                                )
                                            }
                                            className="mt-1"
                                        />
                                        <label
                                            htmlFor={inputId}
                                            className="flex-1 cursor-pointer"
                                        >
                                            <div className="font-medium">
                                                {plan.name}
                                            </div>
                                            <div className="text-sm text-muted-foreground">
                                                {plan.is_active
                                                    ? 'Activo'
                                                    : 'Inactivo'}
                                                {plan.price_cents > 0
                                                    ? ` · ${plan.price_cents / 100}/mes`
                                                    : ''}
                                            </div>
                                        </label>
                                    </div>
                                );
                            })}
                            <InputError message={errors.plan_ids} />
                        </CardContent>
                    </Card>
                )}
            </div>
        </PageShell>
    );
}
