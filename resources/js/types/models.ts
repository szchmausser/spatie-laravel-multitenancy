/**
 * Canonical model types shared across landlord and tenant pages.
 *
 * Each type is a superset of every field the server may return
 * for that model. Pages import the fields they need; unused
 * fields are simply ignored by TypeScript.
 */

/** Legacy catalog kind slug (server defaults missing rows to `otro`). */
export type ResourceKind = string;

export type TaxonomyOption = {
    id: number;
    name: string;
    slug: string;
};

export type TaxonomyOptions = {
    kinds: TaxonomyOption[];
    categories: TaxonomyOption[];
    tags: TaxonomyOption[];
};

export type TaxonomyItem = TaxonomyOption & {
    resources_count: number;
    is_default: boolean;
};

export type ResourceTaxonomies = {
    kinds: TaxonomyItem[];
    categories: TaxonomyItem[];
    tags: TaxonomyItem[];
};

export type Resource = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    file_path: string;
    file_size_bytes: number;
    formatted_file_size: string | null;
    mime_type: string | null;
    is_premium: boolean;
    price_cents: number;
    /** Optional purchase access duration in days (null = permanent). */
    access_days?: number | null;
    is_active: boolean;
    /** Normalized taxonomy IDs used by the landlord form. */
    kind_id?: number;
    category_id?: number | null;
    tag_ids?: number[];
    /** Catalog type (server defaults legacy rows to `otro`). */
    kind?: ResourceKind;
    kind_label?: string;
    category?: string | null;
    tags?: string[];
    /** Public URL of the uploaded cover image, or null when unset. */
    cover_url?: string | null;
    /** Tenant-only: whether the current user can download this resource. */
    can_download?: boolean;
    /** Tenant-only: whether the user has an explicit entitlement. */
    has_explicit_entitlement?: boolean;
    /** Tenant-only: whether the user has an active entitlement for this resource. */
    has_entitlement?: boolean;
    /** Tenant-only: whether the resource is included in the current tenant's plan. */
    is_included_in_plan?: boolean;
    /** Tenant-only: start of the active access window (ISO 8601). */
    access_starts_at?: string | null;
    /** Tenant-only: end of the active access window (ISO 8601). */
    access_expires_at?: string | null;
    /** Tenant-only: end of the most recent expired explicit entitlement (ISO 8601). */
    access_expired_at?: string | null;
    has_plans_assigned?: boolean;
    included_in_plan_names?: string[];
    /** Plans that include this resource (loaded on edit). */
    plans?: Plan[];
};

export type ResourceFilterOption = {
    value: string;
    label: string;
    count: number;
};

export type ResourceFilterOptions = {
    kinds: ResourceFilterOption[];
    categories: string[];
    tags: string[];
};

export type ResourceFilters = {
    kind: string | null;
    category: string | null;
    tag: string | null;
    search: string | null;
};

export type Entitlement = {
    id: number;
    resource_id: number;
    resource_name: string | null;
    resource_slug: string | null;
    granted_via: 'plan' | 'purchase' | 'admin';
    granted_at: string | null;
    starts_at: string | null;
    expires_at: string | null;
    is_valid: boolean;
};

export type Plan = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    price_cents: number;
    is_active: boolean;
    features: Record<string, boolean>;
    /** Number of premium resources assigned to this plan. */
    resources_count?: number;
    /** Premium resources assigned to this plan (loaded on edit). */
    resources?: Resource[];
};

export type Subscription = {
    id: number;
    plan_id?: number;
    status: string;
    trial_ends_at: string | null;
    ends_at: string | null;
    created_at: string;
    tenant?: { id: number; name: string; domain: string; database?: string };
    plan?: {
        id: number;
        name: string;
        slug: string;
        description: string | null;
        features: Record<string, boolean>;
        price_cents: number;
    };
};

export type PaymentMethodConfig = {
    id: number;
    type: 'pago_movil' | 'bank_transfer';
    label: string;
    bank_name: string;
    account_number: string;
    account_holder: string;
    holder_id: string;
    is_active: boolean;
    sort_order: number;
    created_at: string;
    updated_at: string;
};

