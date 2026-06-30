import { CSS_CLASSES, DOM_SELECTORS, MESSAGE_TYPES, PROCESSING_DEBOUNCE_MS } from '../shared/constants';
import { getMessage } from '../shared/i18n';
import type { FilterSettings } from '../shared/types';
import { loadSettings } from '../shared/storage';
import { extractTweetMetadata, findTweetElements } from './domUtils';
import { findMatchingRules } from './filterEngine';
import { fetchCachedLocationsBatch, cacheProfileLocationIfAvailable } from './locationCache';
import { injectQuickActions } from './quickActions';
import type { ExtensionMessage } from '../shared/messaging';
import './styles.css';

let settings: FilterSettings | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let locationCache: Record<string, string> = {};
let lastUrl = location.href;

async function init(): Promise<void> {
  try {
    settings = await loadSettings();
  } catch {
    // Will retry on next settings update message.
  }
  document.documentElement.style.setProperty(
    '--xfilter-badge-text',
    JSON.stringify(getMessage('filteredBadge')),
  );
  applyShowHiddenClass();
  observeFeed();
  observeUrlChanges();
  void cacheProfileLocationIfAvailable();
  chrome.runtime.onMessage.addListener(handleMessage);
}

function handleMessage(message: ExtensionMessage): void {
  if (message.type === MESSAGE_TYPES.SETTINGS_UPDATED) {
    settings = message.payload;
    resetProcessedTweets();
    applyShowHiddenClass();
    scheduleProcessing();
  }
}

function applyShowHiddenClass(): void {
  document.body.classList.toggle(CSS_CLASSES.SHOW_HIDDEN, settings?.showHiddenTweets ?? false);
}

function observeUrlChanges(): void {
  setInterval(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      void cacheProfileLocationIfAvailable();
    }
  }, 1000);
}

function resetProcessedTweets(): void {
  const tweets = findTweetElements();
  for (const tweet of tweets) {
    tweet.removeAttribute('data-xfilter-processed');
    tweet.classList.remove(CSS_CLASSES.HIDDEN, CSS_CLASSES.COLLAPSED);
  }
}

function observeFeed(): void {
  const target = document.querySelector(DOM_SELECTORS.PRIMARY_COLUMN) ?? document.body;
  const observer = new MutationObserver(() => scheduleProcessing());
  observer.observe(target, { childList: true, subtree: true });
  scheduleProcessing();
}

function scheduleProcessing(): void {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => void processTweets(), PROCESSING_DEBOUNCE_MS);
}

async function processTweets(): Promise<void> {
  if (!settings || !settings.enabled) return;
  const unprocessed = findTweetElements().filter(
    (t) => !t.hasAttribute('data-xfilter-processed'),
  );
  if (unprocessed.length === 0) return;

  const metadataList = unprocessed.map((t) => extractTweetMetadata(t));
  const usernames = metadataList.map((m) => m.username).filter(Boolean);
  if (usernames.length > 0) {
    locationCache = { ...locationCache, ...(await fetchCachedLocationsBatch(usernames)) };
  }

  for (let i = 0; i < unprocessed.length; i++) {
    const tweet = unprocessed[i];
    const metadata = metadataList[i];
    tweet.setAttribute('data-xfilter-processed', '1');

    if (!metadata.userLocation && metadata.username) {
      metadata.userLocation = locationCache[metadata.username.toLowerCase()] ?? null;
    }

    const matchedRules = findMatchingRules(settings.rules, metadata);
    if (matchedRules.length > 0) {
      applyFilterAction(tweet, matchedRules[0].action);
    }

    if (metadata.username) {
      injectQuickActions(tweet, metadata.username);
    }
  }
}

function applyFilterAction(tweet: HTMLElement, action: string): void {
  if (action === 'collapse') {
    tweet.classList.add(CSS_CLASSES.COLLAPSED);
  } else {
    tweet.classList.add(CSS_CLASSES.HIDDEN);
  }
}

void init();
