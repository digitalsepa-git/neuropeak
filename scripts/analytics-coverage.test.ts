import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { ANALYTICS_EVENTS, type AnalyticsEvent } from '@neuropeak/core';
import { describe, expect, it } from 'vitest';

/**
 * Katalogdaki her olay gerçekten gönderiliyor mu.
 *
 * Katalog ile gönderim arasında hiçbir bağ yoktu: `ANALYTICS_EVENTS`
 * listesine bir ad yazmak onu panelde bir satır yapıyor, ama o adı
 * `track()` ile çağıran kodu kimse istemiyordu. Sonuç, on beş olayın
 * dokuzunun hiç gönderilmemesi oldu — panelin huni ekranı
 * "kurulumu bitiren yok, abone olan yok" diyordu çünkü o iki olay
 * hiç yazılmamıştı. Boş bir huni, bozuk bir huniden ayırt edilemez.
 *
 * Bu test o bağı kuruyor: katalogda olup kaynakta çağrılmayan bir
 * olay CI'ı düşürüyor. Kaba bir arama — ama ölçülmeyen bir ölçüm
 * ekranının sessizce yeniden oluşmasını engellemeye yetiyor.
 */

/**
 * Betik `scripts/` altında, `apps/mobile/src` altında değil.
 *
 * Mobil çalışma alanının tsconfig'i Node tiplerini tanımıyor —
 * tanısaydı uygulama kodu da `node:fs` gibi şeylere uzanabilirdi ve
 * React Native'de böyle bir şey yok. Depo düzeyindeki araçlar zaten
 * burada duruyor (`seed-content.ts`, `generate-db-types.mjs`) ve bu
 * da öyle bir araç: tek bir dosyanın değil, katalogla kaynağın
 * tutarlılığının testi.
 */
const SOURCE = join(import.meta.dirname, '..', 'apps', 'mobile', 'src');

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    if (!/\.tsx?$/.test(entry.name) || entry.name.endsWith('.test.ts')) return [];
    return [path];
  });
}

const fired = new Set<string>();
for (const file of sourceFiles(SOURCE)) {
  for (const match of readFileSync(file, 'utf8').matchAll(/\btrack\('([a-z_]+)'/g)) {
    if (match[1] !== undefined) fired.add(match[1]);
  }
}

/**
 * Henüz gönderilmeyen olaylar ve sebepleri.
 *
 * Liste bilerek kısa ve gerekçeli: boş bırakmak testi anlamsız
 * kılardı, gerekçesiz uzatmak onu bir muafiyet listesine
 * çevirirdi.
 */
const NOT_YET: Partial<Record<AnalyticsEvent, string>> = {
  // Bildirime dokunulduğunu yakalayan bir dinleyici yok; eklenmesi
  // `push_deliveries.opened_at`i de dolduracak bir iş ve ayrı
  // duruyor (supabase/functions/send-push/README.md).
  push_opened: 'bildirim yanıtı dinleyicisi yok',
};

describe('analitik kataloğu', () => {
  it('her olayın gönderen bir çağrısı var', () => {
    const missing = ANALYTICS_EVENTS.filter(
      (event) => !fired.has(event) && NOT_YET[event] === undefined,
    );

    expect(missing).toEqual([]);
  });

  it('kaynakta katalogda olmayan bir olay gönderilmiyor', () => {
    // Ters yön de önemli: veritabanı adın biçimine bakıyor ama
    // listede olup olmadığına bakmıyor, yani katalogda olmayan bir
    // olay yazılır da panelde hiç görünmez — panel satırlarını
    // `ANALYTICS_EVENTS`ten üretiyor. Toplanan ama kimsenin
    // bakmadığı veri, toplanmamış veriden kötü.
    const unknown = [...fired].filter(
      (name) => !(ANALYTICS_EVENTS as readonly string[]).includes(name),
    );

    expect(unknown).toEqual([]);
  });

  it('bekleyen olayların gerekçesi yazılı', () => {
    for (const [event, reason] of Object.entries(NOT_YET)) {
      expect(reason, event).toBeTruthy();
      // Gönderilmeye başlanan bir olay listeden çıkmalı; kalırsa
      // liste zamanla anlamını yitirir.
      expect(fired.has(event), `${event} artık gönderiliyor, listeden çıkar`).toBe(false);
    }
  });
});
