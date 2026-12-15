import { Head, useForm } from '@inertiajs/react';
import { Field } from '@/components/shared/field';
import { FormPage, SubmitButton } from '@/components/shared/form';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { BreadcrumbItem } from '@/types/navigation';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Dispositivos', href: '/admin/devices' },
    { title: 'Nuevo Dispositivo', href: '/admin/devices/create' },
];

export default function DeviceCreate() {
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        is_active: true,
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        post('/admin/devices', {
            onSuccess: () => reset(),
        });
    }

    return (
        <>
            <Head title="Nuevo Dispositivo" />

            <FormPage
                title="Nuevo Dispositivo"
                description="Registrar un nuevo teléfono para capturar notificaciones bancarias."
                backHref="/admin/devices"
                submit={
                    <SubmitButton
                        form="device-form"
                        processing={processing}
                        processingLabel="Guardando..."
                    >
                        Guardar Dispositivo
                    </SubmitButton>
                }
            >
                <form
                    id="device-form"
                    onSubmit={handleSubmit}
                    className="max-w-2xl space-y-6"
                >
                    <Field
                        label="Nombre del Dispositivo"
                        id="name"
                        error={errors.name}
                    >
                        <Input
                            data-testid="input-name"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder="Ej: Samsung S24 - Pablo"
                        />
                    </Field>

                    <div className="flex items-center gap-2">
                        <Checkbox
                            id="is_active"
                            checked={data.is_active}
                            onCheckedChange={(checked) =>
                                setData('is_active', checked === true)
                            }
                        />
                        <Label htmlFor="is_active" className="cursor-pointer">
                            Dispositivo activo
                        </Label>
                    </div>
                </form>
            </FormPage>
        </>
    );
}

DeviceCreate.layout = {
    breadcrumbs,
};
