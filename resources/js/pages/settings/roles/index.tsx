import { Shield } from 'lucide-react';
import { EmptyState } from '@/components/shared/empty-state';
import { ListCard, ListRow } from '@/components/shared/list';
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

            <ListCard>
                {roles.length === 0 ? (
                    <EmptyState icon={Shield} title="No roles found." />
                ) : (
                    roles.map((role) => (
                        <ListRow
                            key={role.id}
                            actions={
                                <LabeledActionButton href={show(role.id).url}>
                                    View Details
                                </LabeledActionButton>
                            }
                        >
                            <div className="space-y-1">
                                <p className="flex items-center gap-2 font-medium">
                                    <Shield
                                        className="h-4 w-4 text-muted-foreground"
                                        aria-hidden="true"
                                    />
                                    {role.name}
                                </p>
                                <div className="flex gap-2 text-sm text-muted-foreground">
                                    <span>
                                        {role.permissions_count} permissions
                                    </span>
                                    <span>·</span>
                                    <span>{role.users_count} users</span>
                                </div>
                            </div>
                        </ListRow>
                    ))
                )}
            </ListCard>
        </div>
    );
}

RolesIndex.layout = {
    breadcrumbs,
};
