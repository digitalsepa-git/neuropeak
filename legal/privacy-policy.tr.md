# NeuroPeak Gizlilik Politikası

**Son güncelleme:** 7 Aralık 2026

NeuroPeak: IQ Arena ("uygulama"), zihinsel egzersiz ve eğlence amaçlı
mini oyunlar ve testler sunar. Bu belge, uygulamanın hangi verileri
topladığını, neden topladığını ve ne kadar sakladığını anlatır.

Kısaca: **hesap açmıyorsun, adını ve e-postanı sormuyoruz.** Uygulama
seni, ilk açılışta cihazında üretilen rastgele bir kimlikle tanıyor.
Bu kimlik yalnızca senin ilerlemeni kendi içinde tutarlı tutmak için
var; bir kişiye, telefona ya da reklam kimliğine bağlı değil.

## Topladığımız veriler

### 1. Cihazda kalanlar

Aşağıdakiler cihazının kendi depolamasında durur. Sunucuya
gönderilmez; uygulamayı silince gider.

- Dil tercihin
- Onboarding cevapların (aşağıdaki kopyası sunucuya da gidebilir)
- XP, seviye, yıldız, seri, günlük görevler
- Beyin haritası puanların ve son yedi günün etkinliği
- Lig durumun ve haftalık XP'n
- Test sonuçlarının yerel kopyası

### 2. Sunucuya gönderilenler

Uygulama bir Supabase veritabanına bağlı olduğunda aşağıdakiler
rastgele kimliğinle birlikte gönderilir:

| Veri                 | İçeriği                                                                                                                                                                                                                                                                                                                                                           | Niçin                                                        |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Bildirim kimliği     | Bildirimleri açtıysan cihazının push token'ı, platformu ve dili                                                                                                                                                                                                                                                                                                   | Hatırlatma gönderebilmek                                     |
| Onboarding cevapları | Yaş **aralığı** (doğum tarihi değil), odak alanları, günlük hedef, zorlandığın alan, egzersiz alışkanlığı, bildirim izni                                                                                                                                                                                                                                          | Günlük planı ve başlangıç zorluğunu kurmak                   |
| Test sonuçları       | Test kimliği, ham puan, IQ puanı, yüzdelik, doğru/cevaplanan soru sayısı, alt boyut puanları, süre, tarih                                                                                                                                                                                                                                                         | Sonuç geçmişini göstermek, puanı yaş grubuyla karşılaştırmak |
| Ülke                 | Cihazının bölge ayarından okunan iki harfli ülke kodu (TR, DE gibi) — konum servisi kullanılmaz, konum izni istenmez                                                                                                                                                                                                                                              | Ülke sıralamasını gösterebilmek                              |
| Abonelik             | Hangi ürünü aldığın, aboneliğin durumu, bitiş tarihi, deneme sürümü olup olmadığı                                                                                                                                                                                                                                                                                 | PRO erişimini sunucuda da tanıyabilmek                       |
| İlerleme             | XP, seviye, seri gün sayısı, en uzun seri, son etkin gün, seri dondurma hakkı                                                                                                                                                                                                                                                                                     | Cihaz değiştirsen de ilerlemenin kaybolmaması                |
| Kullanım olayları    | Olayın adı (uygulama açılışı, onboarding, test başlatma/bitirme, oyun başlatma/bitirme, paywall görüntüleme/kapatma, satın alma başlatma/tamamlama, reklam izleme, rozet kazanma, lige yükselme, bildirime dokunma), olayla gelen alanlar (oyun kimliği, kategori, zorluk, seviye, test kimliği, IQ puanı, doğru sayısı), platform (iOS/Android) ve zaman damgası | Hangi oyunların oynandığını, nerede takılındığını görmek     |

Bu kayıtların hiçbirinde ad, e-posta, telefon numarası, rehber,
fotoğraf ya da cihaz kimliği yoktur. Saklanan tek yer bilgisi
yukarıdaki ülke kodudur; sokak, şehir ya da koordinat düzeyinde bir
konum hiçbir zaman toplanmaz.

### 3. Üçüncü taraf servisler

