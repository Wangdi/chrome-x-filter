import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  extractUsernameFromLink,
  resolveAction,
  handleContextMenuClick,
} from '../src/background/contextMenu';

function mockChrome(badgeText: string[] = []): void {
  globalThis.chrome = {
    i18n: {
      getMessage: vi.fn((key: string, ...args: string[]) => {
        const map: Record<string, string> = {
          ctxBlock: 'Block this user',
          ctxMute: 'Mute this user',
          quickLoading: '...',
          quickDone: 'Done',
          quickError: 'Error',
        };
        if (key === 'userNotFound') return `User @${args[0] ?? ''} not found`;
        return map[key] ?? key;
      }),
    },
    action: {
      setBadgeText: vi.fn(async (details: { text: string }) => {
        badgeText.push(details.text);
      }),
      setBadgeBackgroundColor: vi.fn(async () => undefined),
    },
    cookies: {
      get: vi.fn(async () => ({ value: 'csrf-token' })),
    },
  } as unknown as typeof chrome;
}

beforeEach(() => {
  mockChrome();
});

describe('extractUsernameFromLink', () => {
  it('extracts username from profile URL', () => {
    expect(extractUsernameFromLink('https://x.com/johndoe')).toBe('johndoe');
    expect(extractUsernameFromLink('https://x.com/johndoe/status/123')).toBe('johndoe');
  });

  it('extracts username from twitter.com URL', () => {
    expect(extractUsernameFromLink('https://twitter.com/janedoe')).toBe('janedoe');
  });

  it('returns null for system pages', () => {
    expect(extractUsernameFromLink('https://x.com/home')).toBeNull();
    expect(extractUsernameFromLink('https://x.com/explore')).toBeNull();
    expect(extractUsernameFromLink('https://x.com/notifications')).toBeNull();
    expect(extractUsernameFromLink('https://x.com/settings')).toBeNull();
    expect(extractUsernameFromLink('https://x.com/i/flow/login')).toBeNull();
  });

  it('returns null for invalid URL', () => {
    expect(extractUsernameFromLink('not a url')).toBeNull();
  });

  it('returns null for root path', () => {
    expect(extractUsernameFromLink('https://x.com/')).toBeNull();
  });
});

describe('resolveAction', () => {
  it('returns block for block menu id', () => {
    expect(resolveAction('xfilter-block')).toBe('block');
  });

  it('returns mute for mute menu id', () => {
    expect(resolveAction('xfilter-mute')).toBe('mute');
  });

  it('returns null for unknown menu id', () => {
    expect(resolveAction('unknown')).toBeNull();
    expect(resolveAction(999)).toBeNull();
  });
});

describe('handleContextMenuClick', () => {
  it('does nothing for unknown menu item id', () => {
    handleContextMenuClick({
      menuItemId: 'unknown',
      linkUrl: 'https://x.com/user',
    } as chrome.contextMenus.OnClickData);
    expect(chrome.action.setBadgeText).not.toHaveBeenCalled();
  });

  it('does nothing when username cannot be extracted', () => {
    handleContextMenuClick({
      menuItemId: 'xfilter-block',
      linkUrl: 'https://x.com/home',
    } as chrome.contextMenus.OnClickData);
    expect(chrome.action.setBadgeText).not.toHaveBeenCalled();
  });

  it('shows badge feedback for block action with valid username', async () => {
    const badgeTexts: string[] = [];
    globalThis.chrome = {
      i18n: {
        getMessage: vi.fn((key: string) => {
          const map: Record<string, string> = {
            quickLoading: '...',
            quickDone: 'Done',
            quickError: 'Error',
            notLoggedIn: 'Not logged in',
          };
          return map[key] ?? key;
        }),
      },
      action: {
        setBadgeText: vi.fn(async (details: { text: string }) => {
          badgeTexts.push(details.text);
        }),
        setBadgeBackgroundColor: vi.fn(async () => undefined),
      },
      cookies: {
        get: vi.fn(async () => null),
      },
    } as unknown as typeof chrome;

    handleContextMenuClick({
      menuItemId: 'xfilter-block',
      linkUrl: 'https://x.com/spammer',
    } as chrome.contextMenus.OnClickData);

    await vi.waitFor(() => expect(badgeTexts.length).toBeGreaterThanOrEqual(2));
    expect(badgeTexts[0]).toBe('...');
  });
});
