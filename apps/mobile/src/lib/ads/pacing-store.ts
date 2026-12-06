import AsyncStorage from '@react-native-async-storage/async-storage';

import { EMPTY_PACING, parsePacing, type AdPacing } from './pacing-state';

/**
 * Sayacın diske yazılan yüzü.
 *
 * Karar veren kod `pacing-state.ts` içinde ve React Native'e ait
 * hiçbir şey içermiyor; testler onu oradan çalıştırabiliyor.
 * AsyncStorage'ı içe aktaran bir dosya test koşucusunda yüklenemiyor,
 * bu yüzden ayrım dosya düzeyinde.
 */

const KEY = 'neuropeak.ads.pacing.v1';

export async function loadPacing(now: number = Date.now()): Promise<AdPacing> {
  try {
    return parsePacing(await AsyncStorage.getItem(KEY), now);
  } catch {
    return EMPTY_PACING;
  }
}

export async function savePacing(value: AdPacing): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // Yazılamazsa sayaç bu oturum boyunca bellekte doğru kalır.
  }
}
