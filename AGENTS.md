# Repository Guidelines

Contributor guide for **chrome_x_filter**, a Manifest V3 Chrome extension that filters posts and replies on x.com by content (regex / string match), username, and user location, with quick block/mute actions.

## Project Structure & Module Organization

```
src/
  background/      Service worker (MV3) — block/mute API, context menu, message routing
  content/         Content script injected on x.com — DOM observation, filtering, quick actions
  popup/           Popup UI — quick rule management, master toggle, show-hidden toggle
  options/         Options page — full rule management, import/export, show-hidden toggle
  shared/          Types, constants, storage, messaging, i18n, validation
tests/             Vitest unit tests (mirrors src/ layout)
public/            manifest.json, _locales/ (i18n message files)
assets/            Extension icons
```

## Build, Test, and Development Commands

```powershell
pnpm install          # install dependencies
pnpm dev              # Vite + CRXJS dev build with HMR, loads unpacked extension
pnpm build            # production build to dist/
pnpm test             # run Vitest unit/integration tests
pnpm test:watch       # watch mode
pnpm lint             # ESLint
pnpm format           # Prettier write
pnpm typecheck        # tsc --noEmit
```

Load the extension in Chrome via `chrome://extensions` → Developer mode → Load unpacked → select `dist/`.

## Coding Style & Naming Conventions

- **Language:** TypeScript (strict mode). Target ES2022.
- **Indentation:** 2 spaces, no tabs. Single quotes for strings, semicolons required.
- **Naming:** `camelCase` for variables/functions, `PascalCase` for types/classes, `UPPER_SNAKE_CASE` for constants. Use verb-first event handlers (`onFilterMatch`, `onUserBlock`). Group related names by tiered prefix (`filterByContent`, `filterByLocation`) rather than suffix.
- **Tools:** Prettier (format), ESLint (lint), enforced on pre-commit.
- **No magic numbers/strings** — extract to named constants in `src/shared/constants.ts`.
- Prefer self-documenting code; comment only non-obvious logic or gotchas.

## Testing Guidelines

- **Framework:** Vitest with jsdom for DOM-dependent logic.
- **Coverage:** Every filtering rule, storage helper, message handler, and validation function must have tests. Aim for meaningful coverage of branching logic, not line-chasing.
- **Naming:** `*.test.ts` under `tests/`. Test descriptions read as behavior statements: `it('hides posts matching regex rule', ...)`.
- **Run:** `pnpm test`. Tests must be designed to reveal flaws, verbose enough for debugging — no cheater tests that always pass.

## Commit & Pull Request Guidelines

- **Commit messages:** Conventional Commits — `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`. Keep commits atomic (one logical change). Example: `feat(filter): add regex-based post hiding`.
- **PRs:** Include a description of what changed and why, link related issues, and note any manual verification steps on x.com. Screenshots for UI changes. All tests and lint must pass before review.

## Architecture Notes

Content scripts observe the x.com feed via `MutationObserver` and apply hide/show based on active filter rules stored in `chrome.storage.sync`. Settings updates are broadcast from popup/options to content scripts via `chrome.tabs.sendMessage`. The background service worker handles block/mute commands via X's internal API. User locations are cached as individual keys in `chrome.storage.local`. All UI text is localized via `chrome.i18n` with locale files in `public/_locales/`.
