import {
  DEFAULT_REMOTE_CONFIG,
  REMOTE_KEYS,
  mergeRemoteConfig,
  type RemoteConfig,
} from '@neuropeak/core';

import { createClient } from './auth';
import { contentMode } from './content-mode';

/**
 * Panelin uzaktan yapılandırmayı okuması.
 *
 * Panel önceden koddaki varsayılanları gösteriyordu; yani canlıda
 * ne yazılı olduğunu söylemiyor, ne yazılı olabileceğini
 * söylüyordu. Uygulama bu değerleri `app_config`ten okuyor, panel de
 * oradan okumalı — yoksa ekranda gördüğü değer kullanıcıdaki değer
 * değil.
 *
 * Okuma yöneticinin kendi oturumuyla; `service_role` anahtarı yok.
 */

export type RemoteSource = 'live' | 'defaults';

export type RemoteSnapshot = {
  readonly config: RemoteConfig;
  readonly source: RemoteSource;
  /** Veritabanında satırı olmayan anahtarlar; varsayılanla gösteriliyor. */
  readonly missing: readonly string[];
};

export async function fetchRemoteSnapshot(): Promise<RemoteSnapshot> {
  if (contentMode !== 'live') {
    return { config: DEFAULT_REMOTE_CONFIG, source: 'defaults', missing: [] };
  }

  const supabase = await createClient();
  if (supabase === null) {
    return { config: DEFAULT_REMOTE_CONFIG, source: 'defaults', missing: [] };
  }

  const { data, error } = await supabase.from('app_config').select('key, value');

  if (error !== null || data === null) {
    return { config: DEFAULT_REMOTE_CONFIG, source: 'defaults', missing: [] };
  }

  const raw: Record<string, unknown> = {};
  for (const row of data as { key: string; value: unknown }[]) {
    raw[row.key] = row.value;
  }

  // Uygulamayla aynı birleştirme: bilinmeyen anahtar atılıyor,
  // geçersiz değer varsayılana düşüyor. Panelin gösterdiği değer,
  // uygulamanın kullandığı değer olsun.
  return {
    config: mergeRemoteConfig(raw),
    source: 'live',
    missing: REMOTE_KEYS.filter((definition) => raw[definition.key] === undefined).map(
      (definition) => definition.key,
    ),
  };
}
