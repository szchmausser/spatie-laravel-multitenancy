import { Link, router, usePage } from '@inertiajs/react';
import { LogOut } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { useInitials } from '@/hooks/use-initials';
import { useMobileNavigation } from '@/hooks/use-mobile-navigation';
import { logout } from '@/routes';
import type { User } from '@/types';

type Props = {
    user: User;
};

export function UserMenuContent({ user }: Props) {
    const cleanup = useMobileNavigation();
    const { tenant } = usePage().props;
    const getInitials = useInitials();

    const handleLogout = () => {
        cleanup();
        router.flushAll();
    };

    const roleLabel =
        user.roles?.[0] === 'owner'
            ? 'Owner'
            : user.roles?.[0] === 'tenant-admin'
              ? 'Admin'
              : user.roles?.[0] === 'member'
                ? 'Member'
                : null;

    return (
        <>
            <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-start gap-3 px-1 py-2">
                    <Avatar className="h-10 w-10 overflow-hidden rounded-full">
                        <AvatarImage src={user.avatar} alt={user.name} />
                        <AvatarFallback className="rounded-lg bg-muted text-sm font-medium text-foreground">
                            {getInitials(user.name)}
                        </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 space-y-1 text-left">
                        <p
                            className="text-sm leading-none font-semibold"
                            data-testid="user-name"
                        >
                            {user.name}
                        </p>
                        {(roleLabel || tenant?.plan_name) && (
                            <div
                                className="flex items-center gap-1.5 pt-1"
                                data-testid="user-meta"
                            >
                                {roleLabel && (
                                    <Badge variant="info">{roleLabel}</Badge>
                                )}
                                {tenant?.plan_name && (
                                    <Badge variant="success">
                                        {tenant.plan_name}
                                    </Badge>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
                <Link
                    className="block w-full cursor-pointer"
                    href={logout()}
                    as="button"
                    onClick={handleLogout}
                    data-testid="logout-button"
                >
                    <LogOut className="mr-2" />
                    Log out
                </Link>
            </DropdownMenuItem>
        </>
    );
}
