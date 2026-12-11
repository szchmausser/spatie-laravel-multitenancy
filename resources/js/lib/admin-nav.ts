import type { LucideIcon } from 'lucide-react';
import {
    Banknote,
    Bell,
    Building,
    CreditCard,
    Download,
    KeyRound,
    LayoutDashboard,
    Settings,
    ShoppingCart,
    Smartphone,
    TrendingUp,
    Users,
    Wallet,
} from 'lucide-react';
import { create as notificationsIndex } from '@/routes/landlord/notifications';
import { index as plansIndex } from '@/routes/landlord/plans';
import { index as resourcesIndex } from '@/routes/landlord/resources';
import { index as subscriptionsIndex } from '@/routes/landlord/subscriptions';
import { index as tenantsIndex } from '@/routes/landlord/tenants';

/**
 * Single source for landlord admin navigation.
 *
 * Both the sidebar and the admin panel destinations grid render from
 * this list, so groups, titles, hrefs, and icons stay in sync. Items
 * with an `attention` marker carry live counts (payment notifications
 * pending, system alerts) that callers render as badges.
 */
export type AdminNavItem = {
    title: string;
    href: string;
    icon: LucideIcon;
    description: string;
    testId?: string;
    attention?: 'payments' | 'alerts';
};

export type AdminNavGroup = {
    label: string;
    items: AdminNavItem[];
};

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
    {
        label: 'Servicios',
        items: [
            {
                title: 'Tenants',
                description: 'Create, edit and manage tenant databases.',
                href: tenantsIndex().url,
                icon: Building,
                testId: 'admin-card-tenants',
            },
            {
                title: 'Plans',
                description: 'Define pricing tiers and feature catalogues.',
                href: plansIndex().url,
                icon: CreditCard,
                testId: 'admin-card-plans',
            },
            {
                title: 'Resources',
                description: 'Downloadable files for paid tenants.',
                href: resourcesIndex().url,
                icon: Download,
                testId: 'admin-card-resources',
            },
        ],
    },
    {
        label: 'Facturación',
        items: [
            {
                title: 'Subscriptions',
                description: 'Review every tenant subscription.',
                href: subscriptionsIndex().url,
                icon: Users,
                testId: 'admin-card-subscriptions',
            },
            {
                title: 'Sales',
                description: 'Revenue KPIs, orders, and payment trends.',
                href: '/admin/sales',
                icon: TrendingUp,
                testId: 'admin-card-sales',
            },
            {
                title: 'Orders',
                description: 'Purchase orders and payment verification.',
                href: '/admin/orders',
                icon: ShoppingCart,
                testId: 'admin-card-orders',
            },
            {
                title: 'Pagos',
                description: 'Pagos reportados por los tenants.',
                href: '/admin/payments',
                icon: Wallet,
                testId: 'admin-card-payments',
            },
            {
                title: 'Cuentas Bancarias',
                description: 'Cuentas receptoras PagoMóvil y Transferencia.',
                href: '/admin/payment-configs',
                icon: CreditCard,
                testId: 'admin-card-payment-configs',
            },
        ],
    },
    {
        label: 'Pago móvil',
        items: [
            {
                title: 'Notificaciones Bancarias',
                description: 'SMS de pago entrantes de los bancos.',
                href: '/admin/payment-notifications',
                icon: Banknote,
                testId: 'admin-card-payment-notifications',
                attention: 'payments',
            },
            {
                title: 'Conciliación',
                description: 'KPIs, pagos huérfanos y timeline.',
                href: '/admin/reconciliation',
                icon: LayoutDashboard,
                testId: 'admin-card-reconciliation',
            },
            {
                title: 'Dispositivos',
                description: 'Teléfonos que capturan notificaciones.',
                href: '/admin/devices',
                icon: Smartphone,
                testId: 'admin-card-devices',
            },
            {
                title: 'Códigos de Invitación',
                description: 'Registro de dispositivos, scoped por tenant.',
                href: '/admin/invite-codes',
                icon: KeyRound,
                testId: 'admin-card-invite-codes',
            },
        ],
    },
    {
        label: 'Sistema',
        items: [
            {
                title: 'Configuración',
                description: 'Configuraciones dinámicas del sistema.',
                href: '/admin/system-configs',
                icon: Settings,
                testId: 'admin-card-system-configs',
            },
            {
                title: 'Anuncios',
                description: 'Comunicados a los tenants.',
                href: notificationsIndex().url,
                icon: Bell,
                testId: 'admin-card-notifications',
            },
            {
                title: 'Alertas',
                description: 'Fallas y advertencias críticas.',
                href: '/admin/alerts',
                icon: Bell,
                testId: 'admin-card-alerts',
                attention: 'alerts',
            },
        ],
    },
];
