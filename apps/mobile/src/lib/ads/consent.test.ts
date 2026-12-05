import { describe, expect, it } from 'vitest';

import { decideAds } from './consent';

describe('decideAds', () => {
  it('onay alındıysa reklam istiyor', () => {
    expect(decideAds({ canRequestAds: true }, null)).toEqual({
      allowed: true,
      reason: 'onaylandı',
    });
  });

  it('onay alınmadıysa reklam istemiyor', () => {
    // AEA'da form gösterilip reddedildiğinde buraya düşüyor.
    expect(decideAds({ canRequestAds: false }, null).allowed).toBe(false);
  });

  it('yeni okuma yoksa SDK’nın hatırladığına bakıyor', () => {
    // Onay toplama ağ ister; bağlantı yokken önceki oturumun
    // kararını kullanmak, kullanıcıya aynı formu tekrar göstermekten
    // ve reklamları boşuna kapatmaktan iyi.
    expect(decideAds(null, { canRequestAds: true }).allowed).toBe(true);
    expect(decideAds(null, { canRequestAds: false }).allowed).toBe(false);
  });

  it('yeni okuma hatırlanandan üstün', () => {
    expect(decideAds({ canRequestAds: false }, { canRequestAds: true }).allowed).toBe(false);
    expect(decideAds({ canRequestAds: true }, { canRequestAds: false }).allowed).toBe(true);
  });

  it('hiçbir okuma yoksa reklam istemiyor', () => {
    // "Bilmiyorum"u "serbest" diye okumak, onay akışının hiç
    // çalışmadığı bir kurulumda sessizce onaysız reklam göstermek
    // olurdu. Sıkı taraf burada doğru taraf.
    expect(decideAds(null, null)).toEqual({ allowed: false, reason: 'onay-okunamadı' });
  });
});
