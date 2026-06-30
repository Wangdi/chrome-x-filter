import type { FilterSettings } from './types';

export const STORAGE_KEYS = {
  SETTINGS: 'xfilter:settings',
  LOCATION_PREFIX: 'xfilter:loc:',
} as const;

export const MESSAGE_TYPES = {
  BLOCK_MUTE: 'xfilter:blockMute',
  SETTINGS_UPDATED: 'xfilter:settingsUpdated',
} as const;

export const X_API = {
  BASE: 'https://x.com/i/api',
  BEARER_TOKEN:
    'AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA',
  USER_SHOW: '/1.1/users/show.json',
  BLOCK_CREATE: '/1.1/blocks/create.json',
  MUTE_CREATE: '/1.1/mutes/users/create.json',
} as const;

export const DOM_SELECTORS = {
  TWEET: 'article[data-testid="tweet"]',
  TWEET_TEXT: 'div[data-testid="tweetText"]',
  PRIMARY_COLUMN: 'div[data-testid="primaryColumn"]',
  USER_LOCATION: 'span[data-testid="UserLocation"]',
} as const;

export const CSS_CLASSES = {
  HIDDEN: 'xfilter-hidden',
  COLLAPSED: 'xfilter-collapsed',
  SHOW_HIDDEN: 'xfilter-show-hidden',
  QUICK_ACTION_BAR: 'xfilter-quick-bar',
  QUICK_ACTION_BTN: 'xfilter-quick-btn',
} as const;

export const CONTEXT_MENU_PREFIX = 'xfilter-';

export const SYSTEM_PAGES = [
  'home',
  'explore',
  'notifications',
  'messages',
  'search',
  'settings',
  'compose',
  'i',
  'login',
  'intent',
  'share',
  'tos',
  'privacy',
] as const;

export const SETTINGS_VERSION = 1;

export const X_HOSTS = ['https://x.com/*', 'https://twitter.com/*'] as readonly string[];

export const PROCESSING_DEBOUNCE_MS = 150;

export function createDefaultSettings(): FilterSettings {
  return {
    version: SETTINGS_VERSION,
    rules: [],
    enabled: true,
    showHiddenTweets: false,
  };
}
