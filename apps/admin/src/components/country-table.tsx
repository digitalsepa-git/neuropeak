import type { CountryRow } from '@/lib/metrics';

/**
 * Kullanıcıların ülke dağılımı.
 *
 * Ülke cihazın bölge ayarından geliyor, konum servisinden değil:
 * uygulama konum izni istemiyor ve istemeyecek. Bu yüzden sayı
 * "yaklaşık ülke" — yurt dışındaki bir kullanıcı telefonunu kendi
 * ülkesinin ayarlarıyla kullanıyorsa orada görünüyor. Tablonun
 * altındaki not bunu söylüyor; paneldeki bir sayının nasıl
 * ölçüldüğünü bilmek, sayının kendisi kadar önemli.
 *
 * Ülkesi bilinmeyenler `ZZ` olarak geliyor ve listeden atılmıyor.
 * Sütun şemada baştan beri vardı ama hiçbir kod ona yazmıyordu;
 * yani eski kayıtların hepsi burada. Onları gizlemek, dağılımı
 * olduğundan temiz gösterirdi.
 */

const UNKNOWN = 'ZZ';

const regionNames = new Intl.DisplayNames(['tr'], { type: 'region' });

function countryName(code: string): string {
  if (code === UNKNOWN) return 'Bilinmiyor';

  try {
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
}

/** Ülke kodundan bayrak: iki harf, iki bölgesel gösterge işareti. */
function flag(code: string): string {
  if (code === UNKNOWN) return '🏳️';

  return String.fromCodePoint(
    ...[...code].map((letter) => 0x1f1e6 + (letter.charCodeAt(0) - 'A'.charCodeAt(0))),
  );
}

const percent = new Intl.NumberFormat('tr-TR', { style: 'percent', maximumFractionDigits: 1 });

export function CountryTable({ rows }: { rows: readonly CountryRow[] }) {
  if (rows.length === 0) {
    return (
      <p className="rounded-lg border border-border bg-surface-sunken p-md text-bodysmall text-fg-muted">
        Ülke dağılımı okunamadı. Bağlantı kurulduğunda ve bu hesap yönetici olduğunda gelir.
      </p>
    );
  }

  const known = rows.filter((row) => row.code !== UNKNOWN).reduce((sum, row) => sum + row.users, 0);
  const total = rows.reduce((sum, row) => sum + row.users, 0);

  return (
    <div>
      <div className="overflow-x-auto rounded-lg border border-border bg-surface shadow-card">
        <table className="w-full text-bodysmall">
          <thead>
            <tr className="border-b border-border text-left text-overline tracking-wide text-fg-subtle uppercase">
              <th className="px-md py-sm font-semibold">Ülke</th>
              <th className="px-md py-sm text-right font-semibold">Kullanıcı</th>
              <th className="px-md py-sm text-right font-semibold">Pay</th>
              <th className="px-md py-sm text-right font-semibold">PRO</th>
              <th className="px-md py-sm text-right font-semibold">7 günde aktif</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.code} className="border-b border-border last:border-0">
                <td className="px-md py-sm">
                  <span className="mr-xs" aria-hidden="true">
                    {flag(row.code)}
                  </span>
                  {countryName(row.code)}
                  {row.code !== UNKNOWN && (
                    <span className="ml-xs font-mono text-caption text-fg-subtle">{row.code}</span>
                  )}
                </td>
                <td className="px-md py-sm text-right tabular-nums">{row.users}</td>
                <td className="px-md py-sm text-right tabular-nums text-fg-muted">
                  {percent.format(row.share)}
                </td>
                <td className="px-md py-sm text-right tabular-nums">{row.proUsers}</td>
                <td className="px-md py-sm text-right tabular-nums">{row.active7d}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-sm text-caption text-fg-muted">
        Ülke, cihazın bölge ayarından okunuyor — konum servisi kullanılmıyor ve izin istenmiyor.
        Yani değer yaklaşık: telefonunu kendi ülkesinin ayarlarıyla kullanan bir gezgin orada
        görünür.{' '}
        {known < total && (
          <>
            {total - known} kullanıcının ülkesi bilinmiyor; bu alanı yazan sürümden önce açılmış
            hesaplar, uygulamayı bir kez daha açtıklarında dolacak.
          </>
        )}
      </p>
    </div>
  );
}
