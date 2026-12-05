/**
 * Taslak kampanyayı alıp Expo'nun push servisine yollar.
 *
 * Zincirin dördüncü halkası: uygulama jetonu `push_tokens`'a
 * yazıyor, panel kampanyayı taslak olarak saklıyor, `segment_audience()`
 * kuralı kitleye çeviriyor — gönderen yoktu.
 *
 * Yetki iki katmanlı ve bu bilerek böyle. Çağıranın kendi oturumu
 * yönetici mi diye bakılıyor; gönderimin kendisi `service_role` ile
 * yapılıyor çünkü `push_campaigns` durumunu yalnızca o rol
 * değiştirebiliyor (`push_campaigns_guard_status`) ve
 * `push_deliveries` tablosunun insert ilkesi yok. Panele
 * `service_role` anahtarı vermemek için paneldeki oturum yalnızca
 * kimlik kanıtı olarak kullanılıyor.
 *
 * Dağıtım ve çağırma: README.md.
 */

import { createClient } from 'npm:@supabase/supabase-js@2';

import {
  EXPO_CHUNK_SIZE,
  EXPO_PUSH_URL,
  type AudienceRow,
  type ExpoTicket,
  buildMessages,
  chunk,
  deliveredUsers,
  readTickets,
  recipientsOf,
} from './messages.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

function hata(message: string, status: number): Response {
  return json({ error: message }, status);
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return hata('Yalnızca POST.', 405);

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!url || !anonKey || !serviceKey) {
    return hata('Supabase ortam değişkenleri eksik.', 500);
  }

  const authorization = req.headers.get('Authorization');
  if (!authorization) return hata('Authorization başlığı gerekli.', 401);

  let campaignId: unknown;
  try {
    campaignId = ((await req.json()) as { campaignId?: unknown }).campaignId;
  } catch {
    return hata('Gövde JSON olmalı.', 400);
  }
  if (typeof campaignId !== 'string' || campaignId.length === 0) {
    return hata('campaignId gerekli.', 400);
  }

  // Çağıranın kendi oturumu: yalnızca "bu kişi yönetici mi" sorusu için.
  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });

  const { data: userData, error: userError } = await caller.auth.getUser();
  if (userError || !userData.user) return hata('Oturum geçersiz.', 401);

  // `admins_read_self_or_admin` ilkesi kendi satırını okumaya izin
  // veriyor; satır yoksa yönetici değil.
  const { data: adminRow } = await caller
    .from('admins')
    .select('user_id')
    .eq('user_id', userData.user.id)
    .maybeSingle();

  if (!adminRow) return hata('Yalnızca yöneticiler gönderebilir.', 403);

  const service = createClient(url, serviceKey, { auth: { persistSession: false } });

  const { data: campaign, error: campaignError } = await service
    .from('push_campaigns')
    .select('id, segment_id, title_tr, body_tr, title_en, body_en, local_hour, status')
    .eq('id', campaignId)
    .maybeSingle();

  if (campaignError) return hata(`Kampanya okunamadı: ${campaignError.message}`, 500);
  if (!campaign) return hata('Kampanya yok.', 404);

  if (campaign.status !== 'draft' && campaign.status !== 'scheduled') {
    return hata(`Bu kampanya "${campaign.status}" durumunda; yeniden gönderilmiyor.`, 409);
  }

  if (!campaign.segment_id) {
    return hata('Kampanyanın segmenti yok. Segmentsiz gönderim kabul edilmiyor.', 400);
  }

  // Alan "kullanıcının kendi saati" diyor ama hiçbir tabloda zaman
  // dilimi tutulmuyor; saati yerine getirmenin yolu yok. Sessizce
  // hemen göndermek, yöneticinin "gece yarısı gönderme" talimatını
  // çiğnemek olurdu — o yüzden reddediliyor.
  if (campaign.local_hour !== null) {
    return hata(
      'Saatli gönderim yok: kullanıcıların zaman dilimi tutulmuyor, ' +
        'bu yüzden yerel saat yerine getirilemiyor. Saati boş bırakın.',
      400,
    );
  }

  const { error: sendingError } = await service
    .from('push_campaigns')
    .update({ status: 'sending' })
    .eq('id', campaign.id)
    .eq('status', campaign.status);

  if (sendingError) return hata(`Durum değiştirilemedi: ${sendingError.message}`, 500);

  async function basarisiz(message: string, status: number): Promise<Response> {
    await service.from('push_campaigns').update({ status: 'failed' }).eq('id', campaignId);
    return hata(message, status);
  }

  const { data: audienceData, error: audienceError } = await service.rpc('segment_audience', {
    p_segment_id: campaign.segment_id,
  });

  if (audienceError) {
    return await basarisiz(`Kitle çıkarılamadı: ${audienceError.message}`, 500);
  }

  const audience = (audienceData ?? []) as AudienceRow[];
  const recipients = recipientsOf(audience);

  if (audience.length === 0) {
    await service
      .from('push_campaigns')
      .update({
        status: 'sent',
        sent_at: new Date().toISOString(),
        recipient_count: 0,
        delivered_count: 0,
      })
      .eq('id', campaign.id);

    return json({ recipients: 0, delivered: 0, retired: 0, failed: 0 }, 200);
  }

  const messages = buildMessages(campaign, audience, campaign.id);

  const accepted: string[] = [];
  const retire: string[] = [];
  const failures: { token: string; message: string }[] = [];

  for (const group of chunk(messages, EXPO_CHUNK_SIZE)) {
    const tokens = group.map((message) => message.to);

    let tickets: ExpoTicket[];
    try {
      const response = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(group),
      });

      if (!response.ok) {
        return await basarisiz(`Expo ${response.status} döndürdü: ${await response.text()}`, 502);
      }

      tickets = ((await response.json()) as { data?: ExpoTicket[] }).data ?? [];
    } catch (error) {
      const sebep = error instanceof Error ? error.message : String(error);
      return await basarisiz(`Expo'ya ulaşılamadı: ${sebep}`, 502);
    }

    const okuma = readTickets(tokens, tickets);
    accepted.push(...okuma.accepted);
    retire.push(...okuma.retire);
    failures.push(...okuma.failed);
  }

  // Cihaz artık kayıtlı değil. Silmiyoruz: tablo zaten vazgeçeni
  // silmek yerine pasife alıyor, aynı davranış burada da sürüyor.
  if (retire.length > 0) {
    await service.from('push_tokens').update({ is_active: false }).in('token', retire);
  }

  const delivered = deliveredUsers(audience, accepted);

  if (delivered.length > 0) {
    await service.from('push_deliveries').upsert(
      delivered.map((user_id) => ({ campaign_id: campaign.id, user_id })),
      { onConflict: 'campaign_id,user_id', ignoreDuplicates: true },
    );
  }

  // Hiçbiri kabul edilmediyse "gönderildi" demek yanlış olur.
  if (accepted.length === 0) {
    return await basarisiz(
      `Hiçbir mesaj kabul edilmedi. İlk gerekçe: ${failures[0]?.message ?? 'bilinmiyor'}`,
      502,
    );
  }

  const { error: sentError } = await service
    .from('push_campaigns')
    .update({
      status: 'sent',
      sent_at: new Date().toISOString(),
      recipient_count: recipients.length,
      delivered_count: delivered.length,
    })
    .eq('id', campaign.id);

  if (sentError) return hata(`Gönderildi ama durum yazılamadı: ${sentError.message}`, 500);

  return json(
    {
      recipients: recipients.length,
      delivered: delivered.length,
      retired: retire.length,
      failed: failures.length,
    },
    200,
  );
});
