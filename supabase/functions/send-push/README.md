# send-push

Taslak bir push kampanyasını alıp Expo'nun push servisine yollayan
Edge Function. Zincirin dördüncü halkası: uygulama jetonu
`push_tokens`'a yazıyor, panel kampanyayı taslak olarak saklıyor,
`segment_audience()` kuralı kitleye çeviriyor — gönderen buydu.

> **Henüz dağıtılmadı ve uçtan uca çalıştırılmadı.** Saf bölümü
> (`messages.ts`) testli; akış (`index.ts`) gerçek bir projede
> denenmedi. Aşağıdaki adımlar atılana kadar panel hâlâ haklı
> olarak "gönderim henüz yok" diyor.

## Dağıtım

Supabase CLI şu an başka bir hesaba bağlıysa (`supabase projects list`
NeuroPeak'i göstermiyorsa) önce hesabı değiştirin:

```bash
supabase login
```

Sonra:

```bash
supabase functions deploy send-push --project-ref moocxozyxxiljugvnigf
```

Ayrı bir ortam değişkeni gerekmiyor: `SUPABASE_URL`,
`SUPABASE_ANON_KEY` ve `SUPABASE_SERVICE_ROLE_KEY` Edge Function'lara
kendiliğinden veriliyor.

## Çağırma

Gövde yalnızca kampanya kimliğini istiyor; başlıkta **yöneticinin
kendi erişim jetonu** olmalı.

```bash
curl -X POST "https://moocxozyxxiljugvnigf.supabase.co/functions/v1/send-push" -H "Authorization: Bearer $ADMIN_ACCESS_TOKEN" -H "Content-Type: application/json" --data '{"campaignId":"<uuid>"}'
```

Başarılı yanıt:

```json
{ "recipients": 128, "delivered": 124, "retired": 3, "failed": 4 }
```

- `recipients` — kitledeki kullanıcı sayısı (cihaz değil).
- `delivered` — en az bir cihazı Expo tarafından kabul edilen kullanıcı.
- `retired` — cihazı artık kayıtlı olmadığı için pasife alınan jeton.
- `failed` — reddedilen mesaj sayısı.

## Yetki neden iki katmanlı

Çağıranın yönetici olduğu **kendi oturumuyla** doğrulanıyor;
gönderimin kendisi `service_role` ile yapılıyor. İkisi de gerekli:

- `push_campaigns_guard_status` tetikleyicisi durumu yalnızca
  `service_role`ün değiştirmesine izin veriyor.
- `push_deliveries` tablosunun insert ilkesi yok; yazmak için RLS'i
  atlamak gerekiyor.
- Panele `service_role` anahtarı vermek istemiyoruz — panelin
  tamamı yöneticinin kendi oturumuyla konuşuyor ve yetki RLS'te
  yazılı. Bu işlev o kuralı bozmadan araya giriyor.

## Yapmadıkları

- **Saatli gönderim yok.** `push_campaigns.local_hour` "kullanıcının
  kendi saati" diyor ama hiçbir tabloda zaman dilimi tutulmuyor, yani
  saat yerine getirilemiyor. Saati dolu olan kampanya reddediliyor:
  sessizce hemen göndermek, yöneticinin "gece yarısı gönderme"
  talimatını çiğnemek olurdu. Saatin işe yaraması için önce
  kullanıcının zaman diliminin tutulması gerekiyor.
- **Segmentsiz kampanya reddediliyor.** `segment_id` boş bırakılabilen
  bir sütun ama "segment yok" ile "herkes" aynı şey değil; yanlışlıkla
  herkese göndermektense hata vermek yeğdir.
- **Tekrar gönderim yok.** Yalnızca `draft` ve `scheduled` kampanyalar
  gönderiliyor; gönderilmiş bir kampanya ikinci kez yollanmıyor.
- **Açılma takibi yok.** `push_deliveries.opened_at` doldurulmuyor;
  uygulamada da onu yazan bir kod yok.
- **Expo makbuzları okunmuyor.** Expo bileti "kabul edildi" demek
  cihaza ulaştı demek değil; kesin sonuç birkaç dakika sonra makbuzla
  geliyor. `delivered_count` bu yüzden "Expo kabul etti" sayısı.
