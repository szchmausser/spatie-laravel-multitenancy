import { Plus, Save, Package } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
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
import { FEATURE_CATALOG } from '@/lib/features';
import type { FeatureKey } from '@/lib/features';
import type { Resource } from '@/types';

type PlanFormProps = {
    mode: 'create' | 'edit';
    processing: boolean;
    errors: Record<string, string>;
    onCancel: React.ReactNode;
    defaults?: {
        name?: string;
        slug?: string;
        description?: string;
        features?: Record<string, boolean>;
        price_cents?: number;
        is_active?: boolean;
    };
    /** Available resources for multi-select assignment. */
    resources?: Resource[];
    /** Resource IDs currently assigned to this plan (for edit mode). */
    selectedResourceIds?: number[];
};

export function PlanForm({
    mode,
    processing,
    errors,
    onCancel,
    defaults,
    resources = [],
    selectedResourceIds = [],
}: PlanFormProps) {
    const [features, setFeatures] = useState<Record<string, boolean>>(
        defaults?.features ??
            Object.fromEntries(FEATURE_CATALOG.map((f) => [f.key, false])),
    );
    const [isActive, setIsActive] = useState(defaults?.is_active ?? true);
    const [priceBs, setPriceBs] = useState(
        defaults?.price_cents ? defaults.price_cents / 100 : 0,
    );
    const [selectedResourceIdsState, setSelectedResourceIdsState] =
        useState<number[]>(selectedResourceIds);

    const toggleResource = (id: number, checked: boolean) => {
        setSelectedResourceIdsState((prev) =>
            checked ? [...prev, id] : prev.filter((rid) => rid !== id),
        );
    };

    const toggleFeature = (key: FeatureKey, checked: boolean) => {
        setFeatures((prev) => ({ ...prev, [key]: checked }));
    };

    return (
        <div className="p-6">
            <div className="mb-6 flex items-center justify-between">
                <h1 className="text-2xl font-bold">
                    {mode === 'create' ? 'Crear plan' : 'Editar plan'}
                </h1>
                <div className="flex shrink-0 gap-2">
                    {onCancel}
                    <Button
                        type="submit"
                        disabled={processing}
                        data-testid="submit-plan-btn"
                    >
                        {mode === 'create' ? (
                            <Plus className="h-4 w-4" />
                        ) : (
                            <Save className="h-4 w-4" />
                        )}
                        {mode === 'create'
                            ? processing
                                ? 'Creando...'
                                : 'Crear plan'
                            : processing
                              ? 'Guardando...'
                              : 'Guardar cambios'}
                    </Button>
                </div>
            </div>

            <input
                type="hidden"
                name="features"
                value={JSON.stringify(features)}
            />
            <input
                type="hidden"
                name="is_active"
                value={isActive ? '1' : '0'}
            />
            <input
                type="hidden"
                name="price_cents"
                value={Math.round(priceBs * 100)}
            />

            <div className="space-y-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Datos del plan</CardTitle>
                        <CardDescription>
                            Información básica del plan y sus precios.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-2">
                            <Label htmlFor="name">
                                <Package className="mr-1 inline h-4 w-4" />
                                Nombre
                            </Label>
                            <Input
                                id="name"
                                name="name"
                                data-testid="input-name"
                                defaultValue={defaults?.name}
                                placeholder={
                                    mode === 'create' ? 'Pro' : undefined
                                }
                            />
                            <InputError message={errors.name} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="slug">Slug</Label>
                            <Input
                                id="slug"
                                name="slug"
                                data-testid="input-slug"
                                defaultValue={defaults?.slug}
                                placeholder={
                                    mode === 'create' ? 'pro' : undefined
                                }
                            />
                            <InputError message={errors.slug} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="description">Descripción</Label>
                            <Input
                                id="description"
                                name="description"
                                data-testid="input-description"
                                defaultValue={defaults?.description}
                                placeholder={
                                    mode === 'create'
                                        ? 'Para equipos en crecimiento que necesitan más potencia'
                                        : undefined
                                }
                            />
                            <InputError message={errors.description} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="price_bs">Precio (Bs.)</Label>
                            <Input
                                id="price_bs"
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
                            <p className="text-xs text-muted-foreground">
                                Ingresa el precio en bolívares (p. ej. 29 = Bs.
                                29,00/mes).
                            </p>
                            <InputError message={errors.price_cents} />
                        </div>
                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="is_active"
                                data-testid="input-active"
                                checked={isActive}
                                onCheckedChange={(checked) =>
                                    setIsActive(checked === true)
                                }
                            />
                            <Label htmlFor="is_active">
                                Activo (disponible para asignar)
                            </Label>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Funciones</CardTitle>
                        <CardDescription>
                            {mode === 'create'
                                ? 'Selecciona qué funciones incluye este plan. Los inquilinos asignados a este plan heredarán estas funciones.'
                                : 'Selecciona qué funciones incluye este plan.'}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {FEATURE_CATALOG.map((feature) => {
                            const inputId = `feature-${feature.key}`;

                            return (
                                <div
                                    key={feature.key}
                                    className="flex items-start gap-3 rounded-md border p-3 hover:bg-muted/30"
                                    data-testid={`feature-row-${feature.key}`}
                                >
                                    <Checkbox
                                        id={inputId}
                                        data-testid={`input-feature-${feature.key}`}
                                        checked={features[feature.key] === true}
                                        onCheckedChange={(checked) =>
                                            toggleFeature(
                                                feature.key,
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
                                            {feature.labelEs}
                                        </div>
                                        <div className="text-sm text-muted-foreground">
                                            {feature.descriptionEs}
                                        </div>
                                    </label>
                                </div>
                            );
                        })}
                        <InputError message={errors.features} />
                    </CardContent>
                </Card>

                {resources.length > 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Recursos incluidos</CardTitle>
                            <CardDescription>
                                Selecciona los recursos premium que los
                                inquilinos de este plan pueden descargar sin
                                comprarlos individualmente.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {resources.map((resource) => {
                                const inputId = `plan-resource-${resource.id}`;

                                return (
                                    <div
                                        key={resource.id}
                                        className="flex items-start gap-3 rounded-md border p-3 hover:bg-muted/30"
                                        data-testid={`plan-resource-row-${resource.id}`}
                                    >
                                        <Checkbox
                                            id={inputId}
                                            data-testid={`input-plan-resource-${resource.id}`}
                                            checked={selectedResourceIdsState.includes(
                                                resource.id,
                                            )}
                                            onCheckedChange={(checked) =>
                                                toggleResource(
                                                    resource.id,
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
                                                {resource.name}
                                            </div>
                                            <div className="text-sm text-muted-foreground">
                                                {resource.formatted_file_size}
                                                {resource.mime_type
                                                    ? ` · ${resource.mime_type}`
                                                    : ''}
                                            </div>
                                        </label>
                                    </div>
                                );
                            })}
                            <InputError message={errors.resource_ids} />
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}
