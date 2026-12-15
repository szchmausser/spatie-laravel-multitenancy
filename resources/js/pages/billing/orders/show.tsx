import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { OrderDetailsCard } from '@/components/order-details-card';
import { PaymentDetailsCard } from '@/components/payment-details-card';
import { EmptyState } from '@/components/shared/empty-state';
import { Field } from '@/components/shared/field';
import { SubmitButton } from '@/components/shared/form';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { FOCUS_RING_CLASS } from '@/lib/focus-styles';
import { cn, formatPrice } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';

type OrderPayment = {
    id: number;
    amount_cents: number;
    status: string;
    payment_method: string;
    transaction_id: string | null;
    verified_at: string | null;
    cancellation_reason: string | null;
    created_at: string;
    pago_movil_detail?: {
        phone: string;
        bank: string;
        rif: string;
        sender_bank: string | null;
        sender_phone: string | null;
        sender_id: string | null;
        payment_date: string | null;
        concept: string | null;
    } | null;
    bank_transfer_detail?: {
        account_number: string;
        bank_name: string;
        account_holder: string;
        holder_id: string;
        sender_bank?: string | null;
        sender_name?: string | null;
        sender_id?: string | null;
        sender_account_number?: string | null;
        tenant_rif?: string | null;
        payment_date?: string | null;
        concept?: string | null;
    } | null;
};

type Order = {
    id: number;
    total_cents: number;
    status: string;
    expires_at: string | null;
    created_at: string;
    buyable_type: string;
    plan?: { id: number; name: string } | null;
    resource?: { id: number; name: string } | null;
    payments: OrderPayment[];
};

type PaymentMethodConfig = {
    id: number;
    type: string;
    label: string;
    bank_name: string;
    account_number: string;
    account_holder: string;
    holder_id: string;
    is_active: boolean;
    sort_order: number;
};

type OrderShowProps = {
    order: Order;
    paymentMethodConfigs: PaymentMethodConfig[];
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Billing', href: '/billing' },
    { title: 'Orders', href: '/billing/orders' },
    { title: 'Detalle', href: '#' },
];

