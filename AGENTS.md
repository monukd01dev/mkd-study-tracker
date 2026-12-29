# AGENTS.md — KD's Tracker (OLED Study & Playlist Tracker)

Authoritative guide for coding agents working in this repository. All paths, packages, commands, and invariants below are verified against the repository source.

## 1. Tech Stack & Hosting
- **Runtime / UI:** React 19 (`react@^19.3.1`), TypeScript (`typescript@^7.1.2`), Tailwind CSS v4 (`tailwindcss@^4.3.5`, `@tailwindcss/vite`), Lucide React (`lucide-react@^1.94.0`).
- **Motion & DnD:** Framer Motion (`framer-motion@^15.0.3`), `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`.
- **State & Heatmap:** Zustand (`zustand@^5.1.0` with `persist` middleware, store key `kd-tracker-store`, schema version `9`), `react-activity-calendar@^3.2.7`.
- **Build & Package Manager:** Vite 8 (`vite@^8.4.5`) with `pnpm` (`packageManager: pnpm@12.30.1`).
- **Validation:** Zero-dependency runtime validation in `src/domains/tracker/schema.ts` and `src/domains/tracker/sectionSchema.ts` (note: `zod` is **not** installed in `package.json`).
- **Hosting:** Firebase Hosting project `study-tracker-mkd` (`https://study-tracker-mkd.web.app`).
- **Optional External Relays (user-configured URLs, never hardcoded in source or Vite env vars):**
  - **GitHub Gist Relay (`syncConfig.relayUrl`):** Server-side `POST` relay (`src/domains/tracker/sync/relayPush.ts`) bypassing browser `PATCH` CORS preflight and returning HTTP `409` conflict metadata (`updated_at` / `remoteRevision`).
  - **YouTube Playlist Relay (`syncConfig.youtubeRelayUrl`):** Server-side `POST` relay (`src/domains/tracker/youtubePlaylistRelay.ts`) accepting `{ playlistId, playlistUrl }` and returning `{ title, items }`, with BYOK YouTube Data API v3, Paste JSON, and URL Starter fallbacks.

## 2. Repository Map (Verified Paths)
- `src/App.tsx`: Root shell, mode isolation, routing (`tasks | categories | upcoming | trash | settings`), modals, `ToastBanner`, `FloatingSyncFab`, `SyncConflictModal`, and `useUnsavedSyncGuard`.
- `src/main.tsx`: Entry point importing `src/styles/oled.css` and `src/styles/poster.css`.
- `src/styles/oled.css` & `src/styles/poster.css`: OLED dark (`#000000` / `#121212`) + soft off-white light (`#eaecef` / `#f4f5f7`) tokens, scrollbars, `.card--flush`, `.bg-preset`, `.bg-scrim`, and `[data-poster="preset" | "image"]` contrast tokens.
- `src/components/layout/`: `AppHeader.tsx`, `MobileNavDrawer.tsx`, `TaskFilterBar.tsx`.
- `src/domains/tracker/`:
  - **Domain & Helpers:** `types.ts`, `defaults.ts`, `profiles.ts`, `profileGuards.ts`, `clipboard.ts`, `readingInsights.ts`, `backgroundPresets.ts`, `schema.ts`, `sectionSchema.ts`, `sectionUtils.ts`, `sectionMove.ts`, `metrics.ts`, `heroInsights.ts`, `rollingYearHeatmap.ts`, `taskOrdering.ts`, `dateFormat.ts`, `mottoSelector.ts`, `gitaShlokas.ts`, `seedData.ts`, `seedReadingData.ts`, `youtubePlaylist.ts`, `youtubePlaylistRelay.ts`.
  - **State Slices & Reducers:** `store.ts`, `storeReducers.ts`, `profileSlice.ts`, `sectionSlice.ts`.
  - **Sync Domain (`src/domains/tracker/sync/`):** `types.ts`, `tokenVault.ts`, `snapshot.ts`, `gistAdapter.ts`, `relayPush.ts`, `syncSlice.ts`.
  - **UI (`src/domains/tracker/components/`):** `TaskCard.tsx`, `TaskRow.tsx`, `TaskCardBackdrop.tsx`, `TaskDetailModal.tsx`, `BookCard.tsx`, `BookDetailModal.tsx`, `AddBookModal.tsx`, `EditBookModal.tsx`, `ImportBooksJsonModal.tsx`, `AddTaskModal.tsx`, `taskDrafts.ts`, `SubtaskEditorList.tsx`, `SectionEditorCard.tsx`, `SortableSubtaskEditorRow.tsx`, `SubtaskList.tsx`, `SortableSubtaskItem.tsx`, `SectionTreeView.tsx`, `SectionTreeViewNode.tsx`, `SectionDropZones.tsx`, `SubtaskJsonImportModal.tsx`, `subtaskImportTemplates.ts`, `PlaylistImportModal.tsx`, `ImportJsonModal.tsx`, `SortableTaskGrid.tsx`, `ProfileSwitcher.tsx`, `CategoryBoardView.tsx`, `TrashBinView.tsx`, `UpcomingSection.tsx`, `ToastBanner.tsx`, `FloatingSyncFab.tsx`, `SyncConflictModal.tsx`, `SyncLoadingOverlay.tsx`, `SettingsView.tsx`.
  - **Insights & Settings Modals:** `components/insights/` (`HeroInsightsPane.tsx`, `ReadingInsights.tsx`, `DailyInsightView.tsx`, `WeeklyMonthlyInsightView.tsx`, `StreakHeatmapView.tsx`) and `components/settings/` (`SettingsModalShell.tsx`, `SettingsBentoCard.tsx`, `ProfilesSettingsModal.tsx`, `MottosSettingsModal.tsx`, `AppearanceSettingsModal.tsx`, `CategoriesSettingsModal.tsx`, `SyncSettingsModal.tsx`, `DataResetModal.tsx`).
  - *Note:* `MottoSettingsCard.tsx`, `DateTimeSettingsCard.tsx`, `CategorySettingsCard.tsx`, and `AppendSubtasksModal.tsx` are legacy components kept in tree but superseded by the Bento Settings modals and `SubtaskJsonImportModal.tsx`.

