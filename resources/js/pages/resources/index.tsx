import { Link } from '@inertiajs/react';
import {
    CircleCheck,
    Download,
    FileText,
    Lock,
    Package,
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
import { formatPrice } from '@/lib/utils';
import { download, index as catalogIndex, show } from '@/routes/resources';
import type { Resource, ResourceFilterOptions, ResourceFilters } from '@/types';

/**
 * Phase 1.5F — the resources catalog.
 *
 * One card per active resource. Each card carries enough metadata
 * for the user to make a decision without opening the detail page
 * (size, mime type, price, premium badge) and a single action
 * button:
 *
 *   - can_download = true  → "Download" (streaming endpoint)
 *   - can_download = false → "Buy" (mock purchase, creates
 *                            entitlement — Phase 2 placeholder)
 *
 * Free-tier tenants can buy individual premium resources via the
 * mock purchase flow. The entitlement grants permanent access
 * regardless of the tenant's plan.
 */
export default function ResourcesIndex({
    resources,
    filters = EMPTY_RESOURCE_FILTERS,
    filterOptions = EMPTY_RESOURCE_FILTER_OPTIONS,
}: {
    resources: Resource[];
    filters?: ResourceFilters;
    filterOptions?: ResourceFilterOptions;
}) {
    const [selectedResource, setSelectedResource] =
        useState<BuyResource | null>(null);
    const isFiltered = hasActiveResourceFilters(filters);

    return (
        <PageShell>
            <PageHeader
                title="Resources"
                description="Downloadable resources included with your plan."
                actions={
                    <Badge
                        variant="secondary"
                        data-testid="resources-count-badge"
                    >
                        {resources.length}{' '}
                        {resources.length === 1 ? 'resource' : 'resources'}
                    </Badge>
                }
            />

            <ResourceFiltersBar
                baseUrl={catalogIndex().url}
                filters={filters}
                filterOptions={filterOptions}
                testIdPrefix="resource"
            />

            {resources.length === 0 ? (
                <EmptyState
                    icon={Package}
                    title={
                        isFiltered
                            ? 'No resources match your filters'
                            : 'No resources available'
                    }
                    description={
                        isFiltered
                            ? 'Try adjusting or clearing the active filters.'
                            : 'No resources have been published yet, or none are visible to your current plan. Check back later, or contact the SaaS owner.'
                    }
                    variant="card"
                    testId="resources-empty-state"
                />
            ) : (
                <div
                    className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
                    data-testid="resources-grid"
                >
                    {resources.map((resource) => (
                        <Card
                            key={resource.id}
                            data-testid={`resource-card-${resource.slug}`}
                            className="flex flex-col"
                        >
                            <CardHeader>
                                {resource.cover_url && (
                                    <img
                                        src={resource.cover_url}
                                        alt={resource.name}
                                        data-testid={`resource-cover-${resource.slug}`}
                                        className="mb-2 aspect-[16/10] w-full rounded-md border object-cover"
                                        loading="lazy"
                                    />
                                )}
                                <div className="flex items-start justify-between gap-2">
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                                        <Link
                                            href={show(resource.slug).url}
                                            className="hover:underline"
                                            data-testid={`resource-name-link-${resource.slug}`}
                                        >
                                            {resource.name}
                                        </Link>
                                    </CardTitle>
                                    {resource.has_explicit_entitlement ? (
                                        <Badge
                                            variant="secondary"
                                            data-testid={`resource-acquired-badge-${resource.slug}`}
                                        >
                                            <CircleCheck className="mr-1 h-3 w-3" />
                                            Adquirido
                                        </Badge>
                                    ) : resource.is_included_in_plan ? (
                                        <Badge
                                            variant="success"
                                            data-testid={`resource-plan-badge-${resource.slug}`}
                                        >
                                            <CircleCheck className="mr-1 h-3 w-3" />
                                            Incluido en tu plan
                                        </Badge>
                                    ) : resource.has_plans_assigned ||
                                      resource.is_premium ? (
                                        <Badge
                                            variant="secondary"
                                            data-testid={`resource-buy-separate-badge-${resource.slug}`}
                                        >
                                            <Sparkles className="mr-1 h-3 w-3" />
                                            Comprar por separado
                                        </Badge>
                                    ) : (
                                        <Badge
                                            variant="outline"
                                            data-testid={`resource-free-badge-${resource.slug}`}
                                        >
                                            Free
                                        </Badge>
                                    )}
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Badge
                                        variant="outline"
                                        data-testid={`resource-kind-${resource.slug}`}
                                    >
                                        {resource.kind_label ?? 'Otro'}
                                    </Badge>
                                    {resource.category && (
                                        <span
                                            className="text-xs text-muted-foreground"
                                            data-testid={`resource-category-${resource.slug}`}
                                        >
                                            {resource.category}
                                        </span>
                                    )}
                                </div>
                                {!resource.is_included_in_plan &&
                                    !resource.has_explicit_entitlement &&
                                    (resource.included_in_plan_names?.length ??
                                        0) > 0 && (
                                        <div className="mt-2">
                                            <Badge
                                                variant="outline"
                                                className="text-xs text-muted-foreground"
                                                data-testid={`resource-other-plans-badge-${resource.slug}`}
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
                                {resource.description && (
                                    <CardDescription className="line-clamp-3">
                                        {resource.description}
                                    </CardDescription>
                                )}
                            </CardHeader>
                            <CardContent className="flex-1 space-y-1 text-xs text-muted-foreground">
                                {(resource.tags?.length ?? 0) > 0 && (
                                    <div
                                        className="flex flex-wrap gap-1 pb-1"
                                        data-testid={`resource-tags-${resource.slug}`}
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
                                    data-testid={`resource-size-${resource.slug}`}
                                >
                                    {resource.formatted_file_size} ·{' '}
                                    {resource.mime_type}
                                </p>
                                <AccessValidity resource={resource} />
                                {resource.is_premium &&
                                    resource.price_cents > 0 && (
                                        <p
                                            data-testid={`resource-price-${resource.slug}`}
                                            className="font-medium text-foreground"
                                        >
                                            {formatPrice(resource.price_cents)}
                                        </p>
                                    )}
                            </CardContent>
                            <CardFooter className="flex-col gap-2">
                                {resource.can_download ? (
                                    <Button
                                        asChild
                                        className="w-full"
                                        data-testid={`resource-download-btn-${resource.slug}`}
                                    >
                                        <a
                                            href={download(resource.slug).url}
                                            rel="nofollow"
                                        >
                                            <Download className="h-4 w-4" />
                                            Download
                                        </a>
                                    </Button>
                                ) : (resource.has_plans_assigned ||
                                      resource.is_premium) &&
                                  resource.price_cents === 0 ? (
                                    <Button
                                        asChild
                                        variant="secondary"
                                        className="w-full"
                                        data-testid={`resource-upgrade-btn-${resource.slug}`}
                                    >
                                        <Link href="/billing/change-plan">
                                            <Sparkles className="h-4 w-4" />
                                            {resource
                                                .included_in_plan_names?.[0]
                                                ? `Disponible en ${resource.included_in_plan_names[0]}`
                                                : 'Ver planes disponibles'}
                                        </Link>
                                    </Button>
                                ) : (
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        className="w-full"
                                        onClick={() =>
                                            setSelectedResource(resource)
                                        }
                                        data-testid={`resource-buy-btn-${resource.slug}`}
                                    >
                                        <Lock className="h-4 w-4" />
                                        Buy
                                    </Button>
                                )}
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
    );
}
