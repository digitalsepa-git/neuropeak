# Yayın hazırlığı — TestFlight ve mağaza

Kodla yapılabilecek her şey yapıldı. Kalanlar senin hesaplarını
istiyor: App Store Connect kaydı, mağaza metinleri ve anketler.

Supabase artık bağlı; kalanların hepsi Apple tarafında.

---

## Şu an yolu kapatan tek şey: `neuropeak.app`

**Alan adı kayıtlı değil.** 7 Aralık 2026'da bakıldı: `neuropeak.app`
için ne NS ne de SOA kaydı var, yani alan adı alınmamış.

Bunun önemi, bir pazarlama adresinin eksik olması değil:

- `destek@neuropeak.app` adresi **şu anda canlı olan** gizlilik
  politikasında, kullanım şartlarında, destek sayfasında, uygulamanın
  Ayarlar → E-posta Desteği satırında (`links.ts`) ve mağaza
  metinlerinde yazılı.
- MX kaydı olmadığı için o adrese yazılan her mektup geri dönüyor.
  Kullanıcı desteğe ulaşamıyor; Apple inceleme sırasında yazarsa o da
  ulaşamıyor.
- Alan adı başkasının eline geçerse NeuroPeak kullanıcılarının destek
  ve veri silme talepleri ona gider.

İki çıkış yolu var; **önerilen birincisi**:

1. **`neuropeak.app`'i al** (yılda ~15–20 $). Markanın adı zaten her
   yerde yazılı. Sonra ücretsiz e-posta yönlendirme kur (Cloudflare
   Email Routing ya da kayıt şirketinin kendi yönlendirmesi):
   `destek@neuropeak.app` → kendi gelen kutun. Hiçbir kod değişmez.
   Ek kazanç: Apple'ın istediği pazarlama adresi ve ileride GitHub
   Pages'e özel alan adı (`neuropeak.app/privacy`).
2. Alan adı almak istemiyorsan gerçekten sahip olduğun bir adres seç
   (ücretsiz bir Gmail olabilir). O zaman adres sekiz yerde
   değişir — `links.ts`, iki gizlilik politikası, iki kullanım
   şartı, iki destek sayfası, iki mağaza metni — ve site yeniden
   üretilir. Bu bir commit'lik iş.

Hangisi olursa olsun **Connect'e girmeden önce** halledilmeli:
destek adresi hem App Store kaydının zorunlu alanı, hem de
TestFlight'ın geri bildirim adresi.

---

## Yayından önce kapatılması şart olan üç şey

İlk TestFlight derlemesi (1.0.0, build 3) bunlar **olmadan** çıktı;
bilerek, inceleme için değişken sayısını azaltmak ve zinciri erken
görmek için. **Üçü de kapandı.** Ama 3 Kasım 2026'daki son üretim
derlemesi (build 7) de üçünü taşımıyordu; değişkenler ondan sonra
tanımlandı. Yani üçünün birden içinde olduğu ilk derleme 5 Aralık
2026'da başlatıldı ve EAS günlüğü dokuz değişkeni de yüklediğini
söylüyor.

1. ~~**Supabase bağlı olacak.**~~ 5 Aralık 2026'da proje Pro'ya
   geçti, on bir migration ve içerik uygulandı, yönetici hesabı
   açıldı. → madde 1.
2. ~~**Satın alma çalışacak.**~~ Ürünler, RevenueCat kurulumu ve
   `EXPO_PUBLIC_REVENUECAT_IOS_KEY` tamam. Geriye App Store
   Connect'in istediği paywall ekran görüntüsü kaldı. → madde 4.
3. ~~**Reklamlar olacak.**~~ Altı AdMob kimliği de EAS'te. Reklamlar
   yine de hemen akmaya başlamayacak: ödeme profili ve mağaza
   bağlantısı bekliyor, ama bunlar incelemeyi engellemiyor.
   → madde 5.

Dokuz ortam değişkeni üç ortamda da (production, preview,
development) eksiksiz. Hangi ortamın kullanılacağı artık
`eas.json`'da her profilde açıkça yazıyor; eskiden EAS bunu
çıkarsıyordu ve yalnızca `production-simulator` profilinde yazılıydı. `.env` git tarafından yok sayıldığı için bulut derlemesine
ulaşmıyor; belirleyici olan EAS'teki değerler.

