import { Form, Link } from '@inertiajs/react';
import { X } from 'lucide-react';
import { PlanForm } from '@/components/landlord/plan-form';
import { Button } from '@/components/ui/button';
import { index, store } from '@/routes/landlord/plans';
import type { BreadcrumbItem, Resource } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Planes', href: '/admin/plans' },
    { title: 'Crear', href: '/admin/plans/create' },
];

export default function PlansCreate({ resources }: { resources: Resource[] }) {
    return (
        <Form {...(store as any).form()}>
            {({ processing, errors }) => (
                <PlanForm
                    mode="create"
                    processing={processing}
                    errors={errors}
                    resources={resources}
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

PlansCreate.layout = {
    breadcrumbs,
};