export default function OrderShow({
    order,
    paymentMethodConfigs,
    errors,
}: OrderShowProps & { errors?: Record<string, string> }) {
    const { url } = usePage();
    const hasReloaded = useRef(false);
    const [reference, setReference] = useState('');
    const [amountCents, setAmountCents] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [selectedMethod, setSelectedMethod] = useState<string>('pago_movil');
    const [senderBank, setSenderBank] = useState('');
    const [operadora, setOperadora] = useState('');
    const [phoneDigits, setPhoneDigits] = useState('');
    const [senderId, setSenderId] = useState('');
    const [senderName, setSenderName] = useState('');
    const [senderAccountNumber, setSenderAccountNumber] = useState('');
    const [tenantRif, setTenantRif] = useState('');
    const [paymentDate, setPaymentDate] = useState('');
    const [concept, setConcept] = useState('');

    useEffect(() => {
        if (!hasReloaded.current && url.includes('refresh=1')) {
            hasReloaded.current = true;
            router.reload({ only: ['order'] });
        }
    }, [url]);

    const buyableName = order.plan?.name ?? order.resource?.name ?? 'Unknown';
    const paidCents = order.payments
        .filter((p) => p.status === 'verified')
        .reduce((sum, p) => sum + p.amount_cents, 0);
    const remainingCents = order.total_cents - paidCents;
    const isPaid = remainingCents <= 0;

    const pagoMovilConfigs = paymentMethodConfigs.filter(
        (c) => c.type === 'pago_movil' && c.is_active,
    );
    const bankTransferConfigs = paymentMethodConfigs.filter(
        (c) => c.type === 'bank_transfer' && c.is_active,
    );
    const hasMultipleMethods =
        pagoMovilConfigs.length > 0 && bankTransferConfigs.length > 0;

    const activeConfigs =
        selectedMethod === 'pago_movil'
            ? pagoMovilConfigs
            : bankTransferConfigs;

    const selectedConfigId = activeConfigs[0]?.id ?? null;

    const handleReportPayment = (e: React.FormEvent) => {
        e.preventDefault();

        if (!reference.trim() || !amountCents) {
            return;
        }

        if (
            selectedMethod === 'pago_movil' &&
            (!senderBank ||
                !operadora ||
                !phoneDigits ||
                !senderId ||
                !paymentDate)
        ) {
            return;
        }

        if (
            selectedMethod === 'bank_transfer' &&
            (!senderBank || !senderName || !senderId || !paymentDate)
        ) {
            return;
        }

        setSubmitting(true);
        router.post(
            `/billing/orders/${order.id}/payments`,
            {
                reference,
                amount_cents: Math.round(parseFloat(amountCents) * 100),
                payment_method: selectedMethod,
                payment_method_config_id: selectedConfigId,
                sender_bank: senderBank || undefined,
                sender_phone:
                    selectedMethod === 'pago_movil'
                        ? operadora && phoneDigits
                            ? operadora + phoneDigits
                            : undefined
                        : undefined,
                sender_name:
                    selectedMethod === 'bank_transfer'
                        ? senderName || undefined
                        : undefined,
                sender_account_number:
                    selectedMethod === 'bank_transfer'
                        ? senderAccountNumber || undefined
                        : undefined,
                sender_id: senderId || undefined,
                tenant_rif: tenantRif || undefined,
                payment_date: paymentDate || undefined,
                concept: concept || undefined,
            },
            { onFinish: () => setSubmitting(false) },
        );
    };

    return (
        <>
            <Head title={`Orden #${order.id}`} />

            <PageShell>
                <PageHeader
                    title={`Orden #${order.id}`}
                    description={`${buyableName} — ${formatPrice(order.total_cents)}`}
                    actions={
                        <>
                            <Button variant="outline" asChild>
                                <Link href="/billing/orders">
                                    Volver a las órdenes
                                </Link>
                            </Button>
                            <Button variant="outline" asChild>
                                <Link href="/shop">Volver a la tienda</Link>
                            </Button>
                        </>
                    }
                />

                {/* Payment Method + Bank Info (only for pending unpaid orders) */}
                {order.status === 'pending' && !isPaid && (
                    <Card data-testid="payment-method-section">
                        <CardHeader>
                            <CardTitle>¿Cómo quieres pagar?</CardTitle>
                            <CardDescription>
                                Elige el método de pago y revisa los datos de la
                                cuenta destino.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {/* Payment Method Selector */}
                            {hasMultipleMethods && (
                                <div className="space-y-3">
                                    <Label>Formas de pago</Label>
                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                        {pagoMovilConfigs.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedMethod(
                                                        'pago_movil',
                                                    );
                                                }}
                                                className={cn(
                                                    FOCUS_RING_CLASS,
                                                    'flex items-center space-x-3 rounded-lg border p-3 text-left transition-colors',
                                                    selectedMethod ===
                                                        'pago_movil'
                                                        ? 'border-primary bg-primary/5'
                                                        : 'border-border hover:border-primary/50',
                                                )}
                                                aria-pressed={
                                                    selectedMethod ===
                                                    'pago_movil'
                                                }
                                                data-testid="method-pago_movil"
                                            >
                                                <div className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-primary">
                                                    {selectedMethod ===
                                                        'pago_movil' && (
                                                        <div className="h-2 w-2 rounded-full bg-primary" />
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="font-medium">
                                                        Pago Móvil
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        Transferencia desde tu
                                                        banco móvil
                                                    </div>
                                                </div>
                                            </button>
                                        )}
                                        {bankTransferConfigs.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedMethod(
                                                        'bank_transfer',
                                                    );
                                                }}
                                                className={cn(
                                                    FOCUS_RING_CLASS,
                                                    'flex items-center space-x-3 rounded-lg border p-3 text-left transition-colors',
                                                    selectedMethod ===
                                                        'bank_transfer'
                                                        ? 'border-primary bg-primary/5'
                                                        : 'border-border hover:border-primary/50',
                                                )}
                                                aria-pressed={
                                                    selectedMethod ===
                                                    'bank_transfer'
                                                }
                                                data-testid="method-bank_transfer"
                                            >
                                                <div className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-primary">
                                                    {selectedMethod ===
                                                        'bank_transfer' && (
                                                        <div className="h-2 w-2 rounded-full bg-primary" />
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="font-medium">
                                                        Transferencia Bancaria
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        Transferencia desde tu
                                                        banco
                                                    </div>
                                                </div>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Account Destino */}
                            {activeConfigs.length > 0 && (
                                <div className="space-y-2">
                                    <Label>
                                        Realiza tu pago en cualquiera de estas
                                        cuentas
                                    </Label>
                                    <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
                                        {activeConfigs.map((config) => (
                                            <div
                                                key={config.id}
                                                className="space-y-2 rounded-lg border p-4"
                                            >
                                                <div className="font-medium">
                                                    {config.label}
                                                </div>
                                                <div className="space-y-1 text-sm">
                                                    {selectedMethod ===
                                                    'pago_movil' ? (
                                                        <>
                                                            <div className="flex justify-between gap-2">
                                                                <span className="shrink-0 text-muted-foreground">
                                                                    Banco
                                                                </span>
                                                                <span className="text-right font-medium">
                                                                    {
                                                                        config.bank_name
                                                                    }
                                                                </span>
                                                            </div>
                                                            <div className="flex justify-between gap-2">
                                                                <span className="shrink-0 text-muted-foreground">
                                                                    Teléfono
                                                                </span>
                                                                <span className="text-right font-mono">
                                                                    {
                                                                        config.account_number
                                                                    }
                                                                </span>
                                                            </div>
                                                            <div className="flex justify-between gap-2">
                                                                <span className="shrink-0 text-muted-foreground">
                                                                    RIF
                                                                </span>
                                                                <span className="text-right font-mono">
                                                                    {
                                                                        config.holder_id
                                                                    }
                                                                </span>
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <div className="flex justify-between gap-2">
                                                                <span className="shrink-0 text-muted-foreground">
                                                                    Banco
                                                                </span>
                                                                <span className="text-right font-medium">
                                                                    {
                                                                        config.bank_name
                                                                    }
                                                                </span>
                                                            </div>
                                                            <div className="flex justify-between gap-2">
                                                                <span className="shrink-0 text-muted-foreground">
                                                                    Cuenta
                                                                </span>
                                                                <span className="text-right font-mono">
                                                                    {
                                                                        config.account_number
                                                                    }
                                                                </span>
                                                            </div>
                                                            <div className="flex justify-between gap-2">
                                                                <span className="shrink-0 text-muted-foreground">
                                                                    Titular
                                                                </span>
                                                                <span className="text-right font-medium">
                                                                    {
                                                                        config.account_holder
                                                                    }
                                                                </span>
                                                            </div>
                                                            <div className="flex justify-between gap-2">
                                                                <span className="shrink-0 text-muted-foreground">
                                                                    RIF/Cédula
                                                                </span>
                                                                <span className="text-right font-mono">
                                                                    {
                                                                        config.holder_id
                                                                    }
                                                                </span>
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}

                <OrderDetailsCard order={order} paidCents={paidCents} />

                {/* Report Payment Form (only for pending unpaid orders) */}
                {order.status === 'pending' && !isPaid && (
                    <Card data-testid="payment-section">
                        <CardHeader>
                            <CardTitle>Reporta tu pago</CardTitle>
                            <CardDescription>
                                Completa los datos del pago que realizaste por{' '}
                                <strong>
                                    {formatPrice(order.total_cents)}
                                </strong>
                                .
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {errors?.order_id && (
                                <Alert variant="destructive">
                                    <AlertDescription>
                                        {errors.order_id}
                                    </AlertDescription>
                                </Alert>
                            )}

                            <form
                                onSubmit={handleReportPayment}
                                className="space-y-4"
                            >
                                <input
                                    type="hidden"
                                    name="payment_method"
                                    value={selectedMethod}
                                />
                                <div className="grid gap-4 md:grid-cols-2">
                                    <Field
                                        label="Monto pagado (Bs.)"
                                        id="amount"
                                        hint={
                                            <>
                                                Indica el monto exacto que
                                                pagaste. Restante:{' '}
                                                {formatPrice(remainingCents)}
                                            </>
                                        }
                                    >
                                        <Input
                                            id="amount"
                                            type="number"
                                            step="0.01"
                                            min="0.01"
                                            max={(remainingCents / 100).toFixed(
                                                2,
                                            )}
                                            placeholder="Ej: 80.00"
                                            value={amountCents}
                                            onChange={(e) =>
                                                setAmountCents(e.target.value)
                                            }
                                            required
                                        />
                                    </Field>

                                    <Field
                                        label="Referencia de tu transferencia"
                                        id="reference"
                                        error={errors?.reference}
                                        hint="Ingresa el número de referencia de 6-10 dígitos de tu comprobante bancario"
                                    >
                                        <Input
                                            id="reference"
                                            type="text"
                                            placeholder="Ej: 1234567890"
                                            value={reference}
                                            onChange={(e) =>
                                                setReference(e.target.value)
                                            }
                                            required
                                            pattern="[0-9]{6,10}"
                                            title="La referencia debe tener entre 6 y 10 dígitos"
                                        />
                                    </Field>
                                </div>

                                {/* Sender fields for Pago Móvil */}
                                {selectedMethod === 'pago_movil' && (
                                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                                        <Field
                                            label="Banco emisor"
                                            id="sender_bank"
                                        >
                                            <NativeSelect
                                                id="sender_bank"
                                                value={senderBank}
                                                onChange={(e) =>
                                                    setSenderBank(
                                                        e.target.value,
                                                    )
                                                }
                                                required
                                            >
                                                <option value="">
                                                    Selecciona tu banco
                                                </option>
                                                <option value="Banco de Venezuela">
                                                    Banco de Venezuela
                                                </option>
                                                <option value="Banco Mercantil">
                                                    Banco Mercantil
                                                </option>
                                                <option value="Banco Provincial">
                                                    Banco Provincial
                                                </option>
                                                <option value="Banco Nacional de Crédito">
                                                    Banco Nacional de Crédito
                                                </option>
                                                <option value="Banco del Tesoro">
                                                    Banco del Tesoro
                                                </option>
                                                <option value="Banesco">
                                                    Banesco
                                                </option>
                                                <option value="Banco Exterior">
                                                    Banco Exterior
                                                </option>
                                                <option value="Banco Caroní">
                                                    Banco Caroní
                                                </option>
                                                <option value="Banco Plaza">
                                                    Banco Plaza
                                                </option>
                                                <option value="BBVA Provincial">
                                                    BBVA Provincial
                                                </option>
                                            </NativeSelect>
                                        </Field>

                                        <div className="space-y-2">
                                            <Label htmlFor="sender_phone_operadora">
                                                Teléfono emisor
                                            </Label>
                                            <div className="flex gap-2">
                                                <NativeSelect
                                                    id="sender_phone_operadora"
                                                    value={operadora}
                                                    onChange={(e) =>
                                                        setOperadora(
                                                            e.target.value,
                                                        )
                                                    }
                                                    required
                                                    className="w-[110px]"
                                                >
                                                    <option value="">
                                                        Op.
                                                    </option>
                                                    <option value="0412">
                                                        0412
                                                    </option>
                                                    <option value="0414">
                                                        0414
                                                    </option>
                                                    <option value="0416">
                                                        0416
                                                    </option>
                                                    <option value="0424">
                                                        0424
                                                    </option>
                                                    <option value="0426">
                                                        0426
                                                    </option>
                                                </NativeSelect>
                                                <Input
                                                    id="sender_phone_digits"
                                                    type="text"
                                                    pattern="[0-9]{7}"
                                                    maxLength={7}
                                                    placeholder="1234567"
                                                    value={phoneDigits}
                                                    onChange={(e) =>
                                                        setPhoneDigits(
                                                            e.target.value
                                                                .replace(
                                                                    /\D/g,
                                                                    '',
                                                                )
                                                                .slice(0, 7),
                                                        )
                                                    }
                                                    required
                                                    className="flex-1"
                                                />
                                            </div>
                                            <p className="text-xs text-muted-foreground">
                                                Selecciona la operadora (0412,
                                                0414, 0416, 0424, 0426) e
                                                ingresa los 7 dígitos de tu
                                                número
                                            </p>
                                        </div>

                                        <Field
                                            label="Cédula/RIF"
                                            id="sender_id"
                                            hint="Cédula o RIF del titular que realizó el pago"
                                        >
                                            <Input
                                                id="sender_id"
                                                type="text"
                                                placeholder="V-12345678"
                                                value={senderId}
                                                onChange={(e) =>
                                                    setSenderId(e.target.value)
                                                }
                                                required
                                                maxLength={20}
                                            />
                                        </Field>

                                        <Field
                                            label="Fecha de pago"
                                            id="payment_date"
                                        >
                                            <Input
                                                id="payment_date"
                                                type="date"
                                                value={paymentDate}
                                                onChange={(e) =>
                                                    setPaymentDate(
                                                        e.target.value,
                                                    )
                                                }
                                                required
                                                max={
                                                    new Date()
                                                        .toISOString()
                                                        .split('T')[0]
                                                }
                                            />
                                        </Field>

                                        <Field
                                            label="Concepto (opcional)"
                                            id="concept"
                                        >
                                            <Input
                                                id="concept"
                                                type="text"
                                                placeholder="Ej: Pago plan mensual"
                                                value={concept}
                                                onChange={(e) =>
                                                    setConcept(e.target.value)
                                                }
                                                maxLength={255}
                                            />
                                        </Field>
                                    </div>
                                )}

                                {/* Sender fields for Bank Transfer */}
                                {selectedMethod === 'bank_transfer' && (
                                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                                        <Field
                                            label="Banco emisor"
                                            id="sender_bank_bt"
                                        >
                                            <NativeSelect
                                                id="sender_bank_bt"
                                                value={senderBank}
                                                onChange={(e) =>
                                                    setSenderBank(
                                                        e.target.value,
                                                    )
                                                }
                                                required
                                            >
                                                <option value="">
                                                    Selecciona tu banco
                                                </option>
                                                <option value="Banco de Venezuela">
                                                    Banco de Venezuela
                                                </option>
                                                <option value="Banco Mercantil">
                                                    Banco Mercantil
                                                </option>
                                                <option value="Banco Provincial">
                                                    Banco Provincial
                                                </option>
                                                <option value="Banco Nacional de Crédito">
                                                    Banco Nacional de Crédito
                                                </option>
                                                <option value="Banco del Tesoro">
                                                    Banco del Tesoro
                                                </option>
                                                <option value="Banesco">
                                                    Banesco
                                                </option>
                                                <option value="Banco Exterior">
                                                    Banco Exterior
                                                </option>
                                                <option value="Banco Caroní">
                                                    Banco Caroní
                                                </option>
                                                <option value="Banco Plaza">
                                                    Banco Plaza
                                                </option>
                                                <option value="BBVA Provincial">
                                                    BBVA Provincial
                                                </option>
                                            </NativeSelect>
                                        </Field>

                                        <Field
                                            label="Nombre del titular"
                                            id="sender_name"
                                            hint="Nombre del titular que realizó la transferencia"
                                        >
                                            <Input
                                                id="sender_name"
                                                type="text"
                                                placeholder="Nombre completo"
                                                value={senderName}
                                                onChange={(e) =>
                                                    setSenderName(
                                                        e.target.value,
                                                    )
                                                }
                                                required
                                                maxLength={100}
                                            />
                                        </Field>

                                        <Field
                                            label="Cédula/RIF"
                                            id="sender_id_bt"
                                            hint="Cédula o RIF del titular que realizó la transferencia"
                                        >
                                            <Input
                                                id="sender_id_bt"
                                                type="text"
                                                placeholder="V-12345678"
                                                value={senderId}
                                                onChange={(e) =>
                                                    setSenderId(e.target.value)
                                                }
                                                required
                                                maxLength={20}
                                            />
                                        </Field>

                                        <Field
                                            label="N° Cuenta origen (opcional)"
                                            id="sender_account_number"
                                            hint="Número de cuenta desde la que realizaste la transferencia (20 dígitos)"
                                        >
                                            <Input
                                                id="sender_account_number"
                                                type="text"
                                                placeholder="01020000000000000000"
                                                value={senderAccountNumber}
                                                onChange={(e) =>
                                                    setSenderAccountNumber(
                                                        e.target.value,
                                                    )
                                                }
                                                maxLength={20}
                                            />
                                        </Field>

                                        <Field
                                            label="RIF del cliente (opcional)"
                                            id="tenant_rif"
                                            hint="RIF del cliente si la transferencia es de un tercero"
                                        >
                                            <Input
                                                id="tenant_rif"
                                                type="text"
                                                placeholder="J-12345678-9"
                                                value={tenantRif}
                                                onChange={(e) =>
                                                    setTenantRif(e.target.value)
                                                }
                                                maxLength={20}
                                            />
                                        </Field>

                                        <Field
                                            label="Fecha de pago"
                                            id="payment_date_bt"
                                        >
                                            <Input
                                                id="payment_date_bt"
                                                type="date"
                                                value={paymentDate}
                                                onChange={(e) =>
                                                    setPaymentDate(
                                                        e.target.value,
                                                    )
                                                }
                                                required
                                                max={
                                                    new Date()
                                                        .toISOString()
                                                        .split('T')[0]
                                                }
                                            />
                                        </Field>

                                        <Field
                                            label="Concepto (opcional)"
                                            id="concept_bt"
                                        >
                                            <Input
                                                id="concept_bt"
                                                type="text"
                                                placeholder="Ej: Pago plan mensual"
                                                value={concept}
                                                onChange={(e) =>
                                                    setConcept(e.target.value)
                                                }
                                                maxLength={255}
                                            />
                                        </Field>
                                    </div>
                                )}

                                <SubmitButton
                                    processing={submitting}
                                    processingLabel="Enviando..."
                                    disabled={
                                        submitting ||
                                        !reference.trim() ||
                                        !amountCents ||
                                        parseFloat(amountCents) <= 0 ||
                                        (selectedMethod === 'pago_movil' &&
                                            (!senderBank ||
                                                !operadora ||
                                                !phoneDigits ||
                                                !senderId ||
                                                !paymentDate)) ||
                                        (selectedMethod === 'bank_transfer' &&
                                            (!senderBank ||
                                                !senderName ||
                                                !senderId ||
                                                !paymentDate))
                                    }
                                >
                                    Reportar Pago
                                </SubmitButton>
                            </form>
                        </CardContent>
                    </Card>
                )}

                {/* Pagos de la orden */}
                <Card>
                    <CardHeader>
                        <CardTitle>Pagos de la orden</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {order.payments.filter((p) => p.transaction_id)
                            .length === 0 ? (
                            <EmptyState title="Aún no has reportado ningún pago." />
                        ) : (
                            <div className="space-y-4">
                                {order.payments
                                    .filter((p) => p.transaction_id)
                                    .map((payment) => (
                                        <PaymentDetailsCard
                                            key={payment.id}
                                            payment={payment}
                                        />
                                    ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </PageShell>
        </>
    );
}

OrderShow.layout = {
    breadcrumbs,
};
