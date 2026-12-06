/**
 * Bildirim yanıtını okunabilir bir "açıldı" kaydına çevirir.
 *
 * Saf: `expo-notifications` yok, ağ yok. Karar veren kod akıştan
 * ayrıldı çünkü iki ayrım sessizce yanlış tarafa düşebiliyor —
 * bildirimi **kapatmak** ile **açmak**, ve kampanya bildirimi ile
 * başka bir bildirim. İkisini de karıştırmak paneldeki açılma
 * oranını olduğundan yüksek gösterirdi.
 */

/**
 * Kullanıcı bildirime dokunduğunda gelen eylem kimliği.
 *
 * Dinleyici bildirimin **kapatılmasında** da tetikleniyor; kapatmayı
 * açılma saymak ölçümün tamamını bozar. Değer `expo-notifications`'ın
 * `DEFAULT_ACTION_IDENTIFIER` sabitiyle aynı; buraya elle yazıldı ki
 * bu dosya yerel modüle bağlanmasın ve test edilebilir kalsın.
 */
export const TAP_ACTION = 'expo.modules.notifications.actions.DEFAULT';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type NotificationOpen = {
  /** Aynı açılışın iki kez sayılmaması için. */
  readonly notificationId: string;
  /**
   * Kampanya kimliği; kampanyadan gelmeyen bir bildirimde null.
   *
   * Bugün uygulamanın gönderdiği her bildirim bir kampanya, ama
   * yarın bir yerel hatırlatma eklenirse onun `push_deliveries`'te
   * karşılığı olmayacak. Kimliksiz açılma da bir açılma: olay
   * gönderiliyor, yalnızca teslim satırı işaretlenmiyor.
   */
  readonly campaignId: string | null;
};

function field(source: unknown, key: string): unknown {
  if (typeof source !== 'object' || source === null) return undefined;
  return (source as Record<string, unknown>)[key];
}

/** Dokunma değilse ya da yanıt okunamıyorsa null. */
export function readOpen(response: unknown): NotificationOpen | null {
  if (field(response, 'actionIdentifier') !== TAP_ACTION) return null;

  const request = field(field(response, 'notification'), 'request');
  const notificationId = field(request, 'identifier');
  if (typeof notificationId !== 'string' || notificationId.length === 0) return null;

  const raw = field(field(request, 'content'), 'data');
  const campaignId = field(raw, 'campaignId');

  return {
    notificationId,
    // Biçimi tutmayan bir değerle veritabanına gitmiyoruz: kampanya
    // kimliği uuid, başka bir şey gelirse sorgu zaten eşleşmez ve
    // hatayı anlamsız bir yerde görürdük.
    campaignId: typeof campaignId === 'string' && UUID.test(campaignId) ? campaignId : null,
  };
}
