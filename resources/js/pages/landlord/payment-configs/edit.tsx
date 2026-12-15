import { Head, useForm } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { Field } from '@/components/shared/field';
import { FormPage, SubmitButton } from '@/components/shared/form';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { PaymentMethodConfig } from '@/types/models';
import type { BreadcrumbItem } from '@/types/navigation';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Cuentas Bancarias', href: '/admin/payment-configs' },
    { title: 'Editar Cuenta', href: '#' },
];

const typeDisplay: Record<
    string,
    { label: string; variant: 'default' | 'secondary' }
> = {
    pago_movil: { label: 'PagoMóvil', variant: 'default' },
    bank_transfer: { label: 'Transferencia Bancaria', variant: 'secondary' },
};

export default function PaymentConfigEdit({
    config,
}: {
    config: PaymentMethodConfig;
}) {
    const { data, setData, put, processing, errors } = useForm({
        label: config.label,
        bank_name: config.bank_name,
        account_number: config.account_number,
        account_holder: config.account_holder,
        holder_id: config.holder_id,
        is_active: config.is_active,
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        put(`/admin/payment-configs/${config.id}`);
    }

    const isPagoMovil = config.type === 'pago_movil';
    const typeInfo = typeDisplay[config.type] ?? {
        label: config.type,
        variant: 'default' as const,
    };

    return (
        <>
            <Head title="Editar Cuenta" />

            <FormPage
                title="Editar Cuenta Bancaria"
                description="Modificar los datos de la cuenta receptora"
                backHref="/admin/payment-configs"
                submit={
                    <SubmitButton
                        form="payment-config-form"
                        processing={processing}
                        processingLabel="Guardando..."
                    >
                        Actualizar Cuenta
                    </SubmitButton>
                }
            >
                <form
                    id="payment-config-form"
                    onSubmit={handleSubmit}
                    className="max-w-2xl space-y-6"
                >
                    <div className="space-y-2">
                        <Label>Tipo de Cuenta</Label>
                        <div>
                            <Badge variant={typeInfo.variant}>
                                {typeInfo.label}
                            </Badge>
                        </div>
                    </div>

                    <Field label="Etiqueta" id="label" error={errors.label}>
                        <Input
                            data-testid="input-label"
                            value={data.label}
                            onChange={(e) => setData('label', e.target.value)}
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
                            maxLength={20}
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
                                Cuenta activa
                            </Label>
                        </div>
                        <InputError message={errors.is_active} />
                    </div>
                </form>
            </FormPage>
        </>
    );
}

PaymentConfigEdit.layout = {
    breadcrumbs,
};
