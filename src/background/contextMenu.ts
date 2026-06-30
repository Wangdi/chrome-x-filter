import { CONTEXT_MENU_PREFIX, SYSTEM_PAGES, X_HOSTS } from '../shared/constants';
import { getMessage } from '../shared/i18n';
import type { BlockMuteAction } from '../shared/types';
import { handleBlockMute } from './blockMute';

const MENU_IDS = {
  BLOCK: `${CONTEXT_MENU_PREFIX}block`,
  MUTE: `${CONTEXT_MENU_PREFIX}mute`,
} as const;

const BADGE_DISPLAY_MS = 3000;

export function setupContextMenu(): void {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_IDS.BLOCK,
      title: getMessage('ctxBlock'),
      contexts: ['link'],
      documentUrlPatterns: [...X_HOSTS],
    });
    chrome.contextMenus.create({
      id: MENU_IDS.MUTE,
      title: getMessage('ctxMute'),
      contexts: ['link'],
      documentUrlPatterns: [...X_HOSTS],
    });
  });
}

export function handleContextMenuClick(info: chrome.contextMenus.OnClickData): void {
  const action = resolveAction(info.menuItemId);
  if (!action) return;
  const username = extractUsernameFromLink(info.linkUrl ?? '');
  if (!username) return;
  void executeWithBadgeFeedback(action, username);
}

async function executeWithBadgeFeedback(
  action: BlockMuteAction,
  username: string,
): Promise<void> {
  await showBadge(getMessage('quickLoading'), '#1d9bf0');
  const result = await handleBlockMute({ action, username });
  if (result.success) {
    await showBadge(getMessage('quickDone'), '#00ba7c');
  } else {
    await showBadge(getMessage('quickError'), '#f4212e');
  }
  setTimeout(() => clearBadge(), BADGE_DISPLAY_MS);
}

async function showBadge(text: string, color: string): Promise<void> {
  await chrome.action.setBadgeText({ text });
  await chrome.action.setBadgeBackgroundColor({ color });
}

async function clearBadge(): Promise<void> {
  await chrome.action.setBadgeText({ text: '' });
}

export function resolveAction(menuItemId: string | number): BlockMuteAction | null {
  const id = String(menuItemId);
  if (id === MENU_IDS.BLOCK) return 'block';
  if (id === MENU_IDS.MUTE) return 'mute';
  return null;
}

export function extractUsernameFromLink(url: string): string | null {
  try {
    const parsed = new URL(url);
    const match = parsed.pathname.match(/^\/([A-Za-z0-9_]{1,15})(?:\/|$)/);
    if (!match) return null;
    if ((SYSTEM_PAGES as readonly string[]).includes(match[1])) return null;
    return match[1];
  } catch {
    return null;
  }
}
