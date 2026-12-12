/**
 * Shared feature catalogue for plan create/edit forms.
 *
 * Single source of truth — both forms import from here.
 * Adding a feature here automatically makes it available
 * in both create and edit forms.
 */
export const FEATURE_CATALOG = [
    {
        key: 'premium-zone',
        label: 'Premium zone',
        labelEs: 'Zona premium',
        description: 'Access to /premium/* routes',
        descriptionEs: 'Acceso a las rutas /premium/*',
    },
    {
        key: 'advanced-reports',
        label: 'Advanced reports',
        labelEs: 'Reportes avanzados',
        description: 'Detailed analytics and exports',
        descriptionEs: 'Analíticas detalladas y exportaciones',
    },
    {
        key: 'api-access',
        label: 'API access',
        labelEs: 'Acceso API',
        description: 'Programmatic access to data',
        descriptionEs: 'Acceso programático a los datos',
    },
    {
        key: 'priority-support',
        label: 'Priority support',
        labelEs: 'Soporte prioritario',
        description: 'Faster response time',
        descriptionEs: 'Tiempo de respuesta prioritario',
    },
    {
        key: 'custom-branding',
        label: 'Custom branding',
        labelEs: 'Marca personalizada',
        description: 'White-label the tenant UI',
        descriptionEs: 'Personaliza la interfaz del inquilino con tu marca',
    },
] as const;

export type FeatureKey = (typeof FEATURE_CATALOG)[number]['key'];

/**
 * Spanish display label for a feature key (landlord UI).
 * Unknown keys fall back to the raw key.
 */
export function featureDisplayLabel(key: string): string {
    return FEATURE_CATALOG.find((f) => f.key === key)?.labelEs ?? key;
}

export function buildEmptyFeatures(): Record<FeatureKey, boolean> {
    return FEATURE_CATALOG.reduce(
        (acc, f) => ({ ...acc, [f.key]: false }),
        {} as Record<FeatureKey, boolean>,
    );
}

export function buildFeaturesFromPlan(
    features: Record<string, boolean>,
): Record<string, boolean> {
    return FEATURE_CATALOG.reduce(
        (acc, f) => ({ ...acc, [f.key]: features[f.key] === true }),
        {} as Record<string, boolean>,
    );
}
