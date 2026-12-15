import { Head } from '@inertiajs/react';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { PlaceholderPattern } from '@/components/ui/placeholder-pattern';
import { dashboard } from '@/routes';

export default function Dashboard() {
    return (
        <>
            <Head title="Dashboard" />
            <PageShell>
                <PageHeader title="Dashboard" />
                <div className="grid auto-rows-min gap-4 md:grid-cols-3">
                    <div className="relative aspect-video overflow-hidden rounded-lg border border-border">
                        <PlaceholderPattern className="absolute inset-0 size-full stroke-muted-foreground/20" />
                    </div>
                    <div className="relative aspect-video overflow-hidden rounded-lg border border-border">
                        <PlaceholderPattern className="absolute inset-0 size-full stroke-muted-foreground/20" />
                    </div>
                    <div className="relative aspect-video overflow-hidden rounded-lg border border-border">
                        <PlaceholderPattern className="absolute inset-0 size-full stroke-muted-foreground/20" />
                    </div>
                </div>
                <div className="relative min-h-[100vh] flex-1 overflow-hidden rounded-lg border border-border md:min-h-min">
                    <PlaceholderPattern className="absolute inset-0 size-full stroke-muted-foreground/20" />
                </div>
            </PageShell>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
