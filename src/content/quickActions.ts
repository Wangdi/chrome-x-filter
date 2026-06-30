import { CSS_CLASSES } from '../shared/constants';
import { getMessage } from '../shared/i18n';
import type { BlockMuteAction } from '../shared/types';
import { sendBlockMuteRequest } from '../shared/messaging';

const DATA_PROCESSED = 'data-xfilter-quickactions';

export function injectQuickActions(tweetEl: HTMLElement, username: string): void {
  if (!username || tweetEl.hasAttribute(DATA_PROCESSED)) return;
  tweetEl.setAttribute(DATA_PROCESSED, '1');

  const bar = document.createElement('div');
  bar.className = CSS_CLASSES.QUICK_ACTION_BAR;

  bar.appendChild(createActionButton('quickBlock', 'block', username));
  bar.appendChild(createActionButton('quickMute', 'mute', username));

  tweetEl.style.position = tweetEl.style.position || 'relative';
  tweetEl.appendChild(bar);
}

function createActionButton(
  i18nKey: string,
  action: BlockMuteAction,
  username: string,
): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.className = CSS_CLASSES.QUICK_ACTION_BTN;
  btn.textContent = getMessage(i18nKey);
  btn.dataset.action = action;
  btn.dataset.username = username;
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    e.preventDefault();
    void handleQuickAction(btn, action, username);
  });
  return btn;
}

async function handleQuickAction(
  btn: HTMLButtonElement,
  action: BlockMuteAction,
  username: string,
): Promise<void> {
  if (action === 'block') {
    const message = getMessage('confirmBlock', username);
    if (!confirm(message)) return;
  }

  const originalText = btn.textContent;
  btn.textContent = getMessage('quickLoading');
  btn.disabled = true;
  let hasError = false;
  try {
    const result = await sendBlockMuteRequest({ action, username });
    if (result.success) {
      btn.textContent = getMessage('quickDone');
      setTimeout(() => btn.remove(), 1500);
    } else {
      hasError = true;
    }
  } catch {
    hasError = true;
  }
  if (hasError) {
    btn.textContent = getMessage('quickError');
    setTimeout(() => {
      btn.textContent = originalText;
      btn.disabled = false;
    }, 2000);
  }
}
