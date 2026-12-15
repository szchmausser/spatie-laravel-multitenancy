import { Link, router } from '@inertiajs/react';
import { ArrowLeft, Mail, Pencil, Shield, Trash2, User } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Field } from '@/components/shared/field';
import { PageHeader } from '@/components/shared/page-shell';
import { SectionCard } from '@/components/shared/section-card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { StatusBadge } from '@/components/ui/status-badge';
import { edit, index, assignRole, destroy } from '@/routes/settings/users';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Users', href: '/settings/users' },
    { title: 'Details', href: '#' },
];

export default function UsersShow({
    user,
    allRoles,
    currentUser,
}: {
    user: {
        id: number;
        name: string;
        email: string;
        roles: Array<{ id: number; name: string }>;
    };
    allRoles: Array<{ id: number; name: string }>;
    currentUser: { id: number; roles: Array<{ name: string }> };
}) {
    const [deleting, setDeleting] = useState(false);
    const currentRoleName = user.roles[0]?.name ?? null;
    const isOwner = user.roles.some((r) => r.name === 'owner');
    const isTenantAdmin = user.roles.some((r) => r.name === 'tenant-admin');
    const isSelf = user.id === currentUser.id;
    const currentUserIsTenantAdmin = currentUser.roles.some(
        (r) => r.name === 'tenant-admin',
    );

    // Can this user's role be changed?
    const canChangeRole =
        !isSelf && !isOwner && !(isTenantAdmin && currentUserIsTenantAdmin);

    const handleAssignRole = (roleName: string) => {
        router.post(
            assignRole(user.id).url,
            { role: roleName },
            { preserveScroll: true },
        );
    };

    return (
        <div className="flex flex-col gap-6">
            <PageHeader
                title={user.name}
                actions={
                    <>
                        <Button variant="outline" asChild>
                            <Link href={index().url}>
                                <ArrowLeft
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                                Back
                            </Link>
                        </Button>
                        <Button variant="outline" asChild>
                            <Link href={edit(user.id).url}>
                                <Pencil
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                                Edit
                            </Link>
                        </Button>
                        <ConfirmDialog
                            trigger={
                                <Button
                                    variant="destructive"
                                    data-testid="delete-user-btn"
                                >
                                    <Trash2
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                    Delete
                                </Button>
                            }
                            title="Are you sure you want to delete this user?"
                            description="This action cannot be undone. The user will be permanently removed from this tenant."
                            confirmLabel="Delete"
                            confirmingLabel="Deleting..."
                            cancelLabel="Cancel"
                            confirmTestId="confirm-delete-user-btn"
                            processing={deleting}
                            onConfirm={(close) => {
                                router.delete(destroy(user.id).url, {
                                    preserveScroll: true,
                                    onStart: () => setDeleting(true),
                                    onSuccess: () => close(),
                                    onFinish: () => setDeleting(false),
                                });
                            }}
                        />
                    </>
                }
            />

            <SectionCard
                title="User details"
                description="Information for this user in the current tenant."
                contentClassName="space-y-4"
            >
                <Field
                    label="Name"
                    id="name"
                    icon={<User className="h-4 w-4" aria-hidden="true" />}
                >
                    <div className="flex h-9 w-full min-w-0 items-center rounded-md border border-input bg-muted/30 px-3 py-1 text-sm shadow-xs">
                        {user.name}
                    </div>
                </Field>
                <Field
                    label="Email"
                    id="email"
                    icon={<Mail className="h-4 w-4" aria-hidden="true" />}
                >
                    <div className="flex h-9 w-full min-w-0 items-center rounded-md border border-input bg-muted/30 px-3 py-1 text-sm shadow-xs">
                        {user.email}
                    </div>
                </Field>
            </SectionCard>

            {/* Roles Management */}
            <SectionCard
                title="Roles"
                description={
                    canChangeRole
                        ? 'Select a role to assign. This replaces the current role.'
                        : isSelf
                          ? 'You cannot change your own role.'
                          : isOwner
                            ? 'Owner role is immutable.'
                            : 'You cannot change this role.'
                }
                contentClassName="space-y-4"
            >
                {/* Current role badge */}
                {currentRoleName ? (
                    <div className="flex items-center gap-2">
                        <Label className="whitespace-nowrap">
                            Current role:
                        </Label>
                        <StatusBadge tone="neutral" className="gap-1">
                            <Shield className="h-3 w-3" aria-hidden="true" />
                            {currentRoleName}
                        </StatusBadge>
                    </div>
                ) : (
                    <p className="text-muted-foreground">No role assigned.</p>
                )}

                {/* Role selector - only shown if role can be changed */}
                {canChangeRole && (
                    <div className="flex items-center gap-2">
                        <Label
                            htmlFor="assign-role"
                            className="whitespace-nowrap"
                        >
                            Change role:
                        </Label>
                        <Select
                            value={currentRoleName ?? ''}
                            onValueChange={handleAssignRole}
                        >
                            <SelectTrigger
                                id="assign-role"
                                className="w-[200px]"
                                data-testid="assign-role-select"
                            >
                                <SelectValue placeholder="Select a role..." />
                            </SelectTrigger>
                            <SelectContent>
                                {allRoles
                                    .filter((r) => r.name !== 'owner')
                                    .map((role) => (
                                        <SelectItem
                                            key={role.id}
                                            value={role.name}
                                            data-testid={`role-option-${role.name}`}
                                        >
                                            {role.name}
                                        </SelectItem>
                                    ))}
                            </SelectContent>
                        </Select>
                    </div>
                )}
            </SectionCard>
        </div>
    );
}

UsersShow.layout = {
    breadcrumbs,
};
