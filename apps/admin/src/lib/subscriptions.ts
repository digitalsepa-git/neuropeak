import { createClient } from './auth';

/**
 * Abonelik verisi.
 *
 * Üç işlev de `security definer` ve içlerinde `require_admin()` var;
 * panel `subscriptions`, `subscription_events` ve `pro_grants`
 * tablolarına doğrudan bakamıyor çünkü üçünde de RLS açık ve ilke
 * yok. Yönetici olmayan bir hesapta çağrı hata veriyor; burada hata
 * "veri yok" diye okunuyor ve ekran "—" gösteriyor.
 */

export type SubscriptionSummary = {
  readonly proTotal: number;
  readonly storeActive: number;
  readonly trials: number;
  readonly manualGrants: number;
  readonly billingIssues: number;
  readonly events7d: number;
};

/** Yetkinin nereden geldiği. */
export type ProSource = 'mağaza' | 'elle' | 'ikisi';

export type SubscriptionRow = {
  readonly userId: string;
  readonly displayName: string | null;
  readonly countryCode: string;
  readonly isPro: boolean;
  readonly proExpiresAt: string | null;
  readonly source: ProSource;
  readonly productId: string | null;
  readonly status: string | null;
  readonly isTrial: boolean;
  readonly storeExpiresAt: string | null;
  readonly grantReason: string | null;
  readonly grantExpiresAt: string | null;
  readonly lastEventAt: string | null;
};

export type SubscriptionEvent = {
  readonly eventId: string;
  readonly userId: string | null;
  readonly appUserId: string;
  readonly type: string;
  readonly productId: string | null;
  readonly environment: string | null;
  readonly eventAt: string;
};

export type SubscriptionData = {
  readonly summary: SubscriptionSummary | null;
  readonly rows: readonly SubscriptionRow[];
  readonly events: readonly SubscriptionEvent[];
};

export const NO_SUBSCRIPTIONS: SubscriptionData = {
  summary: null,
  rows: [],
  events: [],
};

/** `count(*)` bigint döndürüyor ve PostgREST onu dize yapabiliyor. */
function count(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function fetchSubscriptions(): Promise<SubscriptionData> {
  const supabase = await createClient();
  if (supabase === null) return NO_SUBSCRIPTIONS;

  const [summary, rows, events] = await Promise.all([
    supabase.rpc('admin_subscription_summary'),
    supabase.rpc('admin_subscriptions', { limit_count: 100 }),
    supabase.rpc('admin_subscription_events', { limit_count: 20 }),
  ]);

  const head = (summary.data as Record<string, unknown>[] | null)?.[0];

  return {
    summary:
      summary.error !== null || head === undefined
        ? null
        : {
            proTotal: count(head.pro_total),
            storeActive: count(head.store_active),
            trials: count(head.trials),
            manualGrants: count(head.manual_grants),
            billingIssues: count(head.billing_issues),
            events7d: count(head.events_7d),
          },
    rows:
      rows.error !== null
        ? []
        : (rows.data ?? []).map((item: Record<string, unknown>) => ({
            userId: String(item.user_id),
            displayName: (item.display_name as string | null) ?? null,
            countryCode: (item.country_code as string | null) ?? 'ZZ',
            isPro: item.is_pro === true,
            proExpiresAt: (item.pro_expires_at as string | null) ?? null,
            source: (item.source as ProSource | null) ?? 'elle',
            productId: (item.product_id as string | null) ?? null,
            status: (item.status as string | null) ?? null,
            isTrial: item.is_trial === true,
            storeExpiresAt: (item.store_expires_at as string | null) ?? null,
            grantReason: (item.grant_reason as string | null) ?? null,
            grantExpiresAt: (item.grant_expires_at as string | null) ?? null,
            lastEventAt: (item.last_event_at as string | null) ?? null,
          })),
    events:
      events.error !== null
        ? []
        : (events.data ?? []).map((item: Record<string, unknown>) => ({
            eventId: String(item.event_id),
            userId: (item.user_id as string | null) ?? null,
            appUserId: String(item.app_user_id),
            type: String(item.type),
            productId: (item.product_id as string | null) ?? null,
            environment: (item.environment as string | null) ?? null,
            eventAt: String(item.event_at),
          })),
  };
}
