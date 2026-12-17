import { Form, Link } from '@inertiajs/react';
import { X } from 'lucide-react';
import { ResourceForm } from '@/components/landlord/resource-form';
import { Button } from '@/components/ui/button';
import { index, update } from '@/routes/landlord/resources';
import { destroy as destroyCover } from '@/routes/landlord/resources/cover';
import type { BreadcrumbItem, Plan, Resource, TaxonomyOptions } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Recursos', href: '/admin/resources' },
    { title: 'Editar', href: '#' },
];

/**
 * Phase 1.5C - edit an existing resource.
 *
 * The file input is OPTIONAL. Submitting without selecting a
 * new file keeps the on-disk file intact. Submitting a new file
 * REPLACES the previous file on disk.
 */
export default function ResourcesEdit({
    resource,
    plans,
    taxonomyOptions,
}: {
    resource: Resource;
    plans: Plan[];
    taxonomyOptions: TaxonomyOptions;
}) {
    return (
        <Form
            {...(update as any).form(resource.id)}
            options={{ forceFormData: true }}
        >
            {({ processing, errors }) => (
                <ResourceForm
                    mode="edit"
                    processing={processing}
                    errors={errors}
                    plans={plans}
                    taxonomyOptions={taxonomyOptions}
                    selectedPlanIds={
                        resource.plans?.map((p: Plan) => p.id) ?? []
                    }
                    currentCoverUrl={resource.cover_url ?? null}
                    coverDestroyUrl={destroyCover(resource.id).url}
                    defaults={{
                        name: resource.name,
                        slug: resource.slug,
                        description: resource.description ?? '',
                        is_premium: resource.is_premium,
                        price_cents: resource.price_cents,
                        access_days: resource.access_days ?? null,
                        is_active: resource.is_active,
                        kind_id: resource.kind_id ?? null,
                        category_id: resource.category_id ?? null,
                        tag_ids: resource.tag_ids ?? [],
                    }}
                    currentFile={{
                        path: resource.file_path,
                        mime_type: resource.mime_type,
                        formatted_file_size: resource.formatted_file_size,
                    }}
                    onCancel={
                        <Button variant="outline" asChild>
                            <Link href={index().url}>
                                <X className="h-4 w-4" aria-hidden="true" />
                                Cancelar
                            </Link>
                        </Button>
                    }
                />
            )}
        </Form>
    );
}

ResourcesEdit.layout = {
    breadcrumbs,
};
