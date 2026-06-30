import { describe, it, expect } from 'vitest';
import { matchRule, findMatchingRules } from '../src/content/filterEngine';
import type { FilterRule, TweetMetadata } from '../src/shared/types';

function makeMetadata(overrides: Partial<TweetMetadata> = {}): TweetMetadata {
  return {
    text: 'Hello world',
    username: 'testuser',
    userLocation: null,
    element: document.createElement('article'),
    ...overrides,
  };
}

function makeRule(overrides: Partial<FilterRule> = {}): FilterRule {
  return {
    id: 'rule-1',
    target: 'content',
    matchMode: 'string',
    pattern: 'hello',
    action: 'hide',
    enabled: true,
    caseSensitive: false,
    createdAt: 0,
    ...overrides,
  };
}

describe('matchRule - content string', () => {
  it('matches substring in tweet text (case-insensitive)', () => {
    const rule = makeRule({ target: 'content', matchMode: 'string', pattern: 'hello' });
    expect(matchRule(rule, makeMetadata({ text: 'Hello world' }))).toBe(true);
  });

  it('matches substring case-sensitively when enabled', () => {
    const rule = makeRule({
      target: 'content',
      matchMode: 'string',
      pattern: 'Hello',
      caseSensitive: true,
    });
    expect(matchRule(rule, makeMetadata({ text: 'Hello world' }))).toBe(true);
    expect(matchRule(rule, makeMetadata({ text: 'hello world' }))).toBe(false);
  });

  it('does not match when pattern is absent', () => {
    const rule = makeRule({ target: 'content', matchMode: 'string', pattern: 'goodbye' });
    expect(matchRule(rule, makeMetadata({ text: 'Hello world' }))).toBe(false);
  });
});

describe('matchRule - content regex', () => {
  it('matches regex pattern', () => {
    const rule = makeRule({ target: 'content', matchMode: 'regex', pattern: 'crypto|nft' });
    expect(matchRule(rule, makeMetadata({ text: 'I love nft!' }))).toBe(true);
    expect(matchRule(rule, makeMetadata({ text: 'Just a normal tweet' }))).toBe(false);
  });

  it('returns false for invalid regex without throwing', () => {
    const rule = makeRule({ target: 'content', matchMode: 'regex', pattern: '[' });
    expect(matchRule(rule, makeMetadata({ text: 'anything' }))).toBe(false);
  });
});

describe('matchRule - username', () => {
  it('matches username exactly (case-insensitive)', () => {
    const rule = makeRule({ target: 'username', matchMode: 'string', pattern: 'TestUser' });
    expect(matchRule(rule, makeMetadata({ username: 'testuser' }))).toBe(true);
  });

  it('does not match different username', () => {
    const rule = makeRule({ target: 'username', matchMode: 'string', pattern: 'spammer' });
    expect(matchRule(rule, makeMetadata({ username: 'testuser' }))).toBe(false);
  });
});

describe('matchRule - location', () => {
  it('matches location string', () => {
    const rule = makeRule({ target: 'location', matchMode: 'string', pattern: 'tokyo' });
    expect(matchRule(rule, makeMetadata({ userLocation: 'Tokyo, Japan' }))).toBe(true);
  });

  it('returns false when location is null', () => {
    const rule = makeRule({ target: 'location', matchMode: 'string', pattern: 'tokyo' });
    expect(matchRule(rule, makeMetadata({ userLocation: null }))).toBe(false);
  });
});

describe('matchRule - disabled and empty rules', () => {
  it('returns false for disabled rules', () => {
    const rule = makeRule({ enabled: false, pattern: 'hello' });
    expect(matchRule(rule, makeMetadata({ text: 'hello' }))).toBe(false);
  });

  it('returns false for empty pattern', () => {
    const rule = makeRule({ pattern: '' });
    expect(matchRule(rule, makeMetadata({ text: 'hello' }))).toBe(false);
  });
});

describe('findMatchingRules', () => {
  it('returns only rules that match', () => {
    const rules = [
      makeRule({ id: '1', target: 'content', pattern: 'hello' }),
      makeRule({ id: '2', target: 'content', pattern: 'goodbye' }),
      makeRule({ id: '3', target: 'username', pattern: 'testuser' }),
    ];
    const matches = findMatchingRules(
      rules,
      makeMetadata({ text: 'Hello world', username: 'testuser' }),
    );
    expect(matches).toHaveLength(2);
    expect(matches.map((r) => r.id)).toEqual(['1', '3']);
  });

  it('returns empty array when no rules match', () => {
    const rules = [makeRule({ pattern: 'nonexistent' })];
    const matches = findMatchingRules(rules, makeMetadata());
    expect(matches).toHaveLength(0);
  });

  it('returns empty array for empty rules list', () => {
    const matches = findMatchingRules([], makeMetadata());
    expect(matches).toHaveLength(0);
  });
});
