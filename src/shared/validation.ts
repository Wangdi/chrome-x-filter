import type { FilterRule } from './types';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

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
    typeof r.matchMode === 'string' &&
    typeof r.pattern === 'string' &&
    typeof r.action === 'string' &&
    typeof r.enabled === 'boolean' &&
    typeof r.caseSensitive === 'boolean' &&
    typeof r.createdAt === 'number'
  );
}
