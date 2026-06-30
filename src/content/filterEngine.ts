import type { FilterRule, FilterTarget, MatchMode, TweetMetadata } from '../shared/types';

export function matchRule(rule: FilterRule, metadata: TweetMetadata): boolean {
  if (!rule.enabled || !rule.pattern) return false;
  const targetText = getTargetText(rule.target, metadata);
  if (targetText === null) return false;
  return matchPattern(targetText, rule.pattern, rule.matchMode, rule.caseSensitive);
}

export function findMatchingRules(rules: FilterRule[], metadata: TweetMetadata): FilterRule[] {
  return rules.filter((rule) => matchRule(rule, metadata));
}

export function shouldHideTweet(rules: FilterRule[], metadata: TweetMetadata): boolean {
  return findMatchingRules(rules, metadata).length > 0;
}

function getTargetText(target: FilterTarget, metadata: TweetMetadata): string | null {
  switch (target) {
    case 'content':
      return metadata.text;
    case 'username':
      return metadata.username;
    case 'location':
      return metadata.userLocation;
  }
}

function matchPattern(text: string, pattern: string, mode: MatchMode, caseSensitive: boolean): boolean {
  if (mode === 'regex') return matchRegex(text, pattern, caseSensitive);
  return matchString(text, pattern, caseSensitive);
}

function matchRegex(text: string, pattern: string, caseSensitive: boolean): boolean {
  try {
    const flags = caseSensitive ? '' : 'i';
    return new RegExp(pattern, flags).test(text);
  } catch {
    return false;
  }
}

function matchString(text: string, pattern: string, caseSensitive: boolean): boolean {
  const haystack = caseSensitive ? text : text.toLowerCase();
  const needle = caseSensitive ? pattern : pattern.toLowerCase();
  return haystack.includes(needle);
}
