# App Store Connect — App Privacy yanıtları

Apple'ın "App Privacy" anketi gönderilen ikiliyle örtüşmek zorunda.
Aşağıdaki yanıtlar koddan ve gömülü SDK'ların kendi gizlilik
bildirimlerinden çıkarıldı; hangi satırın nereden geldiği yazılı ki
anket bir dahaki sefere tahminle doldurulmasın.

İki kaynak var ve ikisi de bağlayıcı:

1. **Bizim kodumuz.** Supabase'e ne yazdığımız; dosya adları aşağıda.
2. **SDK'ların `PrivacyInfo.xcprivacy` dosyaları.** Apple bunları
   derlemede toplayıp "privacy report" üretiyor. Ankette verdiğimiz
   cevap o raporla açıkça çelişmemeli. Bu sürümde gömülü olanlar:

   | SDK                         | Sürüm  | Beyan ettiği                                                                                                                                                     |
   | --------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | Google-Mobile-Ads-SDK       | 13.6.0 | DeviceID (bağlı, **izleme: evet**), CoarseLocation (bağlı), AdvertisingData (bağlı), ProductInteraction (bağlı), PerformanceData, CrashData, OtherDiagnosticData |
   | GoogleUserMessagingPlatform | 3.1.0  | CoarseLocation, PerformanceData, ProductInteraction — hepsi bağlı değil, izleme değil, amaç App Functionality                                                    |
   | RevenueCat                  | 5.x    | PurchaseHistory — bağlı değil, izleme değil, amaç App Functionality                                                                                              |

   Sürümler `node_modules/react-native-google-mobile-ads/package.json`
   içindeki `sdkVersions.ios` alanından geliyor. Sürüm yükseltilirse
   bildirimler yeniden okunmalı:

   ```
   plutil -convert xml1 -o - ~/Library/Caches/CocoaPods/Pods/Release/Google-Mobile-Ads-SDK/*/Frameworks/GoogleMobileAdsFramework/GoogleMobileAds.xcframework/ios-arm64/GoogleMobileAds.framework/PrivacyInfo.xcprivacy
   ```

Uygulama iki yapılandırmada farklı veri topluyor. Hangi sütunu
dolduracağın, gönderdiğin derlemede AdMob ve RevenueCat anahtarlarının
tanımlı olup olmadığına bağlı (`apps/mobile/.env`, EAS'te gizli
değişkenler). **Mağazaya giden derlemede ikisi de dolu**, yani
doldurulacak sütun sağdaki.

