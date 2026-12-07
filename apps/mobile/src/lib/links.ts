/**
 * Uygulamanın dışarı açılan adresleri.
 *
 * Tek yerde duruyor: App Store gizlilik politikası ve kullanım
 * şartları bağlantılarının hem paywall'da hem ayarlarda aynı yere
 * gitmesi gerekiyor ve ikisi de yayından önce canlı olmalı.
 *
 * Metinler `legal/` klasöründe yazılı. `scripts/build-legal-site.sh`
 * onları `docs/` altındaki siteye çeviriyor, GitHub Pages de bu
 * adreslerden sunuyor. Alan adı alınırsa Pages'e özel alan adı
 * tanımlanıp burası `https://neuropeak.app/...` olarak değişir.
 */
export const PRIVACY_URL = 'https://digitalsepa-git.github.io/neuropeak/privacy/';
export const TERMS_URL = 'https://digitalsepa-git.github.io/neuropeak/terms/';

/**
 * Destek kutusu; mağaza kaydındaki adresle aynı olmalı.
 *
 * Burada bir süre `destek@neuropeak.app` yazdı ama o alan adı hiç
 * alınmamıştı: MX kaydı olmayan bir adrese yazılan mektup geri
 * döner, yani destek kutusu sessizce kapalıydı. Markaya uyan bir
 * adres isteniyorsa önce alan adı alınmalı; alınmadan burayı
 * "düzeltmek" aynı sessiz arızayı geri getirir.
 */
export const SUPPORT_EMAIL = 'digitalsepa@gmail.com';

/**
 * Destek e-postası; kullanıcı kimliği gövdede.
 *
 * Kimlik olmadan destek bir hesabı bulamıyor: hesaplar anonim, ad
 * yok, e-posta yok. Elle PRO vermek, bir satın almayı doğrulamak ya
 * da ilerlemeyi kurtarmak için bakılacak tek alan bu kimlik.
 * Kullanıcıya bir pano düğmesi koymak yerine yazıyı mektuba
 * koyuyoruz: kopyalanacak bir şey kalmıyor.
 */
export function supportMailto(subject: string, userId?: string | null): string {
  // Elle kuruluyor, `URLSearchParams` ile değil: o boşluğu `+` diye
  // yazıyor ve mailto'da bazı istemciler `+`yı harf olarak gösteriyor,
  // yani konu satırı "Yardım+lazım" olarak açılıyor.
  const parts = [`subject=${encodeURIComponent(subject)}`];

  if (typeof userId === 'string' && userId.length > 0) {
    parts.push(`body=${encodeURIComponent(`\n\n---\nHesap kimliği: ${userId}`)}`);
  }

  return `mailto:${SUPPORT_EMAIL}?${parts.join('&')}`;
}
