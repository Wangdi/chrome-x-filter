import type {
  FilterRule,
  FilterSettings,
  FilterTarget,
  MatchMode,
  FilterAction,
} from '../shared/types';
import { addRule, loadSettings, removeRule, saveSettings, updateRule } from '../shared/storage';
import { broadcastSettingsUpdated } from '../shared/messaging';
import { applyI18n, getMessage } from '../shared/i18n';
import { validateRegex } from '../shared/validation';
import { createDefaultSettings } from '../shared/constants';

let settings: FilterSettings = createDefaultSettings();

document.addEventListener('DOMContentLoaded', init);

async function init(): Promise<void> {
  applyI18n();
  try {
    settings = await loadSettings();
  } catch {
    // Use defaults if storage is unavailable.
  }
  renderMasterToggle();
  renderShowHiddenToggle();
  renderRuleList();
  bindEvents();
}

function renderMasterToggle(): void {
  const toggle = document.getElementById('masterToggle') as HTMLInputElement;
  toggle.checked = settings.enabled;
}

function renderShowHiddenToggle(): void {
  const toggle = document.getElementById('showHiddenToggle') as HTMLInputElement;
  toggle.checked = settings.showHiddenTweets;
}

function bindEvents(): void {
  const masterToggle = document.getElementById('masterToggle') as HTMLInputElement;
  masterToggle.addEventListener('change', async () => {
    const previous = settings.enabled;
    settings.enabled = masterToggle.checked;
    try {
      await saveSettings(settings);
      void broadcastSettingsUpdated(settings);
    } catch {
      settings.enabled = previous;
      masterToggle.checked = previous;
    }
  });

  const showHiddenToggle = document.getElementById('showHiddenToggle') as HTMLInputElement;
  showHiddenToggle.addEventListener('change', async () => {
    const previous = settings.showHiddenTweets;
    settings.showHiddenTweets = showHiddenToggle.checked;
    try {
      await saveSettings(settings);
      void broadcastSettingsUpdated(settings);
    } catch {
      settings.showHiddenTweets = previous;
      showHiddenToggle.checked = previous;
    }
  });

  document.getElementById('addRuleBtn')!.addEventListener('click', handleQuickAdd);
  document.getElementById('quickPattern')!.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleQuickAdd();
  });

  document.getElementById('openOptions')!.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });
}

async function handleQuickAdd(): Promise<void> {
  const patternInput = document.getElementById('quickPattern') as HTMLInputElement;
  const targetSelect = document.getElementById('quickTarget') as HTMLSelectElement;
  const modeSelect = document.getElementById('quickMode') as HTMLSelectElement;
  const actionSelect = document.getElementById('quickAction') as HTMLSelectElement;
  const caseSensitiveInput = document.getElementById('quickCaseSensitive') as HTMLInputElement;
  const errorEl = document.getElementById('regexError')!;

  const pattern = patternInput.value.trim();
  if (!pattern) return;

  const mode = modeSelect.value as MatchMode;
  if (mode === 'regex') {
    const validation = validateRegex(pattern);
    if (!validation.valid) {
      errorEl.textContent = getMessage('invalidRegex', validation.error ?? '');
      errorEl.style.display = 'block';
      return;
    }
  }
  errorEl.style.display = 'none';

  const rule: FilterRule = {
    id: crypto.randomUUID(),
    target: targetSelect.value as FilterTarget,
    matchMode: mode,
    pattern,
    action: actionSelect.value as FilterAction,
    enabled: true,
    caseSensitive: caseSensitiveInput.checked,
    createdAt: Date.now(),
  };

  try {
    settings = await addRule(rule);
    patternInput.value = '';
    void broadcastSettingsUpdated(settings);
    renderRuleList();
  } catch {
    errorEl.textContent = getMessage('storageError');
    errorEl.style.display = 'block';
  }
}

function renderRuleList(): void {
  const container = document.getElementById('ruleList')!;
  container.innerHTML = '';

  if (settings.rules.length === 0) {
    container.innerHTML = `<div class="empty-state">${getMessage('emptyRules')}</div>`;
    return;
  }

  for (const rule of settings.rules) {
    container.appendChild(createRuleElement(rule));
  }
}

function createRuleElement(rule: FilterRule): HTMLElement {
  const el = document.createElement('div');
  el.className = 'rule-item' + (rule.enabled ? '' : ' disabled');

  const toggle = document.createElement('input');
  toggle.type = 'checkbox';
  toggle.className = 'rule-toggle';
  toggle.checked = rule.enabled;
  toggle.addEventListener('change', async () => {
    const previous = rule.enabled;
    rule.enabled = toggle.checked;
    try {
      settings = await updateRule(rule.id, { enabled: toggle.checked });
      void broadcastSettingsUpdated(settings);
      renderRuleList();
    } catch {
      rule.enabled = previous;
      toggle.checked = previous;
    }
  });

  const info = document.createElement('div');
  info.className = 'rule-info';

  const pattern = document.createElement('div');
  pattern.className = 'rule-pattern';
  pattern.textContent = rule.pattern;

  const meta = document.createElement('div');
  meta.className = 'rule-meta';
  meta.textContent = `${rule.target} / ${rule.matchMode} / ${rule.action}`;

  info.appendChild(pattern);
  info.appendChild(meta);

  const delBtn = document.createElement('button');
  delBtn.className = 'rule-delete';
  delBtn.textContent = '\u00d7';
  delBtn.title = 'Delete rule';
  delBtn.addEventListener('click', async () => {
    try {
      settings = await removeRule(rule.id);
      void broadcastSettingsUpdated(settings);
      renderRuleList();
    } catch {
      // Rule remains in the list; no action needed.
    }
  });

  el.appendChild(toggle);
  el.appendChild(info);
  el.appendChild(delBtn);
  return el;
}
