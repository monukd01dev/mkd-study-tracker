# KD's Tracker — OLED Study & Playlist Tracker

A fast, local-first study task and playlist tracker built with **React 19**, **Vite 8**, **TypeScript**, **Tailwind CSS v4**, **Framer Motion**, **Zustand**, **`@dnd-kit`**, and **`react-activity-calendar`**. Designed with a true **Dark Mode (OLED)** palette (`#000000` / `#121212`) plus a soft off-white light mode fallback (`#EAECEF` / `#F4F5F7`).

**Live Demo:** https://study-tracker-mkd.web.app

## Features

### Tasks, Cards, Rows & Detail Modal
- **Poster-Style Task Cards** with safe HTTPS custom background URLs, curated CSP-safe OLED gradient presets, directional dark scrims for WCAG AA contrast, category badges, priority/schedule pills, progress bars, dates (`Start`, overdue-highlighted `Due`, `Done`), primary doc link chip, and generous vertical breathing room.
- **Card & Row View Parity** — both views keep the list clean (modal-only subtasks) and open the interactive **`TaskDetailModal`** when clicked.
- **Interactive Task Detail Modal** — full checklist, completion toggles, video/resource links, revision flags, quick **Add Subtasks (JSON)** trigger, **Edit Task** action, Escape/backdrop close, and focus restoration.
- **Drag-and-Drop Reordering** (powered by `@dnd-kit/core` & `@dnd-kit/sortable` with pointer + keyboard sensors and `touch-none` handles):
  - Reorder **tasks** in both Card view and Row view.
  - Reorder **subtasks** inside the Add/Edit Task modal (`SubtaskEditorList`) **and** live inside `TaskDetailModal`.
- **Add / Edit Task UX** — category swatches, priority, schedule, start/target dates, background image URL + preset picker + live preview, resource links, dual top/bottom `+ Add Row` buttons (ideal for 100+ subtasks), inline JSON subtask import (append or replace), progressive row rendering, and sticky docked footer.
- **Completion-Last Ordering** — finished tasks automatically move to the bottom of active lists and category sections.
- **Recycle Bin & Safety** — soft delete, restore, delete forever, empty bin, and toggleable **2-step delete verification**.

### Importers (JSON & YouTube Playlists)
- **YouTube Playlist → Task & Subtasks Importer**:
  1. **Dedicated YouTube Relay Worker** (optional `youtubeRelayUrl`, never hardcoded) — `POST { playlistId, playlistUrl }` returning `{ title, items }`.
  2. **YouTube Data API v3** fallback (BYOK key stored in `sessionStorage` only).
  3. **Paste Playlist JSON** fallback (works offline).
  4. **URL Starter Fallback** (creates a linked starter playlist task immediately).
- **Bulk JSON Import** (single task, array, or `{ tasks: [...] }`) and **per-task JSON Subtask Append** (supports `durationMinutes`, `estimatedMinutes`, `minutes`, or legacy `hours`).

### Collapsible Hero Insights & 12-Month Heatmap
- **Collapsible Hero Insights Pane** — collapse smoothly with Framer Motion into a compact docked pill (`Show Insights • XX% done`) right above the filter bar.
- **4 Insight Tabs**:
  - **Daily** — SVG radial goal ring, completed minutes, remaining queue, and revision touches.
  - **Weekly** — 7-day pace chart and weekday vs. weekend split.
  - **Monthly** — 4-week pace, category mix, and revision debt ratio.
  - **Streak** — `Jan–Dec` month-separated heatmap via `react-activity-calendar` with styled tooltips, keyboard focus, current streak, best streak, active days, and best day KPIs.
- **Scroll-Aware Nav Date & Clock** — prominent hero date display falls back to a header chip on scroll, plus an optional minute-aligned `12h` / `24h` navbar clock.

### Smart Scheduling, Categories Board & Filters
- **Weekday / Weekend Intelligence** — `Auto`, `Weekday`, `Weekend`, and `All` schedule modes with a collapsible off-day drawer.
- **Categories Board** — exclusive accordion (one expanded at a time), independent local Card/Row toggle, and per-category progress/revision insights.
- **Sticky Search & Multi-Filter Bar** — search titles, subtasks, categories, and links; filter by status, priority, and category; clear button with proper icon clearance.
- **Upcoming Queue** — sorted by priority urgency and nearest deadline.

