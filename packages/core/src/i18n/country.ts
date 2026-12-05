/**
 * Ülke kodunun tek doğru biçimi.
 *
 * `profiles.country_code` sütunu `char(2)`: iki harften uzun bir
 * değer yazılamıyor, kısası boşlukla doldurularak sessizce
 * bozuluyor. Cihazdan gelen bölge kodu ise her zaman o biçimde
 * değil — bazı cihazlarda üç harfli ("GBR"), bazılarında sayısal
 * ("826"), bazılarında hiç yok. Bu yüzden veriye dönüşmeden önce
 * tek bir süzgeçten geçiyor.
 *
 * Tanımadığı bir şey geldiğinde tahmin etmek yerine `null` dönüyor:
 * yanlış ülke, ülkesiz bir kayıttan daha kötü. Panelde "bilinmiyor"
 * dürüst bir satır, "GB" ise uydurma olurdu.
 */

const ISO_3166_ALPHA2 = /^[A-Z]{2}$/;

export function normalizeCountryCode(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null;

  const trimmed = raw.trim().toUpperCase();
  if (!ISO_3166_ALPHA2.test(trimmed)) return null;

  // `ZZ` "bilinmeyen bölge" için ayrılmış; ülke değil.
  if (trimmed === 'ZZ') return null;

  return trimmed;
}

/**
 * Cihazın bildirdiği bölgelerden ilk geçerli olanı.
 *
 * Cihaz birden çok yerel ayar sıralıyor ve ilkinin bölgesi boş
 * olabiliyor (dil seçilmiş, bölge seçilmemiş). Sırayı izlemek,
 * "bölgesi yok" demekten daha çok kullanıcıya doğru ülkeyi veriyor.
 */
export function firstCountryCode(raw: readonly (string | null | undefined)[]): string | null {
  for (const candidate of raw) {
    const code = normalizeCountryCode(candidate);
    if (code !== null) return code;
  }
  return null;
}
