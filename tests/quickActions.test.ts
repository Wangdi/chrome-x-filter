import { describe, it, expect, beforeEach, vi } from 'vitest';
import { injectQuickActions } from '../src/content/quickActions';

function mockChrome(): void {
  globalThis.chrome = {
    i18n: {
      getMessage: vi.fn((key: string, ...args: string[]) => {
        const map: Record<string, string> = {
          quickBlock: 'Block',
          quickMute: 'Mute',
          quickLoading: '...',
          quickDone: 'Done',
          quickError: 'Error',
          confirmBlock: `Block @${args[0] ?? ''}?`,
        };
        return map[key] ?? key;
      }),
    },
    runtime: {
      sendMessage: vi.fn(async () => ({ success: true })),
    },
  } as unknown as typeof chrome;
}

function createTweet(): HTMLElement {
  const el = document.createElement('article');
  el.setAttribute('data-testid', 'tweet');
  return el;
}

beforeEach(() => {
  document.body.innerHTML = '';
  mockChrome();
});

describe('injectQuickActions', () => {
  it('injects Block and Mute buttons into tweet element', () => {
    const tweet = createTweet();
    injectQuickActions(tweet, 'testuser');
    const buttons = tweet.querySelectorAll('button.xfilter-quick-btn');
    expect(buttons).toHaveLength(2);
    expect(buttons[0].textContent).toBe('Block');
    expect(buttons[1].textContent).toBe('Mute');
  });

  it('does not inject twice for the same element', () => {
    const tweet = createTweet();
    injectQuickActions(tweet, 'testuser');
    injectQuickActions(tweet, 'testuser');
    const buttons = tweet.querySelectorAll('button.xfilter-quick-btn');
    expect(buttons).toHaveLength(2);
  });

  it('does not inject when username is empty', () => {
    const tweet = createTweet();
    injectQuickActions(tweet, '');
    const buttons = tweet.querySelectorAll('button.xfilter-quick-btn');
    expect(buttons).toHaveLength(0);
  });

  it('sets data attributes on buttons', () => {
    const tweet = createTweet();
    injectQuickActions(tweet, 'testuser');
    const blockBtn = tweet.querySelector<HTMLButtonElement>('[data-action="block"]');
    expect(blockBtn).toBeTruthy();
    expect(blockBtn!.dataset.username).toBe('testuser');
  });

  it('shows confirm dialog when block is clicked', () => {
    const tweet = createTweet();
    injectQuickActions(tweet, 'spammer');
    const blockBtn = tweet.querySelector<HTMLButtonElement>('[data-action="block"]');

    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    blockBtn!.click();
    expect(confirmSpy).toHaveBeenCalledWith('Block @spammer?');
  });

  it('does not show confirm dialog when mute is clicked', () => {
    const tweet = createTweet();
    injectQuickActions(tweet, 'noisymaker');
    const muteBtn = tweet.querySelector<HTMLButtonElement>('[data-action="mute"]');

    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    muteBtn!.click();
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it('does not send block request when confirm is cancelled', () => {
    const tweet = createTweet();
    injectQuickActions(tweet, 'spammer');
    const blockBtn = tweet.querySelector<HTMLButtonElement>('[data-action="block"]');

    vi.spyOn(window, 'confirm').mockReturnValue(false);
    blockBtn!.click();
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
  });
});
