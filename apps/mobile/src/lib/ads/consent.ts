/**
 * Reklam isteyip istememe kararı.
 *
 * Google'ın onay çerçevesi (UMP) kullanıcının bulunduğu yere göre
 * bir form gösteriyor — Avrupa Ekonomik Alanı, Birleşik Krallık ve
 * düzenlemeli ABD eyaletleri — ve sonucunda `canRequestAds`
 * diyor. Reklam istemenin tek koşulu bu alan: statüye bakıp kendi
 * yorumumuzu yapmak, kuralın iki yerde yazılması olurdu.
 *
 * Karar burada saf bir işlev olarak duruyor çünkü asıl akış yerel
 * modüle bağlı ve test edilemiyor; yanlış tarafa düşmesinin bedeli
 * ise iki yönlü de ağır: gereğinden sıkı davranmak reklamları
 * sessizce kapatır (gelir gider), gevşek davranmak onay alınmadan
 * reklam ister (Google'ın ilkesine ve AEA'da yasaya aykırı).
 */

export type ConsentReading = {
  readonly canRequestAds: boolean;
};

export type AdsDecision = {
  readonly allowed: boolean;
  /** Günlüğe ya da hata ayıklamaya yazılacak kısa gerekçe. */
  readonly reason: 'onaylandı' | 'onay-yok' | 'onay-okunamadı';
};

/**
 * Onay sonucunu karara çevirir.
 *
 * `fresh` yeni toplanan onay, `cached` ise SDK'nın önceki
 * oturumdan hatırladığı. İkisi de yoksa reklam istenmiyor:
 * "bilmiyorum"u "serbest" diye okumak, onayın hiç çalışmadığı bir
 * kurulumda sessizce onaysız reklam göstermek olurdu.
 */
export function decideAds(
  fresh: ConsentReading | null,
  cached: ConsentReading | null,
): AdsDecision {
  const reading = fresh ?? cached;

  if (reading === null) return { allowed: false, reason: 'onay-okunamadı' };
  if (!reading.canRequestAds) return { allowed: false, reason: 'onay-yok' };

  return { allowed: true, reason: 'onaylandı' };
}
