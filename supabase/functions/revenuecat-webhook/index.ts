/**
 * RevenueCat'in abonelik olaylarını veritabanına yazar.
 *
 * Zincirin eksik halkasıydı: satın alma telefonda oluyor, yetki
 * RevenueCat'te duruyordu ve sunucu kimin abone olduğunu
 * bilmiyordu. Artık her olay `subscription_events`'e düşüyor,
 * `subscriptions` güncel durumu tutuyor ve `profiles.is_pro`
 * ikisinden türetiliyor.
 *
 * Yetki: RevenueCat'in gönderdiği `Authorization` başlığı
 * `REVENUECAT_WEBHOOK_SECRET` ile birebir aynı olmak zorunda. Supabase
 * JWT'si yok — bu uç noktayı çağıran RevenueCat, bizim kullanıcımız
 * değil. Bu yüzden fonksiyon `--no-verify-jwt` ile dağıtılıyor ve
 * paylaşılan sır tek kapı.
 *
 * Yazma `service_role` ile: `apply_subscription_event` başka hiçbir
 * rolü kabul etmiyor.
 *
 * Dağıtım ve sır kurulumu: README.md.
 */

import { createClient } from 'npm:@supabase/supabase-js@2';

import { mapEvent } from './events.ts';

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * Sırları uzunluk sızdırmadan karşılaştırır.
 *
 * `===` ilk farklı baytta duruyor ve geçen süre sırrın ne kadarının
 * doğru olduğunu söylüyor. Burada ölçülebilir bir fark bekleniyor mu?
 * Hayır. Ama doğrusunu yazmak bir satır.
 */
function sameSecret(given: string, expected: string): boolean {
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(expected);
  let diff = a.length ^ b.length;

  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }

  return diff === 0;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== 'POST') return json({ error: 'Yalnızca POST.' }, 405);

  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const secret = Deno.env.get('REVENUECAT_WEBHOOK_SECRET');

  if (!url || !serviceKey) {
    return json({ error: 'Supabase ortam değişkenleri eksik.' }, 500);
  }

  // Sır tanımlı değilse uç nokta açık demektir; açık bırakmak yerine
  // kapatıyoruz. Yoksa yanlış kurulmuş bir dağıtımda herkes
  // abonelik yazabilirdi.
  if (!secret) {
    return json({ error: 'REVENUECAT_WEBHOOK_SECRET tanımlı değil.' }, 500);
  }

  const authorization = req.headers.get('Authorization');
  if (authorization === null || !sameSecret(authorization, secret)) {
    return json({ error: 'Yetkisiz.' }, 401);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Gövde JSON olmalı.' }, 400);
  }

  const mapped = mapEvent(body);
  if (!mapped.ok) {
    // 400 bilerek: RevenueCat 2xx dışını yeniden deniyor ve
    // okuyamadığımız bir olayı sonsuza kadar denemesi doğru değil.
    // Gövdeyi geri yazmıyoruz, gerekçeyi yazıyoruz.
    return json({ error: mapped.reason }, 400);
  }

  const event = mapped.event;
  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.rpc('apply_subscription_event', {
    p_event_id: event.eventId,
    p_app_user_id: event.appUserId,
    p_type: event.type,
    p_status: event.status,
    p_product_id: event.productId,
    p_store: event.store,
    p_environment: event.environment,
    p_expires_at: event.expiresAt,
    p_event_at: event.eventAt,
    p_is_trial: event.isTrial,
    p_payload: body,
  });

  if (error !== null) {
    // 500: RevenueCat yeniden denesin. Geçici bir veritabanı
    // sorununda olayı kaybetmek, aboneyi yetkisiz bırakmak olurdu.
    return json({ error: error.message }, 500);
  }

  const row = Array.isArray(data) ? data[0] : data;
  const applied = (row as { applied?: boolean } | null)?.applied ?? false;
  const matched = (row as { matched_user?: string | null } | null)?.matched_user ?? null;

  return json(
    {
      // false: olay daha önce işlenmiş. Yeniden gönderim olağan,
      // hata değil; 200 dönüyoruz ki RevenueCat denemeyi bıraksın.
      applied,
      // null: olay bir hesaba bağlanamadı (anonim RevenueCat
      // kimliği). Kayıt duruyor, yetki değişmedi.
      matched: matched !== null,
      type: event.type,
      status: event.status,
    },
    200,
  );
});
