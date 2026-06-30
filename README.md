# X Filter

A Chrome extension (Manifest V3) for filtering posts and replies on x.com. Hide tweets based on content (regex or string match), username, or user location. Includes quick block/mute actions directly from the feed.

## Features

- **Content filtering** — hide tweets matching a regex or substring pattern
- **Username filtering** — hide all posts from specific users
- **Location filtering** — hide tweets from users in specific locations (cached from profile pages)
- **Quick block/mute** — hover any tweet and click Block/Mute; uses X's authenticated API
- **Collapse mode** — optionally show a placeholder instead of fully hiding tweets
- **Context menu** — right-click any profile link to block or mute

## Getting Started

```powershell
pnpm install
pnpm dev
```

Load the extension in Chrome:
1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** and select the `dist/` directory

## Build

```powershell
pnpm build     # production build to dist/
pnpm test      # run all tests
pnpm lint      # eslint
pnpm typecheck # tsc --noEmit
```

## How It Works

The content script observes the x.com feed via `MutationObserver` and applies active filter rules stored in `chrome.storage.sync`. When a rule matches, the tweet element is hidden or collapsed. User locations are cached from profile page visits (`chrome.storage.local`) since tweet elements don't always include location data.

Block/mute actions are handled by the background service worker, which calls X's internal API with the user's session cookies and CSRF token.

## Project Structure

```
src/
  background/    Service worker — block/mute API, context menu, message routing
  content/       Content script — DOM observation, filtering, quick actions
  popup/         Popup UI — quick rule management
  options/       Options page — full rule management, import/export
  shared/        Types, constants, storage, messaging
tests/           Vitest unit tests
public/          manifest.json
assets/          Extension icons
```

## License

MIT
