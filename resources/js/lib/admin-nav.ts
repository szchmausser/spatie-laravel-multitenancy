import type { LucideIcon } from 'lucide-react';
import {
    AlertTriangle,
    Banknote,
    Building,
    CreditCard,
    Download,
    KeyRound,
    LayoutDashboard,
    Megaphone,
    Settings,
    ShoppingCart,
    Smartphone,
    Tags,
    TrendingUp,
    Users,
    Wallet,
} from 'lucide-react';
import { create as notificationsIndex } from '@/routes/landlord/notifications';
import { index as plansIndex } from '@/routes/landlord/plans';
import { index as resourcesIndex } from '@/routes/landlord/resources';
import { index as subscriptionsIndex } from '@/routes/landlord/subscriptions';
import { index as taxonomiesIndex } from '@/routes/landlord/taxonomies';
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
                title: 'Inquilinos',
                description:
                    'Crear, editar y gestionar bases de datos de inquilinos.',
                href: tenantsIndex().url,
                icon: Building,
                testId: 'admin-card-tenants',
            },
            {
                title: 'Planes',
                description:
                    'Define niveles de precio y catálogos de funciones.',
                href: plansIndex().url,
                icon: CreditCard,
                testId: 'admin-card-plans',
            },
            {
                title: 'Recursos',
                description: 'Archivos descargables para inquilinos pagos.',
                href: resourcesIndex().url,
                icon: Download,
                testId: 'admin-card-resources',
            },
            {
                title: 'Anuncios',
                description: 'Comunicados a los inquilinos.',
                href: notificationsIndex().url,
                icon: Megaphone,
                testId: 'admin-card-notifications',
            },
        ],
    },
    {
        label: 'Facturación',
        items: [
            {
                title: 'Suscripciones',
                description: 'Revisa cada suscripción de inquilino.',
                href: subscriptionsIndex().url,
                icon: Users,
                testId: 'admin-card-subscriptions',
            },
            {
                title: 'Ventas',
                description: 'KPIs de ingresos, órdenes y tendencias de pago.',
                href: '/admin/sales',
                icon: TrendingUp,
                testId: 'admin-card-sales',
            },
            {
                title: 'Órdenes',
                description: 'Órdenes de compra y verificación de pagos.',
                href: '/admin/orders',
                icon: ShoppingCart,
                testId: 'admin-card-orders',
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
                title: 'Pagos',
                description: 'Pagos reportados por los inquilinos.',
                href: '/admin/payments',
                icon: Wallet,
                testId: 'admin-card-payments',
            },
            {
                title: 'Alertas',
                description: 'Fallas y advertencias críticas.',
                href: '/admin/alerts',
                icon: AlertTriangle,
                testId: 'admin-card-alerts',
                attention: 'alerts',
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
                title: 'Taxonomías',
                description: 'Tipos, categorías y etiquetas del catálogo.',
                href: taxonomiesIndex().url,
                icon: Tags,
                testId: 'admin-card-taxonomies',
            },
            {
                title: 'Cuentas Bancarias',
                description: 'Cuentas receptoras PagoMóvil y Transferencia.',
                href: '/admin/payment-configs',
                icon: CreditCard,
                testId: 'admin-card-payment-configs',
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
                description: 'Registro de dispositivos, acotado por inquilino.',
                href: '/admin/invite-codes',
                icon: KeyRound,
                testId: 'admin-card-invite-codes',
            },
        ],
    },
];
