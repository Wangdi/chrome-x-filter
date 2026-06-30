import { describe, it, expect, beforeEach, vi } from 'vitest';
import { extractUsernameFromLink, resolveAction } from '../src/background/contextMenu';

function mockI18n(): void {
  globalThis.chrome = {
    i18n: {
      getMessage: vi.fn((key: string) => key),
    },
  } as unknown as typeof chrome;
}

beforeEach(() => {
  mockI18n();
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
