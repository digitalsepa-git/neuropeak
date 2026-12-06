# revenuecat-webhook

RevenueCat'in abonelik olaylarını veritabanına yazan Edge Function.
`profiles.is_pro` ve `pro_expires_at` artık buradan doluyor — bugüne
kadar o iki alana hiçbir kod yazmıyordu.

Saf bölümü (`events.ts`) testli: olay türünden abonelik durumuna
eşleme ve zaman çevrimi. Akış (`index.ts`) Deno'ya bağlı ve
buradan çalışmıyor.

> **Dağıtılmadan önce PRO kimseye verilmiyor.** Uygulama satın almayı
> tamamlıyor ve kullanıcı telefonunda PRO oluyor (yetki RevenueCat
> SDK'sından okunuyor), ama sunucu bunu bilmiyor: panelde "PRO üye"
> sıfır kalıyor, `is_pro` segmentleri eşleşmiyor.

## Dağıtım

Üç adım. İkisinde bir sır üretiliyor ve o sırrı yalnızca sen
göreceksin; buraya ya da sohbete yazma.

**1. Sırrı üret ve panoya al.** Terminalde:

```bash
openssl rand -hex 32 | tr -d '\n' | pbcopy
```

**2. Supabase'e yaz.** `supabase secrets set` değeri soracak —
panodan yapıştır:

```bash
supabase secrets set REVENUECAT_WEBHOOK_SECRET --project-ref moocxozyxxiljugvnigf
```

**3. Fonksiyonu dağıt.** `--no-verify-jwt` zorunlu: bu uç noktayı
çağıran RevenueCat, bizim kullanıcımız değil, dolayısıyla elinde
Supabase JWT'si yok. Kapı paylaşılan sır.

```bash
supabase functions deploy revenuecat-webhook --project-ref moocxozyxxiljugvnigf --no-verify-jwt
```

`SUPABASE_URL` ve `SUPABASE_SERVICE_ROLE_KEY` Edge Function'lara
kendiliğinden veriliyor; ayrıca tanımlamak gerekmiyor.

## RevenueCat tarafı

RevenueCat panelinde **Project settings → Integrations → Webhooks**:

| Alan                 | Değer                                                                      |
| -------------------- | -------------------------------------------------------------------------- |
| Webhook URL          | `https://moocxozyxxiljugvnigf.supabase.co/functions/v1/revenuecat-webhook` |
| Authorization header | 1. adımda ürettiğin sır, olduğu gibi                                       |
| Environment          | Production **ve** Sandbox                                                  |

Sandbox'ı da açmak önemli: TestFlight satın almaları sandbox'tan
geliyor ve zincirin çalıştığını yayından önce ancak böyle görürsün.

`Authorization` başlığı birebir karşılaştırılıyor — `Bearer` öneki
ekleme, RevenueCat ne yazdıysan onu gönderiyor.

## Çalıştığını nasıl görürsün

RevenueCat'in webhook ekranında **Send test event** var. Gönderdikten
sonra panelde **Abonelikler** sayfasının altındaki "Son olaylar"
listesinde `TEST` satırı görünüyor.

Test olayı yetkiye dokunmuyor (`events.ts`, `statusFor`): kaydediliyor
ama kimseyi PRO yapmıyor. Zincirin ucunu görmek için gerçek bir
sandbox satın alması gerekiyor.

## Olay türünden duruma eşleme

| RevenueCat olayı                                                                                                    | Durum            |
| ------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `INITIAL_PURCHASE`, `RENEWAL`, `UNCANCELLATION`, `PRODUCT_CHANGE`, `SUBSCRIPTION_EXTENDED`, `NON_RENEWING_PURCHASE` | `active`         |
| `CANCELLATION`                                                                                                      | `cancelled`      |
| `EXPIRATION`                                                                                                        | `expired`        |
| `BILLING_ISSUE`                                                                                                     | `billing_issue`  |
| `SUBSCRIPTION_PAUSED`                                                                                               | `paused`         |
| `CANCELLATION` / `EXPIRATION`, gerekçe `CUSTOMER_SUPPORT`                                                           | `refunded`       |
| `TEST`, `TRANSFER`, bilinmeyen türler                                                                               | kayıt, yetki yok |

`cancelled` "erişim bitti" demek değil: kullanıcı otomatik
yenilemeyi kapattı, dönem sonuna kadar abone. Erişim kararını durum
değil bitiş tarihi veriyor (`refresh_pro`).

Olaylar `event.id` ile tekilleştiriliyor. RevenueCat teslim
edilemeyen olayı yeniden gönderiyor; ikinci gelişte fonksiyon
`applied: false` dönüyor ve 200 veriyor, yani deneme duruyor.

## Anonim kimlikler

Olay bir hesaba `app_user_id` üzerinden bağlanıyor ve o kimlik bizim
Supabase kullanıcı kimliğimiz: uygulama oturumu kurarken
`Purchases.logIn(userId)` çağırıyor (`apps/mobile/src/lib/billing`).

Bu çağrıdan önce yapılmış bir satın alma `$RCAnonymousID:...`
kimliğiyle gelir; böyle bir olay kaydediliyor ama kimseye
bağlanamıyor (`subscription_events.user_id` null, yanıt
`matched: false`). Kullanıcı uygulamayı bir kez daha açtığında
RevenueCat kimlikleri birleştiriyor ve sonraki olay hesaba düşüyor;
geçmiş olay düşmüyor. Yayından önceki tek satın alma yolu TestFlight
olduğu için bu pratikte sandbox'ta görünür, yayında görünmez.
