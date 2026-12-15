import { Link } from '@inertiajs/react';
import { ArrowLeft, Check, Shield, Users, X } from 'lucide-react';
import { EmptyState } from '@/components/shared/empty-state';
import { EntityCard, EntityGrid } from '@/components/shared/list';
import { PageHeader } from '@/components/shared/page-shell';
import { SectionCard } from '@/components/shared/section-card';
import { Button } from '@/components/ui/button';
import { index } from '@/routes/settings/roles';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Roles', href: '/settings/roles' },
    { title: 'Details', href: '#' },
];

export default function RolesShow({
    role,
    allPermissions,
}: {
    role: {
        id: number;
        name: string;
        permissions: Array<{ id: number; name: string }>;
        users: Array<{ id: number; name: string; email: string }>;
    };
    allPermissions: string[];
}) {
    const rolePermissions = role.permissions.map((p) => p.name);

    return (
        <div className="flex flex-col gap-6">
            <PageHeader
                title={
                    <span className="flex items-center gap-2">
                        <Shield className="h-6 w-6" aria-hidden="true" />
                        {role.name}
                    </span>
                }
                actions={
                    <Button variant="outline" asChild>
                        <Link href={index().url}>
                            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                            Back to Roles
                        </Link>
                    </Button>
                }
            />

            {/* Permissions */}
            <SectionCard
                title="Permissions"
                description={`Permissions granted to the ${role.name} role.`}
            >
                <div className="space-y-2">
                    {allPermissions.map((perm) => {
                        const granted = rolePermissions.includes(perm);

                        return (
                            <div key={perm} className="flex items-center gap-2">
                                {granted ? (
                                    <Check
                                        className="h-4 w-4 text-success"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <X
                                        className="h-4 w-4 text-muted-foreground"
                                        aria-hidden="true"
                                    />
                                )}
                                <span
                                    className={
                                        granted ? '' : 'text-muted-foreground'
                                    }
                                >
                                    {perm}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </SectionCard>

            {/* Users */}
            <div className="space-y-3">
                <div>
                    <h2 className="text-base font-semibold">
                        Users ({role.users.length})
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Users assigned to the {role.name} role.
                    </p>
                </div>
                {role.users.length === 0 ? (
                    <EmptyState
                        variant="card"
                        icon={Users}
                        title="No users with this role."
                    />
                ) : (
                    <EntityGrid>
                        {role.users.map((user) => (
                            <EntityCard
                                key={user.id}
                                title={user.name}
                                icon={Users}
                            >
                                <p className="text-sm text-muted-foreground">
                                    {user.email}
                                </p>
                            </EntityCard>
                        ))}
                    </EntityGrid>
                )}
            </div>
        </div>
    );
}

RolesShow.layout = {
    breadcrumbs,
};
