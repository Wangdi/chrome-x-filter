import { describe, it, expect, beforeEach, vi } from 'vitest';
import { broadcastSettingsUpdated } from '../src/shared/messaging';
import type { FilterSettings } from '../src/shared/types';
import { createDefaultSettings } from '../src/shared/constants';

function mockChromeTabs(tabs: { id: number; url: string }[]): void {
  globalThis.chrome = {
    tabs: {
      query: vi.fn(async () => tabs),
      sendMessage: vi.fn(async () => undefined),
    },
  } as unknown as typeof chrome;
}

const settings: FilterSettings = { ...createDefaultSettings() };

describe('broadcastSettingsUpdated', () => {
  beforeEach(() => {
    mockChromeTabs([
      { id: 1, url: 'https://x.com/home' },
      { id: 2, url: 'https://x.com/explore' },
    ]);
  });

  it('sends message to all x.com tabs via tabs.sendMessage (not runtime.sendMessage)', async () => {
    await broadcastSettingsUpdated(settings);
    expect(chrome.tabs.query).toHaveBeenCalledWith({
      url: ['https://x.com/*', 'https://twitter.com/*'],
    });
    expect(chrome.tabs.sendMessage).toHaveBeenCalledTimes(2);
    expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(1, {
      type: 'xfilter:settingsUpdated',
      payload: settings,
    });
    expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(2, {
      type: 'xfilter:settingsUpdated',
      payload: settings,
    });
  });

  it('does not throw when no tabs found', async () => {
    mockChromeTabs([]);
    await broadcastSettingsUpdated(settings);
    expect(chrome.tabs.sendMessage).not.toHaveBeenCalled();
  });

  it('catches errors from tabs.sendMessage without throwing', async () => {
    globalThis.chrome = {
      tabs: {
        query: vi.fn(async () => [{ id: 1, url: 'https://x.com/home' }]),
        sendMessage: vi.fn(async () => {
          throw new Error('Receiving end does not exist');
        }),
      },
    } as unknown as typeof chrome;
    await expect(broadcastSettingsUpdated(settings)).resolves.not.toThrow();
  });
});
