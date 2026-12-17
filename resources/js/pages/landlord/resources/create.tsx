import { Form, Link } from '@inertiajs/react';
import { X } from 'lucide-react';
import { ResourceForm } from '@/components/landlord/resource-form';
import { Button } from '@/components/ui/button';
import { index, store } from '@/routes/landlord/resources';
import type { BreadcrumbItem, Plan, TaxonomyOptions } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Recursos', href: '/admin/resources' },
    { title: 'Crear', href: '/admin/resources/create' },
];

/**
 * Phase 1.5C - upload form for a new resource.
 *
 * `forceFormData: true` is required so Inertia sends the form as
 * `multipart/form-data` and lets the backend reach the uploaded
 * file via `$request->file('file')`.
 */
export default function ResourcesCreate({
    plans,
    taxonomyOptions,
}: {
    plans: Plan[];
    taxonomyOptions: TaxonomyOptions;
}) {
    return (
        <Form {...(store as any).form()} options={{ forceFormData: true }}>
            {({ processing, errors }) => (
                <ResourceForm
                    mode="create"
                    processing={processing}
                    errors={errors}
                    plans={plans}
                    taxonomyOptions={taxonomyOptions}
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

ResourcesCreate.layout = {
    breadcrumbs,
};
