import { describe, expect, it } from 'vitest';

import { firstCountryCode, normalizeCountryCode } from './country';

describe('normalizeCountryCode', () => {
  it('iki harfli kodu büyütüp kabul ediyor', () => {
    expect(normalizeCountryCode('tr')).toBe('TR');
    expect(normalizeCountryCode('DE')).toBe('DE');
    expect(normalizeCountryCode(' us ')).toBe('US');
  });

  it('üç harfli ve sayısal kodları reddediyor', () => {
    // Sütun `char(2)`; üç harfli kod yazılamaz, sayısal kod ülke adı
    // değil. Tahmin etmektense boş bırakmak dürüst.
    expect(normalizeCountryCode('GBR')).toBeNull();
    expect(normalizeCountryCode('826')).toBeNull();
  });

  it('boş ve tanımsız değerleri reddediyor', () => {
    expect(normalizeCountryCode('')).toBeNull();
    expect(normalizeCountryCode(null)).toBeNull();
    expect(normalizeCountryCode(undefined)).toBeNull();
    expect(normalizeCountryCode('T')).toBeNull();
  });

  it('"bilinmeyen bölge" kodunu ülke saymıyor', () => {
    expect(normalizeCountryCode('ZZ')).toBeNull();
    expect(normalizeCountryCode('zz')).toBeNull();
  });
});

describe('firstCountryCode', () => {
  it('sıradaki ilk geçerli kodu seçiyor', () => {
    expect(firstCountryCode([null, '', 'de', 'TR'])).toBe('DE');
  });

  it('hiçbiri geçerli değilse boş dönüyor', () => {
    expect(firstCountryCode([null, 'GBR', 'ZZ'])).toBeNull();
    expect(firstCountryCode([])).toBeNull();
  });
});
