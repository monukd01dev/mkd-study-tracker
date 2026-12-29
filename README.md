# KD's Tracker — OLED Study & Book Reader Tracker

A fast, local-first study task, playlist, and book reading tracker built with **React 19**, **Vite 8**, **TypeScript**, **Tailwind CSS v4**, **Framer Motion**, **Zustand**, **`@dnd-kit`**, and **`react-activity-calendar`**. Designed with a true **Dark Mode (OLED)** palette (`#000000` / `#121212`), a calm eye-friendly **`Calm Sky` (`#38BDF8`)** default accent (with optional presets including `Soft Indigo`, `Muted Teal`, `Sacred Gold`, `Neon Green`, and `Cyber Purple`), and a soft off-white light mode fallback (`#EAECEF` / `#F4F5F7`).

**Live Demo:** https://study-tracker-mkd.web.app

---

## Features

### Multi-Profile Architecture & Hard Mode Isolation
- **Two Strictly Isolated Modes** — derived from profile template via `getProfileMode` / `getActiveAppMode`:
  - **`study` mode** (e.g., `GATE Prep`, `Govt Exams`, `College`, custom study profiles) — **study profiles can be mixed** together in `activeProfileIds`.
  - **`reader` mode** (`Book Reader` profiles) — **strictly isolated** and can never be mixed with `study` profiles. Persisted/imported states are sanitized on load (`normalizeActiveProfileIds`).
- **Mode-Partitioned Categories, Search & Edit Flows** — Study categories and Reader genres stay strictly separate, search/filter scopes match the active mode, `editingTaskId` opens `AddTaskModal` (study only), and `editingBookId` opens `EditBookModal` (reader only).
- **Zero Cross-Profile Data Leaks** — target profiles are always resolved via `resolveTargetProfileId` with store-level ownership guards (`ownsTask`). Every create, playlist import, edit, save, move, copy, delete, and sync operation emits clear profile-aware toast notifications (`ToastBanner`).
- **Compact Profiles Manager** — single-line creation bar (name, Study/Reader toggle, circular color swatches, `+ Add`) and slim editable rows with safe reassignment on delete.
- **First-Run Seeding** — seeds rich sample data across built-in Study and Reader profiles (guarded by `hasSeededInitialData` so intentionally cleared data never re-seeds on refresh).

### Dedicated Book Reader Mode (`reader`)
- **2:3 Bookshelf Cards (`BookCard`)** — vertical cover layout with spine highlight, bottom-anchored gradient scrim for WCAG AA contrast, status pill (`QUEUED` / `READING` / `FINISHED`), title/author, format/chapter/genre chips, and `Page X / Y` progress bar.
- **Book Detail Modal (`BookDetailModal`)** — quick `+1 / +5 / +10 pages` buttons, direct page editor, status selector, format badge, chapter checklist, and reading notes/quotes.
- **Book Add / Edit / JSON Import** — dedicated `AddBookModal`, `EditBookModal`, and `ImportBooksJsonModal` (never routed through Study task modals).
- **Reading Insights** — dedicated `ReadingInsights` view tracking pages read today, books completed, active books, reading pace, and heatmap activity.

### Study Tasks, Poster Cards, Rows & Detail Modal (`study`)
- **Poster-Style Task Cards & Row Parity** — safe HTTPS custom background URLs, theme-aware light/dark gradient presets (`poster.css`), directional scrims, category badge, priority/schedule pills, optional **`instructor`** / course author chip, dates (`Start`, overdue-highlighted `Due`, `Done`), primary doc link chip, and uniform Card/Row views that both open **`TaskDetailModal`**.
- **Strict View vs. Edit Responsibility Split**:
  - **`TaskDetailModal` (View, Check & Reorder Only)** — clean checklist, resource links, revision flags, binary section checkboxes (`✓` only when all items in a section are complete — no indeterminate `-` fill), `Expand All` / `Collapse All`, **Edit Task** trigger, Escape/backdrop close, and focus restoration.
  - **`AddTaskModal` / `EditTaskModal` (Create, Edit & Structure Only)** — category swatches, priority, schedule, start/target dates, instructor, background image URL + preset picker + live preview, resource links, flat 1-level section management, JSON import, two-step deletes, **Clear All**, and sticky docked footer.
