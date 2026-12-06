import { describe, expect, it } from 'vitest';

import { TAP_ACTION, readOpen } from './open-payload';

const CAMPAIGN = '3f1a2b4c-5d6e-4f70-8192-a3b4c5d6e7f8';

function response(
  overrides: Record<string, unknown> = {},
  data: unknown = { campaignId: CAMPAIGN },
) {
  return {
    actionIdentifier: TAP_ACTION,
    notification: {
      request: {
        identifier: 'bildirim-1',
        content: { data },
      },
    },
    ...overrides,
  };
}

describe('readOpen', () => {
  it('dokunmayı kampanya kimliğiyle okuyor', () => {
    expect(readOpen(response())).toEqual({
      notificationId: 'bildirim-1',
      campaignId: CAMPAIGN,
    });
  });

  it('kapatmayı açılma saymıyor', () => {
    // Dinleyici bildirimin kapatılmasında da tetikleniyor. Bunu
    // açılma saymak, paneldeki açılma oranını olduğundan yüksek
    // gösterirdi — üstelik hiç okunmamış bir kampanya başarılı
    // görünürdü.
    const dismissed = response({
      actionIdentifier: 'expo.modules.notifications.actions.DISMISS',
    });
    expect(readOpen(dismissed)).toBeNull();
  });

  it('kampanyasız bildirim de bir açılma', () => {
    // Olay gönderiliyor, yalnızca teslim satırı işaretlenmiyor.
    expect(readOpen(response({}, {}))).toEqual({
      notificationId: 'bildirim-1',
      campaignId: null,
    });
    expect(readOpen(response({}, null))?.campaignId).toBeNull();
  });

  it('uuid olmayan kimliği kabul etmiyor', () => {
    expect(readOpen(response({}, { campaignId: 'kampanya-1' }))?.campaignId).toBeNull();
    expect(readOpen(response({}, { campaignId: 42 }))?.campaignId).toBeNull();
  });

  it('okunamayan yanıtta null', () => {
    expect(readOpen(null)).toBeNull();
    expect(readOpen({})).toBeNull();
    expect(readOpen(response({ notification: null }))).toBeNull();
    // Kimliksiz bildirim tekilleştirilemez; saymıyoruz.
    expect(
      readOpen({
        actionIdentifier: TAP_ACTION,
        notification: { request: { identifier: '', content: { data: {} } } },
      }),
    ).toBeNull();
  });
});