## Kodda hazır olanlar

### Uygulama

- 29 mini oyun, 7 IQ testi, Beyin Yaşı ve üç profil testi — hepsi
  oynanıyor, hepsinin bankası yazılı. Listede "yakında" diye duran
  test yok.
- İçerik veritabanından okunuyor; bağlantı yoksa uygulamayla gelen
  gömülü bankaya düşüyor. Uygulama çevrimdışı tam çalışıyor.
- Türkçe ve İngilizce; dil ayarlardan değişiyor.
- Oyun başına ilerleme, XP, seviye, günlük seri, günlük görevler,
  rozetler, beyin haritası, haftalık lig.
- **Ayarlar → Gizlilik Politikası / Kullanım Şartları / E-posta
  Desteği** gerçekten açılıyor. Adresler `apps/mobile/src/lib/links.ts`
  içinde tek yerde.
- Bildirim anahtarı çalışıyor: izin istiyor, jetonu `push_tokens`'a
  yazıyor, kapatınca jetonu silmiyor pasife alıyor.

### Derleme yapılandırması

- `apps/mobile/eas.json` — development / preview / production
  profilleri. Production'da `autoIncrement` açık; build numarasını
  elle artırmaya gerek yok.
- `apps/mobile/app.json` — sürüm **1.0.0**, paket kimliği
  `com.neuropeak.iqarena` (iOS ve Android aynı),
  `ITSAppUsesNonExemptEncryption: false`. Bu bayrak olmadan her
  TestFlight yüklemesinde dışa aktarma uyumluluğu sorusu elle
  yanıtlanıyor; uygulama yalnızca standart HTTPS kullandığı için
  yanıt "hayır".
- `aps-environment` derleme profiline bağlı: geliştirme sandbox,
  TestFlight ve mağaza üretim APNs'i. Sabit bir değer, TestFlight
  derlemesinin sandbox'a kaydolmasına ve bildirimlerin sessizce hiç
  ulaşmamasına yol açıyordu.
- Simge, uyarlanabilir Android simgesi ve açılış ekranı yerinde
  (`assets/images/`, 1024×1024).

### Panel

- Giriş ve yönetici yetkilendirmesi; içerik düzenleme (oyun, test,
  soru, görev, rozet üst bilgileri); kullanıcı ve analitik ekranları;
  push kampanyası bestecisi ve segment kitle sayaçları.
- Sayılar veritabanında hesaplanıyor; panel ham olay satırı okumuyor.
- Huni artık gerçek: on beş olayın dokuzu hiç gönderilmiyordu ve
  bunların ikisi (`onboarding_complete`, `purchase_complete`) huni
  adımıydı — ekran "kurulumu bitiren yok, abone olan yok" diyordu.
  On beşinin on beşi de gönderiliyor. Bir test katalogla gönderimi
  karşılaştırıyor, yani boşluk sessizce geri gelemiyor.
- Bildirim açılması ölçülüyor: kullanıcı bildirime dokununca
  `push_deliveries.opened_at` doluyor ve `push_campaigns.opened_count`
  tetikleyiciyle artıyor. Push ekranında gönderilen kampanyaların
  alıcı, teslim, açılma ve oran sütunları var.
- Uzaktan kontrol sayfası canlı değerleri okuyor ve yazıyor.
- Kullanıcılar ekranında ülke dağılımı: kullanıcı, PRO ve yedi
  günde aktif sayısı ülke başına.
- Abonelikler ekranı: PRO üye sayısı, mağaza aboneliği, deneme,
  ödeme sorunu; abone listesi, elle PRO verme ve son webhook
  olayları.

**Ülke nereden geliyor.** `profiles.country_code` şemada baştan beri
vardı, küresel sıralama onu gösteriyordu ve hiçbir kod ona
yazmıyordu. Artık uygulama açılışta cihazın **bölge ayarını**
yazıyor: konum servisi kullanılmıyor, izin istenmiyor ve App
Privacy'ye yeni bir madde girmiyor. Değer bu yüzden "yaklaşık
ülke" — yurt dışındaki biri telefonunu kendi ülkesinin ayarlarıyla
kullanıyorsa orada görünüyor; panel bunu kendi altında yazıyor.
Ülkesi bilinmeyenler dağılımdan atılmıyor, "bilinmiyor" satırında
sayılıyor ki pay sessizce şişmesin.

