import { DOM_SELECTORS, SYSTEM_PAGES } from '../shared/constants';
import type { TweetMetadata } from '../shared/types';

export function findTweetElements(root: ParentNode = document): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(DOM_SELECTORS.TWEET));
}

export function extractTweetMetadata(tweetEl: HTMLElement): TweetMetadata {
  return {
    text: extractTweetText(tweetEl),
    username: extractUsername(tweetEl),
    userLocation: extractUserLocation(tweetEl),
    element: tweetEl,
  };
}

function extractTweetText(tweetEl: HTMLElement): string {
  const textEl = tweetEl.querySelector<HTMLElement>(DOM_SELECTORS.TWEET_TEXT);
  return textEl?.textContent?.trim() ?? '';
}

function extractUsername(tweetEl: HTMLElement): string {
  const tweetTextEl = tweetEl.querySelector<HTMLElement>(DOM_SELECTORS.TWEET_TEXT);

  const links = Array.from(
    tweetEl.querySelectorAll<HTMLAnchorElement>('a[role="link"][href]'),
  ).filter((link) => !tweetTextEl?.contains(link));

  for (const link of links) {
    const text = link.textContent?.trim() ?? '';
    const handleMatch = text.match(/^@([A-Za-z0-9_]{1,15})$/);
    if (handleMatch) return handleMatch[1];
  }
  for (const link of links) {
    const href = link.getAttribute('href') ?? '';
    const hrefMatch = href.match(/^\/([A-Za-z0-9_]{1,15})$/);
    if (hrefMatch) return hrefMatch[1];
  }
  return '';
}

function extractUserLocation(tweetEl: HTMLElement): string | null {
  const locationEl = tweetEl.querySelector<HTMLElement>(DOM_SELECTORS.USER_LOCATION);
  if (locationEl) return locationEl.textContent?.trim() ?? null;
  const placesLink = tweetEl.querySelector<HTMLAnchorElement>('a[href*="/places/"]');
  if (placesLink) return placesLink.textContent?.trim() ?? null;
  return null;
}

export function getProfileUsernameFromUrl(): string | null {
  const match = window.location.pathname.match(/^\/([A-Za-z0-9_]{1,15})(?:\/|$)/);
  if (!match) return null;
  if ((SYSTEM_PAGES as readonly string[]).includes(match[1])) return null;
  return match[1];
}

export function getProfileLocationFromPage(): string | null {
  const locationEl = document.querySelector<HTMLElement>(DOM_SELECTORS.USER_LOCATION);
  return locationEl?.textContent?.trim() ?? null;
}
