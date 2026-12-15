import { Head, useForm } from '@inertiajs/react';
import { Field } from '@/components/shared/field';
import { FormPage, SubmitButton } from '@/components/shared/form';
import { Input } from '@/components/ui/input';
import type { BreadcrumbItem } from '@/types/navigation';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Códigos de Invitación', href: '/admin/invite-codes' },
    { title: 'Nuevo Código', href: '/admin/invite-codes/create' },
];

export default function InviteCodeCreate() {
    const { data, setData, post, processing, errors, reset } = useForm({
        expires_days: '30',
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        post('/admin/invite-codes', {
            onSuccess: () => reset(),
        });
    }

    return (
        <>
            <Head title="Nuevo Código de Invitación" />

            <FormPage
                title="Nuevo Código de Invitación"
                description="Generar un código de un solo uso para registro de dispositivos Android."
                backHref="/admin/invite-codes"
                submit={
                    <SubmitButton
                        form="invite-code-form"
                        processing={processing}
                        processingLabel="Generando..."
                    >
                        Generar Código
                    </SubmitButton>
                }
            >
                <form
                    id="invite-code-form"
                    onSubmit={handleSubmit}
                    className="max-w-2xl space-y-6"
                >
                    <Field
                        label="Expiración (días)"
                        id="expires_days"
                        error={errors.expires_days}
                        hint="Usá 0 para que el código no expire."
                    >
                        <Input
                            type="number"
                            min={0}
                            max={365}
                            value={data.expires_days}
                            onChange={(e) =>
                                setData('expires_days', e.target.value)
                            }
                        />
                    </Field>
                </form>
            </FormPage>
        </>
    );
}

InviteCodeCreate.layout = {
    breadcrumbs,
};
