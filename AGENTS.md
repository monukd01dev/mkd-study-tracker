# AGENTS.md — KD's Tracker (OLED Study & Book Reader Tracker)

Authoritative guide for coding agents working in this repository. All paths, packages, commands, and invariants below are verified against the repository source.

## 1. Tech Stack & Hosting
- **Runtime / UI:** React 19 (`react@^19.3.1`), TypeScript (`typescript@^7.1.2`), Tailwind CSS v4 (`tailwindcss@^4.3.5`, `@tailwindcss/vite`), Lucide React (`lucide-react@^1.94.0`).
- **Motion & DnD:** Framer Motion (`framer-motion@^15.0.3`), `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`.
- **State & Heatmap:** Zustand (`zustand@^5.1.0` with `persist` middleware, store key `kd-tracker-store`, schema version `11`), `react-activity-calendar@^3.2.7`.
- **Build & Package Manager:** Vite 8 (`vite@^8.4.5`) with `pnpm` (`packageManager: pnpm@12.30.1`).
- **Validation:** Zero-dependency runtime validation in `src/domains/tracker/core/schema.ts`, `sections/sectionSchema.ts`, `checklists/schema.ts`, and `io/jsonPackSchema.ts` / `io/shareItemSchema.ts` (`zod` is **not** installed).
- **Hosting:** Firebase Hosting project `study-tracker-mkd` (`https://study-tracker-mkd.web.app`).
- **Optional External Relays (user-configured URLs, never hardcoded in source or Vite env vars):**
  - **GitHub Gist Relay (`syncConfig.relayUrl`):** Server-side `POST` relay (`src/domains/tracker/sync/relayPush.ts`).
  - **YouTube Playlist Relay (`syncConfig.youtubeRelayUrl`):** Server-side `POST` relay (`src/domains/tracker/youtube/youtubePlaylistRelay.ts`).

## 2. Repository Map (Verified SOLID Subfolder Tree)
```text
src/
├── App.tsx                         # Root shell, mode isolation, routing, modals, ToastBanner, sync guards
├── main.tsx                        # Entry point importing oled.css & poster.css
├── styles/                         # oled.css (dark/light tokens, Calm Sky #38BDF8, .cv-auto), poster.css
├── hooks/                          # useTheme, useHeroVisibility, useVisibleWindow, useWindowedRows, useUnsavedSyncGuard
├── components/
│   ├── layout/                     # AppHeader (z-30), TaskFilterBar (z-20), MobileNavDrawer
│   └── ui/                         # ActionTooltip (z-[70])
└── domains/tracker/
    ├── core/                       # Pure domain foundation (types, schema, defaults, profiles, clipboard, dateFormat,
    │                               # backgroundPresets, gitaShlokas, mottoSelector)
    ├── state/                      # Zustand store (v11), storeReducers, profileSlice, taskOrdering, profileGuards
    ├── sections/                   # Flat 1-level section math & DnD (sectionMath, sectionMove, sectionSchema,
    │                               # sectionSlice, sectionUtils, timelineUtils, virtualRows)
    ├── seed/                       # Demo data builders (seedData, seedReadingData, seedChecklists)
    ├── insights/                   # Metrics & analytics (heroInsights, metrics, readingInsights, rollingYearHeatmap)
    ├── youtube/                    # Playlist import clients (youtubePlaylist, youtubePlaylistRelay)
    ├── checklists/                 # Isolated Study-mode checklists (types, schema, templates, virtualRows, slice,
    │   └── components/             # exportChecklistPdf, ChecklistWorkspace, Card, Detail/Edit/ExportPDF modals, Switch)
    ├── io/                         # Sharing & JSON pack hub (JsonPromptImportModal, jsonPackSchema/Actions,
    │                               # shareItemSchema, shareUiStore, ShareItemModal, QuickImportItemModal,
    │                               # PackExportPanel, PackImportDropzone, ProfileResetCard)
    ├── sync/                       # BYOK Private Gist sync (types, tokenVault, snapshot, gistAdapter, relayPush, syncSlice)
    ├── ui/                         # Shared domain UI primitives (MoveToPortalMenu)
    └── components/                 # Task/Book cards, rows, detail/edit modals, SubtaskEditorList, VirtualizedEditorRows,
        ├── insights/               # HeroInsightsPane, ReadingInsights, Daily/WeeklyMonthly/StreakHeatmap views
        └── settings/               # Bento Settings modals (Profiles, Mottos, Appearance, AccentPickerBlock, Categories, Sync, DataReset)
```

