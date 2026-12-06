import { describe, expect, it } from 'vitest';

import { EMPTY_PACING, parsePacing } from './pacing-state';

const NOW = 1_700_000_000_000;

describe('parsePacing', () => {
  it('saklanan durumu geri veriyor', () => {
    expect(
      parsePacing(JSON.stringify({ roundsSinceLastAd: 3, lastAdAt: NOW - 1000 }), NOW),
    ).toEqual({ roundsSinceLastAd: 3, lastAdAt: NOW - 1000 });
  });

  it('hiç yazılmamışsa boş durum veriyor', () => {
    expect(parsePacing(null, NOW)).toEqual(EMPTY_PACING);
  });

  it('bozuk veriyi boş duruma düşürüyor', () => {
    // Reklam sayacı yüzünden açılmayan bir uygulama, reklamı yanlış
    // anda gösteren uygulamadan kötüdür.
    expect(parsePacing('{ bu json değil', NOW)).toEqual(EMPTY_PACING);
    expect(parsePacing('null', NOW)).toEqual(EMPTY_PACING);
  });

  it('anlamsız tur sayısını sıfırlıyor', () => {
    expect(parsePacing(JSON.stringify({ roundsSinceLastAd: -5 }), NOW).roundsSinceLastAd).toBe(0);
    expect(parsePacing(JSON.stringify({ roundsSinceLastAd: 'üç' }), NOW).roundsSinceLastAd).toBe(0);
    expect(parsePacing(JSON.stringify({ roundsSinceLastAd: 2.7 }), NOW).roundsSinceLastAd).toBe(2);
  });

  it('gelecekte kalan son reklam zamanını atıyor', () => {
    // Cihazın saati ileri alınıp geri çevrildiğinde böyle bir değer
    // kalabiliyor. Tutulsaydı `msSinceLastAd` eksi çıkar, soğuma
    // koşulu bunu "henüz olmadı" diye okur ve reklamlar süresiz
    // kapanırdı.
    expect(parsePacing(JSON.stringify({ lastAdAt: NOW + 60_000 }), NOW).lastAdAt).toBeNull();
    expect(parsePacing(JSON.stringify({ lastAdAt: NOW }), NOW).lastAdAt).toBe(NOW);
  });
});
