import type { FilterRule, FilterTarget, MatchMode, FilterAction } from './types';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

const VALID_TARGETS: readonly FilterTarget[] = ['content', 'username', 'location'];
const VALID_MODES: readonly MatchMode[] = ['regex', 'string'];
const VALID_ACTIONS: readonly FilterAction[] = ['hide', 'collapse'];

export function validateRegex(pattern: string): ValidationResult {
  if (!pattern) return { valid: true };
  try {
    new RegExp(pattern);
    return { valid: true };
  } catch (err) {
    return { valid: false, error: err instanceof Error ? err.message : 'Invalid regex' };
  }
}

export function isValidRule(rule: unknown): rule is FilterRule {
  if (typeof rule !== 'object' || rule === null) return false;
  const r = rule as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.target === 'string' &&
    (VALID_TARGETS as readonly string[]).includes(r.target) &&
    typeof r.matchMode === 'string' &&
    (VALID_MODES as readonly string[]).includes(r.matchMode) &&
    typeof r.pattern === 'string' &&
    typeof r.action === 'string' &&
    (VALID_ACTIONS as readonly string[]).includes(r.action) &&
    typeof r.enabled === 'boolean' &&
    typeof r.caseSensitive === 'boolean' &&
    typeof r.createdAt === 'number'
  );
}
