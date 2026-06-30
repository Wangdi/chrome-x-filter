import { STORAGE_KEYS, SETTINGS_VERSION, createDefaultSettings } from './constants';
import type { FilterSettings, FilterRule } from './types';

export async function loadSettings(): Promise<FilterSettings> {
  const result = await chrome.storage.sync.get(STORAGE_KEYS.SETTINGS);
  const stored = result[STORAGE_KEYS.SETTINGS] as FilterSettings | undefined;
  if (!stored) return createDefaultSettings();
  return migrateSettings({
    ...createDefaultSettings(),
    ...stored,
    rules: Array.isArray(stored.rules) ? stored.rules.map((r) => ({ ...r })) : [],
  });
}

function migrateSettings(settings: FilterSettings): FilterSettings {
  if (settings.version === SETTINGS_VERSION) return settings;
  // Future version migrations would be added here as a migration chain.
  settings.version = SETTINGS_VERSION;
  return settings;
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

export async function saveLocation(username: string, location: string): Promise<void> {
  const key = `${STORAGE_KEYS.LOCATION_PREFIX}${username.toLowerCase()}`;
  await chrome.storage.local.set({ [key]: location });
}

export async function getCachedLocation(username: string): Promise<string | null> {
  const key = `${STORAGE_KEYS.LOCATION_PREFIX}${username.toLowerCase()}`;
  const result = await chrome.storage.local.get(key);
  return (result[key] as string | undefined) ?? null;
}

export async function getCachedLocationsBatch(
  usernames: string[],
): Promise<Record<string, string>> {
  const keys = [...new Set(usernames.filter(Boolean))].map(
    (u) => `${STORAGE_KEYS.LOCATION_PREFIX}${u.toLowerCase()}`,
  );
  if (keys.length === 0) return {};
  const result = await chrome.storage.local.get(keys);
  const cache: Record<string, string> = {};
  for (const [key, value] of Object.entries(result)) {
    const username = key.slice(STORAGE_KEYS.LOCATION_PREFIX.length);
    cache[username] = value as string;
  }
  return cache;
}

export async function loadLocationCache(): Promise<Record<string, string>> {
  const all = await chrome.storage.local.get(null);
  const cache: Record<string, string> = {};
  for (const [key, value] of Object.entries(all)) {
    if (key.startsWith(STORAGE_KEYS.LOCATION_PREFIX)) {
      const username = key.slice(STORAGE_KEYS.LOCATION_PREFIX.length);
      cache[username] = value as string;
    }
  }
  return cache;
}
