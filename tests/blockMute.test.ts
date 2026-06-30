import { describe, it, expect, beforeEach, vi } from 'vitest';
import { handleBlockMute } from '../src/background/blockMute';
import { X_API } from '../src/shared/constants';

function mockI18n(): void {
  globalThis.chrome = {
    ...(globalThis.chrome ?? {}),
    i18n: {
      getMessage: vi.fn((key: string, ...args: string[]) => {
        const map: Record<string, string> = {
          usernameRequired: 'Username is required',
          notLoggedIn: 'Not logged in to x.com (missing CSRF token)',
          userNotFound: `User @${args[0] ?? ''} not found`,
          authFailed: `Authentication failed (${args[0] ?? ''})`,
          rateLimited: 'Rate limited by x.com',
          apiError: `X API returned ${args[0] ?? ''}`,
        };
        return map[key] ?? key;
      }),
    },
  } as unknown as typeof chrome;
}

function mockFetch(
  userId: string | null,
  blockStatus: number,
  userShowStatus: number = 200,
): void {
  const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
    if (url.includes(X_API.USER_SHOW)) {
      if (!userId || userShowStatus !== 200) {
        return new Response('{}', { status: userShowStatus });
      }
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
    ...globalThis.chrome,
    cookies: {
      get: vi.fn(async () => (ct0 ? { value: ct0 } : null)),
    },
  } as unknown as typeof chrome;
}

beforeEach(() => {
  mockI18n();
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

  it('returns auth error on 401 from user lookup', async () => {
    mockFetch(null, 200, 401);
    const result = await handleBlockMute({ action: 'block', username: 'spammer' });
    expect(result.success).toBe(false);
    expect(result.error).toContain('Authentication failed');
  });

  it('returns rate limit error on 429 from user lookup', async () => {
    mockFetch(null, 200, 429);
    const result = await handleBlockMute({ action: 'block', username: 'spammer' });
    expect(result.success).toBe(false);
    expect(result.error).toContain('Rate limited');
  });

  it('returns error when block API fails', async () => {
    mockFetch('12345', 403);
    const result = await handleBlockMute({ action: 'block', username: 'spammer' });
    expect(result.success).toBe(false);
    expect(result.error).toContain('403');
  });

  it('returns not-logged-in error when CSRF token is empty', async () => {
    mockCookies(null);
    mockFetch('12345', 200);
    const result = await handleBlockMute({ action: 'block', username: 'spammer' });
    expect(result.success).toBe(false);
    expect(result.error).toContain('Not logged in');
  });
});
