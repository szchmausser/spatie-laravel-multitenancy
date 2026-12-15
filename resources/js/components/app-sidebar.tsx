import { Link, usePage } from '@inertiajs/react';
import {
    BarChart3,
    Bell,
    LayoutGrid,
    Settings,
    Shield,
    ShoppingBag,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import {
    ATTENTION_AMBER_BADGE_CLASS,
    formatAttentionCount,
} from '@/components/landlord/attention-badges';
import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useAlertPolling } from '@/hooks/use-alert-polling';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { useNotificationPolling } from '@/hooks/use-notification-polling';
import { usePaymentNotificationPolling } from '@/hooks/use-payment-notification-polling';
import { ADMIN_NAV_GROUPS } from '@/lib/admin-nav';
import { dashboard } from '@/routes';
import type { NavItem } from '@/types';

const footerNavItems: NavItem[] = [];

export function AppSidebar() {
    const { auth, tenant, polling_interval_seconds } = usePage<{
        auth: {
            unread_notifications_count?: number;
            unread_payment_notifications_count?: number;
            unread_system_alerts_count?: number;
            unread_unread_system_alerts_count?: number;
            is_admin?: boolean;
            user?: unknown;
        };
        tenant: { is_free_tier: boolean; has_premium_zone: boolean };
        polling_interval_seconds?: number;
    }>().props;
    const { isCurrentUrl } = useCurrentUrl();
    const isAdmin = auth?.is_admin ?? false;
    const livePaymentsCount = usePaymentNotificationPolling(
        auth?.unread_payment_notifications_count ?? 0,
        isAdmin ? (polling_interval_seconds ?? 30) : 0,
    );
    const { unreadCount: liveAlertsUnreadCount } = useAlertPolling(
        auth?.unread_system_alerts_count ?? 0,
        auth?.unread_unread_system_alerts_count ??
            auth?.unread_system_alerts_count ??
            0,
        isAdmin ? (polling_interval_seconds ?? 30) : 0,
    );
    const hasPremiumZone = tenant?.has_premium_zone ?? false;

    // The "Analytics" link is shown only when the tenant's plan
    // includes the `premium-zone` feature. Currently only the
    // `premium` plan grants it. The link points to
    // `/premium/analytics`, which is gated by the
    // `feature:premium-zone` route middleware — so even if a UI bug
    // ever exposed the link to a non-eligible tenant, the server
    // would still 403.
    const showAnalytics = hasPremiumZone;

    const mainNavItems: NavItem[] = isAdmin
        ? [{ title: 'Panel', href: '/admin', icon: Shield, prefetch: false }]
        : [
              { title: 'Dashboard', href: dashboard(), icon: LayoutGrid },
              ...(showAnalytics
                  ? [
                        {
                            title: 'Analytics',
                            href: '/premium/analytics',
                            icon: BarChart3,
                        },
                    ]
                  : []),
          ];

    const unreadCount = useNotificationPolling(
        auth?.unread_notifications_count ?? 0,
        polling_interval_seconds,
        !isAdmin,
    );

    return (
        <Sidebar
            collapsible="icon"
            variant="inset"
            className={isAdmin ? 'landlord-sidebar' : undefined}
        >
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link
                                href={isAdmin ? '/admin' : dashboard()}
                                prefetch={!isAdmin}
                            >
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain
                    items={mainNavItems}
                    label={isAdmin ? 'Admin' : 'Platform'}
                />
                {isAdmin &&
                    ADMIN_NAV_GROUPS.map((group) => (
                        <SidebarGroup key={group.label} className="px-2 py-0">
                            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                            <SidebarMenu>
                                {group.items.map((item) => {
                                    const Icon = item.icon;
                                    const badge =
                                        item.attention === 'payments'
                                            ? {
                                                  count: livePaymentsCount,
                                                  label:
                                                      livePaymentsCount > 0
                                                          ? `Pagos sin procesar: ${livePaymentsCount}`
                                                          : undefined,
                                                  className:
                                                      'ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-xs font-medium text-destructive-on',
                                              }
                                            : item.attention === 'alerts'
                                              ? {
                                                    count: liveAlertsUnreadCount,
                                                    label:
                                                        liveAlertsUnreadCount >
                                                        0
                                                            ? `Alertas sin leer: ${liveAlertsUnreadCount}`
                                                            : undefined,
                                                    className: `ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-medium ${ATTENTION_AMBER_BADGE_CLASS}`,
                                                }
                                              : {
                                                    count: 0,
                                                    label: undefined,
                                                    className: '',
                                                };

                                    return (
                                        <SidebarMenuItem key={item.title}>
                                            <SidebarMenuButton
                                                asChild
                                                className={
                                                    isCurrentUrl(item.href)
                                                        ? 'border-l-2 border-l-primary pl-2'
                                                        : 'border-l-2 border-l-transparent pl-2'
                                                }
                                                isActive={isCurrentUrl(
                                                    item.href,
                                                )}
                                                tooltip={{
                                                    children: item.title,
                                                }}
                                            >
                                                <Link
                                                    href={item.href}
                                                    prefetch={false}
                                                    aria-label={badge.label}
                                                >
                                                    <Icon />
                                                    <span>{item.title}</span>
                                                    {badge.count > 0 && (
                                                        <span
                                                            className={
                                                                badge.className
                                                            }
                                                        >
                                                            {formatAttentionCount(
                                                                badge.count,
                                                            )}
                                                        </span>
                                                    )}
                                                </Link>
                                            </SidebarMenuButton>
                                        </SidebarMenuItem>
                                    );
                                })}
                            </SidebarMenu>
                        </SidebarGroup>
                    ))}
                {!isAdmin && (
                    <SidebarGroup className="px-2 py-0">
                        <SidebarGroupLabel>Account</SidebarGroupLabel>
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <SidebarMenuButton
                                    asChild
                                    isActive={isCurrentUrl('/settings')}
                                    tooltip={{ children: 'Settings' }}
                                >
                                    <Link href="/settings/profile" prefetch>
                                        <Settings />
                                        <span>Settings</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                            <SidebarMenuItem>
                                <SidebarMenuButton
                                    asChild
                                    isActive={isCurrentUrl('/notifications')}
                                    tooltip={{ children: 'Notificaciones' }}
                                >
                                    <Link
                                        href="/notifications"
                                        prefetch={false}
                                    >
                                        <Bell />
                                        <span>Notificaciones</span>
                                        {unreadCount > 0 && (
                                            <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-xs font-medium text-destructive-on">
                                                {unreadCount > 99
                                                    ? '99+'
                                                    : unreadCount}
                                            </span>
                                        )}
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                            <SidebarMenuItem>
                                <SidebarMenuButton
                                    asChild
                                    isActive={isCurrentUrl('/shop')}
                                    tooltip={{ children: 'Shop' }}
                                >
                                    <Link href="/shop" prefetch>
                                        <ShoppingBag />
                                        <span>Shop</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarGroup>
                )}
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
