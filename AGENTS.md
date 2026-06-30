# Repository Guidelines

Contributor guide for **chrome_x_filter**, a Manifest V3 Chrome extension that filters posts and replies on x.com by content (regex / string match) and user location, and provides quick block/mute actions.

## Project Structure & Module Organization

```
src/
  background/      Service worker (MV3) — context menus, message routing
  content/         Content script injected on x.com — DOM observation, filtering
  popup/           Popup UI — rule management, quick actions
  options/         Options page — persistent filter configuration
  shared/          Shared types, constants, storage helpers
  assets/          Icons and static assets
tests/             Unit and integration tests (mirrors src/ layout)
public/            manifest.json and unprocessed static files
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
- **Coverage:** Every filtering rule, storage helper, and message handler must have tests. Aim for meaningful coverage of branching logic, not line-chasing.
- **Naming:** `*.test.ts` co-located with source or under `tests/`. Test descriptions read as behavior statements: `it('hides posts matching regex rule', ...)`.
- **Run:** `pnpm test`. Tests must be designed to reveal flaws, verbose enough for debugging — no cheater tests that always pass.

## Commit & Pull Request Guidelines

- **Commit messages:** Conventional Commits — `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`. Keep commits atomic (one logical change). Example: `feat(filter): add regex-based post hiding`.
- **PRs:** Include a description of what changed and why, link related issues, and note any manual verification steps on x.com. Screenshots for UI changes. All tests and lint must pass before review.

## Architecture Notes

Content scripts observe the x.com feed via `MutationObserver` and apply hide/show based on active filter rules stored in `chrome.storage.sync`. The background service worker handles block/mute commands via X's internal API messaging. Filter rules and user preferences are defined in `src/shared/types.ts` and persisted through `src/shared/storage.ts`.
