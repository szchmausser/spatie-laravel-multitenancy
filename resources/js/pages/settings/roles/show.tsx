import { Link } from '@inertiajs/react';
import { ArrowLeft, Check, Shield, Users, X } from 'lucide-react';
import { EmptyState } from '@/components/shared/empty-state';
import { ListCard, ListRow } from '@/components/shared/list';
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
            <ListCard
                title={`Users (${role.users.length})`}
                description={`Users assigned to the ${role.name} role.`}
            >
                {role.users.length === 0 ? (
                    <EmptyState icon={Users} title="No users with this role." />
                ) : (
                    role.users.map((user) => (
                        <ListRow key={user.id}>
                            <div>
                                <p className="font-medium">{user.name}</p>
                                <p className="text-sm text-muted-foreground">
                                    {user.email}
                                </p>
                            </div>
                        </ListRow>
                    ))
                )}
            </ListCard>
        </div>
    );
}

RolesShow.layout = {
    breadcrumbs,
};
