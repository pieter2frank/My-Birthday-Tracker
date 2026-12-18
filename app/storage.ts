import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * AsyncStorage-only storage layer.
 * - No MMKV (fixes Google Play 16 KB page-size compliance issues)
 * - Everything is async (correct behavior + no silent "undefined")
 */

export async function getItem(k: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(k);
  } catch (e) {
    console.warn('AsyncStorage.getItem failed', k, String(e));
    return null;
  }
}

export async function setItem(k: string, v: string): Promise<void> {
  try {
    await AsyncStorage.setItem(k, v);
  } catch (e) {
    console.warn('AsyncStorage.setItem failed', k, String(e));
  }
}

export async function removeItem(k: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(k);
  } catch (e) {
    console.warn('AsyncStorage.removeItem failed', k, String(e));
  }
}

// JSON helpers
export async function getJSON<T>(k: string): Promise<T | null> {
  const raw = await getItem(k);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch (e) {
    console.warn('JSON parse failed', k, String(e));
    return null;
  }
}

export async function setJSON<T>(k: string, v: T): Promise<void> {
  await setItem(k, JSON.stringify(v));
}
