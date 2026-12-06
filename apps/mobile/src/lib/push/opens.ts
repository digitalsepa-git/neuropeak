import * as Notifications from 'expo-notifications';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';

import { track } from '../analytics';
import { getUserId } from '../session';
import { readOpen } from './open-payload';

/**
 * Bildirimin açıldığını kaydeder.
 *
 * Zincirin son halkasıydı. Jeton `push_tokens`'a yazılıyor, panel
 * kampanyayı kuruyor, Edge Function gönderiyor, `push_deliveries`
 * kime gittiğini tutuyordu — ama `opened_at` sütununa hiçbir kod
 * yazmıyordu ve `push_opened` olayı hiç gönderilmiyordu. Yani
 * kampanyanın işe yarayıp yaramadığı ölçülmüyordu.
 *
 * İki yoldan geliyor ve ikisi de gerekli: uygulama açıkken
 * dinleyici, kapalıyken bildirime dokunarak açılan uygulamada son
 * yanıt. İkincisi olmasaydı en sık durum — bildirime dokunup
 * uygulamayı açmak — hiç sayılmazdı.
 */

/** Aynı bildirim iki yoldan da gelebiliyor; bir kez sayılıyor. */
const counted = new Set<string>();

async function markOpened(campaignId: string): Promise<void> {
  if (!isSupabaseConfigured || supabase === null) return;

  const userId = await getUserId();
  if (userId === null) return;

  try {
    await supabase
      .from('push_deliveries')
      .update({ opened_at: new Date().toISOString() })
      .eq('campaign_id', campaignId)
      // RLS zaten başkasının satırını vermiyor; koşul yine de
      // yazılı, çünkü sorgunun ne yaptığı sorguda görünmeli.
      .eq('user_id', userId)
      // İlk açılış yazılıyor: "ne zaman açtı" sorusunun cevabı ilk
      // sefer. Her açılışta üzerine yazmak, bildirimin kaç gün sonra
      // iş gördüğünü ölçmeyi imkânsız kılardı.
      .is('opened_at', null);
  } catch {
    // Ağ yoksa açılma kaydı kayboluyor. Analitik gibi bu da
    // kaybolabilir bir ölçüm; ilerleme kaydı değil.
  }
}

function record(response: unknown): void {
  const open = readOpen(response);
  if (open === null) return;
  if (counted.has(open.notificationId)) return;
  counted.add(open.notificationId);

  track('push_opened', { campaignId: open.campaignId });

  if (open.campaignId !== null) {
    void markOpened(open.campaignId);
  }
}

/** Dinlemeyi başlatır; geri dönen işlev bırakır. */
export function startPushOpenTracking(): () => void {
  // Soğuk açılış: bildirime dokunarak açılan uygulamada olay,
  // dinleyici kurulmadan önce olup bitmiş oluyor.
  void Notifications.getLastNotificationResponseAsync()
    .then(record)
    .catch(() => {
      // Modül yoksa (Expo Go) ya da izin hiç verilmediyse okunacak
      // bir yanıt da yok.
    });

  const subscription = Notifications.addNotificationResponseReceivedListener(record);

  return () => {
    subscription.remove();
  };
}