| Veri türü (Apple'ın adlandırması) | Anahtarsız derleme | AdMob + RevenueCat açıkken | Nereden                                                                                |
| --------------------------------- | ------------------ | -------------------------- | -------------------------------------------------------------------------------------- |
| Contact Info                      | Toplanmıyor        | Toplanmıyor                | Ad, e-posta, telefon hiç sorulmuyor; `profiles.display_name`'i uygulama hiç yazmıyor   |
| Health & Fitness                  | Toplanmıyor        | Toplanmıyor                | Aşağıdaki "tartışmalı iki satır"a bak — onboarding'deki `concern` sorusu               |
| Financial Info                    | Toplanmıyor        | Toplanmıyor                | Satın alma mağazada; kart bilgisi uygulamaya gelmiyor                                  |
| Location → Coarse Location        | **Toplanıyor**     | **Toplanıyor**             | `lib/region.ts` → `profiles.country_code`; reklam açıkken ayrıca AdMob (IP)            |
| Sensitive Info                    | Toplanmıyor        | Toplanmıyor                | —                                                                                      |
| Contacts                          | Toplanmıyor        | Toplanmıyor                | —                                                                                      |
| User Content                      | Toplanmıyor        | Toplanmıyor                | Kullanıcı metin girmiyor; tüm cevaplar seçenek                                         |
| Browsing History                  | Toplanmıyor        | Toplanmıyor                | —                                                                                      |
| Search History                    | Toplanmıyor        | Toplanmıyor                | —                                                                                      |
| Identifiers → User ID             | **Toplanıyor**     | **Toplanıyor**             | `progress/storage.ts` `getDeviceId()` — cihazda üretilen rastgele kimlik               |
| Identifiers → Device ID           | Toplanmıyor        | **Toplanıyor**             | AdMob; kendi kodumuz reklam kimliğini okumuyor                                         |
| Identifiers → Push Token          | Toplanmıyor        | **Toplanıyor**             | `lib/push/tokens.ts` → `push_tokens`; yalnızca kullanıcı bildirimleri açarsa           |
| Purchases                         | Toplanmıyor        | **Toplanıyor**             | RevenueCat **ve** kendi sunucumuz: `subscriptions` tablosu (ürün, durum, bitiş tarihi) |
| Usage Data → Product Interaction  | **Toplanıyor**     | **Toplanıyor**             | `lib/analytics.ts` → `analytics_events`; reklam açıkken ayrıca AdMob ve UMP            |
| Usage Data → Advertising Data     | Toplanmıyor        | **Toplanıyor**             | AdMob gösterim ve tıklama ölçümü                                                       |
| Diagnostics                       | Toplanmıyor        | **Toplanıyor**             | Kendi çökme raporumuz yok; AdMob çökme, performans ve tanılama verisi beyan ediyor     |
| Other Data → Other                | **Toplanıyor**     | **Toplanıyor**             | Onboarding cevapları, test sonuçları, oyun skorları (`lib/sync/index.ts`)              |

## Her veri için anketin sorduğu üç şey

**Identifiers → User ID**

- Amaç: App Functionality, Analytics
- Kimliğe bağlı mı: **Evet** (kullanıcının kendi kaydı bu kimlikle bulunuyor)
- İzleme için mi: **Hayır**

**Identifiers → Push Token**

- Amaç: App Functionality
- Kimliğe bağlı mı: **Evet** (kayıt kullanıcının kimliğiyle duruyor)
- İzleme için mi: Hayır
- Not: Yalnızca kullanıcı bildirimleri açarsa toplanıyor. Kapatınca
  kayıt silinmiyor, pasife alınıyor; hesap silinince gidiyor.
  Anahtarsız derlemede bildirim yok, jeton da yok.

**Identifiers → Device ID** (yalnızca reklamlar açıkken)

- Amaç: Third-Party Advertising
- Kimliğe bağlı mı: **Evet**
- İzleme için mi: **Hayır** — gerekçe aşağıda, "tartışmalı iki satır".

**Location → Coarse Location**

- Amaç: App Functionality (ülke sıralaması); reklamlar açıkken ayrıca
  Third-Party Advertising
- Kimliğe bağlı mı: **Evet**
- İzleme için mi: **Hayır**
- Not: Konum servisi kullanılmıyor, konum izni istenmiyor —
  `Info.plist`'te hiçbir `NSLocation...` anahtarı yok. Ülke, cihazın
  bölge ayarından okunuyor (`expo-localization`, `locale.regionCode`)
  ve ülke çözünürlüğünde saklanıyor. Reklamlar açıkken AdMob ayrıca
  IP'den yaklaşık konum çıkarabiliyor; SDK bunu kendi bildiriminde
  beyan ediyor. Kapatan ayar (`coarseLocationCollectionEnabled`) 13.12.0'da
  geldi, bizdeki 13.6.0'da yok.

**Purchases** (yalnızca abonelik açıkken)

- Amaç: App Functionality
- Kimliğe bağlı mı: **Evet**
- İzleme için mi: Hayır
- Not: Eskiden yalnızca RevenueCat'te duruyordu; artık webhook
  `subscriptions` tablosuna da yazıyor (ürün kimliği, durum, bitiş
  tarihi, deneme mi). Kart ya da tutar bilgisi gelmiyor.

**Usage Data → Product Interaction**

- Amaç: Analytics, App Functionality; reklamlar açıkken ayrıca
  Third-Party Advertising
- Kimliğe bağlı mı: **Evet** (olaylar rastgele kimlikle gönderiliyor)
- İzleme için mi: **Hayır**

**Usage Data → Advertising Data** (yalnızca reklamlar açıkken)

- Amaç: Third-Party Advertising
- Kimliğe bağlı mı: **Evet**
- İzleme için mi: **Hayır** — gerekçe aşağıda.

**Diagnostics** (yalnızca reklamlar açıkken)

- Amaç: Analytics, Third-Party Advertising
- Kimliğe bağlı mı: **Hayır** (SDK bildiriminde üçü de "bağlı değil")
- İzleme için mi: Hayır
- Not: Kendi çökme raporu servisimiz yok. Bu satır tamamen AdMob'un
  beyanından geliyor: çökme kaydı, performans verisi ve diğer tanılama.

**Other Data** (onboarding cevapları, test sonuçları, oyun skorları)

- Amaç: App Functionality, Analytics
- Kimliğe bağlı mı: **Evet**
- İzleme için mi: **Hayır**
- Not: Yaş **aralığı** soruluyor (`13-17`, `18-24`, … `55+`), doğum
  tarihi değil. Serbest metin alanı yok; bütün cevaplar sabit
  seçeneklerden.

## Karara bağlanan iki satır

Bu ikisi kodun söylediğiyle kapanmıyordu. **7 Aralık 2026'da ikisi de
karara bağlandı**; seçilen cevaplar yukarıdaki tabloda duruyor,
gerekçe ve alternatif burada. Karar yeniden açılırsa bu bölüm ve
tablo birlikte değişmeli.

### 1. Device ID "izleme için mi?" — SDK "evet" diyor, biz "hayır"

Google-Mobile-Ads-SDK 13.6.0'ın kendi bildiriminde `DeviceID` satırı
`tracking: true`. Bizim cevabımız **hayır**, çünkü:

- Reklamlar her yerde kişiselleştirilmemiş isteniyor
  (`src/lib/ads/admob.ts`, `requestNonPersonalizedAdsOnly: true`).
- ATT istemi hiç gösterilmiyor; `userTrackingUsageDescription`
  bilerek verilmiyor (`app.config.ts`, gerekçesi orada yazılı). İzin
  olmadığı için iOS reklam kimliğini sıfırlı döndürüyor, yani SDK
  uygulamalar arası izleme yapamıyor.

SDK'nın bildirimi yayıncıların **tamamını** kapsıyor —
kişiselleştirilmiş reklam gösterenler de o SDK'yı kullanıyor. Bizim
yapılandırmamızda izleme fiilen mümkün değil.

Bedeli: Apple'ın privacy report'unda bu satır yine "izleme" olarak
görünecek. Bugüne kadar bunun tek başına ret gerekçesi olduğu
görülmedi; anket uygulamayı, rapor SDK'yı tarif ediyor. Yine de
inceleme bunu sorarsa cevap yukarıdaki iki madde.

**Karar: böyle kalıyor.** Gerekçe, yukarıdaki iki maddenin
üstüne:

- İlk sürümde kişiselleştirilmiş reklamın getireceği fark
  varsayımsal; kullanıcı yok. ATT'ye izin verme oranı sektörde
  üçte birin altında, yani kazancın büyük kısmı zaten gelmiyor.
- Buna karşılık ATT istemi, hesap bile açmayan bir beyin oyunu
  uygulamasının ilk dakikasına izin ekranı koyuyor ve gizlilik
  kartını üç satır kabartıyor.
- Karar tek yönlü değil: sonradan ATT eklemek bir sürüm meselesi,
  eklendikten sonra geri almak ise kullanıcıya verilmiş bir sözü
  geri almak olur.

Değiştirmek istersen tek tutarlı yol: kişiselleştirilmiş reklama
geçmek, `userTrackingUsageDescription`'ı geri koymak, ATT istemini
göstermek ve ankette izleme = **evet** demek. O zaman
`legal/privacy-policy.*.md` de değişmeli.

### 2. `concern` cevabı sağlık verisi mi?

Onboarding'de "en çok hangisi zorluyor?" sorusunun seçenekleri:
`forgetfulness`, `distraction`, `slowThinking`, `none`
(`src/lib/onboarding.ts`). Yukarıdaki tabloda bu **Other Data**
altında; Health & Fitness "toplanmıyor" diyor.

Gerekçe: cevap hangi oyun kategorilerinin önerileceğini seçiyor, bir
sağlık kaydı değil; uygulamada hiçbir yerde tanı, ölçüm ya da sağlık
çıkarımı olarak kullanılmıyor ve testlerin klinik araç olmadığı hem
uygulamada hem mağaza metninde yazılı.

**Karar: `Other Data` altında kalıyor.** Karşı görüş de yazılı
dursun: kullanıcının kendi bildirdiği bir bilişsel şikâyet,
Apple'ın "user provided health data" tanımına çekilebilir. Daha
temkinli davranmak istersen **Health & Fitness → Health** satırını
"toplanıyor / App Functionality / kimliğe bağlı: evet / izleme:
hayır" diye işaretle. Bedeli: App Store'daki gizlilik kartında bir
beyin oyunu uygulamasına yakışmayan bir "Sağlık ve Fitness" başlığı
çıkar.

## Gönderim öncesi kontrol

- [ ] `apps/mobile/.env` ve EAS gizli değişkenlerinde hangi
      anahtarların dolu olduğunu doğrula; ankette o sütunu doldur.
- [ ] Reklamlar açıkken ATT istemi **çıkmamalı**. Gerçek cihazda bak:
      çıkıyorsa bir yerde `userTrackingUsageDescription` geri gelmiş
      demektir ve anketteki bütün "izleme: hayır" cevapları tutarsız
      kalır.
- [ ] Gizlilik politikası ve destek adresleri canlı mı (Apple
      erişemezse reddediyor).
- [ ] `legal/privacy-policy.*.md` ile bu tablo birbirini tutuyor mu.
- [ ] SDK sürümlerinden biri yükseltildiyse `PrivacyInfo.xcprivacy`
      dosyalarını yeniden oku (komut yukarıda).
