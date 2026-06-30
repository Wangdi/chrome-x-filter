import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  loadSettings,
  saveSettings,
  addRule,
  removeRule,
  updateRule,
  loadLocationCache,
  saveLocation,
  getCachedLocation,
  getCachedLocationsBatch,
} from '../src/shared/storage';
import type { FilterSettings, FilterRule } from '../src/shared/types';
import { SETTINGS_VERSION } from '../src/shared/constants';

const stores = {
  sync: {} as Record<string, unknown>,
  local: {} as Record<string, unknown>,
};

function clearStores(): void {
  for (const key of Object.keys(stores.sync)) delete stores.sync[key];
  for (const key of Object.keys(stores.local)) delete stores.local[key];
}

function installChromeMock(): void {
  const chromeMock = {
    storage: {
      sync: {
        get: vi.fn(async (keys: string | string[]) => {
          const keyList = Array.isArray(keys) ? keys : [keys];
          const result: Record<string, unknown> = {};
          for (const key of keyList) {
            const val = stores.sync[key];
            if (val !== undefined) result[key] = JSON.parse(JSON.stringify(val));
          }
          return result;
        }),
        set: vi.fn(async (items: Record<string, unknown>) => {
          for (const [k, v] of Object.entries(items)) {
            stores.sync[k] = JSON.parse(JSON.stringify(v));
          }
        }),
      },
      local: {
        get: vi.fn(async (keys: string | string[] | null) => {
          if (keys === null) {
            const result: Record<string, unknown> = {};
            for (const [k, v] of Object.entries(stores.local)) {
              result[k] = JSON.parse(JSON.stringify(v));
            }
            return result;
          }
          const keyList = Array.isArray(keys) ? keys : [keys];
          const result: Record<string, unknown> = {};
          for (const key of keyList) {
            const val = stores.local[key];
            if (val !== undefined) result[key] = JSON.parse(JSON.stringify(val));
          }
          return result;
        }),
        set: vi.fn(async (items: Record<string, unknown>) => {
          for (const [k, v] of Object.entries(items)) {
            stores.local[k] = JSON.parse(JSON.stringify(v));
          }
        }),
      },
    },
  };
  Object.defineProperty(globalThis, 'chrome', {
    value: chromeMock,
    writable: true,
    configurable: true,
  });
}

function makeRule(overrides: Partial<FilterRule> = {}): FilterRule {
  return {
    id: 'rule-1',
    target: 'content',
    matchMode: 'string',
    pattern: 'spam',
    action: 'hide',
    enabled: true,
    caseSensitive: false,
    createdAt: 0,
    ...overrides,
  };
}

beforeEach(() => {
  clearStores();
  installChromeMock();
});

describe('loadSettings', () => {
  it('returns default settings when none stored', async () => {
    const settings = await loadSettings();
    expect(settings.enabled).toBe(true);
    expect(settings.rules).toEqual([]);
    expect(settings.showHiddenTweets).toBe(false);
    expect(settings.version).toBe(SETTINGS_VERSION);
  });

  it('returns stored settings', async () => {
    const stored: FilterSettings = {
      version: SETTINGS_VERSION,
      rules: [makeRule()],
      enabled: false,
      showHiddenTweets: true,
    };
    await saveSettings(stored);
    const loaded = await loadSettings();
    expect(loaded.enabled).toBe(false);
    expect(loaded.rules).toHaveLength(1);
    expect(loaded.showHiddenTweets).toBe(true);
  });

  it('migrates settings with old version to current version', async () => {
    const oldSettings = { version: 0, rules: [], enabled: true, showHiddenTweets: false };
    stores.sync['xfilter:settings'] = JSON.parse(JSON.stringify(oldSettings));
    const loaded = await loadSettings();
    expect(loaded.version).toBe(SETTINGS_VERSION);
  });
});

describe('addRule', () => {
  it('adds rule to settings and persists', async () => {
    const rule = makeRule({ id: 'new-rule' });
    const settings = await addRule(rule);
    expect(settings.rules).toHaveLength(1);
    expect(settings.rules[0].id).toBe('new-rule');
    const loaded = await loadSettings();
    expect(loaded.rules).toHaveLength(1);
  });
});

describe('removeRule', () => {
  it('removes rule by id', async () => {
    await addRule(makeRule({ id: 'keep' }));
    await addRule(makeRule({ id: 'remove' }));
    const settings = await removeRule('remove');
    expect(settings.rules).toHaveLength(1);
    expect(settings.rules[0].id).toBe('keep');
  });
});

describe('updateRule', () => {
  it('patches existing rule', async () => {
    await addRule(makeRule({ id: 'patch-me', enabled: true }));
    const settings = await updateRule('patch-me', { enabled: false });
    expect(settings.rules[0].enabled).toBe(false);
  });

  it('returns unchanged settings when id not found', async () => {
    await addRule(makeRule({ id: 'exists' }));
    const settings = await updateRule('nonexistent', { enabled: false });
    expect(settings.rules).toHaveLength(1);
    expect(settings.rules[0].enabled).toBe(true);
  });
});

describe('location cache (individual keys)', () => {
  it('saves and retrieves location by username', async () => {
    await saveLocation('TestUser', 'Tokyo');
    const location = await getCachedLocation('testuser');
    expect(location).toBe('Tokyo');
  });

  it('returns null for unknown username', async () => {
    const location = await getCachedLocation('unknown');
    expect(location).toBeNull();
  });

  it('loadLocationCache returns all cached locations', async () => {
    await saveLocation('user1', 'NYC');
    await saveLocation('user2', 'LA');
    const cache = await loadLocationCache();
    expect(Object.keys(cache)).toHaveLength(2);
    expect(cache['user1']).toBe('NYC');
    expect(cache['user2']).toBe('LA');
  });

  it('getCachedLocationsBatch returns multiple locations in one call', async () => {
    await saveLocation('user1', 'NYC');
    await saveLocation('user2', 'LA');
    const cache = await getCachedLocationsBatch(['user1', 'user2', 'unknown']);
    expect(Object.keys(cache)).toHaveLength(2);
    expect(cache['user1']).toBe('NYC');
    expect(cache['user2']).toBe('LA');
  });

  it('getCachedLocationsBatch returns empty for empty input', async () => {
    const cache = await getCachedLocationsBatch([]);
    expect(cache).toEqual({});
  });
});