Bu alan **yeni bir derleme ister**: 8. derleme ülkeyi yazmıyor, o
yüzden o derlemeden gelen kayıtların hepsi "bilinmiyor". 11. derleme
(1.0.0, 6 Aralık 2026) ülkeyi yazan ilk üretim derlemesi.

**Yetki nerede duruyor.** Panelde `service_role` anahtarı yok; her
sorgu yöneticinin kendi oturumuyla gidiyor ve izin RLS'te yazılı.
Kural tek yerde: panel sayfaları gizlemiyor, giriş yapmış ama
yönetici olmayan birine "bu hesap yönetici değil" diyor ve canlı
bölümler boş görünüyor — sessizce boş bir panel, bozuk bir panelden
ayırt edilemez.

Canlı veritabanında, yönetici olmayan ama girişi olan bir kullanıcı
taklit edilerek denendi:

| Yüzey                                                       | Sonuç                       |
| ----------------------------------------------------------- | --------------------------- |
| `profiles`, `push_campaigns`, `admins`                      | 0 satır                     |
| `admin_overview` / `funnel` / `retention` / `segment_sizes` | "yalnızca yöneticiler"      |
| İçerik yazma, `app_config` yazma                            | reddedildi                  |
| İçerik okuma (yayındaki kısım), `app_config` okuma          | açık — uygulamanın ihtiyacı |

Aynı sınır `supabase/tests/01_rls_assertions.sql` içinde sınanıyor,
yani bir migration ilkeyi gevşetirse CI düşüyor.

### Belgeler

- `legal/` — gizlilik politikası, kullanım şartları ve destek
  sayfası, iki dilde.
- `store/listing/{tr,en}.md` — mağaza metinleri.
- `store/app-privacy.md` — Apple'ın App Privacy anketinin yanıtları,
  hangi kodun hangi veriyi gönderdiğiyle birlikte.
- `store/screenshots/{tr,en}/` — 6.9" ekran görüntüleri, altı tane.

---

## Senin yapman gerekenler

### 1. Supabase projesi — **tamam**

Proje `NeuroPeak` kuruluşu altında, adı `nuropeak` (yazımda "e"
eksik, ref `moocxozyxxiljugvnigf`), bölge eu-central-1, plan **Pro**.

Ücretsiz plan aynı anda yalnızca iki aktif proje tutuyor ve bir
haftalık hareketsizlikten sonra projeyi duraklatıyordu — inceleme
sırasında veritabanının uyur halde olması tek başına risk. Diğer iki
proje (`kakuro`, `octopuspick`) ücretsiz kuruluşta kaldı; yalnızca
NeuroPeak Pro'ya geçti, böylece aylık ücret bir projeye ödeniyor.

5 Aralık 2026'da uygulananlar:

- On bir migration — 33 tablo, 11 numaralandırma.
- `npm run db:seed` — 29 oyun, 7 test, 182 soru, 1 ölçüm testi,
  3 profil testi, 42 rozet, 9 görev.
- Yönetici hesabı `digitalsepa@gmail.com`; `public.admins` satırı
  yazıldı, `is_admin()` ve `admin_overview()` doğrulandı. Hesap
  açılınca `on_auth_user_created` tetikleyicisi `profiles` satırını
  kendiliğinden oluşturdu.

**Yolda çıkan yayın engeli.** Migration'lar eksiksiz uygulandıktan
sonra uygulama tek satır içerik okuyamadı:

```
{"code":"42501","message":"permission denied for table games"}
```

Barındırılan Supabase yeni projelerde `anon` ve `authenticated`
rollerine okuma/yazma izni kendiliğinden vermiyor; yalnızca
`references`, `trigger` ve `truncate` geliyor. İzinler depoda vardı
ama yanlış yerde: testlerin kurduğu yerel ortam her izni peşinen
veriyordu, bu yüzden RLS testleri geçiyor, gerçek proje
çalışmıyordu. `20261205190000_role_grants.sql` izinleri migration'a
taşıdı; yerel ortam artık barındırılan Supabase kadar cimri
başlıyor, yani aynı açık bir daha CI'da görünür.

