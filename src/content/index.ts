import { CSS_CLASSES, DOM_SELECTORS, MESSAGE_TYPES, PROCESSING_DEBOUNCE_MS } from '../shared/constants';
import type { FilterSettings } from '../shared/types';
import { loadSettings } from '../shared/storage';
import { extractTweetMetadata, findTweetElements } from './domUtils';
import { findMatchingRules } from './filterEngine';
import { fetchCachedLocation, cacheProfileLocationIfAvailable } from './locationCache';
import { injectQuickActions } from './quickActions';
import './styles.css';

let settings: FilterSettings | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

async function init(): Promise<void> {
  settings = await loadSettings();
  observeFeed();
  void cacheProfileLocationIfAvailable();
  chrome.runtime.onMessage.addListener(handleMessage);
}

function handleMessage(message: { type: string }): void {
  if (message.type === MESSAGE_TYPES.SETTINGS_UPDATED) {
    void refreshSettings();
  }
}

async function refreshSettings(): Promise<void> {
  settings = await loadSettings();
  resetProcessedTweets();
  scheduleProcessing();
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
  const tweets = findTweetElements();
  for (const tweet of tweets) {
    if (tweet.hasAttribute('data-xfilter-processed')) continue;
    tweet.setAttribute('data-xfilter-processed', '1');

    const metadata = extractTweetMetadata(tweet);
    if (!metadata.userLocation) {
      metadata.userLocation = await fetchCachedLocation(metadata.username);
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
