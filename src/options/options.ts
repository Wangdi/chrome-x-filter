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
import { validateRegex, isValidRule } from '../shared/validation';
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
  renderRuleTable();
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

  document.getElementById('addRuleBtn')!.addEventListener('click', handleAddRule);
  document.getElementById('rulePattern')!.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleAddRule();
  });

  document.getElementById('exportBtn')!.addEventListener('click', handleExport);
  document.getElementById('importInput')!.addEventListener('change', handleImport);
}

async function handleAddRule(): Promise<void> {
  const target = (document.getElementById('ruleTarget') as HTMLSelectElement).value as FilterTarget;
  const matchMode = (document.getElementById('ruleMode') as HTMLSelectElement).value as MatchMode;
  const action = (document.getElementById('ruleAction') as HTMLSelectElement).value as FilterAction;
  const pattern = (document.getElementById('rulePattern') as HTMLInputElement).value.trim();
  const caseSensitive = (document.getElementById('ruleCaseSensitive') as HTMLInputElement).checked;
  const errorEl = document.getElementById('regexError')!;

  if (!pattern) return;

  if (matchMode === 'regex') {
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
    target,
    matchMode,
    pattern,
    action,
    enabled: true,
    caseSensitive,
    createdAt: Date.now(),
  };

  try {
    settings = await addRule(rule);
    (document.getElementById('rulePattern') as HTMLInputElement).value = '';
    void broadcastSettingsUpdated(settings);
    renderRuleTable();
  } catch {
    errorEl.textContent = getMessage('storageError');
    errorEl.style.display = 'block';
  }
}

function renderRuleTable(): void {
  const tbody = document.getElementById('ruleTableBody')!;
  const emptyState = document.getElementById('emptyState')!;
  tbody.innerHTML = '';

  if (settings.rules.length === 0) {
    emptyState.textContent = getMessage('emptyRulesOptions');
    emptyState.style.display = 'block';
    return;
  }
  emptyState.style.display = 'none';

  for (const rule of settings.rules) {
    tbody.appendChild(createRuleRow(rule));
  }
}

function createRuleRow(rule: FilterRule): HTMLTableRowElement {
  const row = document.createElement('tr');

  const toggleCell = document.createElement('td');
  const toggle = document.createElement('input');
  toggle.type = 'checkbox';
  toggle.checked = rule.enabled;
  toggle.addEventListener('change', async () => {
    const previous = rule.enabled;
    rule.enabled = toggle.checked;
    try {
      settings = await updateRule(rule.id, { enabled: toggle.checked });
      void broadcastSettingsUpdated(settings);
    } catch {
      rule.enabled = previous;
      toggle.checked = previous;
    }
  });
  toggleCell.appendChild(toggle);
  row.appendChild(toggleCell);

  appendCell(row, rule.target);
  appendCell(row, rule.matchMode);

  const patternCell = document.createElement('td');
  patternCell.className = 'pattern-cell';
  patternCell.textContent = rule.pattern;
  patternCell.title = rule.pattern;
  row.appendChild(patternCell);

  appendCell(row, rule.action);
  appendCell(row, rule.caseSensitive ? getMessage('yes') : getMessage('no'));

  const actionCell = document.createElement('td');
  const delBtn = document.createElement('button');
  delBtn.className = 'delete-btn';
  delBtn.textContent = '\u00d7';
  delBtn.title = 'Delete rule';
  delBtn.addEventListener('click', async () => {
    try {
      settings = await removeRule(rule.id);
      void broadcastSettingsUpdated(settings);
      renderRuleTable();
    } catch {
      // Rule remains in the table; no action needed.
    }
  });
  actionCell.appendChild(delBtn);
  row.appendChild(actionCell);

  return row;
}

function appendCell(row: HTMLTableRowElement, text: string): void {
  const cell = document.createElement('td');
  cell.textContent = text;
  row.appendChild(cell);
}

function handleExport(): void {
  const data = JSON.stringify(settings, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'xfilter-rules.json';
  a.click();
  URL.revokeObjectURL(url);
}

async function handleImport(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  if (!confirm(getMessage('confirmImport'))) {
    input.value = '';
    return;
  }

  const previousRules = settings.rules;
  try {
    const text = await file.text();
    const imported = JSON.parse(text) as unknown;
    if (
      typeof imported !== 'object' ||
      imported === null ||
      !Array.isArray((imported as FilterSettings).rules)
    ) {
      throw new Error('Invalid file format');
    }
    const rawRules = (imported as FilterSettings).rules;
    const validRules = rawRules.filter(isValidRule);
    if (validRules.length === 0 && rawRules.length > 0) {
      throw new Error('No valid rules found');
    }
    settings = { ...settings, rules: validRules };
    await saveSettings(settings);
    void broadcastSettingsUpdated(settings);
    renderRuleTable();
  } catch {
    settings = { ...settings, rules: previousRules };
    alert(getMessage('failedImport'));
  } finally {
    input.value = '';
  }
}
