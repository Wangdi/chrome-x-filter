import { CSS_CLASSES } from '../shared/constants';
import type { BlockMuteAction } from '../shared/types';
import { sendBlockMuteRequest } from '../shared/messaging';

const DATA_USERNAME = 'data-xfilter-username';
const DATA_PROCESSED = 'data-xfilter-quickactions';

export function injectQuickActions(tweetEl: HTMLElement, username: string): void {
  if (!username || tweetEl.hasAttribute(DATA_PROCESSED)) return;
  tweetEl.setAttribute(DATA_PROCESSED, '1');
  tweetEl.setAttribute(DATA_USERNAME, username);

  const bar = document.createElement('div');
  bar.className = CSS_CLASSES.QUICK_ACTION_BAR;

  bar.appendChild(createActionButton('Block', 'block', username));
  bar.appendChild(createActionButton('Mute', 'mute', username));

  tweetEl.style.position = tweetEl.style.position || 'relative';
  tweetEl.appendChild(bar);
}

function createActionButton(label: string, action: BlockMuteAction, username: string): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.className = CSS_CLASSES.QUICK_ACTION_BTN;
  btn.textContent = label;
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
  const originalText = btn.textContent;
  btn.textContent = '...';
  btn.disabled = true;
  try {
    const result = await sendBlockMuteRequest({ action, username });
    btn.textContent = result.success ? 'Done' : 'Error';
    if (result.success) {
      setTimeout(() => btn.remove(), 1500);
    }
  } catch {
    btn.textContent = 'Error';
  } finally {
    if (btn.textContent === 'Error') {
      setTimeout(() => {
        btn.textContent = originalText;
        btn.disabled = false;
      }, 2000);
    }
  }
}