Canlıda doğrulandı: `anon` içeriği okuyor, başkasının profilini
göremiyor, yazmayı RLS reddediyor.

**Bağlantı.** Doğrudan bağlantı (`db.<ref>.supabase.co:5432`) IPv6
üzerinden; IPv4'ten bağlanmak için session pooler kullanılıyor:

```
postgresql://postgres.<ref>:ŞİFRE@aws-0-eu-central-1.pooler.supabase.com:5432/postgres
```

Veritabanı şifresi oluşturulduktan sonra bir daha gösterilmiyor;
unutulursa Database Settings → Reset password.

Bağlantı bilgileri yazıldı: `apps/mobile/.env`, `apps/admin/.env` ve
**EAS ortam değişkenleri** (üç ortamda da). Proje yeni anahtar
biçimini kullanıyor (`sb_publishable_…`); supabase-js 2.118 bunu
destekliyor.

### 2. Adresleri canlıya al — **kısmen tamam**

`legal/` altındaki belgeler artık bir siteye dönüşüyor:
`scripts/build-legal-site.sh` onları `docs/` altına yazıyor, GitHub
Pages de `main` dalının o klasörünü sunuyor. Altı sayfa, iki dil:

- <https://digitalsepa-git.github.io/neuropeak/privacy/>
- <https://digitalsepa-git.github.io/neuropeak/terms/>
- <https://digitalsepa-git.github.io/neuropeak/support/>
- <https://digitalsepa-git.github.io/neuropeak/en/privacy/>
- <https://digitalsepa-git.github.io/neuropeak/en/terms/>
- <https://digitalsepa-git.github.io/neuropeak/en/support/>

Destek sayfası App Store Connect'in **Support URL** alanı için var:
Apple o alana e-posta adresi kabul etmiyor, sayfa istiyor. Sayfa da
destek adresini veriyor — o yüzden yukarıdaki alan adı meselesi bu
sayfayı da etkiliyor.

Belgeler değişirse CI uyarıyor (`npm run legal:check`); siteyi
yeniden üretmek için `npm run legal:build`.

Apple gizlilik politikası adresine erişemezse inceleme reddediliyor,
o yüzden bu adres **Pages açık kaldığı sürece** geçerli. Alan adı
alınırsa Pages'e özel alan adı tanımlanır ve `links.ts` ile mağaza
metinlerindeki adresler `https://neuropeak.app/...` olur.

`destek@neuropeak.app` kutusu açılmadı ve alan adı da alınmadı —
en üstteki bölüme bak. Bu belgedeki tek gerçek engel bu.

### 3. Apple Developer Program

- ~~Üyelik ve App Store Connect erişimi.~~ **Tamam.**
- ~~`com.neuropeak.iqarena` kimliğiyle uygulama kaydı.~~ **Tamam.**
- ~~`eas.json` içindeki `ascAppId` ve `appleTeamId`.~~ **Tamam** —
  takım `2SH6N4AK3P`, uygulama `6828420507`. `eas submit` artık
  soru sormadan çalışır.

### 4. Abonelik ürünleri — **kuruldu**