## 3. Non-Negotiable Architecture Rules
1. **Strict File Size Ceiling:** **EVERY file under `src/` MUST stay strictly under 180 lines** (exact line count). Split logic into pure helpers (`*Utils.ts`, `*Schema.ts`, `*Slice.ts`) or child components before approaching 180 lines.
2. **Hard Reader vs. Study Isolation:**
   - The app has two strictly isolated modes derived by `getProfileMode(profile)` / `getActiveAppMode(profiles, activeProfileIds)` in `profiles.ts`: `'reader'` (Book Reader) and `'study'` (all non-reader profiles).
   - A `'reader'` profile can **NEVER** be mixed with `'study'` profiles in `activeProfileIds`. Only `'study'` profiles may be mixed with each other. `normalizeActiveProfileIds` sanitizes persisted and imported state on load.
   - Categories are partitioned by `mode: 'reader' | 'study'` (`filterCategoriesByMode`). Never display Study categories in Reader mode or vice versa.
   - Separate edit flows: `editingTaskId` opens `AddTaskModal` (study only); `editingBookId` opens `EditBookModal` (reader only). Never route book edits through task modals.
   - Search and filters are mode-scoped (`filterBooksByQuery` vs. `filterTasksByQuery`).
3. **Zero Cross-Profile Data Leaks:**
   - Never hardcode `'gate'` or `'reading'` as a silent fallback during create, import, edit, delete, reorder, or category mutations.
   - Always resolve target profile via `resolveTargetProfileId(profiles, activeProfileIds, explicitId?, requiredMode?)` in `profileGuards.ts`.
   - Store actions enforce `ownsTask` / active-mode ownership guards and `updateTask` replaces omitted optional fields cleanly (preserving `id`, `profileId`, `createdAt`, and updating `updatedAt`).
   - Emit profile-aware toast notices via `showToast` / `ToastBanner.tsx` on task/book creation, playlist imports (`Imported "<Title>" (N subtasks) into <Profile Name>`), deletion, and sync operations.
4. **Flat 1-Level Subtask Sections (`MAX_SECTION_DEPTH = 1`):**
   - `TaskItem.sections?: readonly SubtaskSection[]` coexists with flat `TaskItem.subtasks` for backwards compatibility (`migrateTaskSections` in `sectionUtils.ts` auto-flattens any legacy Level 2 or Level 3+ nested sections into Level 1 without losing subtasks).
   - Strict responsibility split: `TaskDetailModal` is **VIEW, CHECK & REORDER ONLY** (no `+ Section`, `Import JSON`, or inline add forms). All section/subtask creation, editing, renaming, deletion (two-step confirm), and JSON import live strictly inside `AddTaskModal` / `SubtaskEditorList` / `SectionEditorCard`.
   - In `SubtaskEditorList`, `+ Add Section` and `Import JSON` are mutually exclusive directly below the toolbar.
   - `SectionTreeView.tsx` + `SectionTreeViewNode.tsx` + `SectionDropZones.tsx` use explicit droppable IDs (`section-drop:<id>`, `root-drop`) and `DragOverlay` inside one unified `DndContext` covering both sections and loose root subtasks.
   - Use `src/domains/tracker/clipboard.ts` (`copyToClipboard`) for all copy actions so every click emits visual + toast feedback.
5. **Security & Secret Hygiene:**
   - Never hardcode API keys, PATs, relay URLs, or Gist IDs in source code or Vite env vars.
   - `youtubeApiKey` lives strictly in `window.sessionStorage` (`youtubePlaylist.ts`) and is explicitly stripped in `src/domains/tracker/sync/snapshot.ts` (`stripSecrets`) during both push/export and pull/import.
   - Card background image URLs MUST pass `isSafeBackgroundUrl` / `sanitizeBackgroundUrl` (`https:` only).
   - GitHub Gist PAT uses `tokenVault.ts` (`session` default in `sessionStorage`; opt-in `device` in `localStorage`).
6. **UI / Accessibility / CSS Rules:**
   - Preserve OLED dark + soft off-white light tokens, `.card--flush` (since unlayered `.card` sets `padding: 1.5rem`), visible `:focus-visible` rings, `aria-label` on icon-only controls, `touch-none` on `@dnd-kit` drag handles, and `prefers-reduced-motion` / `useReducedMotion()`.
   - Remember Windows PowerShell 5.1 shell rules when running commands (use `;`, not `&&` / `||`).

## 4. Verification Commands
Run all three before completing any change:
```powershell
# 1. Verify every file under src/ is strictly < 180 lines
$over = Get-ChildItem -Path src -Recurse -File | ForEach-Object { $n = [System.IO.File]::ReadAllLines($_.FullName).Length; if ($n -ge 180) { "$n  $($_.FullName)" } }; if ($over) { $over; exit 1 }

# 2. Typecheck (must exit 0)
pnpm exec tsc --noEmit

# 3. Production build (must exit 0)
pnpm exec vite build
```
