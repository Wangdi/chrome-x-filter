import { describe, it, expect } from 'vitest';
import { isValidRule } from '../src/shared/validation';
import type { FilterRule } from '../src/shared/types';

function makeValidRule(overrides: Partial<FilterRule> = {}): FilterRule {
  return {
    id: 'rule-1',
    target: 'content',
    matchMode: 'string',
    pattern: 'spam',
    action: 'hide',
    enabled: true,
    caseSensitive: false,
    createdAt: 0,
    ...overrides,
  };
}

describe('isValidRule', () => {
  it('returns true for a valid rule', () => {
    expect(isValidRule(makeValidRule())).toBe(true);
  });

  it('returns true for all valid target values', () => {
    expect(isValidRule(makeValidRule({ target: 'content' }))).toBe(true);
    expect(isValidRule(makeValidRule({ target: 'username' }))).toBe(true);
    expect(isValidRule(makeValidRule({ target: 'location' }))).toBe(true);
  });

  it('returns true for all valid matchMode values', () => {
    expect(isValidRule(makeValidRule({ matchMode: 'string' }))).toBe(true);
    expect(isValidRule(makeValidRule({ matchMode: 'regex' }))).toBe(true);
  });

  it('returns true for all valid action values', () => {
    expect(isValidRule(makeValidRule({ action: 'hide' }))).toBe(true);
    expect(isValidRule(makeValidRule({ action: 'collapse' }))).toBe(true);
  });

  it('returns false for invalid target value', () => {
    expect(
      isValidRule(makeValidRule({ target: 'invalid' as unknown as FilterRule['target'] })),
    ).toBe(false);
  });

  it('returns false for invalid matchMode value', () => {
    expect(
      isValidRule(makeValidRule({ matchMode: 'glob' as unknown as FilterRule['matchMode'] })),
    ).toBe(false);
  });

  it('returns false for invalid action value', () => {
    expect(
      isValidRule(makeValidRule({ action: 'delete' as unknown as FilterRule['action'] })),
    ).toBe(false);
  });

  it('returns false for null', () => {
    expect(isValidRule(null)).toBe(false);
  });

  it('returns false for non-object', () => {
    expect(isValidRule('not an object')).toBe(false);
    expect(isValidRule(42)).toBe(false);
  });

  it('returns false when id is missing', () => {
    const rule = makeValidRule();
    delete (rule as Partial<FilterRule>).id;
    expect(isValidRule(rule)).toBe(false);
  });

  it('returns false when enabled is not boolean', () => {
    const rule = makeValidRule({ enabled: 'true' as unknown as boolean });
    expect(isValidRule(rule)).toBe(false);
  });

  it('returns false when createdAt is not a number', () => {
    const rule = makeValidRule({ createdAt: 'now' as unknown as number });
    expect(isValidRule(rule)).toBe(false);
  });

  it('returns false when pattern is missing', () => {
    const rule = makeValidRule();
    delete (rule as Partial<FilterRule>).pattern;
    expect(isValidRule(rule)).toBe(false);
  });

  it('filters out invalid rules from an array', () => {
    const rules = [
      makeValidRule({ id: 'valid-1' }),
      { id: 'bad', target: 'content' },
      makeValidRule({ id: 'valid-2' }),
      null,
      'not a rule',
      makeValidRule({ id: 'bad-target', target: 'invalid' as unknown as FilterRule['target'] }),
    ];
    const valid = rules.filter(isValidRule);
    expect(valid).toHaveLength(2);
    expect(valid.map((r) => r.id)).toEqual(['valid-1', 'valid-2']);
  });
});
