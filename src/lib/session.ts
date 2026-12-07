import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'elqivo.token';

async function memoryFallback() {
  // ponytail: web SecureStore is limited; sessionStorage is enough for local web
  return {
    get: async (key: string) =>
      typeof sessionStorage === 'undefined' ? null : sessionStorage.getItem(key),
    set: async (key: string, value: string) => {
      if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(key, value);
    },
    del: async (key: string) => {
      if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(key);
    },
  };
}

async function store() {
  if (Platform.OS === 'web') return memoryFallback();
  return {
    get: (key: string) => SecureStore.getItemAsync(key),
    set: (key: string, value: string) => SecureStore.setItemAsync(key, value),
    del: (key: string) => SecureStore.deleteItemAsync(key),
  };
}

export async function getToken() {
  return (await store()).get(TOKEN_KEY);
}

export async function setToken(token: string) {
  await (await store()).set(TOKEN_KEY, token);
}

export async function clearToken() {
  await (await store()).del(TOKEN_KEY);
}
