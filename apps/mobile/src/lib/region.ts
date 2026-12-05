import AsyncStorage from '@react-native-async-storage/async-storage';
import { firstCountryCode } from '@neuropeak/core';
import { getLocales } from 'expo-localization';

import { enqueueMutation } from './sync';

/**
 * Cihazın bölgesi.
 *
 * Konum servisi kullanılmıyor ve kullanıcıdan izin istenmiyor:
 * istenen şey "kullanıcı nerede" değil, "hangi ülkenin ayarlarıyla
 * kullanıyor". İkisi çoğu zaman aynı, ama ilki izin, konum izni
 * uyarısı ve ek bir App Privacy beyanı gerektiriyor — ikincisi
 * cihazın zaten açık ettiği bir ayar.
 *
 * Bu yüzden değer "yaklaşık ülke" olarak okunmalı: yurt dışındaki
 * bir kullanıcı telefonunu kendi ülkesinin ayarlarıyla kullanmaya
 * devam ediyorsa eski ülkesinde görünür. Lider tablosu ve panel
 * dağılımı için yeterli; başka bir işe yaramıyor.
 */
export function deviceCountryCode(): string | null {
  try {
    return firstCountryCode(getLocales().map((locale) => locale.regionCode));
  } catch {
    return null;
  }
}

const SENT_KEY = 'neuropeak.country.v1';

/**
 * Bölgeyi sunucuya bildirir — yalnızca değiştiyse.
 *
 * Her açılışta yazmak, tek bir alan için kullanıcı başına günde
 * birkaç gereksiz `update` demek olurdu. Son gönderilen kod
 * cihazda duruyor ve yalnızca farklıysa kuyruğa giriyor; kuyruk da
 * çevrimdışı açılışı kaldırıyor.
 *
 * Hata yutuluyor: ülke bilgisi uygulamanın çalışması için gerekli
 * değil, açılışı düşürmesi hiç gerekmiyor.
 */
export async function syncCountryCode(): Promise<void> {
  try {
    const code = deviceCountryCode();
    if (code === null) return;

    if ((await AsyncStorage.getItem(SENT_KEY)) === code) return;

    await enqueueMutation({
      kind: 'profile_region',
      payload: { countryCode: code },
      dedupeKey: 'self',
    });
    await AsyncStorage.setItem(SENT_KEY, code);
  } catch {
    // Bir sonraki açılışta yeniden denenir.
  }
}
