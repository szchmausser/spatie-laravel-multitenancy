import { Head, useForm } from '@inertiajs/react';
import { Field } from '@/components/shared/field';
import { FormPage, SubmitButton } from '@/components/shared/form';
import { Input } from '@/components/ui/input';
import type { DeviceInviteCode } from '@/types/models';
import type { BreadcrumbItem } from '@/types/navigation';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Códigos de Invitación', href: '/admin/invite-codes' },
    { title: 'Editar Código', href: '#' },
];

function computeExpiresDays(expiresAt: string | null): string {
    if (!expiresAt) {
        return '0';
    }

    return String(
        Math.round(
            (new Date(expiresAt).getTime() - Date.now()) /
                (1000 * 60 * 60 * 24),
        ),
    );
}

export default function InviteCodeEdit({ code }: { code: DeviceInviteCode }) {
    const { data, setData, put, processing, errors } = useForm({
        expires_days: computeExpiresDays(code.expires_at),
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        put(`/admin/invite-codes/${code.id}`);
    }

    return (
        <>
            <Head title="Editar Código de Invitación" />

            <FormPage
                title="Editar Código de Invitación"
                description={
                    <>
                        Código:{' '}
                        <span className="font-mono font-semibold">
                            {code.code}
                        </span>
                    </>
                }
                backHref="/admin/invite-codes"
                submit={
                    <SubmitButton
                        form="invite-code-form"
                        processing={processing}
                        processingLabel="Guardando..."
                    >
                        Actualizar Código
                    </SubmitButton>
                }
            >
                <form
                    id="invite-code-form"
                    onSubmit={handleSubmit}
                    className="max-w-2xl space-y-6"
                >
                    <Field
                        label="Expiración (días desde ahora)"
                        id="expires_days"
                        error={errors.expires_days}
                        hint="Usá 0 para que el código no expire. Si ya está expirado, cambiar esto lo reactiva."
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

InviteCodeEdit.layout = {
    breadcrumbs,
};
