# KD's Tracker — OLED Study & Playlist Tracker

A fast, local-first study task and playlist tracker built with **React 19**, **Vite 8**, **TypeScript**, **Tailwind CSS v4**, **Framer Motion**, **Zustand**, and **react-activity-calendar**. Designed with a true **Dark Mode (OLED)** palette (`#000000` / `#121212`) plus a soft off-white light mode fallback (`#EAECEF` / `#F4F5F7`).

## Features

- **Tasks & Playlists Management**
  - Create, edit, and soft-delete tasks with categories, priority levels (`low`, `medium`, `high`, `urgent`), schedule types (`weekday`, `weekend`, `anytime`), start/target dates, resource links, and base-60 minute subtasks.
  - **Bulk JSON Import** (single task, array, or `{ tasks: [...] }`) and **per-task JSON Subtask Append** (supports `durationMinutes`, `estimatedMinutes`, `minutes`, or legacy `hours`).
  - **Card & Row Views** with smooth 60fps Framer Motion transitions, CSS `grid-template-rows` subtask accordions, and completion-last ordering.
  - **Recycle Bin** with soft delete, restore, permanent delete, empty bin, and toggleable **2-step delete verification**.
- **Hero Insights & 12-Month Heatmap**
  - 4-mode Hero Insights pane: **Daily** (radial goal ring + KPIs), **Weekly** (7-day pace + weekday/weekend split), **Monthly** (4-week pace + category mix + revision debt), and **Streak** (`Jan–Dec` month-separated heatmap powered by `react-activity-calendar` with styled hover tooltips and streak KPIs).
  - Prominent hero date display with a scroll-aware navbar fallback chip and an optional minute-aligned live clock (`12h` / `24h`).
- **Smart Scheduling, Categories & Filters**
  - Automatic **Weekday / Weekend Mode** (`Auto`, `Weekday`, `Weekend`, `All`) with a collapsible off-day tasks drawer.
  - Dedicated **Categories Board** with an exclusive accordion, independent Card/Row layout toggle, and per-category progress insights.
  - Sticky search & multi-filter bar (search titles/subtasks/categories/links, status, priority, category).
  - **Upcoming Queue** prioritized by urgency and nearest deadline.
- **Customization & Demo Data**
  - Dynamic primary neon accent picker (`#39FF14`, `#0080FF`, `#FFD700`, `#BF00FF`, or custom hex).
  - Rotating **Header Mottos Manager** (`Manual`, `Daily`, or `Interval` slideshow) with curated **Bhagavad Gita shlokas** rendered in `Playpen Sans Deva`.
  - Customizable date format presets (`Wed 23 Dec 2026`, `23 Dec 2026`, `Wed, Dec 23`, `2026-12-23`) and duration format (`Base-60` or `Decimal`).
  - One-click **Demo / Test Data Seeder** (Merge / Replace / Clear All Tasks) and JSON snapshot export.
- **Accessibility & Persistence**
  - All state persists locally via Zustand `persist` (`localStorage`).
  - Respects `prefers-reduced-motion`, includes visible focus rings, `aria-label` on icon-only buttons, instant button tooltips, and truncation-only tooltips on overflowing subtask titles.

## Tech Stack

- **UI:** React 19, TypeScript, Tailwind CSS v4, Lucide React
- **Motion:** Framer Motion
- **State:** Zustand (with `persist` middleware)
- **Heatmap:** `react-activity-calendar`
- **Build:** Vite 8 + pnpm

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
├── App.tsx                        # App shell, view routing, modals & accent sync
├── main.tsx                       # Entry point & OLED stylesheet import
├── styles/
│   └── oled.css                   # OLED dark & off-white light tokens, scrollbars, animations
├── hooks/
│   ├── useTheme.ts                # Persisted dark/light mode hook
│   └── useHeroVisibility.ts       # IntersectionObserver for hero date fallback
├── components/
│   ├── layout/                    # AppHeader, TaskFilterBar
│   └── ui/                        # ActionTooltip
└── domains/tracker/
    ├── types.ts                   # Core domain models
    ├── defaults.ts                # Default categories, accents & color helpers
    ├── schema.ts                  # Zero-dep runtime JSON validation & normalization
    ├── metrics.ts                 # Base-60 duration formatting & effort calculations
    ├── heroInsights.ts            # Daily, weekly, monthly & schedule partitioning
    ├── rollingYearHeatmap.ts      # Jan–Dec ActivityCalendar adapter & streak stats
    ├── taskOrdering.ts            # Completion detection, stable sorting & search filter
    ├── dateFormat.ts              # Timezone-safe date & clock formatting
    ├── mottoSelector.ts           # Manual, daily & interval motto rotation
    ├── gitaShlokas.ts             # Curated Bhagavad Gita shlokas
    ├── seedData.ts                # Relative-date demo dataset builder
    ├── store.ts & storeReducers.ts# Zustand store & pure immutable reducers
    └── components/                # Modals, TaskCard, TaskRow, CategoryBoard, TrashBin, Settings & insights/
```

## License

ISC