- **Google AdMob** — reklamlar açıkken. Reklam göstermek ve ölçmek
  için Google kendi verilerini toplar (cihaz türü, IP'den çıkarılan
  yaklaşık konum, cihaz kimliği gibi). **Reklamlar her zaman
  kişiselleştirilmemiş isteniyor**, yani seni uygulamalar arasında
  izleyen bir reklam profili kurulmuyor. Bu yüzden iOS'ta izleme
  izni (App Tracking Transparency) hiç sorulmuyor. Avrupa Ekonomik
  Alanı, Birleşik Krallık ve düzenlemeli ABD eyaletlerinde reklam
  istemenin tek koşulu Google'ın onay formunda verdiğin cevap; onay
  yoksa reklam istenmiyor. Google'ın politikası:
  <https://policies.google.com/privacy>
- **RevenueCat** — abonelik açıkken. Satın alma durumunu doğrulamak
  için mağazadan gelen abonelik bilgilerini işler ve durum
  değiştiğinde sunucumuza bildirir; biz de aboneliğin durumunu
  yukarıdaki tabloda yazdığı kadarıyla saklarız. Kart bilgisi ya da
  ödenen tutar bize hiç gelmez.
  <https://www.revenuecat.com/privacy>
- **Apple App Store / Google Play** — satın almayı sen mağazada
  yaparsın; kart bilgilerini biz görmeyiz.
- **Supabase** — yukarıdaki verilerin saklandığı veritabanı
  sağlayıcısı. <https://supabase.com/privacy>

### 4. Bildirimler

Bildirimler varsayılan olarak kapalıdır. Ayarlar'dan açtığında —
yalnızca o anda — cihazının bildirim izni istenir ve izin verirsen
cihazının **bildirim kimliği (push token)** sunucumuzda saklanır.
Saklanan şey cihazı adresleyen bir dizgidir; adını, e-postanı ya da
konumunu içermez.

Bildirimleri kapattığında kayıt silinmez, pasife alınır: aynı cihazı
yeniden açtığında tanıyabilmek için. Kaydın tamamen silinmesini
istersen hesabını silmen yeterli; bildirim kimliği de onunla gider.

Bir hatırlatma gönderdiğimizde, bildirimin sana ulaşıp ulaşmadığını
ve dokunup dokunmadığını kaydediyoruz. Kaydedilen şey o bildirimin
kimliği ve zamanı; bildirimin içeriği ya da ne yaptığın değil. Bunu
yalnızca gereksiz bildirim göndermemek için tutuyoruz.

## Yapmadıklarımız

- Veriyi satmıyoruz.
- Reklam ağları dışında kimseyle paylaşmıyoruz.
- Profil çıkarıp sana uygulama dışında reklam göstermiyoruz.
- Çocuklara yönelik bir uygulama değiliz ve bilerek 13 yaşından küçük
  kullanıcılardan veri toplamıyoruz.

## Ne kadar saklıyoruz

Test sonuçları ve ilerleme, uygulamayı kullanmayı bıraktıktan sonra en
çok 24 ay saklanır. Kullanım olayları 14 ay sonra silinir. Cihazdaki
veriler uygulamayı silince gider.

## Haklarını nasıl kullanırsın

Hesap olmadığı için verini rastgele kimliğinle buluruz. Silme ya da
kopya talebin için <digitalsepa@gmail.com> adresine yaz; uygulamadaki
**Ayarlar → E-posta Desteği** satırı bu adresi açar. Talebi 30 gün
içinde yanıtlarız. Rastgele kimliğini bilmediğimiz bir talepte veriyi
eşleştiremeyebileceğimizi baştan söyleyelim; uygulamayı sildiysen
cihazdaki kimlik de silinmiş olur.

## Bu test bir teşhis değildir

Uygulamadaki IQ testleri ve "beyin yaşı" gibi ölçümler eğlence ve
zihinsel egzersiz amaçlıdır. Klinik ya da psikometrik bir teşhis
aracı değildir; sağlıkla ilgili bir karar için kullanılmamalıdır.

## Değişiklikler

Bu politika değişirse üstündeki tarih güncellenir. Önemli bir değişiklik
olursa uygulama içinde bildiririz.

## İletişim

<digitalsepa@gmail.com>
