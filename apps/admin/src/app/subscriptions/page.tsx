import { ProGrantForm } from '@/components/pro-grant-form';
import { Shell } from '@/components/shell';
import { contentMode } from '@/lib/content-mode';
import {
  NO_SUBSCRIPTIONS,
  fetchSubscriptions,
  type SubscriptionEvent,
  type SubscriptionRow,
} from '@/lib/subscriptions';

/**
 * Abonelikler.
 *
 * `profiles.is_pro` ilk göçten beri şemadaydı ve ona hiçbir kod
 * yazmıyordu; bu sayfa o alanın artık dolduğu yer. İki kaynak
 * birleşiyor: RevenueCat webhook'unun yazdığı mağaza durumu ve
 * yöneticinin elle verdiği erişim.
 *
 * Tabloda yalnızca aboneliği ya da elle verilmiş erişimi olan
 * kullanıcılar var. Bütün kullanıcıları listelemek panelin işi
 * değil: `profiles` panele kapalı ve kapalı kalıyor.
 */

const dateTime = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });
const dateOnly = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium' });

function when(value: string | null, withTime = false): string {
  if (value === null) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return withTime ? dateTime.format(parsed) : dateOnly.format(parsed);
}

const STATUS_LABELS: Readonly<Record<string, string>> = {
  active: 'Aktif',
  cancelled: 'Yenilemeyi kapattı',
  expired: 'Süresi bitti',
  billing_issue: 'Ödeme sorunu',
  paused: 'Duraklattı',
  refunded: 'İade',
};

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <article className="rounded-lg border border-border bg-surface p-md shadow-card">
      <p className="text-overline font-semibold tracking-wide text-fg-subtle uppercase">{label}</p>
      <p className="mt-1 text-title font-bold tracking-tight tabular-nums">{value}</p>
      {note !== undefined && <p className="mt-0.5 text-caption text-fg-muted">{note}</p>}
    </article>
  );
}

function SubscriptionTable({ rows }: { rows: readonly SubscriptionRow[] }) {
  if (rows.length === 0) {
    return (
      <p className="rounded-lg border border-border bg-surface-sunken p-md text-bodysmall text-fg-muted">
        Henüz abonelik ya da elle verilmiş erişim yok. Mağaza satın almaları, RevenueCat
        webhook&apos;u dağıtıldıktan sonra buraya düşüyor.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-surface shadow-card">
      <table className="w-full text-bodysmall">
        <thead>
          <tr className="border-b border-border text-left text-overline tracking-wide text-fg-subtle uppercase">
            <th className="px-md py-sm font-semibold">Hesap</th>
            <th className="px-md py-sm font-semibold">Kaynak</th>
            <th className="px-md py-sm font-semibold">Ürün</th>
            <th className="px-md py-sm font-semibold">Durum</th>
            <th className="px-md py-sm font-semibold">Bitiş</th>
            <th className="px-md py-sm font-semibold">Gerekçe</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.userId} className="border-b border-border last:border-0">
              <td className="px-md py-sm">
                <span className="font-mono text-caption">{row.userId.slice(0, 8)}</span>
                {row.displayName !== null && <span className="ml-xs">{row.displayName}</span>}
                {!row.isPro && (
                  <span className="ml-xs rounded-pill bg-surface-sunken px-1.5 text-overline font-semibold tracking-wide text-fg-muted uppercase">
                    PRO değil
                  </span>
                )}
              </td>
              <td className="px-md py-sm">{row.source}</td>
              <td className="px-md py-sm">
                {row.productId ?? '—'}
                {row.isTrial && (
                  <span className="ml-xs rounded-pill bg-surface-sunken px-1.5 text-overline font-semibold tracking-wide text-fg-muted uppercase">
                    Deneme
                  </span>
                )}
              </td>
              <td className="px-md py-sm">
                {row.status === null ? '—' : (STATUS_LABELS[row.status] ?? row.status)}
              </td>
              <td className="px-md py-sm tabular-nums">
                {row.proExpiresAt === null && row.isPro ? 'Süresiz' : when(row.proExpiresAt)}
              </td>
              <td
                className="max-w-xs truncate px-md py-sm text-fg-muted"
                title={row.grantReason ?? ''}
              >
                {row.grantReason ?? '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EventList({ events }: { events: readonly SubscriptionEvent[] }) {
  if (events.length === 0) {
    return (
      <p className="rounded-lg border border-border bg-surface-sunken p-md text-bodysmall text-fg-muted">
        Hiç webhook olayı gelmedi. RevenueCat panelindeki{' '}
        <strong className="font-semibold">Send test event</strong> düğmesi zincirin kurulu olup
        olmadığını gösterir: olay geldiyse burada bir <code className="text-caption">TEST</code>{' '}
        satırı görünür.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border rounded-lg border border-border bg-surface shadow-card">
      {events.map((event) => (
        <li key={event.eventId} className="flex flex-wrap items-baseline gap-sm px-md py-sm">
          <span className="font-mono text-caption">{event.type}</span>
          <span className="text-bodysmall text-fg-muted">{event.productId ?? '—'}</span>
          {event.environment !== null && event.environment !== 'PRODUCTION' && (
            <span className="rounded-pill bg-surface-sunken px-1.5 text-overline font-semibold tracking-wide text-fg-muted uppercase">
              {event.environment}
            </span>
          )}
          {event.userId === null && (
            <span
              className="rounded-pill bg-surface-sunken px-1.5 text-overline font-semibold tracking-wide text-fg-muted uppercase"
              title={event.appUserId}
            >
              Hesaba bağlanamadı
            </span>
          )}
          <span className="ml-auto text-caption text-fg-subtle tabular-nums">
            {when(event.eventAt, true)}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default async function SubscriptionsPage() {
  const { summary, rows, events } =
    contentMode === 'live' ? await fetchSubscriptions() : NO_SUBSCRIPTIONS;

  return (
    <Shell
      title="Abonelikler"
      description="PRO yetkisinin iki kaynağı: mağaza aboneliği ve elle verilmiş erişim."
    >
      <section className="mb-lg grid gap-md sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="PRO üye"
          value={summary === null ? '—' : `${summary.proTotal}`}
          note="profiles.is_pro"
        />
        <Stat
          label="Mağaza aboneliği"
          value={summary === null ? '—' : `${summary.storeActive}`}
          note={summary === null ? undefined : `${summary.trials} deneme`}
        />
        <Stat
          label="Elle verilmiş"
          value={summary === null ? '—' : `${summary.manualGrants}`}
          note="aktif kayıt"
        />
        <Stat
          label="Ödeme sorunu"
          value={summary === null ? '—' : `${summary.billingIssues}`}
          note={summary === null ? undefined : `7 günde ${summary.events7d} olay`}
        />
      </section>

      <section className="mb-xl">
        <h2 className="mb-md text-subheading font-semibold">Aboneler</h2>
        <SubscriptionTable rows={rows} />
      </section>

      <section className="mb-xl">
        <ProGrantForm />
      </section>

      <section>
        <h2 className="mb-md text-subheading font-semibold">Son olaylar</h2>
        <EventList events={events} />
        <p className="mt-sm text-caption text-fg-muted">
          Olaylar <code className="text-caption">event.id</code> ile tekilleştiriliyor: RevenueCat
          teslim edilemeyen olayı yeniden gönderiyor ve ikinci geliş yazılmıyor.{' '}
          <code className="text-caption">TEST</code> ve{' '}
          <code className="text-caption">TRANSFER</code> olayları kaydediliyor ama yetkiye
          dokunmuyor.
        </p>
      </section>
    </Shell>
  );
}
