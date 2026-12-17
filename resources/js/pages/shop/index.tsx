import { Head, Link } from '@inertiajs/react';
import {
    Check,
    CircleCheck,
    Clock,
    Download,
    FileText,
    Package,
    ShoppingBag,
    Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { AccessValidity } from '@/components/resources/access-validity';
import { BuyResourceDialog } from '@/components/resources/buy-resource-dialog';
import type { BuyResource } from '@/components/resources/buy-resource-dialog';
import {
    EMPTY_RESOURCE_FILTER_OPTIONS,
    EMPTY_RESOURCE_FILTERS,
    hasActiveResourceFilters,
    ResourceFiltersBar,
} from '@/components/resources/resource-filters';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { formatPrice } from '@/lib/utils';
import { index as shopIndex } from '@/routes/shop';
import type {
    Plan,
    Resource,
    ResourceFilterOptions,
    ResourceFilters,
} from '@/types';

type ShopProps = {
    currentPlan: Plan | null;
    plans: Plan[];
    resources: Resource[];
    filters?: ResourceFilters;
    filterOptions?: ResourceFilterOptions;
};

export default function ShopIndex({
    currentPlan,
    plans,
    resources,
    filters = EMPTY_RESOURCE_FILTERS,
    filterOptions = EMPTY_RESOURCE_FILTER_OPTIONS,
}: ShopProps) {
    const [selectedResource, setSelectedResource] =
        useState<BuyResource | null>(null);
    const isFiltered = hasActiveResourceFilters(filters);

    return (
        <>
            <Head title="Shop" />
            <PageShell>
                <PageHeader
                    title="Shop"
                    description="Browse available plans and resources in one place."
                    actions={
                        <>
                            <Button variant="outline" size="sm" asChild>
                                <Link href="/billing/orders">
                                    <FileText className="mr-2 h-4 w-4" />
                                    Mis Órdenes
                                </Link>
                            </Button>
                            <Button variant="outline" size="sm" asChild>
                                <Link href="/billing/history">
                                    <Clock className="mr-2 h-4 w-4" />
                                    Historial
                                </Link>
                            </Button>
                        </>
                    }
                />

                {/* Section 1: Plans */}
                <div>
                    <h2 className="text-sm font-medium text-muted-foreground">
                        Planes
                    </h2>
                </div>

                {plans.length === 0 ? (
                    <EmptyState
                        icon={Package}
                        title="No plans available"
                        description="No active plans have been configured yet."
                        variant="card"
                        testId="shop-plans-empty"
                    />
                ) : (
                    <div
                        className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
                        data-testid="shop-plans-grid"
                    >
                        {plans.map((plan) => {
                            const isCurrentPlan = currentPlan?.id === plan.id;
                            const enabledFeatures = plan.features
                                ? Object.entries(plan.features)
                                      .filter(([, v]) => v === true)
                                      .map(([k]) => k)
                                : [];

                            return (
                                <Card
                                    key={plan.id}
                                    data-testid={`shop-plan-card-${plan.slug}`}
                                    className="flex flex-col"
                                >
                                    <CardHeader>
                                        <div className="flex items-start justify-between gap-2">
                                            <CardTitle className="flex items-center gap-2 text-base">
                                                {isCurrentPlan ? (
                                                    <CircleCheck className="h-4 w-4 text-success" />
                                                ) : (
                                                    <Package className="h-4 w-4 text-muted-foreground" />
                                                )}
                                                {plan.name}
                                            </CardTitle>
                                            {isCurrentPlan ? (
                                                <Badge
                                                    variant="success"
                                                    data-testid={`shop-plan-current-badge-${plan.slug}`}
                                                >
                                                    <CircleCheck className="mr-1 h-3 w-3" />
                                                    Tu plan actual
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline">
                                                    {formatPrice(
                                                        plan.price_cents,
                                                    )}{' '}
                                                    / month
                                                </Badge>
                                            )}
                                        </div>
                                        {plan.description && (
                                            <CardDescription className="line-clamp-3">
                                                {plan.description}
                                            </CardDescription>
                                        )}
                                    </CardHeader>
                                    <CardContent className="flex-1 space-y-3">
                                        {/* Feature chips */}
                                        {enabledFeatures.length > 0 && (
                                            <div className="flex flex-wrap gap-1.5">
                                                {enabledFeatures.map((f) => (
                                                    <span
                                                        key={f}
                                                        className="inline-flex items-center gap-0.5 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary"
                                                    >
                                                        <Check className="h-2.5 w-2.5" />
                                                        {f
                                                            .replace(/-/g, ' ')
                                                            .replace(
                                                                /\b\w/g,
                                                                (c) =>
                                                                    c.toUpperCase(),
                                                            )}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </CardContent>
                                    <div className="p-6 pt-0">
                                        {isCurrentPlan ? (
                                            <div
                                                className="inline-flex w-full items-center justify-center gap-1 rounded-md bg-muted px-3 py-2 text-sm font-medium text-muted-foreground"
                                                data-testid={`shop-plan-current-label-${plan.slug}`}
                                            >
                                                <CircleCheck className="h-3.5 w-3.5" />
                                                Tu plan actual
                                            </div>
                                        ) : (
                                            <Button
                                                asChild
                                                variant="secondary"
                                                className="w-full"
                                                data-testid={`shop-plan-action-btn-${plan.slug}`}
                                            >
                                                <Link href="/billing/change-plan">
                                                    {currentPlan
                                                        ? 'Cambiar'
                                                        : 'Suscribirse'}
                                                </Link>
                                            </Button>
                                        )}
                                    </div>
                                </Card>
                            );
                        })}
                    </div>
                )}

                <Separator />

                {/* Section 2: Resources */}
                <div>
                    <h2 className="text-sm font-medium text-muted-foreground">
                        Recursos
                    </h2>
                </div>

                <ResourceFiltersBar
                    baseUrl={shopIndex().url}
                    filters={filters}
                    filterOptions={filterOptions}
                    testIdPrefix="shop-resource"
                />

                {resources.length === 0 ? (
                    <EmptyState
                        icon={FileText}
                        title={
                            isFiltered
                                ? 'No resources match your filters'
                                : 'No resources available'
                        }
                        description={
                            isFiltered
                                ? 'Try adjusting or clearing the active filters.'
                                : 'No resources have been published yet.'
                        }
                        variant="card"
                        testId="shop-resources-empty"
                    />
                ) : (
                    <div
                        className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
                        data-testid="shop-resources-grid"
                    >
                        {resources.map((resource) => (
                            <Card
                                key={resource.id}
                                data-testid={`shop-resource-card-${resource.slug}`}
                                className="flex flex-col"
                            >
                                <CardHeader>
                                    {resource.cover_url && (
                                        <img
                                            src={resource.cover_url}
                                            alt={resource.name}
                                            data-testid={`shop-resource-cover-${resource.slug}`}
                                            className="mb-2 aspect-[16/10] w-full rounded-md border object-cover"
                                            loading="lazy"
                                        />
                                    )}
                                    <div className="flex items-start justify-between gap-2">
                                        <CardTitle className="flex items-center gap-2 text-base">
                                            <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                                            {resource.name}
                                        </CardTitle>
                                        <div className="flex flex-wrap items-start gap-1">
                                            {(resource.has_plans_assigned ||
                                                resource.is_premium) &&
                                            !resource.is_included_in_plan &&
                                            !resource.has_entitlement ? (
                                                <Badge
                                                    variant="secondary"
                                                    data-testid={`shop-resource-buy-separate-badge-${resource.slug}`}
                                                >
                                                    <Sparkles className="mr-1 h-3 w-3" />
                                                    Comprar por separado
                                                </Badge>
                                            ) : !(
                                                  resource.has_plans_assigned ||
                                                  resource.is_premium
                                              ) &&
                                              !resource.is_included_in_plan &&
                                              !resource.has_entitlement ? (
                                                <Badge
                                                    variant="outline"
                                                    data-testid={`shop-resource-free-badge-${resource.slug}`}
                                                >
                                                    Gratis
                                                </Badge>
                                            ) : null}
                                            {resource.has_entitlement && (
                                                <Badge
                                                    variant="secondary"
                                                    data-testid={`shop-resource-acquired-badge-${resource.slug}`}
                                                >
                                                    <CircleCheck className="mr-1 h-3 w-3" />
                                                    Adquirido
                                                </Badge>
                                            )}
                                            {!resource.has_entitlement &&
                                                resource.is_included_in_plan && (
                                                    <Badge
                                                        variant="success"
                                                        data-testid={`shop-resource-plan-badge-${resource.slug}`}
                                                    >
                                                        <CircleCheck className="mr-1 h-3 w-3" />
                                                        Incluido en tu plan
                                                    </Badge>
                                                )}
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Badge
                                            variant="outline"
                                            data-testid={`shop-resource-kind-${resource.slug}`}
                                        >
                                            {resource.kind_label ?? 'Otro'}
                                        </Badge>
                                        {resource.category && (
                                            <span
                                                className="text-xs text-muted-foreground"
                                                data-testid={`shop-resource-category-${resource.slug}`}
                                            >
                                                {resource.category}
                                            </span>
                                        )}
                                    </div>
                                    {!resource.is_included_in_plan &&
                                        !resource.has_entitlement &&
                                        (resource.included_in_plan_names
                                            ?.length ?? 0) > 0 && (
                                            <div className="mt-2">
                                                <Badge
                                                    variant="outline"
                                                    className="text-xs text-muted-foreground"
                                                    data-testid={`shop-resource-other-plans-badge-${resource.slug}`}
                                                >
                                                    Incluido en plan
                                                    {resource
                                                        .included_in_plan_names!
                                                        .length > 1
                                                        ? 'es'
                                                        : ''}
                                                    :{' '}
                                                    {resource.included_in_plan_names!.join(
                                                        ', ',
                                                    )}
                                                </Badge>
                                            </div>
                                        )}
                                </CardHeader>
                                <CardContent className="flex-1 space-y-1 text-xs text-muted-foreground">
                                    {(resource.tags?.length ?? 0) > 0 && (
                                        <div
                                            className="flex flex-wrap gap-1 pb-1"
                                            data-testid={`shop-resource-tags-${resource.slug}`}
                                        >
                                            {resource.tags!.map((tag) => (
                                                <span
                                                    key={tag}
                                                    className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"
                                                >
                                                    #{tag}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                    <p
                                        data-testid={`shop-resource-size-${resource.slug}`}
                                    >
                                        {resource.formatted_file_size} ·{' '}
                                        {resource.mime_type}
                                    </p>
                                    <AccessValidity
                                        resource={resource}
                                        testIdPrefix="shop-resource"
                                    />
                                    {resource.is_premium &&
                                        resource.price_cents > 0 && (
                                            <p
                                                data-testid={`shop-resource-price-${resource.slug}`}
                                                className="font-medium text-foreground"
                                            >
                                                {formatPrice(
                                                    resource.price_cents,
                                                )}
                                            </p>
                                        )}
                                </CardContent>
                                <CardFooter>
                                    {resource.can_download ? (
                                        <Button
                                            asChild
                                            className="w-full"
                                            data-testid={`shop-resource-download-btn-${resource.slug}`}
                                        >
                                            <a
                                                href={`/resources/${resource.slug}/download`}
                                                rel="nofollow"
                                            >
                                                <Download className="h-4 w-4" />
                                                Download
                                            </a>
                                        </Button>
                                    ) : (resource.has_plans_assigned ||
                                          resource.is_premium) &&
                                      resource.price_cents > 0 ? (
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            className="w-full"
                                            onClick={() =>
                                                setSelectedResource(resource)
                                            }
                                            data-testid={`shop-resource-buy-btn-${resource.slug}`}
                                        >
                                            <ShoppingBag className="h-4 w-4" />
                                            Comprar
                                        </Button>
                                    ) : (resource.has_plans_assigned ||
                                          resource.is_premium) &&
                                      resource.price_cents === 0 ? (
                                        <Button
                                            asChild
                                            variant="secondary"
                                            className="w-full"
                                            data-testid={`shop-resource-upgrade-btn-${resource.slug}`}
                                        >
                                            <a href="#shop-plans">
                                                <Sparkles className="h-4 w-4" />
                                                {resource
                                                    .included_in_plan_names?.[0]
                                                    ? `Disponible en ${resource.included_in_plan_names[0]}`
                                                    : 'Ver planes disponibles'}
                                            </a>
                                        </Button>
                                    ) : null}
                                </CardFooter>
                            </Card>
                        ))}
                    </div>
                )}

                <BuyResourceDialog
                    resource={selectedResource}
                    open={selectedResource !== null}
                    onOpenChange={(open) => {
                        if (!open) {
                            setSelectedResource(null);
                        }
                    }}
                />
            </PageShell>
        </>
    );
}
