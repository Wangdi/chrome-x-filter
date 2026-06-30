import { X_API } from '../shared/constants';
import type { BlockMuteAction, BlockMuteRequest, BlockMuteResult } from '../shared/types';
import { getMessage } from '../shared/i18n';

export async function handleBlockMute(request: BlockMuteRequest): Promise<BlockMuteResult> {
  const { action, username } = request;
  if (!username) return { success: false, error: getMessage('usernameRequired') };

  try {
    const headers = await buildApiHeaders();
    if (!headers['x-csrf-token']) {
      return { success: false, error: getMessage('notLoggedIn') };
    }

    const userId = await fetchUserId(username, headers);
    if (!userId) return { success: false, error: getMessage('userNotFound', username) };

    return await performBlockMute(action, userId, headers);
  } catch (err) {
    return { success: false, error: formatError(err) };
  }
}

async function fetchUserId(
  username: string,
  headers: Record<string, string>,
): Promise<string | null> {
  const url = `${X_API.BASE}${X_API.USER_SHOW}?screen_name=${encodeURIComponent(username)}`;
  const response = await fetch(url, { headers, credentials: 'include' });
  if (response.status === 401 || response.status === 403) {
    throw new Error(getMessage('authFailed', String(response.status)));
  }
  if (response.status === 429) {
    throw new Error(getMessage('rateLimited'));
  }
  if (!response.ok) return null;
  const data = (await response.json()) as { id_str?: string };
  return data.id_str ?? null;
}

async function performBlockMute(
  action: BlockMuteAction,
  userId: string,
  headers: Record<string, string>,
): Promise<BlockMuteResult> {
  const endpoint = action === 'block' ? X_API.BLOCK_CREATE : X_API.MUTE_CREATE;
  const response = await fetch(`${X_API.BASE}${endpoint}`, {
    method: 'POST',
    headers,
    body: `user_id=${encodeURIComponent(userId)}`,
    credentials: 'include',
  });
  if (!response.ok) {
    return { success: false, error: getMessage('apiError', String(response.status)) };
  }
  return { success: true };
}

async function buildApiHeaders(): Promise<Record<string, string>> {
  const csrfToken = await fetchCsrfToken();
  return {
    authorization: `Bearer ${X_API.BEARER_TOKEN}`,
    'x-csrf-token': csrfToken,
    'x-twitter-auth-type': 'OAuth2Session',
    'x-twitter-active-user': 'yes',
    'content-type': 'application/x-www-form-urlencoded',
  };
}

async function fetchCsrfToken(): Promise<string> {
  const cookie = await chrome.cookies.get({ url: 'https://x.com', name: 'ct0' });
  return cookie?.value ?? '';
}

function formatError(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}
