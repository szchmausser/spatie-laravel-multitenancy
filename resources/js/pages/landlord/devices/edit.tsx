import { Head, useForm } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { Field } from '@/components/shared/field';
import { FormPage, SubmitButton } from '@/components/shared/form';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Device } from '@/types/models';
import type { BreadcrumbItem } from '@/types/navigation';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Dispositivos', href: '/admin/devices' },
    { title: 'Editar Dispositivo', href: '#' },
];

export default function DeviceEdit({ device }: { device: Device }) {
    const { data, setData, put, processing, errors } = useForm({
        name: device.name,
        is_active: device.is_active,
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        put(`/admin/devices/${device.id}`);
    }

    return (
        <>
            <Head title="Editar Dispositivo" />

            <FormPage
                title="Editar Dispositivo"
                description="Modificar los datos del dispositivo."
                backHref="/admin/devices"
                submit={
                    <SubmitButton
                        form="device-form"
                        processing={processing}
                        processingLabel="Guardando..."
                    >
                        Actualizar Dispositivo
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
                        />
                    </Field>

                    <div className="space-y-2">
                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="is_active"
                                checked={data.is_active}
                                onCheckedChange={(checked) =>
                                    setData('is_active', checked === true)
                                }
                            />
                            <Label
                                htmlFor="is_active"
                                className="cursor-pointer"
                            >
                                Dispositivo activo
                            </Label>
                        </div>
                        <InputError message={errors.is_active} />
                    </div>
                </form>
            </FormPage>
        </>
    );
}

DeviceEdit.layout = {
    breadcrumbs,
};
