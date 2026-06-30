import { describe, it, expect, beforeEach, vi } from 'vitest';
import { handleBlockMute } from '../src/background/blockMute';
import { X_API } from '../src/shared/constants';

function mockFetch(userId: string | null, blockStatus: number): void {
  const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
    if (url.includes(X_API.USER_SHOW)) {
      if (!userId) return new Response('{}', { status: 404 });
      return new Response(JSON.stringify({ id_str: userId }), { status: 200 });
    }
    if (url.includes(X_API.BLOCK_CREATE) || url.includes(X_API.MUTE_CREATE)) {
      return new Response('{}', { status: blockStatus });
    }
    return new Response('', { status: 404 });
  });
  globalThis.fetch = fetchMock as unknown as typeof fetch;
}

function mockCookies(ct0: string | null): void {
  globalThis.chrome = {
    cookies: {
      get: vi.fn(async () => (ct0 ? { value: ct0 } : null)),
    },
  } as unknown as typeof chrome;
}

beforeEach(() => {
  mockCookies('fake-csrf-token');
});

describe('handleBlockMute', () => {
  it('returns error when username is empty', async () => {
    const result = await handleBlockMute({ action: 'block', username: '' });
    expect(result.success).toBe(false);
    expect(result.error).toContain('Username is required');
  });

  it('blocks user successfully', async () => {
    mockFetch('12345', 200);
    const result = await handleBlockMute({ action: 'block', username: 'spammer' });
    expect(result.success).toBe(true);
  });

  it('mutes user successfully', async () => {
    mockFetch('12345', 200);
    const result = await handleBlockMute({ action: 'mute', username: 'noisymaker' });
    expect(result.success).toBe(true);
  });

  it('returns error when user not found', async () => {
    mockFetch(null, 200);
    const result = await handleBlockMute({ action: 'block', username: 'nonexistent' });
    expect(result.success).toBe(false);
    expect(result.error).toContain('not found');
  });

  it('returns error when block API fails', async () => {
    mockFetch('12345', 403);
    const result = await handleBlockMute({ action: 'block', username: 'spammer' });
    expect(result.success).toBe(false);
    expect(result.error).toContain('403');
  });
});
