import { describe, it, expect } from 'vitest';
import { validateRegex } from '../src/shared/validation';

describe('validateRegex', () => {
  it('returns valid for empty pattern', () => {
    expect(validateRegex('')).toEqual({ valid: true });
  });

  it('returns valid for simple string', () => {
    expect(validateRegex('hello')).toEqual({ valid: true });
  });

  it('returns valid for valid regex with alternation', () => {
    expect(validateRegex('crypto|nft')).toEqual({ valid: true });
  });

  it('returns valid for valid regex with groups', () => {
    expect(validateRegex('(foo|bar)+')).toEqual({ valid: true });
  });

  it('returns invalid for unclosed bracket', () => {
    const result = validateRegex('[');
    expect(result.valid).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it('returns invalid for unclosed parenthesis', () => {
    const result = validateRegex('(foo');
    expect(result.valid).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it('returns invalid for invalid quantifier', () => {
    const result = validateRegex('*foo');
    expect(result.valid).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it('returns valid for complex valid regex', () => {
    expect(validateRegex('\\b(\\w+)@(\\w+)\\.(\\w+)\\b')).toEqual({ valid: true });
  });
});
