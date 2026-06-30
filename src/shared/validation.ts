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
