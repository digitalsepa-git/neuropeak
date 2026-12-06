/**
 * Geçiş reklamı sayacının kalıcı hâli.
 *
 * Sayaç önceden yalnızca bellekteydi ve her soğuk açılışta
 * sıfırlanıyordu. İki yönlü de yanlıştı:
 *
 * - Tur sayacı sıfırlanınca kullanıcı, reklamı görmek için baştan
 *   `ads.interstitial_every` tur oynamak zorunda kalıyordu; sık
 *   açıp kapatan biri hiç reklam görmeyebiliyordu.
 * - Son reklamın zamanı unutulunca soğuma süresi hiç uygulanmıyordu:
 *   `msSinceLastAd` sonsuz sayılıyor ve iki dakikalık koruma
 *   uygulamayı yeniden açmakla atlanıyordu.
 *
 * Yani bellekteki sayaç reklamı hem gereğinden seyrek hem de
 * gereğinden erken gösterebiliyordu. Kalıcı olunca ikisi de
 * düzeliyor.
 */

export type AdPacing = {
  readonly roundsSinceLastAd: number;
  readonly lastAdAt: number | null;
};

export const EMPTY_PACING: AdPacing = { roundsSinceLastAd: 0, lastAdAt: null };

/**
 * Saklanan metni duruma çevirir.
 *
 * Bozuk veri boş duruma düşüyor: reklam sayacı yüzünden açılmayan
 * bir uygulama, reklamı yanlış anda gösteren uygulamadan kötüdür.
 *
 * Gelecekte kalan bir `lastAdAt` atılıyor. Cihazın saati geri
 * alındığında (ya da ileri alınıp geri çevrildiğinde) böyle bir
 * değer kalabiliyor ve `msSinceLastAd` eksi çıkıyor; soğuma koşulu
 * da bunu "henüz olmadı" diye okuyup reklamları süresiz kapatıyor.
 */
export function parsePacing(raw: string | null, now: number): AdPacing {
  if (raw === null) return EMPTY_PACING;

  try {
    const parsed = JSON.parse(raw) as Partial<AdPacing>;

    const rounds = parsed.roundsSinceLastAd;
    const last = parsed.lastAdAt;

    return {
      roundsSinceLastAd:
        typeof rounds === 'number' && Number.isFinite(rounds) && rounds >= 0
          ? Math.floor(rounds)
          : 0,
      lastAdAt:
        typeof last === 'number' && Number.isFinite(last) && last > 0 && last <= now ? last : null,
    };
  } catch {
    return EMPTY_PACING;
  }
}