export type PaymentNotificationItem = {
    id: number;
    bank_code: string;
    raw_text: string;
    parse_status: 'pending' | 'parsed' | 'failed';
    parsed_data: Record<string, unknown> | null;
    parsed_data_display: Record<string, unknown> | null;
    parse_error: string | null;
    parsed_at: string | null;
    created_at: string;
    match: {
        id: number;
        parsed_reference: string;
        parsed_amount_cents: number;
        match_status: string;
        payment: { id: number; status: string; amount_cents: number } | null;
    } | null;
};

export type PaymentNotificationPageProps = {
    notifications: {
        data: PaymentNotificationItem[];
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
    filters: {
        parse_status: string | null;
        bank_code: string | null;
        reference: string | null;
        from: string | null;
        to: string | null;
    };
    bank_codes: string[];
};

export type Device = {
    id: number;
    name: string;
    token: string;
    android_device_id: string | null;
    last_heartbeat_at: string | null;
    last_heartbeat_ip: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
};

export type DeviceInviteCode = {
    id: number;
    code: string;
    used_at: string | null;
    expires_at: string | null;
    created_by: number | null;
    device_id: number | null;
    created_at: string;
    device?: { id: number; name: string } | null;
};

export type DeviceHeartbeat = {
    id: number;
    device_id: number;
    battery_level: number | null;
    pending_count: number | null;
    ip: string | null;
    created_at: string;
};

export type DeviceShowPageProps = {
    device: Device;
    heartbeats: {
        data: DeviceHeartbeat[];
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
};

export type SystemConfig = {
    id: number;
    key: string;
    value: string;
    type: 'string' | 'integer' | 'boolean' | 'json';
    group: string;
    description: string | null;
    created_at: string;
    updated_at: string;
};

export type MatchRateByStatus = {
    matched: number;
    unmatched: number;
    pending: number;
    duplicate: number;
};

export type MatchRateData = {
    percentage: number;
    total: number;
    matched: number;
    by_status: MatchRateByStatus;
};

export type OrphanedPayment = {
    id: number;
    amount_cents: number;
    created_at: string;
    transaction_id: string | null;
};

export type OrphanedNotification = {
    id: number;
    amount_cents: number;
    created_at: string;
};

export type TimelineItem = {
    type: 'match' | 'notification' | 'verification';
    description: string;
    timestamp: string;
    url: string | null;
};

export type ReconciliationPageProps = {
    matchRate: MatchRateData;
    autoverifiedToday: number;
    activeAlerts: number;
    failedNotifications: number;
    orphanedPayments: OrphanedPayment[];
    orphanedNotifications: OrphanedNotification[];
    timeline: TimelineItem[];
    pollingInterval: number;
};

export type UnmatchedReference = {
    id: number;
    reference: string;
    amount_cents: number;
    sender_phone_last4: string | null;
    bank_code: string;
    created_at: string;
};

export type PendingPaymentItem = {
    id: number;
    amount_cents: number;
    transaction_id: string | null;
    payment_method: string;
    status: string;
    created_at: string;
    tenant: { id: number; name: string };
    order: {
        id: number;
        plan?: { name: string } | null;
        resource?: { name: string } | null;
    } | null;
};

export type MatchedPaymentItem = PendingPaymentItem & {
    verified_by: number | null;
    verified_at: string | null;
    verifier: { id: number; name: string; email?: string } | null;
    payment_match: {
        id: number;
        match_status: string;
        matched_at: string | null;
        parsed_reference: string | null;
        parsed_amount_cents: number;
        notification: { id: number; bank_code: string } | null;
    } | null;
    match_type: 'auto' | 'manual';
};

export type ReconciliationStats = {
    from: string | null;
    to: string | null;
    total_payments: number;
    total_amount_cents: number;
    by_bank: { bank_code: string; count: number; total_cents: number }[];
    by_status: Record<string, number>;
};
