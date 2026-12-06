import { DEFAULT_SEGMENTS } from '@neuropeak/content';

import { PushComposer } from '@/components/push-composer';
import { Shell } from '@/components/shell';
import { fetchCampaignResults, type CampaignResult } from '@/lib/campaigns';
import { canEditContent, contentMode } from '@/lib/content-mode';
import { NO_SIZES, fetchSegmentSizes } from '@/lib/segments';

const dateTime = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });
const percent = new Intl.NumberFormat('tr-TR', { style: 'percent', maximumFractionDigits: 1 });

/**
 * Gönderilmiş kampanyaların sonucu.
 *
 * Açılma sayısı uygulamadan geliyor: kullanıcı bildirime
 * dokunduğunda kendi teslim satırını işaretliyor ve tetikleyici
 * sayacı artırıyor. Bu zincir kurulana kadar `opened_count` hep
 * sıfırdı, yani iyi kampanyayla kötü kampanya burada birbirinden
 * ayırt edilemiyordu.
 */
function Results({ rows }: { rows: readonly CampaignResult[] }) {
  if (rows.length === 0) return null;

  return (
    <section className="mb-xl">
      <h2 className="mb-md text-subheading font-semibold">Gönderilen kampanyalar</h2>

      <div className="overflow-x-auto rounded-lg border border-border bg-surface shadow-card">
        <table className="w-full text-bodysmall">
          <thead>
            <tr className="border-b border-border text-left text-overline tracking-wide text-fg-subtle uppercase">
              <th className="px-md py-sm font-semibold">Kampanya</th>
              <th className="px-md py-sm font-semibold">Gönderim</th>
              <th className="px-md py-sm text-right font-semibold">Alıcı</th>
              <th className="px-md py-sm text-right font-semibold">Teslim</th>
              <th className="px-md py-sm text-right font-semibold">Açılma</th>
              <th className="px-md py-sm text-right font-semibold">Oran</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-border last:border-0">
                <td className="px-md py-sm">
                  {row.title}
                  {row.segmentId !== null && (
                    <span className="ml-xs font-mono text-caption text-fg-subtle">
                      {row.segmentId}
                    </span>
                  )}
                </td>
                <td className="px-md py-sm tabular-nums text-fg-muted">
                  {row.sentAt === null ? '—' : dateTime.format(new Date(row.sentAt))}
                </td>
                <td className="px-md py-sm text-right tabular-nums">{row.recipients}</td>
                <td className="px-md py-sm text-right tabular-nums">{row.delivered}</td>
                <td className="px-md py-sm text-right tabular-nums">{row.opened}</td>
                <td className="px-md py-sm text-right tabular-nums">
                  {row.openRate === null ? '—' : percent.format(row.openRate)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-sm text-caption text-fg-muted">
        Oranın paydası teslim edilen bildirim, gönderilen değil: ulaşmamış bir bildirimi
        &quot;açılmadı&quot; saymak kampanyayı değil jeton listesini ölçerdi. Açılma, kullanıcının
        bildirime dokunduğu an işaretleniyor; kapatmak açılma sayılmıyor.
      </p>
    </section>
  );
}

export default async function PushPage() {
  const live = contentMode === 'live';
  const sizes = live ? await fetchSegmentSizes() : NO_SIZES;
  const results = live ? await fetchCampaignResults() : [];

  return (
    <Shell
      title="Push kampanyası"
      description="Kitleyi seç, iki dilde metni yaz, kilit ekranında nasıl göründüğünü gör."
    >
      <div className="mb-lg rounded-lg border border-border bg-surface-sunken p-md">
        <p className="text-bodysmall font-semibold">Gönderim henüz yok</p>
        <p className="mt-1 text-bodysmall text-fg-muted">
          Kampanya taslak olarak kaydediliyor. Taslakları alıp Expo&apos;ya yollayacak servis
          yazıldı ama dağıtılmadı (
          <code className="text-caption">supabase/functions/send-push</code>
          ); o dağıtılana kadar hiçbir bildirim gitmiyor.
        </p>
      </div>

      <Results rows={results} />

      <PushComposer segments={DEFAULT_SEGMENTS} sizes={sizes} canSend={canEditContent} />
    </Shell>
  );
}
