# Work Session Timer (Chrome Extension)

Lightweight Chrome extension popup built with React that tracks work sessions with a **timestamp-based** timer and **persistent state** via the Chrome Storage API.

## Project structure

- `public/manifest.json`: Manifest v3 extension config
- `popup.html`: Vite entry HTML for the extension popup
- `src/popup/popup-app.jsx`: Popup UI + timer logic (React hooks)
- `src/popup/storage.js`: `chrome.storage.local` persistence
- `src/popup/time.js`: time formatting helpers
- `src/popup/popup.css`: minimal styling

## Setup

Install dependencies:

```bash
npm install
```

Build the extension:

```bash
npm run build
```

Vite outputs the unpacked extension to `dist/`.

## Load into Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select the project’s `dist/` folder
5. Click the extension icon to open the popup

## Key logic decisions

- **Accurate time math**: elapsed time is computed from system timestamps:
  - `accumulatedMs` = elapsed time from prior runs (saved on pause)
  - `startedAtMs` = the timestamp when the current run began
  - if running: `elapsed = accumulatedMs + (Date.now() - startedAtMs)`
- **Persistence that survives popup close**: the popup writes `{accumulatedMs, startedAtMs, isRunning}` to `chrome.storage.local`, then restores it when reopened.
- **No duplicate timers**: the UI uses a single `setInterval` only while running (cleaned up on pause/unmount).

## Performance notes

- The timer uses **timestamp diffs**, not incrementing counters, so it stays correct even if the popup is closed or the browser is busy.
- React re-renders are limited to state changes and a 1-second tick only when running.

