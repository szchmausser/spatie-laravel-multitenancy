import { Shield } from 'lucide-react';
import { EmptyState } from '@/components/shared/empty-state';
import { EntityCard, EntityGrid } from '@/components/shared/list';
import { PageHeader } from '@/components/shared/page-shell';
import { LabeledActionButton } from '@/components/shared/row-actions';
import { show } from '@/routes/settings/roles';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Roles', href: '/settings/roles' },
];

type RoleRow = {
    id: number;
    name: string;
    permissions_count: number;
    users_count: number;
};

export default function RolesIndex({ roles }: { roles: RoleRow[] }) {
    return (
        <div className="flex flex-col gap-6">
            <PageHeader
                title="Roles"
                description="View roles and their permissions in this tenant."
            />

            {roles.length === 0 ? (
                <EmptyState
                    variant="card"
                    icon={Shield}
                    title="No roles found."
                />
            ) : (
                <EntityGrid>
                    {roles.map((role) => (
                        <EntityCard
                            key={role.id}
                            title={role.name}
                            icon={Shield}
                            actions={
                                <LabeledActionButton href={show(role.id).url}>
                                    View Details
                                </LabeledActionButton>
                            }
                        >
                            <div className="flex gap-2 text-sm text-muted-foreground">
                                <span>
                                    {role.permissions_count} permissions
                                </span>
                                <span>·</span>
                                <span>{role.users_count} users</span>
                            </div>
                        </EntityCard>
                    ))}
                </EntityGrid>
            )}
        </div>
    );
}

RolesIndex.layout = {
    breadcrumbs,
};