- **Completion-Last Ordering** — finished tasks automatically move to the bottom of active lists and category sections.
- **Recycle Bin & Safety** — soft delete, restore, delete forever, empty bin, and toggleable **2-step delete verification**.

### Flat 1-Level Sections & Unified Interleaved Timeline
- **Flat 1-Level Sections (`MAX_SECTION_DEPTH = 1`)** — sections hold subtasks directly (no nested sub-sections). Legacy Level 2 / Level 3+ nested `childrenSections` are automatically flattened into parent Level 1 subtasks on load (`store` schema `v9`), edit, and import without data loss.
- **Unified Interleaved Order (`timelineOrder`)** — freely interleave sections and ungrouped subtasks in any order (e.g., `ungrouped → Section → ungrouped → Section`) across both `TaskDetailModal` and `EditTaskModal`, backwards-compatible with legacy `sections` + `subtasks` snapshots.
- **Mutually Exclusive `EditorPane` State** — `AddTaskModal` / `EditTaskModal` guarantees only one inline pane (`Import JSON`, top `Add Section`, bottom `Add Section`, or one section's `+ Item`) is open at a time. Includes an explicit `×` close button on `Import JSON`, capture-phase `Escape` (closes active pane before closing the modal), origin-aware top/bottom `Add Section` with smooth scroll & title auto-focus, and safe two-step **`Clear All`**.

### Scoped Same-Container DnD & Portal `Move to` Menu
- **Isolated Same-Container Reordering (`@dnd-kit`)**:
  - **Root / Timeline scope** reorders top-level interleaved `section` and `ungrouped subtask` entries together.
  - **Inside-section scope** reorders subtasks strictly within that same section.
  - Cross-section drag mutation is disabled so drag collisions stay fast and predictable even on 300+ item tasks.
- **Portal-Based `Move to` Menu (`MoveToMenu`)** — rendered via `createPortal` to `document.body` with `fixed` positioning (`z-[90]`) anchored to the trigger's `getBoundingClientRect()`. Never clipped by section cards or `content-visibility: auto`; auto-flips above near the bottom viewport edge; closes on outside click, `Escape`, resize, or scroll; lets users move any subtask to **`Ungrouped`** or any existing section with toast confirmation (`Moved "<Title>" to <Target>`). Mutations inside `EditTaskModal` remain local until **`Save Changes`**.

### Large-Task Performance (300–400+ Subtasks)
- **Flat Virtualized Editor (`virtualRows.ts` + `useWindowedRows.ts`)** — projects interleaved sections, ungrouped subtasks, and active inline bars into a single `VirtualRow[]` list with prefix-sum offsets, mounting only visible rows + overscan buffer with top/bottom spacer padding inside `EditTaskModal`.
- **Observer-Backed Windowing & Auto-Collapse (`useVisibleWindow.ts`)** — `TaskDetailModal` auto-collapses sections when a task exceeds **40 total subtasks**, exposes **`Expand All` / `Collapse All`**, and applies `content-visibility: auto` (`.cv-auto`) with `React.memo` rows and narrow Zustand selectors so toggling one subtask never re-renders offscreen sections.
- **Motion Guards** — smooth `AnimatePresence` accordions/panes respect `useReducedMotion()`, suspend heavy animations while `isDragging`, and skip `height: 'auto'` animation on sections with > 25 subtasks.

### Importers (JSON & YouTube Playlists)
- **Sections & Subtasks JSON Importer** (available both inline in `EditTaskModal` and in `SubtaskJsonImportModal`):
  - 3-way mode toggle: **`Both`** | **`Sections`** | **`Subtasks`**.
  - Smart auto-detection parses subtasks arrays, sections arrays, single section objects, wrapped `{ sections, subtasks }` objects, and single subtask objects (auto-flattening any legacy `childrenSections`).
  - **Read-Only Format Preview**, **`Copy Format`**, and **`Copy AI Prompt`** buttons with `Copied ✓` / `Prompt Copied ✓` (1.8s highlight + toast via `copyToClipboard`), **Append** vs. **Replace**, live count & duration preview, and inline error reporting.
- **YouTube Playlist → Task & Subtasks Importer**:
  1. **Dedicated YouTube Relay Worker** (optional `youtubeRelayUrl`, never hardcoded) — `POST { playlistId, playlistUrl }` returning `{ title, items }`.
  2. **YouTube Data API v3** fallback (BYOK key stored strictly in `window.sessionStorage` — never persisted to Gist).
  3. **Paste Playlist JSON** fallback (works offline).
  4. **URL Starter Fallback** (creates a linked starter playlist task immediately).
- **Bulk Task JSON Import** & **Book JSON Import**.

### Collapsible Hero Insights, Mobile Shell & Bento Settings
- **Collapsible Hero Insights Pane** — smoothly collapses into a compact `Show Insights • XX% done` pill above the filter bar.
- **4 Insight Tabs** — **Daily** (SVG radial goal ring), **Weekly** (7-day pace & weekday/weekend split), **Monthly** (4-week pace, category mix & revision debt), and **Streak** (`Jan–Dec` month-separated `react-activity-calendar` heatmap with themed tooltips and keyboard focus).
- **Scroll-Aware Nav Date & Clock** — hero date falls back to a header chip on scroll, plus optional minute-aligned `12h` / `24h` navbar clock.
- **Mobile-First Responsive Shell (`MobileNavDrawer`)** — compact `< md` top bar with slide-over navigation drawer and collapsible mode-scoped `TaskFilterBar` (`Status`, `Priority`, `Category`, `Schedule` in Study; `Status`, `Format`, `Category` in Reader).
- **Categories Board & Upcoming Queue** — exclusive accordion with independent local Card/Row toggle and per-category insights; upcoming deadlines sorted by priority urgency.
- **Bento Settings Hub** — dedicated accessible modals for **Profiles**, **Header Mottos** (`Manual` / `Daily` / `Interval` + curated **Bhagavad Gita shlokas** in `Playpen Sans Deva`), **Appearance / Date & Time / Schedule & Accent** (with **`Reset to Calm Default`**), **Categories** (circular swatches, editable built-ins, safe reassign delete), **Cloud Sync (Private Gist)**, and **Demo & Backup / Danger Zone** (type `reset my data` to confirm).

### BYOK Private GitHub Gist Cloud Sync & Secret Hygiene
- **Zero Hardcoded Secrets** — API keys, PATs, relay URLs, and Gist IDs are never hardcoded in source or Vite env vars.
- **API Key Hygiene (`stripSecrets`)** — `youtubeApiKey` lives strictly in `sessionStorage` and is explicitly stripped from `SyncSnapshot` on both push/export and pull/import.
- **Token Vault Modes** — `Session Only` (default, `sessionStorage`) or opt-in `Remember on This Device` (`localStorage`) with seamless migration.
- **CORS Relay & 409 Conflict Resolution** — direct `GET` pull with dynamic `.json` filename fallback; optional `relayUrl` (`POST`) bypassing browser `PATCH` CORS preflight; `SyncConflictModal` handling HTTP `409` (`Keep Local`, `Use Remote`, `Smart Merge`).
- **Floating Sync FAB & Guards** — bottom-right Pull/Push menu with live status dot, outside-click & `Escape` dismissal, auto-pull on open with loading overlay, and `beforeunload` unsaved-changes guard.

### Engineering & Accessibility Standards
- **Every file under `src/` is strictly `< 180` lines** following Domain-Driven Design (see [AGENTS.md](AGENTS.md)).
- Full keyboard focus rings, `aria-label` on icon-only controls, `touch-none` on drag handles, `prefers-reduced-motion` / `useReducedMotion()`, instant action tooltips, and truncation-only title tooltips.

---

## Tech Stack

- **UI:** React 19, TypeScript, Tailwind CSS v4, Lucide React
- **Motion:** Framer Motion
- **Drag & Drop:** `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`
- **State:** Zustand (`persist` middleware, store key `kd-tracker-store`, schema version `9`)
- **Heatmap:** `react-activity-calendar`
- **Validation:** Zero-dependency runtime schemas (`src/domains/tracker/schema.ts`, `sectionSchema.ts`)
- **Build & Hosting:** Vite 8 + pnpm + Firebase Hosting (`study-tracker-mkd`)

## Getting Started

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev

# Typecheck
pnpm exec tsc --noEmit

# Build for production
pnpm exec vite build

# Preview production build
pnpm run preview
```

## Verification Checks

```powershell
# Verify every file under src/ is strictly < 180 lines
$over = Get-ChildItem -Path src -Recurse -File | ForEach-Object { $n = [System.IO.File]::ReadAllLines($_.FullName).Length; if ($n -ge 180) { "$n  $($_.FullName)" } }; if ($over) { $over; exit 1 }

# Typecheck & production build
pnpm exec tsc --noEmit
pnpm exec vite build
```

## Project Structure

```text
├── AGENTS.md                        # Authoritative repo rules & verified architecture map
└── src/
    ├── App.tsx                      # Root shell, mode isolation, routing, modals & sync guards
    ├── main.tsx                     # Entry point importing oled.css & poster.css
    ├── styles/
    │   ├── oled.css                 # OLED dark, Calm Sky default, light mode, .cv-auto, scrollbars
    │   └── poster.css               # Poster preset/image scrim & contrast tokens
    ├── hooks/
    │   ├── useTheme.ts              # Persisted dark/light mode hook
    │   ├── useHeroVisibility.ts     # IntersectionObserver for hero date fallback
    │   ├── useVisibleWindow.ts      # IntersectionObserver lazy mounting for large task lists
    │   ├── useWindowedRows.ts       # Scroll-container virtualization hook with overscan
    │   └── useUnsavedSyncGuard.ts   # beforeunload guard for unsynced local changes
    ├── components/
    │   ├── layout/                  # AppHeader, MobileNavDrawer, TaskFilterBar
    │   └── ui/                      # ActionTooltip
    └── domains/tracker/
        ├── types.ts, defaults.ts, profiles.ts, profileGuards.ts, clipboard.ts
        ├── schema.ts, sectionSchema.ts, sectionUtils.ts, sectionMove.ts
        ├── timelineUtils.ts         # Interleaved top-level TimelineRef ordering helpers
        ├── virtualRows.ts           # Flat VirtualRow[] projector with prefix-sum offsets
        ├── metrics.ts, readingInsights.ts, heroInsights.ts, rollingYearHeatmap.ts
        ├── taskOrdering.ts, dateFormat.ts, mottoSelector.ts, gitaShlokas.ts
        ├── backgroundPresets.ts, seedData.ts, seedReadingData.ts
        ├── youtubePlaylist.ts, youtubePlaylistRelay.ts
        ├── store.ts, storeReducers.ts, profileSlice.ts, sectionSlice.ts
        ├── sync/                    # types, tokenVault, snapshot, gistAdapter, relayPush, syncSlice
        └── components/
            ├── settings/            # Bento cards, SettingsModalShell, Profiles/Mottos/Appearance/
            │                        # AccentPickerBlock/Categories/Sync/DataReset modals
            ├── insights/            # HeroInsightsPane, ReadingInsights, Daily, Weekly/Monthly, Streak
            └── ...                  # TaskCard, TaskRow, TaskDetailModal, BookCard, BookDetailModal,
                                     # AddBookModal, EditBookModal, AddTaskModal, SubtaskEditorList,
                                     # VirtualizedEditorRows, SubtaskEditorPanels, SubtaskEditorOverlays,
                                     # SectionTreeView, SectionTreeViewNode, SortableSubtaskItem,
                                     # MoveToMenu, SubtaskJsonImportModal, PlaylistImportModal,
                                     # ToastBanner, FloatingSyncFab, SyncConflictModal, CategoryBoardView
```

## License

ISC
