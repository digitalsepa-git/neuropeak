'use server';

import { revalidatePath } from 'next/cache';

import { createClient } from '@/lib/auth';
import { canEditContent } from '@/lib/content-mode';

/**
 * Elle PRO verme ve geri alma.
 *
 * Yazma hakkı veritabanında: `admin_grant_pro` ve `admin_revoke_pro`
 * ilk işi olarak `require_admin()` çağırıyor. Panel `service_role`
 * taşımıyor, yöneticinin kendi oturumuyla konuşuyor; yetkisi olmayan
 * bir hesapta çağrı hata veriyor ve hata olduğu gibi gösteriliyor.
 *
 * Gerekçe zorunlu ve veritabanı da zorunlu tutuyor (`pro_grants`
 * kısıtı). İki yerde olması bilerek: buradaki kontrol kullanıcıya
 * hemen söylemek için, sınır veritabanında.
 */

export type ProActionState = {
  readonly status: 'idle' | 'done' | 'error';
  readonly message?: string;
};

export const PRO_IDLE: ProActionState = { status: 'idle' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readUserId(formData: FormData): string | null {
  const raw = formData.get('userId');
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  return UUID.test(value) ? value : null;
}

/**
 * "2026-12-31" gibi bir tarihi günün sonuna çeviriyor.
 *
 * Form `date` tipi saat vermiyor. Tarihi olduğu gibi göndermek
 * erişimi o günün başında kapatırdı, yani yönetici "31 Aralık'a
 * kadar" derken kullanıcı 30'unda kaybederdi.
 */
function readUntil(formData: FormData): { ok: true; value: string | null } | { ok: false } {
  const raw = formData.get('until');
  if (typeof raw !== 'string' || raw.trim().length === 0) return { ok: true, value: null };

  const parsed = new Date(`${raw.trim()}T23:59:59`);
  if (Number.isNaN(parsed.getTime())) return { ok: false };

  return { ok: true, value: parsed.toISOString() };
}

export async function grantPro(
  _previous: ProActionState,
  formData: FormData,
): Promise<ProActionState> {
  if (!canEditContent) {
    return { status: 'error', message: 'Bağlantı yokken PRO verilemiyor.' };
  }

  const userId = readUserId(formData);
  if (userId === null) {
    return { status: 'error', message: 'Hesap kimliği bir UUID olmalı.' };
  }

  const reason = (formData.get('reason') ?? '').toString().trim();
  if (reason.length < 3) {
    return { status: 'error', message: 'Gerekçe en az üç karakter olmalı.' };
  }

  const until = readUntil(formData);
  if (!until.ok) {
    return { status: 'error', message: 'Bitiş tarihi okunamadı.' };
  }

  const supabase = await createClient();
  if (supabase === null) {
    return { status: 'error', message: 'Veritabanı bağlı değil.' };
  }

  const { error } = await supabase.rpc('admin_grant_pro', {
    p_user: userId,
    p_reason: reason,
    p_until: until.value,
  });

  if (error !== null) {
    return { status: 'error', message: `Verilemedi: ${error.message}` };
  }

  revalidatePath('/subscriptions');
  return {
    status: 'done',
    message:
      until.value === null
        ? 'PRO verildi, süresiz.'
        : `PRO verildi, ${until.value.slice(0, 10)} tarihine kadar.`,
  };
}

export async function revokePro(
  _previous: ProActionState,
  formData: FormData,
): Promise<ProActionState> {
  if (!canEditContent) {
    return { status: 'error', message: 'Bağlantı yokken geri alınamıyor.' };
  }

  const userId = readUserId(formData);
  if (userId === null) {
    return { status: 'error', message: 'Hesap kimliği bir UUID olmalı.' };
  }

  const supabase = await createClient();
  if (supabase === null) {
    return { status: 'error', message: 'Veritabanı bağlı değil.' };
  }

  const { data, error } = await supabase.rpc('admin_revoke_pro', { p_user: userId });

  if (error !== null) {
    return { status: 'error', message: `Geri alınamadı: ${error.message}` };
  }

  revalidatePath('/subscriptions');

  // Sıfır satır: bu hesapta elle verilmiş erişim yoktu. Mağaza
  // aboneliği varsa o duruyor — "geri alındı" demek yanlış olurdu.
  const affected = Number(data ?? 0);
  return {
    status: 'done',
    message:
      affected === 0
        ? 'Bu hesapta elle verilmiş erişim yoktu; mağaza aboneliğine dokunulmadı.'
        : `${affected} kayıt geri alındı.`,
  };
}
