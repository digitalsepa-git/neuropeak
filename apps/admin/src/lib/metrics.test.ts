import { describe, expect, it } from 'vitest';

import { toCountryRows, toFunnelRows } from './metrics';

/**
 * Huni sıralaması ve oranları saf; toplamların kendisi
 * veritabanında hesaplanıyor ve orada test ediliyor
 * (supabase/tests/01_rls_assertions.sql).
 */

describe('toFunnelRows', () => {
  it('adımları katalogdaki sırayla veriyor', () => {
    const rows = toFunnelRows([
      { event: 'purchase_complete', users: 1 },
      { event: 'app_open', users: 10 },
    ]);

    expect(rows.map((row) => row.event)).toEqual([
      'app_open',
      'onboarding_complete',
      'test_complete',
      'game_complete',
      'paywall_view',
      'purchase_complete',
    ]);
  });

  it('oranı ilk adıma göre hesaplıyor', () => {
    const rows = toFunnelRows([
      { event: 'app_open', users: 10 },
      { event: 'onboarding_complete', users: 5 },
    ]);

    expect(rows[0]?.ratio).toBe(1);
    expect(rows[1]?.ratio).toBe(0.5);
  });

  it('gelmeyen adımı sıfır sayıyor', () => {
    const rows = toFunnelRows([{ event: 'app_open', users: 10 }]);
    expect(rows[5]?.users).toBe(0);
    expect(rows[5]?.ratio).toBe(0);
  });

  it('ilk adım sıfırken oranı sıfır bırakıyor', () => {
    // Bölme tanımsız; "kimse geçmedi" demek, kimse girmemişken
    // yanıltıcı olurdu.
    const rows = toFunnelRows([
      { event: 'app_open', users: 0 },
      { event: 'onboarding_complete', users: 0 },
    ]);

    expect(rows.every((row) => row.ratio === 0)).toBe(true);
  });

  it('hiç satır gelmediğinde yapı yine duruyor', () => {
    const rows = toFunnelRows([]);
    expect(rows).toHaveLength(6);
    expect(rows.every((row) => row.users === 0)).toBe(true);
  });
});

describe('toCountryRows', () => {
  const rows = [
    { country_code: 'TR', users: 60, pro_users: 6, active_7d: 30 },
    { country_code: 'DE', users: 20, pro_users: 4, active_7d: 10 },
    { country_code: 'ZZ', users: 20, pro_users: 0, active_7d: 5 },
  ];

  it('payı toplam kullanıcıya göre hesaplıyor', () => {
    const [tr, de] = toCountryRows(rows);

    expect(tr?.share).toBeCloseTo(0.6);
    expect(de?.share).toBeCloseTo(0.2);
  });

  it('ülkesi bilinmeyenleri paydaya katıyor', () => {
    // Onları dışarıda bırakmak TR'yi yüzde 75 gösterirdi; veri
    // eksikken oranın da eksik bilinmesi gerekiyor.
    const [tr] = toCountryRows(rows);

    expect(tr?.share).not.toBeCloseTo(0.75);
    expect(toCountryRows(rows).reduce((sum, row) => sum + row.share, 0)).toBeCloseTo(1);
  });

  it('kullanıcı yokken sıfıra bölmüyor', () => {
    const [row] = toCountryRows([{ country_code: 'ZZ', users: 0, pro_users: 0, active_7d: 0 }]);

    expect(row?.share).toBe(0);
  });

  it('PostgREST bigint alanlarını sayıya çeviriyor', () => {
    // `count(*)` bigint dönüyor; PostgREST bunu bazen metin olarak
    // veriyor ve metin toplamı "6020" gibi bir şey olurdu.
    const [row] = toCountryRows([
      { country_code: 'TR', users: '60', pro_users: '6', active_7d: '30' } as never,
    ]);

    expect(row?.users).toBe(60);
    expect(row?.share).toBe(1);
  });
});
