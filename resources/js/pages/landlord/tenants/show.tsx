import { router, Link } from '@inertiajs/react';
import {
    Building,
    Globe,
    Database,
    Calendar,
    ArrowLeft,
    Pencil,
    Trash2,
    CreditCard,
    Check,
    History,
    ShoppingCart,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { formatPrice, formatDateTime } from '@/lib/utils';
import { assign } from '@/routes/landlord/subscriptions';
import { destroy, edit, index } from '@/routes/landlord/tenants';
import type { BreadcrumbItem, Plan, Subscription } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '/admin' },
    { title: 'Tenants', href: '/admin/tenants' },
    { title: 'Details', href: '#' },
];

export default function TenantShow({
    tenant,
    subscription,
    availablePlans,
    orders = [],
}: {
    tenant: {
        id: number;
        name: string;
        domain: string;
        database: string;
        created_at: string;
    };
    subscription: Subscription;
    availablePlans: Plan[];
    orders?: Array<{
        id: number;
        total_cents: number;
        status: string;
        created_at: string;
        buyable: { name: string } | null;
        buyable_type: string;
    }>;
}) {
    const [selectedPlanId, setSelectedPlanId] = useState<number>(
        subscription?.plan_id ?? 0,
    );
    const [assignOpen, setAssignOpen] = useState(false);
    const [assignProcessing, setAssignProcessing] = useState(false);
    const [deleteProcessing, setDeleteProcessing] = useState(false);

    const handleAssign = (): void => {
        if (!selectedPlanId) {
            return;
        }

        router.post(assign(tenant.id).url, { plan_id: selectedPlanId }, {
            onStart: () => setAssignProcessing(true),
            onSuccess: () => {
                setAssignOpen(false);
                setAssignProcessing(false);
            },
            onError: (errors) => {
                setAssignProcessing(false);
                toast.error(
                    Object.values(errors)[0] ?? 'Failed to assign plan.',
                );
            },
            onFinish: () => setAssignProcessing(false),
        });
    };

    const handleDelete = (): void => {
        router.delete(destroy(tenant.id).url, {
            onStart: () => setDeleteProcessing(true),
            onError: (errors) => {
                toast.error(
                    Object.values(errors)[0] ?? 'Failed to delete tenant.',
                );
            },
            onFinish: () => setDeleteProcessing(false),
        });
    };

    const selectedPlan = availablePlans.find(
        (p) => p.id === selectedPlanId,
    );

    const currentPlan = subscription?.plan;
    const enabledFeatures = currentPlan
        ? Object.entries(currentPlan.features)
              .filter(([, on]) => on)
              .map(([k]) => k)
        : [];

    return (
        <div className="space-y-4 p-6">
            <div className="mb-6 flex items-center justify-between">
                <h1 className="w-[200px] truncate text-2xl font-bold">
                    {tenant.name}
                </h1>
                <div className="flex shrink-0 gap-2">
                    <Button variant="outline" asChild>
                        <Link href={index().url}>
                            <ArrowLeft className="h-4 w-4" />
                            Back
                        </Link>
                    </Button>
                    <Button variant="outline" asChild>
                        <Link href={edit(tenant.id).url}>
                            <Pencil className="h-4 w-4" />
                            Edit
                        </Link>
                    </Button>
                    <Button variant="outline" asChild>
                        <Link
                            href={`/admin/tenants/${tenant.id}/subscription-history`}
                        >
                            <History className="h-4 w-4" />
                            History
                        </Link>
                    </Button>
                    <Dialog>
                        <DialogTrigger asChild>
                            <Button
                                variant="destructive"
                                data-testid="delete-tenant-trigger"
                            >
                                <Trash2 className="h-4 w-4" />
                                Delete
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogTitle>Delete "{tenant.name}"?</DialogTitle>
                            <DialogDescription>
                                This will permanently delete the tenant and drop
                                its database. This action cannot be undone.
                            </DialogDescription>
                            <DialogFooter className="gap-2">
                                <DialogClose asChild>
                                    <Button variant="secondary">Cancel</Button>
                                </DialogClose>
                                <Button
                                    variant="destructive"
                                    data-testid="confirm-delete-btn"
                                    disabled={deleteProcessing}
                                    onClick={handleDelete}
                                >
                                    <Trash2 className="h-4 w-4" />
                                    Delete
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Tenant details</CardTitle>
                    <CardDescription>
                        The tenant's current configuration and database
                        information.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid gap-2">
                        <Label
                            htmlFor="name"
                            className="flex items-center gap-2"
                        >
                            <Building className="h-4 w-4" />
                            Name
                        </Label>
                        <div
                            id="name"
                            className="flex h-9 w-full min-w-0 items-center rounded-md border border-input bg-muted/30 px-3 py-1 text-base shadow-xs md:text-sm"
                        >
                            {tenant.name}
                        </div>
                    </div>
                    <div className="grid gap-2">
                        <Label
                            htmlFor="domain"
                            className="flex items-center gap-2"
                        >
                            <Globe className="h-4 w-4" />
                            Domain
                        </Label>
                        <div
                            id="domain"
                            className="flex h-9 w-full min-w-0 items-center rounded-md border border-input bg-muted/30 px-3 py-1 text-base shadow-xs md:text-sm"
                        >
                            {tenant.domain}
                        </div>
                    </div>
                    <div className="grid gap-2">
                        <Label
                            htmlFor="database"
                            className="flex items-center gap-2"
                        >
                            <Database className="h-4 w-4" />
                            Database
                        </Label>
                        <div
                            id="database"
                            className="flex h-9 w-full min-w-0 items-center rounded-md border border-input bg-muted/30 px-3 py-1 text-base shadow-xs md:text-sm"
                        >
                            {tenant.database}
                        </div>
                    </div>
                    <div className="grid gap-2">
                        <Label
                            htmlFor="created_at"
                            className="flex items-center gap-2"
                        >
                            <Calendar className="h-4 w-4" />
                            Created
                        </Label>
                        <div
                            id="created_at"
                            className="flex h-9 w-full min-w-0 items-center rounded-md border border-input bg-muted/30 px-3 py-1 text-base shadow-xs md:text-sm"
                        >
                            {formatDateTime(tenant.created_at)}
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card data-testid="subscription-card">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <CreditCard className="h-4 w-4" />
                        Subscription
                    </CardTitle>
                    <CardDescription>
                        The plan currently assigned to this tenant. Assigning a
                        new plan activates it immediately and ends any previous
                        subscription.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {currentPlan ? (
                        <div
                            className="space-y-3"
                            data-testid="current-subscription"
                        >
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <div className="text-sm text-muted-foreground">
                                        Current plan
                                    </div>
                                    <div
                                        className="text-lg font-semibold"
                                        data-testid="current-plan-name"
                                    >
                                        {currentPlan.name}
                                    </div>
                                </div>
                                <Badge
                                    variant={
                                        subscription?.status === 'active'
                                            ? 'default'
                                            : 'secondary'
                                    }
                                    data-testid="subscription-status"
                                >
                                    {subscription?.status}
                                </Badge>
                            </div>
                            <div>
                                <div className="mb-1 text-sm text-muted-foreground">
                                    Enabled features
                                </div>
                                {enabledFeatures.length > 0 ? (
                                    <ul className="flex flex-wrap gap-2">
                                        {enabledFeatures.map((f) => (
                                            <li
                                                key={f}
                                                className="flex items-center gap-1 text-sm"
                                            >
                                                <Check className="h-3.5 w-3.5 text-green-600" />
                                                <code className="text-xs">
                                                    {f}
                                                </code>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <div className="text-sm text-muted-foreground">
                                        No features enabled
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div
                            className="text-sm text-muted-foreground"
                            data-testid="no-subscription"
                        >
                            This tenant has no plan assigned. Pick one below to
                            activate.
                        </div>
                    )}

                    <div className="grid gap-2 border-t pt-2">
                        <Label
                            htmlFor="plan-select"
                            className="flex items-center gap-2"
                        >
                            <CreditCard className="h-4 w-4" />
                            Assign / change plan
                        </Label>
                        <div className="flex gap-2">
                            <select
                                id="plan-select"
                                data-testid="plan-select"
                                value={selectedPlanId}
                                onChange={(e) =>
                                    setSelectedPlanId(Number(e.target.value))
                                }
                                className="flex h-9 w-full min-w-0 items-center rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                            >
                                {selectedPlanId === 0 && (
                                    <option value={0} disabled>
                                        {availablePlans.length === 0
                                            ? 'No active plans available'
                                            : 'Select a plan'}
                                    </option>
                                )}
                                {availablePlans.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name} — Bs.{' '}
                                        {(p.price_cents / 100).toFixed(2)}
                                    </option>
                                ))}
                            </select>
                            <Dialog
                                open={assignOpen}
                                onOpenChange={setAssignOpen}
                            >
                                <DialogTrigger asChild>
                                    <Button
                                        disabled={!selectedPlanId}
                                        data-testid="assign-plan-btn"
                                    >
                                        Assign
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogTitle>Assign plan?</DialogTitle>
                                    <DialogDescription>
                                        Assigning a new plan activates it
                                        immediately and ends any previous
                                        subscription.
                                    </DialogDescription>
                                    <div className="space-y-2 text-sm">
                                        <p>
                                            <span className="text-muted-foreground">
                                                Current plan:{' '}
                                            </span>
                                            {currentPlan
                                                ? `${currentPlan.name} — ${formatPrice(currentPlan.price_cents)}`
                                                : 'No current plan'}
                                        </p>
                                        <p>
                                            <span className="text-muted-foreground">
                                                New plan:{' '}
                                            </span>
                                            {selectedPlan
                                                ? `${selectedPlan.name} — ${formatPrice(selectedPlan.price_cents)}`
                                                : 'Select a plan'}
                                        </p>
                                    </div>
                                    <DialogFooter className="gap-2">
                                        <DialogClose asChild>
                                            <Button variant="secondary">
                                                Cancel
                                            </Button>
                                        </DialogClose>
                                        <Button
                                            onClick={handleAssign}
                                            disabled={
                                                assignProcessing ||
                                                !selectedPlanId
                                            }
                                            data-testid="confirm-assign-plan-btn"
                                        >
                                            Assign
                                        </Button>
                                    </DialogFooter>
                                </DialogContent>
                            </Dialog>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card data-testid="orders-card">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <ShoppingCart className="h-4 w-4" />
                        Orders
                    </CardTitle>
                    <CardDescription>
                        Purchase orders created by this tenant.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {orders.length === 0 ? (
                        <p
                            className="text-sm text-muted-foreground"
                            data-testid="no-orders"
                        >
                            This tenant has no orders yet.
                        </p>
                    ) : (
                        <div className="space-y-3" data-testid="orders-list">
                            {orders.map((order) => (
                                <div
                                    key={order.id}
                                    className="flex items-center justify-between rounded-lg border p-3"
                                >
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium">
                                                {order.buyable?.name ??
                                                    'Unknown'}
                                            </span>
                                            <Badge
                                                variant={
                                                    order.status === 'paid'
                                                        ? 'default'
                                                        : order.status ===
                                                            'cancelled'
                                                          ? 'destructive'
                                                          : 'secondary'
                                                }
                                            >
                                                {order.status}
                                            </Badge>
                                        </div>
                                        <div className="text-sm text-muted-foreground">
                                            {formatPrice(order.total_cents)}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {formatDateTime(order.created_at)}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

TenantShow.layout = {
    breadcrumbs,
};
