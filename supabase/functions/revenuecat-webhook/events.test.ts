import { describe, expect, it } from 'vitest';

import { mapEvent, type SubscriptionStatus } from './events.ts';

const AT = 1_765_000_000_000;
const UNTIL = 1_766_000_000_000;

function body(overrides: Record<string, unknown> = {}): unknown {
  return {
    api_version: '1.0',
    event: {
      id: 'evt_1',
      type: 'INITIAL_PURCHASE',
      app_user_id: '077d4f12-2714-407a-aeb8-da4714ca36f3',
      product_id: 'neuropeak_pro_weekly',
      period_type: 'TRIAL',
      store: 'APP_STORE',
      environment: 'PRODUCTION',
      entitlement_ids: ['pro'],
      event_timestamp_ms: AT,
      expiration_at_ms: UNTIL,
      ...overrides,
    },
  };
}

function statusOf(overrides: Record<string, unknown>): SubscriptionStatus | null {
  const result = mapEvent(body(overrides));
  if (!result.ok) throw new Error(result.reason);
  return result.event.status;
}

describe('mapEvent', () => {
  it('satın almayı okuyup zamanları ISO biçimine çeviriyor', () => {
    const result = mapEvent(body());
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.event).toEqual({
      eventId: 'evt_1',
      appUserId: '077d4f12-2714-407a-aeb8-da4714ca36f3',
      type: 'INITIAL_PURCHASE',
      status: 'active',
      productId: 'neuropeak_pro_weekly',
      store: 'APP_STORE',
      environment: 'PRODUCTION',
      expiresAt: new Date(UNTIL).toISOString(),
      eventAt: new Date(AT).toISOString(),
      isTrial: true,
    });
  });

  it('yenileme ve iptal kaldırma aktif', () => {
    expect(statusOf({ type: 'RENEWAL' })).toBe('active');
    expect(statusOf({ type: 'UNCANCELLATION' })).toBe('active');
    expect(statusOf({ type: 'PRODUCT_CHANGE' })).toBe('active');
    expect(statusOf({ type: 'SUBSCRIPTION_EXTENDED' })).toBe('active');
  });

  it('iptal, süresi bitmiş değil', () => {
    // Kullanıcı otomatik yenilemeyi kapattı; dönem sonuna kadar
    // abone. Bunu "expired" saymak, parasını ödediği haftanın
    // ortasında PRO'yu almak olurdu.
    expect(statusOf({ type: 'CANCELLATION' })).toBe('cancelled');
    expect(statusOf({ type: 'EXPIRATION' })).toBe('expired');
  });

  it('iade iki yoldan da iade', () => {
    expect(statusOf({ type: 'CANCELLATION', cancel_reason: 'CUSTOMER_SUPPORT' })).toBe('refunded');
    expect(statusOf({ type: 'EXPIRATION', expiration_reason: 'CUSTOMER_SUPPORT' })).toBe(
      'refunded',
    );
    // Kullanıcının kendi vazgeçmesi iade değil.
    expect(statusOf({ type: 'CANCELLATION', cancel_reason: 'UNSUBSCRIBE' })).toBe('cancelled');
  });

  it('ödeme sorunu ve duraklatma kendi durumları', () => {
    expect(statusOf({ type: 'BILLING_ISSUE' })).toBe('billing_issue');
    expect(statusOf({ type: 'SUBSCRIPTION_PAUSED' })).toBe('paused');
  });

  it('bilinmeyen tür yetkiye dokunmuyor', () => {
    // RevenueCat yeni bir olay türü eklediğinde onu "aktif" saymak,
    // yetkiyi sessizce açmak olurdu.
    expect(statusOf({ type: 'TEST' })).toBeNull();
    expect(statusOf({ type: 'TRANSFER' })).toBeNull();
    expect(statusOf({ type: 'BIR_GUN_EKLENEN_YENI_TUR' })).toBeNull();
  });

  it('pro dışındaki yetkiler yetkiye dokunmuyor', () => {
    expect(statusOf({ entitlement_ids: ['baska_yetki'] })).toBeNull();
    expect(statusOf({ entitlement_ids: [] })).toBeNull();
    expect(statusOf({ entitlement_ids: null })).toBeNull();
    // İçinde pro varsa, yanında başkası olsa da sayılıyor.
    expect(statusOf({ entitlement_ids: ['baska_yetki', 'pro'] })).toBe('active');
  });

  it('kaydı imkânsız kılan eksikleri reddediyor', () => {
    expect(mapEvent(null)).toEqual({ ok: false, reason: 'Gövde bir nesne değil.' });
    expect(mapEvent({})).toEqual({ ok: false, reason: '`event` alanı yok.' });

    for (const missing of ['id', 'app_user_id', 'type', 'event_timestamp_ms']) {
      const result = mapEvent(body({ [missing]: undefined }));
      expect(result.ok, missing).toBe(false);
    }
  });

  it('bitiş tarihi olmayan olayı kabul ediyor', () => {
    // Tek seferlik satın almada ve bazı devir olaylarında yok.
    const result = mapEvent(body({ expiration_at_ms: undefined }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.event.expiresAt).toBeNull();
  });

  it('deneme olmayan dönemi deneme saymıyor', () => {
    const result = mapEvent(body({ period_type: 'NORMAL' }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.event.isTrial).toBe(false);
  });
});
