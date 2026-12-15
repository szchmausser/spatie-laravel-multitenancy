import { Head, Link } from '@inertiajs/react';
import { Activity, AlertTriangle, Check, Copy, Pencil } from 'lucide-react';
import { Fragment, useState } from 'react';
import { ServerPagination } from '@/components/landlord/pagination';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { SectionCard } from '@/components/shared/section-card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    TABLE_CLASS,
    TABLE_HEADER_CELL_CLASS,
    TABLE_HEADER_ROW_CLASS,
} from '@/lib/table-styles';
import type { DeviceShowPageProps, DeviceHeartbeat } from '@/types/models';

type Props = DeviceShowPageProps;

const OFFLINE_THRESHOLD_MINUTES = 15;

function isOnline(lastHeartbeatAt: string | null): boolean {
    if (!lastHeartbeatAt) {
        return false;
    }

    const heartbeat = new Date(lastHeartbeatAt).getTime();
    const now = Date.now();
    const diffMinutes = (now - heartbeat) / 1000 / 60;

    return diffMinutes <= OFFLINE_THRESHOLD_MINUTES;
}

function formatDateLong(dateStr: string | null): string {
    if (!dateStr) {
        return '-';
    }

    const date = new Date(dateStr);

    return date.toLocaleString('es-VE', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'America/Caracas',
    });
}

function BatteryIndicator({ level }: { level: number | null }) {
    if (level === null) {
        return <span className="text-muted-foreground">-</span>;
    }

    let color: string;

    if (level > 50) {
        color = 'bg-success';
    } else if (level >= 20) {
        color = 'bg-attention';
    } else {
        color = 'bg-destructive';
    }

    return (
        <div className="flex items-center gap-2">
            <div className="h-2.5 w-12 overflow-hidden rounded-full bg-muted">
                <div
                    className={`h-full rounded-full transition-all ${color}`}
                    style={{ width: `${level}%` }}
                />
            </div>
            <span className="text-xs font-medium tabular-nums">{level}%</span>
        </div>
    );
}

function TokenDisplay({ token }: { token: string }) {
    const [copied, setCopied] = useState(false);

    function handleCopy() {
        navigator.clipboard.writeText(token).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    }

    return (
        <div className="flex items-center gap-2">
            <code className="rounded border bg-muted px-2 py-0.5 font-mono text-xs break-all">
                {token}
            </code>
            <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleCopy}
                aria-label="Copiar token"
                title="Copiar token"
            >
                {copied ? (
                    <Check
                        className="h-4 w-4 text-success"
                        aria-hidden="true"
                    />
                ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                )}
            </Button>
        </div>
    );
}

function GapRow({ minutes }: { minutes: number }) {
    return (
        <tr className="bg-attention-surface">
            <td
                colSpan={4}
                className="px-4 py-2 text-sm text-attention-foreground"
            >
                <span className="inline-flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    Sin heartbeat por {Math.round(minutes)} minutos
                </span>
            </td>
        </tr>
    );
}

function HeartbeatRow({ hb }: { hb: DeviceHeartbeat }) {
    return (
        <tr className="border-b transition-colors last:border-0 hover:bg-muted/40">
            <td className="px-4 py-3 text-xs whitespace-nowrap tabular-nums">
                {formatDateLong(hb.created_at)}
            </td>
            <td className="px-4 py-3">
                <BatteryIndicator level={hb.battery_level} />
            </td>
            <td className="px-4 py-3 text-xs tabular-nums">
                {hb.pending_count !== null ? (
                    hb.pending_count
                ) : (
                    <span className="text-muted-foreground">-</span>
                )}
            </td>
            <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                {hb.ip ?? '-'}
            </td>
        </tr>
    );
}

