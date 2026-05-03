import AsyncStorage from '@react-native-async-storage/async-storage';

const DEFAULT_BASE_URL = 'http://192.168.5.28:3710';
const BASE_URL_KEY = '@familyfed_base_url';

let cachedBaseUrl = null;

export async function getBaseUrl() {
  if (cachedBaseUrl) return cachedBaseUrl;
  try {
    const stored = await AsyncStorage.getItem(BASE_URL_KEY);
    cachedBaseUrl = stored || DEFAULT_BASE_URL;
  } catch {
    cachedBaseUrl = DEFAULT_BASE_URL;
  }
  return cachedBaseUrl;
}

export async function setBaseUrl(url) {
  const trimmed = url.trim().replace(/\/$/, '');
  cachedBaseUrl = trimmed;
  await AsyncStorage.setItem(BASE_URL_KEY, trimmed);
}

export async function apiFetch(path, options = {}) {
  const base = await getBaseUrl();
  const url = `${base}${path}`;
  const response = await fetch(url, options);
  return response;
}
