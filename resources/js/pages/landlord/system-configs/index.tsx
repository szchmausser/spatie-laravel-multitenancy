import { Head, router, usePage } from '@inertiajs/react';
import {
    Banknote,
    Code,
    CreditCard,
    Cpu,
    Pencil,
    Settings,
    Smartphone,
    Zap,
} from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { IconActionButton } from '@/components/shared/row-actions';
import { SectionCard } from '@/components/shared/section-card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { update } from '@/routes/landlord/admin/system-configs';
import type { SystemConfig } from '@/types/models';
import type { BreadcrumbItem } from '@/types/navigation';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Configuración del Sistema', href: '/admin/system-configs' },
];

type GroupedConfigs = Record<string, SystemConfig[]>;

type ChannelOption = {
    value: string;
    label: string;
};

type PageProps = {
    groups: GroupedConfigs;
    availableChannels: ChannelOption[];
    errors?: Record<string, string>;
};

const groupMeta: Record<
    string,
    { label: string; description: string; icon: typeof Settings }
> = {
    admin: {
        label: 'Admin',
        description: 'Configuración general del panel de administración',
        icon: Settings,
    },
    payment: {
        label: 'Pagos',
        description: 'Expiración de órdenes',
        icon: CreditCard,
    },
    reconciliation: {
        label: 'Conciliación',
        description: 'Conciliación de notificaciones bancarias con pagos',
        icon: Banknote,
    },
    regex: {
        label: 'Expresiones Regulares',
        description: 'Patrones de parseo para notificaciones bancarias',
        icon: Code,
    },
    device: {
        label: 'Dispositivos',
        description: 'Latidos y retención de datos del dispositivo Android',
        icon: Smartphone,
    },
};

const typeLabel: Record<string, string> = {
    string: 'Texto',
    integer: 'Entero',
    boolean: 'Booleano',
    json: 'JSON',
};

const typeVariant: Record<
    string,
    'default' | 'secondary' | 'outline' | 'destructive'
> = {
    string: 'secondary',
    integer: 'default',
    boolean: 'outline',
    json: 'secondary',
};

function formatValue(config: SystemConfig): string {
    if (config.type === 'boolean') {
        return config.value === '1' || config.value === 'true'
            ? 'Activado'
            : 'Desactivado';
    }

    if (config.type === 'json') {
        try {
            const parsed = JSON.parse(config.value);

            if (Array.isArray(parsed)) {
                return parsed.length === 0 ? 'Vacío' : parsed.join(', ');
            }

            return config.value;
        } catch {
            return config.value;
        }
    }

    if (config.type === 'integer') {
        const num = parseInt(config.value, 10);

        if (config.key.includes('_minutes')) {
            return `${num} min`;
        }

        if (config.key.includes('_hours')) {
            return `${num} h`;
        }

        if (config.key.includes('_seconds')) {
            return `${num} seg`;
        }

        if (config.key.includes('_days')) {
            return `${num} días`;
        }

        return config.value;
    }

    // Truncate long regex for display
    if (config.key.startsWith('regex_') && config.value.length > 60) {
        return config.value.substring(0, 57) + '...';
    }

    return config.value;
}

