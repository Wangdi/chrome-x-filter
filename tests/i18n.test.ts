import { describe, it, expect, beforeEach, vi } from 'vitest';
import { applyI18n, getMessage } from '../src/shared/i18n';

function mockChromeI18n(messages: Record<string, string>): void {
  globalThis.chrome = {
    i18n: {
      getMessage: vi.fn((key: string, ...substitutions: string[]) => {
        let msg = messages[key] ?? key;
        if (substitutions.length > 0) {
          for (let i = 0; i < substitutions.length; i++) {
            msg = msg.replace(`$${i + 1}`, substitutions[i]);
          }
        }
        return msg;
      }),
    },
  } as unknown as typeof chrome;
}

beforeEach(() => {
  mockChromeI18n({
    greeting: 'Hello',
    goodbye: 'Goodbye',
    withSub: 'User is $1',
    placeholder: 'Type here...',
  });
});

describe('applyI18n', () => {
  it('replaces text content for elements with data-i18n', () => {
    document.body.innerHTML = '<h1 data-i18n="greeting">Default</h1>';
    applyI18n();
    expect(document.querySelector('h1')!.textContent).toBe('Hello');
  });

  it('replaces placeholder for elements with data-i18n-placeholder', () => {
    document.body.innerHTML = '<input type="text" data-i18n-placeholder="placeholder" />';
    applyI18n();
    expect(document.querySelector('input')!.getAttribute('placeholder')).toBe('Type here...');
  });

  it('handles multiple elements in one call', () => {
    document.body.innerHTML = `
      <h1 data-i18n="greeting">A</h1>
      <p data-i18n="goodbye">B</p>
    `;
    applyI18n();
    expect(document.querySelector('h1')!.textContent).toBe('Hello');
    expect(document.querySelector('p')!.textContent).toBe('Goodbye');
  });

  it('does not modify elements without data-i18n attributes', () => {
    document.body.innerHTML = '<div>No i18n</div>';
    applyI18n();
    expect(document.querySelector('div')!.textContent).toBe('No i18n');
  });

  it('applies to a subtree when root is specified', () => {
    document.body.innerHTML = `
      <div id="root">
        <span data-i18n="greeting">X</span>
      </div>
      <span data-i18n="greeting">Y</span>
    `;
    const root = document.getElementById('root')!;
    applyI18n(root);
    expect(root.querySelector('span')!.textContent).toBe('Hello');
    expect(document.querySelectorAll('span')[1].textContent).toBe('Y');
  });
});

describe('getMessage', () => {
  it('returns the localized message for a known key', () => {
    expect(getMessage('greeting')).toBe('Hello');
  });

  it('returns the key itself for an unknown key', () => {
    expect(getMessage('nonexistent')).toBe('nonexistent');
  });

  it('substitutes placeholders in the message', () => {
    expect(getMessage('withSub', 'Alice')).toBe('User is Alice');
  });
});
