import { Link } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import { Activity, BarChart3, CheckCircle2, ListChecks } from 'lucide-react';
import { Button } from '@/components/ui/button';

export type ReconTabKey = 'kpis' | 'pending' | 'matched' | 'stats';

const RECON_TABS: Array<{
    key: ReconTabKey;
    label: string;
    icon: LucideIcon;
    href: string;
}> = [
    {
        key: 'kpis',
        label: 'Resumen',
        icon: Activity,
        href: '/admin/reconciliation',
    },
    {
        key: 'pending',
        label: 'Pendientes',
        icon: ListChecks,
        href: '/admin/reconciliation/pending',
    },
    {
        key: 'matched',
        label: 'Conciliados',
        icon: CheckCircle2,
        href: '/admin/reconciliation/matched',
    },
    {
        key: 'stats',
        label: 'Estadísticas',
        icon: BarChart3,
        href: '/admin/reconciliation/stats',
    },
];

export function ReconTabs({ active }: { active: ReconTabKey }) {
    return (
        <div className="flex flex-wrap gap-2 border-b pb-2">
            {RECON_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = tab.key === active;

                return (
                    <Button
                        key={tab.key}
                        variant={isActive ? 'default' : 'ghost'}
                        size="sm"
                        className="gap-2"
                        asChild
                    >
                        <Link
                            href={tab.href}
                            aria-current={isActive ? 'page' : undefined}
                            data-testid={`recon-tab-${tab.key}`}
                        >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                            {tab.label}
                        </Link>
                    </Button>
                );
            })}
        </div>
    );
}
