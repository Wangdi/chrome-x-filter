import { describe, it, expect, beforeEach } from 'vitest';
import {
  findTweetElements,
  extractTweetMetadata,
  getProfileUsernameFromUrl,
  getProfileLocationFromPage,
} from '../src/content/domUtils';

function createTweetElement(opts: {
  text?: string;
  username?: string;
  location?: string;
  mentions?: string[];
}): HTMLElement {
  const article = document.createElement('article');
  article.setAttribute('data-testid', 'tweet');

  if (opts.username) {
    const link = document.createElement('a');
    link.setAttribute('role', 'link');
    link.setAttribute('href', `/${opts.username}`);
    link.textContent = `@${opts.username}`;
    article.appendChild(link);
  }

  if (opts.text) {
    const textDiv = document.createElement('div');
    textDiv.setAttribute('data-testid', 'tweetText');
    textDiv.textContent = opts.text;

    if (opts.mentions) {
      for (const mention of opts.mentions) {
        const mentionLink = document.createElement('a');
        mentionLink.setAttribute('role', 'link');
        mentionLink.setAttribute('href', `/${mention}`);
        mentionLink.textContent = `@${mention}`;
        textDiv.appendChild(mentionLink);
      }
    }

    article.appendChild(textDiv);
  }

  if (opts.location) {
    const locationSpan = document.createElement('span');
    locationSpan.setAttribute('data-testid', 'UserLocation');
    locationSpan.textContent = opts.location;
    article.appendChild(locationSpan);
  }

  return article;
}

describe('findTweetElements', () => {
  it('finds article elements with data-testid="tweet"', () => {
    document.body.innerHTML = '';
    document.body.appendChild(createTweetElement({ text: 'hello' }));
    document.body.appendChild(createTweetElement({ text: 'world' }));
    document.body.appendChild(document.createElement('div'));
    expect(findTweetElements()).toHaveLength(2);
  });
});

describe('extractTweetMetadata', () => {
  it('extracts text content from tweet', () => {
    const el = createTweetElement({ text: 'My tweet text', username: 'user' });
    const metadata = extractTweetMetadata(el);
    expect(metadata.text).toBe('My tweet text');
  });

  it('extracts username from @handle link text', () => {
    const el = createTweetElement({ text: 'hi', username: 'johndoe' });
    const metadata = extractTweetMetadata(el);
    expect(metadata.username).toBe('johndoe');
  });

  it('does not extract mentioned user as tweet author', () => {
    const el = createTweetElement({
      text: 'Hello ',
      username: 'author',
      mentions: ['mentioned_user'],
    });
    const metadata = extractTweetMetadata(el);
    expect(metadata.username).toBe('author');
    expect(metadata.username).not.toBe('mentioned_user');
  });

  it('extracts author even when tweet has multiple mentions', () => {
    const el = createTweetElement({
      text: 'Hi ',
      username: 'realauthor',
      mentions: ['user1', 'user2', 'user3'],
    });
    const metadata = extractTweetMetadata(el);
    expect(metadata.username).toBe('realauthor');
  });

  it('extracts location from UserLocation span', () => {
    const el = createTweetElement({ text: 'hi', username: 'user', location: 'New York' });
    const metadata = extractTweetMetadata(el);
    expect(metadata.userLocation).toBe('New York');
  });

  it('returns null location when not present', () => {
    const el = createTweetElement({ text: 'hi', username: 'user' });
    const metadata = extractTweetMetadata(el);
    expect(metadata.userLocation).toBeNull();
  });

  it('returns empty string when no username found', () => {
    const el = createTweetElement({ text: 'hi' });
    const metadata = extractTweetMetadata(el);
    expect(metadata.username).toBe('');
  });
});

describe('getProfileUsernameFromUrl', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'location', {
      value: { pathname: '/' },
      writable: true,
    });
  });

  it('extracts username from profile URL', () => {
    Object.defineProperty(window, 'location', {
      value: { pathname: '/johndoe' },
      writable: true,
    });
    expect(getProfileUsernameFromUrl()).toBe('johndoe');
  });

  it('returns null for system pages', () => {
    Object.defineProperty(window, 'location', {
      value: { pathname: '/home' },
      writable: true,
    });
    expect(getProfileUsernameFromUrl()).toBeNull();
  });

  it('returns null for explore page', () => {
    Object.defineProperty(window, 'location', {
      value: { pathname: '/explore' },
      writable: true,
    });
    expect(getProfileUsernameFromUrl()).toBeNull();
  });

  it('returns null for root path', () => {
    Object.defineProperty(window, 'location', {
      value: { pathname: '/' },
      writable: true,
    });
    expect(getProfileUsernameFromUrl()).toBeNull();
  });

  it('returns null for /i paths', () => {
    Object.defineProperty(window, 'location', {
      value: { pathname: '/i/flow/login' },
      writable: true,
    });
    expect(getProfileUsernameFromUrl()).toBeNull();
  });
});

describe('getProfileLocationFromPage', () => {
  it('returns location text from page', () => {
    document.body.innerHTML = '<span data-testid="UserLocation">Berlin, Germany</span>';
    expect(getProfileLocationFromPage()).toBe('Berlin, Germany');
  });

  it('returns null when no location element', () => {
    document.body.innerHTML = '<div>no location here</div>';
    expect(getProfileLocationFromPage()).toBeNull();
  });
});
