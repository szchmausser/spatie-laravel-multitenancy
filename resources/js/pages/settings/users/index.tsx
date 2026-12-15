import { Link, router } from '@inertiajs/react';
import { Eye, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { ListCard, ListRow } from '@/components/shared/list';
import { PageHeader } from '@/components/shared/page-shell';
import { LabeledActionButton } from '@/components/shared/row-actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/ui/status-badge';
import { create, show, edit, destroy } from '@/routes/settings/users';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Users', href: '/settings/users' },
];

type UserRow = {
    id: number;
    name: string;
    email: string;
    roles: Array<{ id: number; name: string }>;
};

type PaginatedUsers = {
    data: UserRow[];
    links: Array<{ url: string | null; label: string; active: boolean }>;
};

export default function UsersIndex({
    users,
    search: initialSearch,
}: {
    users: PaginatedUsers;
    search?: string;
}) {
    const [search, setSearch] = useState(initialSearch ?? '');
    const [deletingId, setDeletingId] = useState<number | null>(null);

    const handleSearch = (value: string) => {
        setSearch(value);
        router.get(
            '/settings/users',
            { search: value },
            { preserveState: true, replace: true },
        );
    };

    return (
        <div className="flex flex-col gap-6">
            <PageHeader
                title="Users"
                description="Manage users in this tenant."
                actions={
                    <Button asChild data-testid="create-user-btn">
                        <Link href={create().url}>
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            Create User
                        </Link>
                    </Button>
                }
            />

            <div>
                <Input
                    type="text"
                    aria-label="Search users"
                    placeholder="Search by name or email..."
                    value={search}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="max-w-sm"
                    data-testid="search-input"
                />
            </div>

            <ListCard>
                {users.data.length === 0 ? (
                    <EmptyState icon={Users} title="No users found." />
                ) : (
                    users.data.map((user) => (
                        <ListRow
                            key={user.id}
                            testId={`user-row-${user.id}`}
                            actions={
                                <>
                                    <LabeledActionButton
                                        icon={Pencil}
                                        href={edit(user.id).url}
                                        testId={`edit-user-btn-${user.id}`}
                                    >
                                        Edit
                                    </LabeledActionButton>
                                    <LabeledActionButton
                                        icon={Eye}
                                        href={show(user.id).url}
                                        testId={`view-user-btn-${user.id}`}
                                    >
                                        View
                                    </LabeledActionButton>
                                    <ConfirmDialog
                                        trigger={
                                            <Button
                                                variant="destructive"
                                                size="icon"
                                                aria-label={`Delete ${user.name}`}
                                                data-testid={`delete-user-btn-${user.id}`}
                                            >
                                                <Trash2
                                                    className="h-4 w-4"
                                                    aria-hidden="true"
                                                />
                                            </Button>
                                        }
                                        title="Are you sure you want to delete this user?"
                                        description="This action cannot be undone. The user will be permanently removed from this tenant."
                                        confirmLabel="Delete"
                                        confirmingLabel="Deleting..."
                                        cancelLabel="Cancel"
                                        confirmTestId={`confirm-delete-user-btn-${user.id}`}
                                        processing={deletingId === user.id}
                                        onConfirm={(close) => {
                                            router.delete(
                                                destroy(user.id).url,
                                                {
                                                    preserveScroll: true,
                                                    onStart: () =>
                                                        setDeletingId(user.id),
                                                    onSuccess: () => close(),
                                                    onFinish: () =>
                                                        setDeletingId(null),
                                                },
                                            );
                                        }}
                                    />
                                </>
                            }
                        >
                            <div className="space-y-1">
                                <p
                                    className="flex items-center gap-2 font-medium"
                                    data-testid={`user-name-${user.id}`}
                                >
                                    <Users
                                        className="h-4 w-4 text-muted-foreground"
                                        aria-hidden="true"
                                    />
                                    {user.name}
                                </p>
                                <p
                                    className="text-sm text-muted-foreground"
                                    data-testid={`user-email-${user.id}`}
                                >
                                    {user.email}
                                </p>
                                <div className="mt-1 flex items-center gap-2">
                                    <StatusBadge tone="muted">
                                        {user.roles.length > 0
                                            ? user.roles[0].name
                                            : 'No role'}
                                    </StatusBadge>
                                </div>
                            </div>
                        </ListRow>
                    ))
                )}
            </ListCard>

            {users.links.length > 3 && (
                <div className="flex justify-center gap-1">
                    {users.links.map((link) =>
                        link.url ? (
                            <Button
                                key={link.label}
                                variant={link.active ? 'default' : 'outline'}
                                size="sm"
                                asChild
                            >
                                <Link href={link.url} preserveState>
                                    {link.label}
                                </Link>
                            </Button>
                        ) : (
                            <span
                                key={link.label}
                                className="px-3 py-1 text-sm text-muted-foreground"
                            >
                                {link.label}
                            </span>
                        ),
                    )}
                </div>
            )}
        </div>
    );
}

UsersIndex.layout = {
    breadcrumbs,
};
