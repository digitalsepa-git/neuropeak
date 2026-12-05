/**
 * Gönderimin saf bölümü: mesajları kurmak, yüzerlik gruplara bölmek
 * ve Expo'nun biletlerini okumak.
 *
 * Deno'ya ait hiçbir şey yok; bu yüzden vitest bu dosyayı diğer
 * testler gibi çalıştırabiliyor. `index.ts` ise Deno'ya bağlı —
 * ağ, ortam değişkeni, Supabase istemcisi — ve test edilmiyor.
 * Karar vermeyi buraya toplamak, orada yalnızca akış bırakıyor.
 */

export type PushLocale = 'tr' | 'en';

/** `segment_audience()` satırı: kullanıcı başına değil, cihaz başına. */
export type AudienceRow = {
  readonly user_id: string;
  readonly token: string;
  readonly locale: string;
};

export type CampaignText = {
  readonly title_tr: string;
  readonly body_tr: string;
  readonly title_en: string;
  readonly body_en: string;
};

export type ExpoMessage = {
  readonly to: string;
  readonly title: string;
  readonly body: string;
  readonly sound: 'default';
  readonly data: { readonly campaignId: string };
};

/** Expo'nun bilet yanıtı; yalnızca okuduğumuz alanlar. */
export type ExpoTicket = {
  readonly status?: string;
  readonly message?: string;
  readonly details?: { readonly error?: string } | null;
};

export type TicketReading = {
  /** Expo'nun kabul ettiği jetonlar. */
  readonly accepted: readonly string[];
  /** Cihaz artık kayıtlı değil; jeton pasife alınmalı. */
  readonly retire: readonly string[];
  /** Başka bir sebeple reddedilenler; jetona dokunulmuyor. */
  readonly failed: readonly { readonly token: string; readonly message: string }[];
};

/** Expo tek istekte en çok yüz mesaj alıyor. */
export const EXPO_CHUNK_SIZE = 100;

export const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

function localeOf(value: string): PushLocale {
  return value === 'en' ? 'en' : 'tr';
}

/**
 * Her cihaz için kendi dilinde bir mesaj.
 *
 * Dil jetonun yanında duruyor, kullanıcının yanında değil: aynı
 * kişi telefonunu Türkçe, tabletini İngilizce kullanabilir ve
 * bildirimi okuduğu cihazın dili belirler.
 */
export function buildMessages(
  campaign: CampaignText,
  audience: readonly AudienceRow[],
  campaignId: string,
): ExpoMessage[] {
  return audience.map((row) => {
    const english = localeOf(row.locale) === 'en';
    return {
      to: row.token,
      title: english ? campaign.title_en : campaign.title_tr,
      body: english ? campaign.body_en : campaign.body_tr,
      sound: 'default' as const,
      data: { campaignId },
    };
  });
}

export function chunk<T>(items: readonly T[], size: number): T[][] {
  if (size < 1) throw new Error('grup boyutu en az bir olmalı');

  const groups: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    groups.push(items.slice(index, index + size));
  }
  return groups;
}

/**
 * Biletleri gönderilen jetonlarla eşleştirir.
 *
 * Expo biletleri mesajlarla aynı sırada döndürüyor. Eksik dönerse
 * kalanlar başarısız sayılıyor: sessizce "gitti" demek, gitmeyen
 * bildirimi gitmiş gibi saydırır.
 */
export function readTickets(
  tokens: readonly string[],
  tickets: readonly ExpoTicket[],
): TicketReading {
  const accepted: string[] = [];
  const retire: string[] = [];
  const failed: { token: string; message: string }[] = [];

  tokens.forEach((token, index) => {
    const ticket = tickets[index];

    if (ticket === undefined) {
      failed.push({ token, message: 'Expo bu mesaj için bilet döndürmedi.' });
      return;
    }

    if (ticket.status === 'ok') {
      accepted.push(token);
      return;
    }

    const message = ticket.message ?? 'Expo mesajı reddetti.';

    if (ticket.details?.error === 'DeviceNotRegistered') {
      retire.push(token);
      failed.push({ token, message });
      return;
    }

    failed.push({ token, message });
  });

  return { accepted, retire, failed };
}

/** Kullanıcı başına tek satır: `push_deliveries` kullanıcıya göre anahtarlı. */
export function recipientsOf(audience: readonly AudienceRow[]): string[] {
  return [...new Set(audience.map((row) => row.user_id))];
}

/** Jetonu kabul edilen kullanıcılar; bir cihazı yeten kişi ulaşılmış sayılıyor. */
export function deliveredUsers(
  audience: readonly AudienceRow[],
  accepted: readonly string[],
): string[] {
  const kabul = new Set(accepted);
  return [...new Set(audience.filter((row) => kabul.has(row.token)).map((row) => row.user_id))];
}