### Bento Settings Hub & Dedicated Modals
- Motion-driven **Bento Settings Hub** with live status pills that open focused accessible modals:
  - **Header Mottos** — `Manual`, `Daily`, or `Interval` slideshow rotation with curated **Bhagavad Gita shlokas** rendered in `Playpen Sans Deva`.
  - **Date & Time / Schedule & Accent** — date presets (`Wed 23 Dec 2026`, `23 Dec 2026`, `Wed, Dec 23`, `2026-12-23`), navbar clock, schedule mode, 2-step delete safety, dynamic primary neon accent presets/hex, duration format (`Base-60` / `Decimal`), and landing view.
  - **Categories** — **circular color swatches**, inline name editing, and safe delete/reassignment for **any category** (including built-ins like `Playlist`, `Course`, `DSA`, `Reading`, `General`).
  - **Cloud Sync (Private Gist)** — credentials, optional Gist relay & YouTube playlist relay URLs, token vault toggle, auto-pull toggle, and backup export/import.
  - **Demo & Backup Data / Danger Zone** — Merge/Replace 11 relative-date demo tasks, export JSON backup, clear all tasks, and type-to-confirm **Reset All Data** (requires typing `reset my data`).

### BYOK Private GitHub Gist Cloud Sync
- **Zero Hardcoded Secrets** — bring your own private Gist ID and fine-grained PAT (`gist` scope).
- **Token Vault Modes** — `Session Only` (default, `sessionStorage`) or opt-in `Remember on This Device` (`localStorage`) with seamless migration.
- **Dynamic Filename & CORS Relay Support** — auto-detects `.json` files on Pull/Push; supports an optional `relayUrl` (`POST`) to avoid browser `PATCH` CORS preflight blocks.
- **Conflict Resolution** — handles HTTP `409` conflicts via `SyncConflictModal` (`Keep Local`, `Use Remote`, or `Smart Merge`, plus one-click local backup export).
- **Floating Sync FAB** — fixed bottom-right Pull/Push menu with live status dot, outside-click & `Escape` dismissal, and `beforeunload` unsaved-changes guard.
- **Auto-Pull on Open** — optional initial sync with a lightweight loading overlay.

### Accessibility & Engineering Standards
- Every file under `src/` is strictly **under 180 lines** following Domain-Driven Design.
- Respects `prefers-reduced-motion`, includes visible focus rings, `aria-label` on icon-only controls, instant action tooltips, and truncation-only tooltips on overflowing titles.

## Tech Stack

- **UI:** React 19, TypeScript, Tailwind CSS v4, Lucide React
- **Motion:** Framer Motion
- **Drag & Drop:** `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`
- **State:** Zustand (with `persist` middleware)
- **Heatmap:** `react-activity-calendar`
- **Build & Hosting:** Vite 8 + pnpm + Firebase Hosting

## Getting Started

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev

# Typecheck
pnpm run typecheck

# Build for production
pnpm run build

# Preview production build
pnpm run preview
```

## Project Structure

```text
src/
├── App.tsx                        # App shell, routing, modals, DnD & sync guards
├── main.tsx                       # Entry point & OLED stylesheet import
├── styles/
│   └── oled.css                   # OLED dark & off-white light tokens, scrollbars, animations
├── hooks/
│   ├── useTheme.ts                # Persisted dark/light mode hook
│   ├── useHeroVisibility.ts       # IntersectionObserver for hero date fallback
│   └── useUnsavedSyncGuard.ts     # beforeunload guard for unsynced local changes
├── components/
│   ├── layout/                    # AppHeader, TaskFilterBar
│   └── ui/                        # ActionTooltip
└── domains/tracker/
    ├── types.ts, defaults.ts, schema.ts, metrics.ts
    ├── backgroundPresets.ts       # Safe HTTPS validator & gradient poster presets
    ├── youtubePlaylist.ts         # YouTube URL parser, API v3, JSON & starter builders
    ├── youtubePlaylistRelay.ts    # Optional YouTube playlist relay worker client
    ├── heroInsights.ts & rollingYearHeatmap.ts
    ├── taskOrdering.ts, dateFormat.ts, mottoSelector.ts, gitaShlokas.ts, seedData.ts
    ├── store.ts & storeReducers.ts
    ├── sync/                      # types, tokenVault, snapshot, gistAdapter, relayPush, syncSlice
    └── components/
        ├── settings/              # Bento hub cards, SettingsModalShell & dedicated modals
        ├── insights/              # HeroInsightsPane, Daily, Weekly/Monthly & StreakHeatmap
        └── ...                    # TaskCard, TaskRow, TaskDetailModal, SortableTaskGrid,
                                   # SubtaskEditorList, SubtaskList, PlaylistImportModal,
                                   # FloatingSyncFab, SyncConflictModal, CategoryBoardView, TrashBinView
```

## License

ISC
