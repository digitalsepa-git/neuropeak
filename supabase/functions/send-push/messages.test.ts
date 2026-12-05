import { describe, expect, it } from 'vitest';

import {
  type AudienceRow,
  type CampaignText,
  buildMessages,
  chunk,
  deliveredUsers,
  readTickets,
  recipientsOf,
} from './messages.ts';

const campaign: CampaignText = {
  title_tr: 'Serin bekliyor',
  body_tr: 'Bugün bir tur at, seri bozulmasın.',
  title_en: 'Your streak is waiting',
  body_en: 'Play a round today to keep it alive.',
};

function row(user: string, token: string, locale: string): AudienceRow {
  return { user_id: user, token, locale };
}

describe('buildMessages', () => {
  it('her cihaza kendi dilinde yazıyor', () => {
    const messages = buildMessages(
      campaign,
      [row('u1', 'tr-telefon', 'tr'), row('u1', 'en-tablet', 'en')],
      'k1',
    );

    expect(messages).toEqual([
      {
        to: 'tr-telefon',
        title: 'Serin bekliyor',
        body: 'Bugün bir tur at, seri bozulmasın.',
        sound: 'default',
        data: { campaignId: 'k1' },
      },
      {
        to: 'en-tablet',
        title: 'Your streak is waiting',
        body: 'Play a round today to keep it alive.',
        sound: 'default',
        data: { campaignId: 'k1' },
      },
    ]);
  });

  it('tanımadığı dili Türkçe sayıyor', () => {
    const [message] = buildMessages(campaign, [row('u1', 'jeton', 'de')], 'k1');

    expect(message?.title).toBe('Serin bekliyor');
  });

  it('boş kitleye boş liste', () => {
    expect(buildMessages(campaign, [], 'k1')).toEqual([]);
  });
});

describe('chunk', () => {
  it('son grup eksik kalabiliyor', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });

  it('gruptan küçük liste tek grup', () => {
    expect(chunk([1, 2], 100)).toEqual([[1, 2]]);
  });

  it('boş liste hiç grup üretmiyor', () => {
    expect(chunk([], 100)).toEqual([]);
  });

  it('sıfır boyut kabul edilmiyor', () => {
    expect(() => chunk([1], 0)).toThrow('grup boyutu en az bir olmalı');
  });
});

describe('readTickets', () => {
  it('kabul edileni ayırıyor', () => {
    const okuma = readTickets(['a', 'b'], [{ status: 'ok' }, { status: 'ok' }]);

    expect(okuma.accepted).toEqual(['a', 'b']);
    expect(okuma.retire).toEqual([]);
    expect(okuma.failed).toEqual([]);
  });

  it('kayıtlı olmayan cihazın jetonunu pasife alınacaklara koyuyor', () => {
    const okuma = readTickets(
      ['canli', 'olu'],
      [
        { status: 'ok' },
        {
          status: 'error',
          message: '"olu" is not a registered push notification recipient',
          details: { error: 'DeviceNotRegistered' },
        },
      ],
    );

    expect(okuma.accepted).toEqual(['canli']);
    expect(okuma.retire).toEqual(['olu']);
    expect(okuma.failed).toHaveLength(1);
  });

  it('başka hatada jetona dokunmuyor', () => {
    const okuma = readTickets(
      ['jeton'],
      [{ status: 'error', message: 'Mesaj çok büyük', details: { error: 'MessageTooBig' } }],
    );

    expect(okuma.retire).toEqual([]);
    expect(okuma.failed).toEqual([{ token: 'jeton', message: 'Mesaj çok büyük' }]);
  });

  it('eksik bileti başarısız sayıyor, gitmiş saymıyor', () => {
    const okuma = readTickets(['a', 'b'], [{ status: 'ok' }]);

    expect(okuma.accepted).toEqual(['a']);
    expect(okuma.failed).toEqual([{ token: 'b', message: 'Expo bu mesaj için bilet döndürmedi.' }]);
  });

  it('mesajsız hatada da bir gerekçe yazıyor', () => {
    const okuma = readTickets(['jeton'], [{ status: 'error' }]);

    expect(okuma.failed[0]?.message).toBe('Expo mesajı reddetti.');
  });
});

describe('alıcı sayıları', () => {
  const audience = [row('u1', 'telefon', 'tr'), row('u1', 'tablet', 'en'), row('u2', 'tek', 'tr')];

  it('iki cihazlı kullanıcı bir alıcı', () => {
    expect(recipientsOf(audience)).toEqual(['u1', 'u2']);
  });

  it('bir cihazı yeten kullanıcı ulaşılmış sayılıyor', () => {
    expect(deliveredUsers(audience, ['tablet'])).toEqual(['u1']);
  });

  it('hiçbir cihazı kabul edilmeyen kullanıcı sayılmıyor', () => {
    expect(deliveredUsers(audience, [])).toEqual([]);
  });
});