## 3. One-Way Import Rules & Dependency Boundaries
- `core/` MUST remain pure and leaf-level (`core/profiles.ts -> core/defaults.ts, core/types.ts` only; never import `state/`, `components/`, `io/`, or `sync/`).
- Guard direction is strictly one-way: **`UI / slices -> state/profileGuards.ts -> core/profiles.ts, core/types.ts`**.
- `sections/` slices may import `state/profileGuards.ts` and `type { TrackerState } from '../state/store'` (type-only — zero runtime circular dependency between `state/` and `sections/`).
- Keep `checklists/`, `components/`, `io/`, `sync/`, and `ui/` focused on their domain responsibilities.
- *Known pre-existing intra-folder cycle (safe, hoisted fn):* `sections/sectionUtils.ts` re-exports `moveSubtaskOrSection` from `sections/sectionMove.ts`, which imports `mapSectionById` from `sections/sectionUtils.ts`.

## 4. Non-Negotiable Architecture Rules
1. **Line Budget:** Target ~100–120 lines per module where practical; hard ceiling **< 150 lines for newly split modules** and **strictly < 180 lines for every file under `src/`**.
2. **Hard Reader vs. Study Isolation:** `reader` (Book Reader) and `study` (all other profiles) can **never** mix in `activeProfileIds`. Categories, Checklists (`study` only), Recycle Bin, search/filters, and edit modals (`AddTaskModal` vs. `EditBookModal`) are strictly mode-isolated.
3. **Zero Cross-Profile Data Leaks:** Always resolve target profile via `resolveTargetProfileId` (`state/profileGuards.ts`); never hardcode `'gate'` or `'reading'`. Emit profile-aware toasts via `ToastBanner` (`z-[100]` portal).
4. **Flat 1-Level Sections & Scoped DnD:** `MAX_SECTION_DEPTH = 1`, unified interleaved `timelineOrder`, same-container `@dnd-kit` only, cross-section moves via portal `MoveToPortalMenu` (`z-[70]`), binary section checkboxes, and windowed rendering (`virtualRows` + `useWindowedRows` + `useVisibleWindow` + `.cv-auto`).
5. **Z-Index Ladder:** `SortableTaskGrid` (`z-0 isolate`) < `TaskFilterBar` (`z-20`) < `AppHeader` (`z-30`) < `FloatingSyncFab` (`z-40`) < base modals (`z-50`) < nested sub-modals (`z-[60]`) < portal menus/tooltips (`z-[70]`) < global `ToastBanner` portal (`z-[100]`).
6. **Security & Secret Hygiene:** Never hardcode keys, PATs, relay URLs, or Gist IDs. Strip secrets in `sync/snapshot.ts` (`stripSecrets`) and `io/jsonPackSchema.ts` (`stripPackSecrets`). Background image URLs must pass `isSafeBackgroundUrl` (`https:` only).

## 5. Verification Commands
```powershell
# 1. Verify every file under src/ is strictly < 180 lines
$over = Get-ChildItem -Path src -Recurse -File | ForEach-Object { $n = [System.IO.File]::ReadAllLines($_.FullName).Length; if ($n -ge 180) { "$n  $($_.FullName)" } }; if ($over) { $over; exit 1 }

# 2. Typecheck & production build (must exit 0)
pnpm exec tsc --noEmit
pnpm exec vite build
```