function EditDialog({
    config,
    open,
    onOpenChange,
}: {
    config: SystemConfig | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const { errors, availableChannels } = usePage<PageProps>().props;
    const isRegex = config?.key.startsWith('regex_');
    const isShadowChannels =
        config?.key === 'reconciliation.shadow_mode_channels';
    const inputType = config?.type === 'integer' ? 'number' : 'text';

    const [stringValue, setStringValue] = useState(config?.value ?? '');
    const [booleanValue, setBooleanValue] = useState(
        config?.value === '1' || config?.value === 'true',
    );
    const [selectedChannels, setSelectedChannels] = useState<string[]>(
        isShadowChannels
            ? (() => {
                  try {
                      return JSON.parse(config?.value ?? '[]');
                  } catch {
                      return [];
                  }
              })()
            : [],
    );
    const [processing, setProcessing] = useState(false);
    const [confirming, setConfirming] = useState(false);

    const toggleChannel = (value: string) => {
        setSelectedChannels((prev) =>
            prev.includes(value)
                ? prev.filter((v) => v !== value)
                : [...prev, value],
        );
    };

    function handleSubmit() {
        if (!config) {
            return;
        }

        if (isRegex && stringValue !== config.value && !confirming) {
            setConfirming(true);

            return;
        }

        setProcessing(true);

        const value =
            config.type === 'boolean'
                ? booleanValue
                    ? '1'
                    : '0'
                : isShadowChannels
                  ? JSON.stringify(selectedChannels)
                  : stringValue;

        router.put(
            update(config.id).url,
            { value },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setConfirming(false);
                    onOpenChange(false);
                    setProcessing(false);
                },
                onError: () => {
                    setProcessing(false);
                },
            },
        );
    }

    if (!config) {
        return null;
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (!nextOpen) {
                    setConfirming(false);
                }

                onOpenChange(nextOpen);
            }}
        >
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Editar configuración</DialogTitle>
                    <DialogDescription>
                        Actualizar valor de{' '}
                        <code className="rounded bg-muted px-1 py-0.5 font-mono text-sm">
                            {config.key}
                        </code>
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label>Clave</Label>
                        <code className="block rounded-md border bg-muted px-3 py-2 font-mono text-sm text-muted-foreground">
                            {config.key}
                        </code>
                    </div>

                    {config.description && (
                        <div className="space-y-2">
                            <Label>Descripción</Label>
                            <p className="rounded-md border bg-muted/50 px-3 py-2 text-sm leading-relaxed text-muted-foreground">
                                {config.description}
                            </p>
                        </div>
                    )}

                    <div className="space-y-2">
                        <Label htmlFor="value">Valor</Label>
                        {config.type === 'boolean' ? (
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id="value"
                                    data-testid="input-value"
                                    checked={booleanValue}
                                    onCheckedChange={(checked) =>
                                        setBooleanValue(checked === true)
                                    }
                                />
                                <Label
                                    htmlFor="value"
                                    className="cursor-pointer"
                                >
                                    Activo
                                </Label>
                            </div>
                        ) : isShadowChannels ? (
                            <div
                                className="flex flex-wrap gap-4"
                                data-testid="shadow-channels-edit"
                            >
                                {availableChannels.map((channel) => (
                                    <div
                                        key={channel.value}
                                        className="flex items-center gap-2"
                                    >
                                        <Checkbox
                                            id={`shadow-${channel.value}`}
                                            checked={selectedChannels.includes(
                                                channel.value,
                                            )}
                                            onCheckedChange={() =>
                                                toggleChannel(channel.value)
                                            }
                                            data-testid={`shadow-channel-${channel.value}`}
                                        />
                                        <Label
                                            htmlFor={`shadow-${channel.value}`}
                                            className="cursor-pointer"
                                        >
                                            {channel.label}
                                        </Label>
                                    </div>
                                ))}
                            </div>
                        ) : isRegex ? (
                            <Textarea
                                id="value"
                                data-testid="input-value"
                                value={stringValue}
                                onChange={(e) => setStringValue(e.target.value)}
                                className="h-24 font-mono text-xs"
                            />
                        ) : (
                            <Input
                                id="value"
                                data-testid="input-value"
                                type={inputType}
                                value={stringValue}
                                onChange={(e) => setStringValue(e.target.value)}
                            />
                        )}
                        {errors.value && (
                            <p
                                role="alert"
                                className="text-sm text-destructive"
                            >
                                {errors.value}
                            </p>
                        )}
                    </div>

                    {confirming && (
                        <Alert variant="attention">
                            <AlertTitle>
                                Confirmar cambio de expresión regular
                            </AlertTitle>
                            <AlertDescription>
                                <p>
                                    <span className="font-medium">Clave: </span>
                                    <code className="font-mono break-all">
                                        {config.key}
                                    </code>
                                </p>
                                <p>
                                    <span className="font-medium">
                                        Valor actual:{' '}
                                    </span>
                                    <code className="font-mono break-all">
                                        {config.value}
                                    </code>
                                </p>
                                <p>
                                    <span className="font-medium">
                                        Nuevo valor:{' '}
                                    </span>
                                    <code className="font-mono break-all">
                                        {stringValue}
                                    </code>
                                </p>
                                <p>
                                    Advertencia: este cambio afecta el análisis
                                    de los SMS bancarios.
                                </p>
                            </AlertDescription>
                        </Alert>
                    )}
                </div>

                <DialogFooter>
                    {confirming ? (
                        <>
                            <Button
                                variant="outline"
                                onClick={() => setConfirming(false)}
                                disabled={processing}
                            >
                                Volver
                            </Button>
                            <Button
                                onClick={handleSubmit}
                                loading={processing}
                                loadingText="Guardando..."
                                data-testid="confirm-save-config-btn"
                            >
                                Confirmar guardar
                            </Button>
                        </>
                    ) : (
                        <>
                            <Button
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                            >
                                Cancelar
                            </Button>
                            <Button
                                onClick={handleSubmit}
                                loading={processing}
                                loadingText="Guardando..."
                                data-testid="save-config-btn"
                            >
                                Guardar
                            </Button>
                        </>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function SystemConfigsIndex({ groups }: PageProps) {
    const [editConfig, setEditConfig] = useState<SystemConfig | null>(null);
    const [dialogOpen, setDialogOpen] = useState(false);

    const groupKeys = Object.keys(groups);

    function openEdit(config: SystemConfig) {
        setEditConfig(config);
        setDialogOpen(true);
    }

    return (
        <>
            <Head title="Configuración del Sistema" />

            <PageShell density="dense">
                <PageHeader
                    title="Configuración del Sistema"
                    description="Parámetros operacionales del sistema"
                />

                {groupKeys.length === 0 ? (
                    <EmptyState
                        variant="card"
                        icon={Settings}
                        title="No hay configuraciones del sistema."
                    />
                ) : (
                    <div className="flex flex-col gap-4">
                        {groupKeys.map((group) => {
                            const meta = groupMeta[group] ?? {
                                label: group,
                                description: '',
                                icon: Cpu,
                            };
                            const Icon = meta.icon;

                            return (
                                <SectionCard
                                    key={group}
                                    flush
                                    title={
                                        <span className="flex items-center gap-2">
                                            <Icon
                                                className="h-4 w-4 text-muted-foreground"
                                                aria-hidden="true"
                                            />
                                            {meta.label}
                                        </span>
                                    }
                                    description={meta.description}
                                >
                                    <div className="divide-y">
                                        {groups[group].map((config) => (
                                            <div
                                                key={config.id}
                                                className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
                                            >
                                                <div className="min-w-0 flex-1 space-y-1">
                                                    <div className="flex items-center gap-2">
                                                        <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs font-medium">
                                                            {config.key
                                                                .split('.')
                                                                .pop()}
                                                        </code>
                                                        <Badge
                                                            variant={
                                                                typeVariant[
                                                                    config.type
                                                                ] ?? 'secondary'
                                                            }
                                                            className="text-xs"
                                                        >
                                                            {typeLabel[
                                                                config.type
                                                            ] ?? config.type}
                                                        </Badge>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                        {config.type ===
                                                        'boolean' ? (
                                                            <span
                                                                className={`inline-block h-2 w-2 rounded-full ${
                                                                    config.value ===
                                                                        '1' ||
                                                                    config.value ===
                                                                        'true'
                                                                        ? 'bg-primary'
                                                                        : 'bg-muted-foreground/30'
                                                                }`}
                                                            />
                                                        ) : config.key.startsWith(
                                                              'regex_',
                                                          ) ? (
                                                            <Zap
                                                                className="h-3 w-3 text-attention"
                                                                aria-hidden="true"
                                                            />
                                                        ) : config.type ===
                                                          'json' ? (
                                                            <span className="inline-block h-2 w-2 rounded-full bg-foreground/60" />
                                                        ) : null}
                                                        <span className="truncate">
                                                            {formatValue(
                                                                config,
                                                            )}
                                                        </span>
                                                    </div>
                                                    {config.description && (
                                                        <p className="line-clamp-3 text-xs text-muted-foreground/70">
                                                            {config.description}
                                                        </p>
                                                    )}
                                                </div>
                                                <IconActionButton
                                                    label={`Editar ${config.key}`}
                                                    icon={Pencil}
                                                    onClick={() =>
                                                        openEdit(config)
                                                    }
                                                    testId={`edit-config-${config.id}`}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </SectionCard>
                            );
                        })}
                    </div>
                )}
            </PageShell>

            <EditDialog
                key={editConfig?.id ?? 'closed'}
                config={editConfig}
                open={dialogOpen}
                onOpenChange={(open) => {
                    setDialogOpen(open);

                    if (!open) {
                        setTimeout(() => setEditConfig(null), 200);
                    }
                }}
            />
        </>
    );
}

SystemConfigsIndex.layout = {
    breadcrumbs,
};
