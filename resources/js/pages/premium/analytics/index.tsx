import { Head } from '@inertiajs/react';
import { Users, Activity, DollarSign, TrendingUp, Lock } from 'lucide-react';
import { PageHeader, PageShell } from '@/components/shared/page-shell';
import { SectionCard } from '@/components/shared/section-card';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type Stats = {
    total_users: number;
    active_sessions: number;
    revenue: number;
};

export default function PremiumAnalytics({ stats }: { stats: Stats }) {
    return (
        <>
            <Head title="Premium Analytics" />

            <PageShell>
                <PageHeader
                    title="Premium Analytics"
                    description={
                        <span className="inline-flex flex-wrap items-center gap-2">
                            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                                Protected by the{' '}
                                <code className="text-xs">premium-zone</code>{' '}
                                feature.
                            </span>
                        </span>
                    }
                    meta={
                        <Badge variant="default" data-testid="premium-badge">
                            Premium
                        </Badge>
                    }
                />

                <div className="grid gap-4 md:grid-cols-3">
                    <Card data-testid="stat-card-users">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">
                                Total users
                            </CardTitle>
                            <Users
                                className="h-4 w-4 text-muted-foreground"
                                aria-hidden="true"
                            />
                        </CardHeader>
                        <CardContent>
                            <div
                                className="text-2xl font-bold"
                                data-testid="stat-users"
                            >
                                {stats.total_users.toLocaleString()}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                +12% from last month
                            </p>
                        </CardContent>
                    </Card>

                    <Card data-testid="stat-card-sessions">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">
                                Active sessions
                            </CardTitle>
                            <Activity
                                className="h-4 w-4 text-muted-foreground"
                                aria-hidden="true"
                            />
                        </CardHeader>
                        <CardContent>
                            <div
                                className="text-2xl font-bold"
                                data-testid="stat-sessions"
                            >
                                {stats.active_sessions.toLocaleString()}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Last 24 hours
                            </p>
                        </CardContent>
                    </Card>

                    <Card data-testid="stat-card-revenue">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">
                                Revenue (MTD)
                            </CardTitle>
                            <DollarSign
                                className="h-4 w-4 text-muted-foreground"
                                aria-hidden="true"
                            />
                        </CardHeader>
                        <CardContent>
                            <div
                                className="text-2xl font-bold"
                                data-testid="stat-revenue"
                            >
                                ${stats.revenue.toLocaleString()}
                            </div>
                            <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                <TrendingUp
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                />
                                +8% from last month
                            </p>
                        </CardContent>
                    </Card>
                </div>

                <SectionCard
                    title="Welcome to your premium dashboard"
                    description={
                        <>
                            This page is only visible to tenants whose
                            subscription includes the{' '}
                            <code className="text-xs">premium-zone</code>{' '}
                            feature. If you can see this, the feature middleware
                            allowed you through.
                        </>
                    }
                >
                    <p className="text-sm text-muted-foreground">
                        Real charts and exports will land here. For now this is
                        a smoke test: if you see this page rendered, the
                        assignment flow works end-to-end.
                    </p>
                </SectionCard>
            </PageShell>
        </>
    );
}
