import { CONTEXT_MENU_PREFIX } from '../shared/constants';
import type { BlockMuteAction } from '../shared/types';
import { handleBlockMute } from './blockMute';

const MENU_IDS = {
  BLOCK: `${CONTEXT_MENU_PREFIX}block`,
  MUTE: `${CONTEXT_MENU_PREFIX}mute`,
} as const;

export function setupContextMenu(): void {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_IDS.BLOCK,
      title: 'Block this user (X Filter)',
      contexts: ['link'],
      documentUrlPatterns: ['https://x.com/*', 'https://twitter.com/*'],
    });
    chrome.contextMenus.create({
      id: MENU_IDS.MUTE,
      title: 'Mute this user (X Filter)',
      contexts: ['link'],
      documentUrlPatterns: ['https://x.com/*', 'https://twitter.com/*'],
    });
  });

  chrome.contextMenus.onClicked.addListener((info) => {
    const action = resolveAction(info.menuItemId);
    if (!action) return;
    const username = extractUsernameFromLink(info.linkUrl ?? '');
    if (!username) return;
    void handleBlockMute({ action, username });
  });
}

function resolveAction(menuItemId: string | number): BlockMuteAction | null {
  const id = String(menuItemId);
  if (id === MENU_IDS.BLOCK) return 'block';
  if (id === MENU_IDS.MUTE) return 'mute';
  return null;
}

function extractUsernameFromLink(url: string): string | null {
  try {
    const parsed = new URL(url);
    const match = parsed.pathname.match(/^\/([A-Za-z0-9_]{1,15})(?:\/|$)/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}