App Store Connect'te `NeuroPeak PRO` abonelik grubu (22576766)
altında üç ürün de hazır: ülkeler (175'i de), fiyatlar, Türkçe ve
İngilizce adlar, grup görünen adı.

| Ürün kimliği                 | Tür                    | TR fiyat | Seviye |
| ---------------------------- | ---------------------- | -------- | ------ |
| `neuropeak_pro_annual`       | Yıllık                 | ₺999,99  | 1      |
| `neuropeak_pro_weekly`       | Haftalık, 3 gün deneme | ₺349,99  | 2      |
| `neuropeak_pro_annual_offer` | Yıllık, çıkış teklifi  | ₺499,99  | 2      |

Yıllık en üst seviyede duruyor: haftalık aboneden yıllığa geçiş
böylece anında yükseltme oluyor. Alttaki seviyeye koysaydık
değişiklik ancak bir sonraki yenilemede yürürlüğe girerdi, yani
kullanıcı "yıllığa geçtim" dedikten bir hafta sonra.

Fiyatlar koda yazılmıyor: üçünün de rakamı, haftalığa bölünmüş
fiyatı ve indirim oranı mağazadan geliyor. Katalogdaki rakamlar
yalnızca mağaza okunamadığında görünen yer tutucular.

RevenueCat projesi (`NeuroPeak`, `fa3de935`) de kurulu:

- App Store uygulaması `com.neuropeak.iqarena` bağlı. Satın alma
  anahtarı olarak hesapta duran `U35J7S3K6Y` seçildi; satın alma
  anahtarları uygulamaya değil Apple ekibine ait, issuer kimliği de
  App Store Connect'tekiyle aynı.
- `pro` **entitlement**'ı açık, üç ürün de bağlı. Kod yalnızca bu
  adı arıyor (`revenuecat.ts`), başka bir ad çalışmaz.
- `default` offering (current): `$rc_weekly` + `$rc_annual`.
- `exit_offer` offering: indirimli ürün. Ayrı duruyor çünkü
  `current`'a koyarsak normal paywall'da da görünür. Satın alma
  bütün offering'lere baktığı için ayrı offering sorun değil.

**API anahtarı tanımlı.** RevenueCat'in App Store public anahtarı
(`appl_` ile başlar) `EXPO_PUBLIC_REVENUECAT_IOS_KEY` adıyla EAS'te,
üç ortamda da duruyor — `.env`'de değil. `.env` git tarafından yok
sayılıyor, dolayısıyla bulut derlemesine ulaşmıyor; yalnızca oraya
yazmak TestFlight derlemesini etkilemez. AdMob'da tam olarak bu
başımıza gelmişti.

Geriye bir şey kaldı: **inceleme ekran görüntüsü.** Her abonelik
için App Store Connect bir paywall ekran görüntüsü istiyor. Paywall
simülatörde gerçek mağaza fiyatlarını gösteriyor, yani görüntü
alınabilir.

Abonelikler ilk sürümle birlikte incelemeye giriyor; tek başlarına
gönderilemiyorlar.

#### Üyelik altyapısı — **kod tarafı tamam, dağıtım bekliyor**

Mağaza ve RevenueCat kurulu olmasına rağmen **sunucu kimin abone
olduğunu bilmiyordu.** `profiles.is_pro` ilk göçten beri şemadaydı
ve ona hiçbir kod yazmıyordu; yetki yalnızca telefondaki RevenueCat
SDK'sında duruyordu. Görünen sonucu: paneldeki "PRO üye" sayısı hep
sıfır, CRM'in `is_pro` segmentleri hiç eşleşmiyor, ülke
dağılımındaki PRO kolonu boş. Görünmeyen sonucu daha ağır: bir
kullanıcıya **elle PRO vermenin yolu yoktu.**

Dört parça eklendi:

1. **Hesap bağlama.** Uygulama açılışta
   `Purchases.logIn(<kullanıcı kimliği>)` çağırıyor. Bu olmadan
   webhook olayı RevenueCat'in ürettiği anonim kimlikle geliyor ve
   hiçbir hesaba düşmüyor.
2. **Yetki tablosu.** `subscriptions` mağaza durumunu,
   `subscription_events` gelen her olayı, `pro_grants` elle verilen
   erişimi tutuyor. `profiles.is_pro` ve `pro_expires_at` bu üçünden
   türetiliyor (`refresh_pro`). Üç tabloda da RLS açık ve ilke yok:
   istemciye kapalılar, panel `security definer` işlevlerden bakıyor.
3. **Webhook.** `supabase/functions/revenuecat-webhook` — olayı
   yazıyor, durumu güncelliyor, yetkiyi yeniliyor. Olaylar
   `event.id` ile tekilleştiriliyor; sırasız gelen eski bir olay
   yeni durumu ezmiyor.
4. **Elle PRO.** Panelde **Abonelikler** ekranı: hesap kimliği,
   gerekçe ve isteğe bağlı bitiş tarihi. Gerekçe zorunlu ve kimin
   verdiği kayıtta. Mağaza aboneliğine dokunmuyor; ikisi ayrı
   duruyor ve biri bitince diğeri devam ediyor.

**Kullanıcıyı nasıl bulacaksın.** Hesaplar anonim: ad yok, e-posta
yok. Uygulamadaki Ayarlar → Destek bağlantısı artık hesap kimliğini
mektubun gövdesine yazıyor. Yani kişi destek adresine yazıyor, sen
kimliği panele yapıştırıyorsun.

**Senin yapman gereken iki adım** (ikisi de
`supabase/functions/revenuecat-webhook/README.md`'de ayrıntılı):

- Edge Function'ı dağıt (`--no-verify-jwt` ile) ve paylaşılan sırrı
  `supabase secrets set` ile yaz.
- RevenueCat → Project settings → Integrations → Webhooks: adresi ve
  aynı sırrı gir, **Sandbox'ı da aç.** TestFlight satın almaları
  sandbox'tan geliyor; zincirin çalıştığını yayından önce ancak
  böyle görürsün.

Dağıtılana kadar satın alma yine çalışıyor ve kullanıcı telefonunda
PRO oluyor — yetki SDK'dan okunuyor. Eksik olan sunucunun bunu
bilmesi.

**PRO içerik hâlâ istemcide kapatılıyor.** `tests.is_pro` işaretli
içerik RLS'te değil, uygulamada gizleniyor; anon anahtarla API'ye
giden biri o satırları okuyabilir. İncelemeyi engellemiyor ve
kullanıcı arayüzünden erişilmiyor, ama kapatılması gereken bir
gelir açığı. Sunucuda kapatmanın bedeli şu: webhook gecikirse
parasını ödemiş abone birkaç saniyeliğine içeriğini kaybeder.
Bilinçli olarak ertelendi.

### 5. AdMob — **kuruldu**

Hesap `digitalsepa@gmail.com` altında açık, yayıncı kimliği
`5819737950881065`. İki uygulama ve dört reklam birimi hazır:

| Uygulama          | Platform | Birimler       |
| ----------------- | -------- | -------------- |
| NeuroPeak iOS     | iOS      | Geçiş + ödüllü |
| NeuroPeak Android | Android  | Geçiş + ödüllü |

**İkisi birden gerekiyordu:** `app-ids.ts` yalnızca iki uygulama
kimliği de doluyken `isReal` diyor, tek platformun kimliğiyle
derlemek diğerini çöken hâline bırakacağı için böyle. Yani iOS'tan
önce çıkılsa bile Android uygulaması AdMob'da kayıtlı olmalı.

Altı kimlik `apps/mobile/.env`'e **ve EAS ortam değişkenlerine**
(üç ortamda da) yazıldı. EAS kısmı önemli: `.env` git tarafından yok
sayılıyor, dolayısıyla EAS sunucusuna gitmiyor ve yalnızca `.env`'e
yazmak bulut derlemesini etkilemiyor — daha önce tam burada hata
yapılmıştı. Kimlikler depoya yazılmadı; uygulama ikilisinde zaten
görünüyorlar ama herkese açık bir dosyada listelemek geçersiz
tıklama trafiğini davet ediyor.

Reklamlar henüz yayınlanmıyor, iki sebepten:

1. **Ödeme profili tamamlanmadı.** AdMob panelinde kırmızı uyarı
   duruyor; vergi ve ödeme bilgileri girilmeden inceleme başlamıyor.
2. **Uygulamalar mağazaya bağlı değil.** İkisi de "Requires review —
   limited ad serving" durumunda. Uygulama App Store'da yayımlandıktan
   sonra AdMob'da "Add store" ile bağlanması gerekiyor; inceleme
   birkaç gün sürüyor.

**Şalter ayrıca açılmalıydı.** Reklam kimlikleri doluyken bile
`ads.enabled` kapalıysa hiçbir reklam istenmiyor ve bu anahtar
`app_config` tablosundan okunuyor. Tablo üretimde bomboştu, kodun
varsayılanı da `false` idi: yani 8. derleme kimseye reklam
göstermeyecekti. İki yerden birden düzeltildi — varsayılan `true`
oldu (bu değer "ayar yok" ve "sunucuya ulaşılamadı" hâllerinde de
geçerli) ve tohumlama artık on anahtarın hepsini tabloya yazıyor.
Üretimde doğrulandı: `ads.enabled` satırı `true`. Yüklü 8. derleme
bunu bir sonraki açılışta okuyor, yeni derleme gerekmiyor.

Panelin `/remote` sayfası da gerçekten çalışıyor artık. Önceden
koddaki varsayılanları gösteriyordu ve "Kaydet" düğmesinin hiçbir
işlevi yoktu; şimdi canlı değerleri okuyor ve yöneticinin kendi
oturumuyla yazıyor. Satırı olmayan anahtarlar işaretleniyor ve
kaydederken onlar da yazılıyor — "satırı yok" ile "varsayılan
yazılı" aynı şey değil, ilkinde değer bir sonraki sürümde
değişebilir.

**İzleme yok, reklamlar kişiselleştirilmemiş.** Uygulama iOS'ta
izleme izni istemiyor: `userTrackingUsageDescription` verilmiyor,
yani `NSUserTrackingUsageDescription` Info.plist'e hiç girmiyor —
`expo prebuild` çıktısında doğrulandı. Reklam isteklerinin hepsi
`requestNonPersonalizedAdsOnly` ile gidiyor, Android'de de. İki
platformu ayırmak App Privacy'deki "izleme yok" beyanını yalnızca
iOS için doğru kılardı.

Bedeli açık ve bilerek kabul edildi: kişiselleştirilmiş reklam daha
çok kazandırıyor. Karşılığında izin ekranı yok ve ankette izleme
beyanı gerekmiyor.

**Onay (UMP) akışı eklendi.** Reklamlar kişiselleştirilmemiş olsa da
Avrupa Ekonomik Alanı, Birleşik Krallık ve düzenlemeli ABD
eyaletlerinde onay gerekiyor; onay reklamın kişiselleştirilmesinden
değil, cihazda veri saklamaktan doğuyor. SDK başlatılmadan önce
`AdsConsent.gatherConsent()` çağrılıyor ve `canRequestAds` yanlışsa
reklam istenmiyor. Onay okunamazsa reklam istenmiyor: "bilmiyorum"u
"serbest" diye okumak, onay hiç çalışmayan bir kurulumda sessizce
onaysız reklam göstermek olurdu.

> **Senin yapman gereken:** AdMob panelinde **Privacy & messaging →
> GDPR** altında bir mesaj oluşturup yayımla (Avrupa'ya açılmayacak
> olsan bile; App Store dünya geneline açık). Mesaj yoksa AEA'daki
> kullanıcılarda `canRequestAds` yanlış kalabilir ve orada hiç
> reklam görünmez. Aynı yerde **US states** mesajı da var; Kaliforniya
> ve benzeri eyaletler için.

Yeni reklam birimlerinin sunmaya başlaması bir saati bulabiliyor.
Kimlikler boşken uygulama reklamsız derleniyordu: reklam birimi
kimliği olmayınca `admob.ts` hiç reklam istemiyor. Uygulama
kimliğinin kendisi yine de derlemeye giriyor — yoksa Google'ın
SDK'sı açılışta uygulamayı düşürüyor — ve gerçek kimlik verilmemişse
Google'ın örnek kimliği yazılıyordu.

### 6. İlk TestFlight yüklemesi

```bash
npm i -g eas-cli
eas login
cd apps/mobile
eas build --platform ios --profile production
eas submit --platform ios --latest
```

TestFlight'ta doldurulacaklar:

- **Beta App Description** — `store/listing/tr.md` içindeki promosyon
  metni yeterli.
- **Feedback Email** — `destek@neuropeak.app`.
- **Beta App Review Information** — test hesabı gerekmiyor; uygulama
  hesapsız çalışıyor. Not alanına şunu yazmak incelemeyi hızlandırır:
  _"Uygulama hesap gerektirmez. Temel IQ Testi ücretsizdir ve
  abonelik olmadan tamamlanabilir."_

### 7. Mağaza kaydı

- `store/listing/{tr,en}.md` metinlerini App Store Connect'e aktar.
  Sayılar ve oyun adları katalogla birebir doğrulandı (7 Aralık 2026);
  dipnottaki dağılım değişmediği sürece metne dokunmaya gerek yok.
- **Support URL** alanına destek sayfasının adresini yaz, e-posta
  değil: Apple o alanda e-posta kabul etmiyor.
- `store/screenshots/{tr,en}/` içindeki altı görseli her dil için
  yükle (6.9", 1320×2868).
- Yaş sınırı anketi: bütün içerik başlıkları "Yok", reklam kutusu
  işaretli. Beklenen sonuç **12+**.
- App Privacy anketi: `store/app-privacy.md`. Gönderdiğin derlemede
  AdMob ve RevenueCat anahtarlarının dolu olup olmadığına göre
  doğru sütunu doldur.

---

### Abonelik ekranları

- Çıkış teklifi ekranında kullanım koşulları ve gizlilik politikası
  bağlantıları var. Abonelik satan **her** ekranda bulunmaları
  gerekiyor (App Store 3.1.2); paywall'da vardı, çıkış teklifinde
  yoktu.
- Ayarlarda "Satın alımları geri yükle" var. Önceden yalnızca
  paywall'daydı; yani aboneliği olan ve paywall'ı hiç görmeyen biri
  telefon değiştirdiğinde ona ulaşamıyordu.

## İnceleme öncesi riskler

**IQ iddiası.** App Store, ölçüm ve sağlık iddialarına karşı
hassas. Önlem olarak:

- Uygulama içinde test girişinde ve sonuç ekranında "eğlence ve
  zihinsel egzersiz amaçlıdır; klinik veya psikometrik bir teşhis
  aracı değildir" uyarısı var.
- Aynı cümle mağaza açıklamasının sonunda da var.
- Açıklamada "gerçek IQ'nu ölç", "zekânı artır" gibi iddialar yok.

Yine de reddedilirse en olası gerekçe budur; metni yumuşatmak
gerekebilir.

**Abonelik ekranı.** Apple fiyatın, dönemin ve otomatik yenilemenin
satın alma ekranında görünmesini şart koşuyor. Üçü de var; deneme
süresi varsa açıklama cümlesi deneme süresini de yazıyor.

**Boş durum.** İnceleyen kişi hiç oyun oynamadan Lig sekmesine
bakarsa üretilmiş rakipleri görecek. Ekranda "Deneme ligi — rakipler
şimdilik cihazında üretiliyor" kartı var, gerçek oyuncu gibi
sunulmuyor.

---

## Yayını engellemeyen bilinen eksikler

**Bildirim gönderilemiyor — işlev yazıldı, dağıtılmadı.** Zincirin
üç halkası baştan hazırdı: uygulama jetonu kaydediyor, panel
kampanyayı taslak olarak saklıyor, segment kuralı kitleye
çevriliyor. Dördüncüsü — taslağı alıp Expo'ya yollayan Edge
Function — artık `supabase/functions/send-push/` altında. Karar
veren saf bölümü testli; akışı gerçek bir projede denenmedi.

Dağıtmak için Supabase CLI'ın NeuroPeak hesabına bağlı olması
gerekiyor; adımlar `supabase/functions/send-push/README.md` içinde.
Dağıtılana kadar panel hâlâ haklı olarak "gönderim henüz yok"
diyor — paneldeki gönder düğmesi, işlev canlıda denendikten sonra
eklenecek.

İki tasarım boşluğu bu sırada ortaya çıktı: `local_hour` alanı
"kullanıcının kendi saati" diyor ama hiçbir tabloda zaman dilimi
tutulmuyor, yani saatli gönderim yapılamıyor (işlev böyle bir
kampanyayı reddediyor); ve Expo'nun "kabul edildi" bileti cihaza
ulaştığı anlamına gelmiyor — kesin sonuç makbuzla geliyor, onu okuyan
kod yok.

**Panelden içerik eklenemiyor, silinemiyor.** Var olan içerik
düzenlenebiliyor; yeni oyun/test/soru eklemek ve silmek yok. İçerik
`packages/content` içinde yazılı ve seed ile gidiyor.

**Lig rakipleri gerçek değil.** Sunucu tarafı lig eşleştirmesi
yazılmadı; rakipler cihazda üretiliyor ve ekran bunu söylüyor.

**Dil desteği iki dil.** Arapça, İspanyolca ve Portekizce altyapısı
hazır ama çeviri yok.
