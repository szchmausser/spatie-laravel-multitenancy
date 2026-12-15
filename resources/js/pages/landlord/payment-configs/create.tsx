import { Head, useForm } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { Field } from '@/components/shared/field';
import { FormPage, SubmitButton } from '@/components/shared/form';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { BreadcrumbItem } from '@/types/navigation';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Cuentas Bancarias', href: '/admin/payment-configs' },
    { title: 'Nueva Cuenta', href: '/admin/payment-configs/create' },
];

export default function PaymentConfigCreate() {
    const { data, setData, post, processing, errors, reset } = useForm({
        type: 'pago_movil',
        label: '',
        bank_name: '',
        account_number: '',
        account_holder: '',
        holder_id: '',
        is_active: true,
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        post('/admin/payment-configs', {
            onSuccess: () => reset(),
        });
    }

    const isPagoMovil = data.type === 'pago_movil';

    return (
        <>
            <Head title="Nueva Cuenta" />

            <FormPage
                title="Nueva Cuenta Bancaria"
                description="Registrar una nueva cuenta receptora para pagos"
                backHref="/admin/payment-configs"
                submit={
                    <SubmitButton
                        form="payment-config-form"
                        processing={processing}
                        processingLabel="Guardando..."
                    >
                        Guardar Cuenta
                    </SubmitButton>
                }
            >
                <form
                    id="payment-config-form"
                    onSubmit={handleSubmit}
                    className="max-w-2xl space-y-6"
                >
                    <div className="space-y-3">
                        <Label>Tipo de Cuenta</Label>
                        <div className="flex flex-wrap gap-4">
                            <label className="flex cursor-pointer items-center gap-2">
                                <input
                                    type="radio"
                                    name="type"
                                    value="pago_movil"
                                    checked={data.type === 'pago_movil'}
                                    onChange={() =>
                                        setData('type', 'pago_movil')
                                    }
                                    className="accent-primary"
                                />
                                <span>PagoMóvil</span>
                            </label>
                            <label className="flex cursor-pointer items-center gap-2">
                                <input
                                    type="radio"
                                    name="type"
                                    value="bank_transfer"
                                    checked={data.type === 'bank_transfer'}
                                    onChange={() =>
                                        setData('type', 'bank_transfer')
                                    }
                                    className="accent-primary"
                                />
                                <span>Transferencia Bancaria</span>
                            </label>
                        </div>
                        <InputError message={errors.type} />
                    </div>

                    <Field label="Etiqueta" id="label" error={errors.label}>
                        <Input
                            data-testid="input-label"
                            value={data.label}
                            onChange={(e) => setData('label', e.target.value)}
                            placeholder="Ej: Banesco Pagomóvil"
                        />
                    </Field>

                    <Field
                        label="Banco"
                        id="bank_name"
                        error={errors.bank_name}
                    >
                        <Input
                            data-testid="input-bank-name"
                            value={data.bank_name}
                            onChange={(e) =>
                                setData('bank_name', e.target.value)
                            }
                            placeholder="Ej: Banesco"
                        />
                    </Field>

                    <Field
                        label={isPagoMovil ? 'Teléfono' : 'Número de Cuenta'}
                        id="account_number"
                        error={errors.account_number}
                    >
                        <Input
                            data-testid="input-account-number"
                            value={data.account_number}
                            onChange={(e) =>
                                setData('account_number', e.target.value)
                            }
                            placeholder={
                                isPagoMovil
                                    ? 'Ej: 0412-1234567'
                                    : 'Ej: 0105-012345-67890'
                            }
                        />
                    </Field>

                    <Field
                        label="Titular"
                        id="account_holder"
                        error={errors.account_holder}
                    >
                        <Input
                            data-testid="input-account-holder"
                            value={data.account_holder}
                            onChange={(e) =>
                                setData('account_holder', e.target.value)
                            }
                            placeholder="Nombre o razón social"
                        />
                    </Field>

                    <Field
                        label="RIF / Cédula"
                        id="holder_id"
                        error={errors.holder_id}
                    >
                        <Input
                            data-testid="input-holder-id"
                            value={data.holder_id}
                            onChange={(e) =>
                                setData('holder_id', e.target.value)
                            }
                            placeholder="Ej: J-12345678-9"
                            maxLength={20}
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
                            Cuenta activa
                        </Label>
                    </div>
                </form>
            </FormPage>
        </>
    );
}

PaymentConfigCreate.layout = {
    breadcrumbs,
};
