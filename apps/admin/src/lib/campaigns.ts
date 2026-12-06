import { createClient } from './auth';

/**
 * Gönderilmiş kampanyalar ve sonuçları.
 *
 * `push_campaigns` yöneticiye açık (`push_campaigns_admin`), bu
 * yüzden ayrı bir işlev gerekmiyor — sayılar satırın kendisinde:
 * alıcı ve teslim sayısını gönderen servis, açılma sayısını
 * `push_deliveries` üzerindeki tetikleyici yazıyor.
 *
 * Taslaklar listelenmiyor: bu bölüm "ne yaptı" sorusunun cevabı,
 * "ne yazdık"ın değil.
 */

export type CampaignResult = {
  readonly id: string;
  readonly title: string;
  readonly segmentId: string | null;
  readonly sentAt: string | null;
  readonly recipients: number;
  readonly delivered: number;
  readonly opened: number;
  /** Teslim edilenlere göre açılma oranı (0–1); teslim yoksa null. */
  readonly openRate: number | null;
};

export async function fetchCampaignResults(): Promise<readonly CampaignResult[]> {
  const supabase = await createClient();
  if (supabase === null) return [];

  const { data, error } = await supabase
    .from('push_campaigns')
    .select('id, title_tr, segment_id, sent_at, recipient_count, delivered_count, opened_count')
    .eq('status', 'sent')
    .order('sent_at', { ascending: false })
    .limit(20);

  if (error !== null || data === null) return [];

  return data.map((row) => {
    const delivered = Number(row.delivered_count ?? 0);
    const opened = Number(row.opened_count ?? 0);

    return {
      id: String(row.id),
      title: String(row.title_tr),
      segmentId: row.segment_id,
      sentAt: row.sent_at,
      recipients: Number(row.recipient_count ?? 0),
      delivered,
      opened,
      // Payda teslim edilen, gönderilen değil: ulaşmamış bildirimi
      // "açılmadı" saymak kampanyayı değil jeton listesini ölçerdi.
      openRate: delivered === 0 ? null : opened / delivered,
    };
  });
}
