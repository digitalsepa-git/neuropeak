/**
 * RevenueCat webhook gövdesini veritabanının anladığı kayda çevirir.
 *
 * Bu dosya saf: ağ yok, saat yok, Deno yok. Karar veren kod akıştan
 * ayrıldı çünkü yanlış eşleme sessiz: "iptal" ile "süresi bitti"yi
 * karıştırmak, parası yenilenmeyen bir aboneye haftalarca PRO
 * vermek ya da parasını ödemiş birinden PRO'yu almak demek.
 */

/** Kodun aradığı tek yetki adı; RevenueCat panelinde de bu ad. */
export const ENTITLEMENT_ID = 'pro';

export type SubscriptionStatus =
  'active' | 'expired' | 'cancelled' | 'billing_issue' | 'paused' | 'refunded';

export type WebhookEvent = {
  readonly eventId: string;
  readonly appUserId: string;
  readonly type: string;
  /**
   * null ise olay kaydedilir ama yetkiye dokunulmaz.
   *
   * RevenueCat'in test olayları, hesap devirleri ve `pro` dışındaki
   * yetkilerle ilgili olaylar böyle. Atılmıyorlar: webhook'un
   * çalıştığını paneldeki olay listesinden görmenin tek yolu test
   * olayının orada görünmesi.
   */
  readonly status: SubscriptionStatus | null;
  readonly productId: string | null;
  readonly store: string | null;
  readonly environment: string | null;
  readonly expiresAt: string | null;
  readonly eventAt: string;
  readonly isTrial: boolean;
};

export type MapResult =
  | { readonly ok: true; readonly event: WebhookEvent }
  | { readonly ok: false; readonly reason: string };

function text(source: Record<string, unknown>, key: string): string | null {
  const value = source[key];
  return typeof value === 'string' && value.length > 0 ? value : null;
}

/** RevenueCat zamanları milisaniye; veritabanı `timestamptz` istiyor. */
function instant(source: Record<string, unknown>, key: string): string | null {
  const value = source[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/**
 * Olay türünü abonelik durumuna çevirir.
 *
 * `CANCELLATION` "erişim bitti" değil: kullanıcı otomatik yenilemeyi
 * kapattı, dönem sonuna kadar abone. Durum bu yüzden erişim kararını
 * tek başına vermiyor; kararı `expires_at` veriyor (`refresh_pro`).
 *
 * İade iki yoldan geliyor ve ikisi de para geri verildi demek:
 * Apple'ın iade ettiği abonelik `CANCELLATION`, süresi dolmuş olan
 * `EXPIRATION` olarak düşüyor; ikisinde de gerekçe
 * `CUSTOMER_SUPPORT`.
 */
function statusFor(
  type: string,
  cancelReason: string | null,
  expirationReason: string | null,
): SubscriptionStatus | null {
  switch (type) {
    case 'INITIAL_PURCHASE':
    case 'RENEWAL':
    case 'UNCANCELLATION':
    case 'PRODUCT_CHANGE':
    case 'SUBSCRIPTION_EXTENDED':
    case 'NON_RENEWING_PURCHASE':
      return 'active';
    case 'CANCELLATION':
      return cancelReason === 'CUSTOMER_SUPPORT' ? 'refunded' : 'cancelled';
    case 'EXPIRATION':
      return expirationReason === 'CUSTOMER_SUPPORT' ? 'refunded' : 'expired';
    case 'BILLING_ISSUE':
      return 'billing_issue';
    case 'SUBSCRIPTION_PAUSED':
      return 'paused';
    default:
      // TEST, TRANSFER, SUBSCRIBER_ALIAS ve bilinmeyen türler.
      // Bilinmeyeni "aktif" saymak, RevenueCat yeni bir olay türü
      // eklediğinde yetkiyi sessizce açardı.
      return null;
  }
}

export function mapEvent(body: unknown): MapResult {
  if (typeof body !== 'object' || body === null) {
    return { ok: false, reason: 'Gövde bir nesne değil.' };
  }

  const raw = (body as { event?: unknown }).event;
  if (typeof raw !== 'object' || raw === null) {
    return { ok: false, reason: '`event` alanı yok.' };
  }

  const event = raw as Record<string, unknown>;

  const eventId = text(event, 'id');
  const appUserId = text(event, 'app_user_id');
  const type = text(event, 'type');
  const eventAt = instant(event, 'event_timestamp_ms');

  if (eventId === null) return { ok: false, reason: '`event.id` yok.' };
  if (appUserId === null) return { ok: false, reason: '`event.app_user_id` yok.' };
  if (type === null) return { ok: false, reason: '`event.type` yok.' };
  if (eventAt === null) return { ok: false, reason: '`event.event_timestamp_ms` yok.' };

  const entitlements = event.entitlement_ids;
  const touchesPro =
    Array.isArray(entitlements) && entitlements.some((item) => item === ENTITLEMENT_ID);

  const status = touchesPro
    ? statusFor(type, text(event, 'cancel_reason'), text(event, 'expiration_reason'))
    : null;

  return {
    ok: true,
    event: {
      eventId,
      appUserId,
      type,
      status,
      productId: text(event, 'product_id'),
      store: text(event, 'store'),
      environment: text(event, 'environment'),
      expiresAt: instant(event, 'expiration_at_ms'),
      eventAt,
      isTrial: text(event, 'period_type') === 'TRIAL',
    },
  };
}
