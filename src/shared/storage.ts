import { STORAGE_KEYS, DEFAULT_SETTINGS } from './constants';
import type { FilterSettings, FilterRule } from './types';

export async function loadSettings(): Promise<FilterSettings> {
  const result = await chrome.storage.sync.get(STORAGE_KEYS.SETTINGS);
  const stored = result[STORAGE_KEYS.SETTINGS] as FilterSettings | undefined;
  if (!stored) return { ...DEFAULT_SETTINGS, rules: [] };
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    rules: Array.isArray(stored.rules) ? [...stored.rules] : [],
  };
}

export async function saveSettings(settings: FilterSettings): Promise<void> {
  await chrome.storage.sync.set({ [STORAGE_KEYS.SETTINGS]: settings });
}

export async function addRule(rule: FilterRule): Promise<FilterSettings> {
  const settings = await loadSettings();
  settings.rules = [...settings.rules, rule];
  await saveSettings(settings);
  return settings;
}

export async function updateRule(id: string, patch: Partial<FilterRule>): Promise<FilterSettings> {
  const settings = await loadSettings();
  const index = settings.rules.findIndex((r) => r.id === id);
  if (index === -1) return settings;
  settings.rules[index] = { ...settings.rules[index], ...patch };
  await saveSettings(settings);
  return settings;
}

export async function removeRule(id: string): Promise<FilterSettings> {
  const settings = await loadSettings();
  settings.rules = settings.rules.filter((r) => r.id !== id);
  await saveSettings(settings);
  return settings;
}

export async function loadLocationCache(): Promise<Record<string, string>> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.USER_LOCATION_CACHE);
  const cache = result[STORAGE_KEYS.USER_LOCATION_CACHE] as Record<string, string> | undefined;
  return cache ? { ...cache } : {};
}

export async function saveLocation(username: string, location: string): Promise<void> {
  const cache = await loadLocationCache();
  cache[username.toLowerCase()] = location;
  await chrome.storage.local.set({ [STORAGE_KEYS.USER_LOCATION_CACHE]: cache });
}

export async function getCachedLocation(username: string): Promise<string | null> {
  const cache = await loadLocationCache();
  return cache[username.toLowerCase()] ?? null;
}
