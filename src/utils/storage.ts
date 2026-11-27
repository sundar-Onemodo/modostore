import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { AuthUserData } from '@/types/api';

const AUTH_STORAGE_KEY = 'modostore_admin_auth_v1';
const ENTITY_STORAGE_KEY = 'modostore_admin_entity_v1';

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage errors on web private browsing
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function saveAuthSession(user: AuthUserData): Promise<void> {
  await setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
}

export async function loadAuthSession(): Promise<AuthUserData | null> {
  try {
    const raw = await getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUserData;
    if (!parsed?.token) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function clearAuthSession(): Promise<void> {
  await Promise.all([deleteItem(AUTH_STORAGE_KEY), deleteItem(ENTITY_STORAGE_KEY)]);
}

export async function saveSelectedEntityId(entityId: number | string): Promise<void> {
  await setItem(ENTITY_STORAGE_KEY, String(entityId));
}

export async function loadSelectedEntityId(): Promise<string | null> {
  return getItem(ENTITY_STORAGE_KEY);
}
