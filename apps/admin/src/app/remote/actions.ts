'use server';

import { REMOTE_KEYS, findRemoteKey, isValidRemoteValue, type RemoteValue } from '@neuropeak/core';
import { revalidatePath } from 'next/cache';

import { createClient } from '@/lib/auth';
import { canEditContent } from '@/lib/content-mode';

/**
 * Uzaktan yapılandırmayı yazan eylem.
 *
 * Bu ekrandan yazılan değer bütün kullanıcılara gidiyor, bu yüzden
 * doğrulama iki kere yapılıyor: formda (kullanıcıya hemen söylemek
 * için) ve burada (formu atlayan bir isteği durdurmak için).
 * İstemcideki doğrulama bir kolaylık, sınır burası.
 *
 * Yazma hakkı RLS'te (`app_config_admin_update`). Yönetici olmayan
 * bir hesabın güncellemesi hata değil sıfır satır döndürüyor; o
 * yüzden yazılan satırlar geri isteniyor ve dönmezse bu söyleniyor —
 * sessizce "kaydedildi" demek, kaydedilmemiş değişikliği kaydedilmiş
 * saymak olurdu.
 */

export type RemoteActionState = {
  readonly status: 'idle' | 'saved' | 'error';
  readonly message?: string;
  /** Kaç anahtarın yazıldığı; "kaydedildi" mesajında gösteriliyor. */
  readonly written?: number;
};

export const REMOTE_IDLE: RemoteActionState = { status: 'idle' };

/**
 * Formdan gelen metni anahtarın tipine çeviriyor.
 *
 * Form alanları her zaman metin taşıyor; `jsonb` sütunu ise tipe
 * duyarlı. Çevrim başarısızsa değer atılıyor, varsayılana
 * düşürülmüyor: yöneticinin bir alanı yanlış doldurması, başka bir
 * alanın sessizce sıfırlanması anlamına gelmesin.
 */
function parseValue(key: string, raw: string): RemoteValue | null {
  const definition = findRemoteKey(key);
  if (definition === undefined) return null;

  if (definition.type === 'boolean') {
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return null;
  }

  if (definition.type === 'number') {
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  }

  return raw;
}

export async function saveRemoteConfig(
  _previous: RemoteActionState,
  formData: FormData,
): Promise<RemoteActionState> {
  if (!canEditContent) {
    return { status: 'error', message: 'Bağlantı yokken kaydetme kapalı.' };
  }

  const rows: { key: string; value: RemoteValue; description: string }[] = [];

  for (const definition of REMOTE_KEYS) {
    const raw = formData.get(definition.key);
    if (typeof raw !== 'string') continue;

    const value = parseValue(definition.key, raw);
    if (value === null) {
      return { status: 'error', message: `"${definition.label}" alanı okunamadı.` };
    }

    if (!isValidRemoteValue(definition, value)) {
      return { status: 'error', message: `"${definition.label}" alanı geçersiz.` };
    }

    rows.push({ key: definition.key, value, description: definition.description });
  }

  if (rows.length === 0) {
    return { status: 'error', message: 'Gönderilecek bir alan yok.' };
  }

  const supabase = await createClient();
  if (supabase === null) {
    return { status: 'error', message: 'Veritabanı bağlı değil.' };
  }

  // Upsert, insert değil: satır tohumlamada kurulmuş olabilir de
  // olmayabilir, ikisi de olağan. `description` koddan geliyor, yani
  // anahtarın açıklaması değiştiğinde veritabanı da takip ediyor.
  const { data, error } = await supabase
    .from('app_config')
    .upsert(rows, { onConflict: 'key' })
    .select('key');

  if (error !== null) {
    return { status: 'error', message: `Kaydedilemedi: ${error.message}` };
  }

  if (data === null || data.length === 0) {
    return {
      status: 'error',
      message: 'Kaydedilemedi: bu hesabın yazma yetkisi yok.',
    };
  }

  revalidatePath('/remote');
  return { status: 'saved', written: data.length };
}