export default function DeviceShow({ device, heartbeats }: Props) {
    const lastHb = device.last_heartbeat_at;
    const online = isOnline(lastHb);

    return (
        <>
            <Head title={`Dispositivo: ${device.name}`} />

            <PageShell>
                <PageHeader
                    title={device.name}
                    actions={
                        <Button asChild variant="outline">
                            <Link href={`/admin/devices/${device.id}/edit`}>
                                <Pencil
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                                Editar
                            </Link>
                        </Button>
                    }
                />

                <SectionCard title="Información del Dispositivo">
                    <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <dt className="text-sm text-muted-foreground">
                                Nombre
                            </dt>
                            <dd className="text-sm font-medium">
                                {device.name}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-sm text-muted-foreground">
                                Token
                            </dt>
                            <dd className="text-sm">
                                <TokenDisplay token={device.token} />
                            </dd>
                        </div>
                        <div>
                            <dt className="text-sm text-muted-foreground">
                                Android ID
                            </dt>
                            <dd className="font-mono text-xs text-muted-foreground">
                                {device.android_device_id ?? '-'}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-sm text-muted-foreground">
                                IP Último Heartbeat
                            </dt>
                            <dd className="font-mono text-xs text-muted-foreground">
                                {device.last_heartbeat_ip ?? '-'}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-sm text-muted-foreground">
                                Estado
                            </dt>
                            <dd>
                                <StatusBadge
                                    tone={online ? 'success' : 'muted'}
                                >
                                    {online ? 'En línea' : 'Sin conexión'}
                                </StatusBadge>
                            </dd>
                        </div>
                        <div>
                            <dt className="text-sm text-muted-foreground">
                                Activo
                            </dt>
                            <dd>
                                <StatusBadge
                                    tone={
                                        device.is_active ? 'success' : 'muted'
                                    }
                                >
                                    {device.is_active ? 'Activo' : 'Inactivo'}
                                </StatusBadge>
                            </dd>
                        </div>
                        <div>
                            <dt className="text-sm text-muted-foreground">
                                Último Heartbeat
                            </dt>
                            <dd className="text-sm">
                                {lastHb ? (
                                    formatDateLong(lastHb)
                                ) : (
                                    <span className="text-muted-foreground">
                                        Nunca
                                    </span>
                                )}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-sm text-muted-foreground">
                                Creado
                            </dt>
                            <dd className="text-sm">
                                {formatDateLong(device.created_at)}
                            </dd>
                        </div>
                    </dl>
                </SectionCard>

                <SectionCard
                    flush
                    title={
                        <>
                            Historial de Heartbeats
                            {heartbeats.total > 0 && (
                                <span className="ml-2 text-sm font-normal text-muted-foreground">
                                    ({heartbeats.total} registros)
                                </span>
                            )}
                        </>
                    }
                >
                    {heartbeats.data.length === 0 ? (
                        <EmptyState
                            icon={Activity}
                            title="No hay heartbeats registrados para este dispositivo."
                        />
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className={TABLE_CLASS}>
                                    <thead>
                                        <tr className={TABLE_HEADER_ROW_CLASS}>
                                            <th
                                                className={
                                                    TABLE_HEADER_CELL_CLASS
                                                }
                                            >
                                                Fecha/Hora
                                            </th>
                                            <th
                                                className={
                                                    TABLE_HEADER_CELL_CLASS
                                                }
                                            >
                                                Batería
                                            </th>
                                            <th
                                                className={
                                                    TABLE_HEADER_CELL_CLASS
                                                }
                                            >
                                                Pendientes
                                            </th>
                                            <th
                                                className={
                                                    TABLE_HEADER_CELL_CLASS
                                                }
                                            >
                                                IP
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {heartbeats.data.map((hb, index) => {
                                            const prevHb =
                                                index > 0
                                                    ? heartbeats.data[index - 1]
                                                    : null;
                                            const gapMinutes = prevHb
                                                ? (new Date(
                                                      prevHb.created_at,
                                                  ).getTime() -
                                                      new Date(
                                                          hb.created_at,
                                                      ).getTime()) /
                                                  60000
                                                : 0;

                                            return (
                                                <Fragment key={hb.id}>
                                                    {gapMinutes > 15 && (
                                                        <GapRow
                                                            minutes={gapMinutes}
                                                        />
                                                    )}
                                                    <HeartbeatRow hb={hb} />
                                                </Fragment>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            <ServerPagination
                                currentPage={heartbeats.current_page}
                                lastPage={heartbeats.last_page}
                                total={heartbeats.total}
                                links={heartbeats.links}
                                className="mt-0 px-6 pb-4"
                            />
                        </>
                    )}
                </SectionCard>
            </PageShell>
        </>
    );
}

DeviceShow.layout = {
    breadcrumbs: [
        { title: 'Admin', href: '/admin' },
        { title: 'Dispositivos', href: '/admin/devices' },
    ],
};
