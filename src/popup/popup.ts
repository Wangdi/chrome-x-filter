import type { FilterRule, FilterSettings, FilterTarget, MatchMode } from '../shared/types';
import { addRule, loadSettings, removeRule, saveSettings, updateRule } from '../shared/storage';
import { sendSettingsUpdated } from '../shared/messaging';

let settings: FilterSettings | null = null;

document.addEventListener('DOMContentLoaded', init);

async function init(): Promise<void> {
  settings = await loadSettings();
  renderMasterToggle();
  renderRuleList();
  bindEvents();
}

function renderMasterToggle(): void {
  const toggle = document.getElementById('masterToggle') as HTMLInputElement;
  toggle.checked = settings!.enabled;
}

function bindEvents(): void {
  const masterToggle = document.getElementById('masterToggle') as HTMLInputElement;
  masterToggle.addEventListener('change', async () => {
    settings!.enabled = masterToggle.checked;
    await saveSettings(settings!);
    sendSettingsUpdated(settings!);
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

  const pattern = patternInput.value.trim();
  if (!pattern) return;

  const rule: FilterRule = {
    id: crypto.randomUUID(),
    target: targetSelect.value as FilterTarget,
    matchMode: modeSelect.value as MatchMode,
    pattern,
    action: 'hide',
    enabled: true,
    caseSensitive: false,
    createdAt: Date.now(),
  };

  settings = await addRule(rule);
  patternInput.value = '';
  sendSettingsUpdated(settings);
  renderRuleList();
}

function renderRuleList(): void {
  const container = document.getElementById('ruleList')!;
  container.innerHTML = '';

  if (settings!.rules.length === 0) {
    container.innerHTML = '<div class="empty-state">No filter rules yet. Add one above.</div>';
    return;
  }

  for (const rule of settings!.rules) {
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
    settings = await updateRule(rule.id, { enabled: toggle.checked });
    sendSettingsUpdated(settings);
    renderRuleList();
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
    settings = await removeRule(rule.id);
    sendSettingsUpdated(settings);
    renderRuleList();
  });

  el.appendChild(toggle);
  el.appendChild(info);
  el.appendChild(delBtn);
  return el;
}
