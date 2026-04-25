# 🍅 To-Do — A Pomodoro-first Task Manager

A focused, **offline-first** desktop to-do app built around the Pomodoro Technique.
Plan your day in three blocks (morning · afternoon · evening), estimate each task in pomodoros,
run an integrated timer with custom focus / break lengths, and visualize how much of your daily
budget you've actually planned.

Built with **Tauri 2 + React 19 + TypeScript**. Bundled as a native macOS / Windows / Linux app —
no Electron, no servers, no account. Your data lives in a local SQLite database on your machine.

---

## ✨ Features

- **Today view, split by time of day** — morning · afternoon · evening sections, with configurable
  start hours. Each block shows its task count and total pomodoros planned, and you can move a task
  between blocks with one click (🌅 / ☀️ / 🌙).
- **Day navigation** — scroll through past, present and future days. Date picker, prev/next, jump-to-today.
- **Pomodoro timer** — built-in countdown with optional short break, custom durations, audible
  end-of-phase notification, and a "strict mode" that resets the pomodoro if you pause it.
- **Daily pomodoro budget** — set how many pomodoros you can realistically complete in a day; the
  Today view shows planned vs. completed vs. capacity as a stacked progress bar, with warnings at
  80% / 100%+ over budget.
- **Recurring tasks** — daily, weekly (pick weekdays), monthly, every N days. Powered by RFC 5545
  via `rrule`. Three delete options: **only this occurrence**, **this and following**, or
  **the entire series**.
- **Inbox** — tasks created without a date land in an Inbox so you can capture quickly and schedule
  later, with one-tap presets (in 5 min · next hour · tomorrow 9:00).
- **Monthly calendar** — month view with click-to-edit on events and click-day-to-create.
- **Monthly summary** — completion rate, time worked, planned vs. completed pomodoros, top-5 tasks
  of the month, and a per-day bar chart of completed minutes.
- **Optional pomodoro estimate** — set 0 pomodoros for tasks that don't need timing; they appear
  without a timer button so you can just check them off.
- **Multi-language UI** — fully translated to 🇮🇹 Italian, 🇬🇧 English and 🇨🇳 Chinese.
  Auto-detects from your OS language; switchable at runtime from Settings.
- **100% local** — no cloud, no telemetry, no login. Everything is in a local SQLite file managed
  by the Tauri SQL plugin.

---

## 🖼️ Screenshots

### Today view — three day sections + daily budget bar

![Today view](docs/screenshots/today-view.png)

### New task dialog — pomodoro estimate, due date, recurrence

![Task form](docs/screenshots/task-form.png)

### Settings — language picker, day sections, pomodoro durations

![Settings](docs/screenshots/settings.png)

### Monthly summary — completion rate, time worked, daily chart

![Monthly summary](docs/screenshots/summary.png)

---

## 🧱 Tech stack

| Layer       | Choice                                                                   |
| ----------- | ------------------------------------------------------------------------ |
| Desktop     | [Tauri 2](https://tauri.app) (Rust core, ~5 MB bundle)                   |
| Frontend    | [React 19](https://react.dev) + TypeScript + Vite                        |
| Styling     | [Tailwind CSS 3](https://tailwindcss.com)                                |
| Database    | SQLite via [`@tauri-apps/plugin-sql`](https://v2.tauri.app/plugin/sql/)  |
| State       | [Zustand](https://github.com/pmndrs/zustand)                             |
| Recurrence  | [`rrule`](https://github.com/jakubroztocil/rrule) (RFC 5545)             |
| Calendar UI | [`react-big-calendar`](https://github.com/jquense/react-big-calendar)    |
| Dates       | [`date-fns`](https://date-fns.org) (with `it` / `enUS` / `zhCN` locales) |
| i18n        | Custom in-house dictionary (no external lib)                             |

---

## 🚀 Getting started

### Prerequisites

- **Node.js** ≥ 20
- **Rust** stable toolchain (install via [rustup](https://rustup.rs))
- Platform-specific Tauri prerequisites — see the
  [official guide](https://tauri.app/start/prerequisites/) (Xcode CLT on macOS,
  WebView2 + MSVC on Windows, `webkit2gtk` + `librsvg` on Linux).

### Install

```bash
git clone https://github.com/panqifan/To-Do.git
cd To-Do
npm install
```

### Run in development

```bash
npm run tauri dev
```

This launches the desktop app with hot-reload (Vite for the frontend, `cargo` for the Rust core).
The first Rust compile takes 1–3 minutes; subsequent runs are incremental.

### Build a release bundle

```bash
npm run tauri build
```

The bundles land in `src-tauri/target/release/bundle/`:

- **macOS**: `bundle/macos/To-Do.app` and `bundle/dmg/To-Do_<version>_<arch>.dmg`
- **Windows**: `bundle/msi/...` and `bundle/nsis/...`
- **Linux**: `bundle/deb/...` and `bundle/appimage/...`

---

## 📁 Project structure

```
To-Do/
├── src/                              # React frontend
│   ├── App.tsx                       # Root: header + tab routing + global Timer overlay
│   ├── features/
│   │   ├── today/    TodayView.tsx   # Day-grouped pending list + budget bar
│   │   ├── inbox/    InboxView.tsx   # Unscheduled tasks
│   │   ├── calendar/ MonthView.tsx   # react-big-calendar wrapper
│   │   ├── summary/  MonthlySummary.tsx
│   │   ├── tasks/                    # TaskCard, TaskForm, RecurrencePicker, store
│   │   ├── timer/                    # Timer UI + state machine
│   │   └── settings/                 # SettingsDialog + persistence
│   └── shared/
│       ├── db/        client.ts      # SQL wrapper + queries
│       ├── lib/       recurrence.ts  # RRULE expansion / truncation / labels
│       ├── i18n/      translations.ts, i18nStore.ts
│       ├── ui/        Modal, ConfirmModal
│       └── types.ts                  # Task, Settings, DaySection, ...
├── src-tauri/                        # Rust backend
│   ├── src/lib.rs                    # SQL plugin migrations (v1, v2, v3)
│   └── tauri.conf.json
└── package.json
```

---

## 🗄️ Data model

```sql
CREATE TABLE tasks (
  id            TEXT PRIMARY KEY,             -- UUID
  title         TEXT NOT NULL,
  notes         TEXT,
  estimated_pomodoros INTEGER NOT NULL DEFAULT 1,
  scheduled_at  TEXT,                         -- ISO datetime, NULL = inbox
  due_by        TEXT,                         -- optional deadline
  rrule         TEXT,                         -- RFC 5545 recurrence, NULL for one-off
  created_at    TEXT NOT NULL,
  archived      INTEGER NOT NULL DEFAULT 0,
  exdates       TEXT NOT NULL DEFAULT '[]'    -- JSON array of skipped occurrences
);

CREATE TABLE task_completions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id       TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  occurrence_at TEXT NOT NULL,                -- which occurrence of a recurring task
  completed_at  TEXT NOT NULL,
  actual_min    INTEGER,
  UNIQUE(task_id, occurrence_at)
);
```

Recurring tasks live as a **single row** with an `RRULE`; occurrences are expanded on the fly
when needed (Today / Calendar / Summary). Completions are stored separately so toggling "done"
on one occurrence of a recurring task doesn't affect the others.

Schema migrations are managed by `tauri-plugin-sql`'s `MigrationKind::Up` mechanism and run
automatically at boot.

---

## ⚙️ Settings

Available under the gear icon in the header:

- **Language** — Italian / English / Chinese
- **Pomodoro length** (1–90 min)
- **Short break** (0–60 min, set 0 to disable breaks)
- **Daily pomodoro budget** (0–48; 0 hides the bar)
- **Day sections** — afternoon-start and evening-start hours
- **Strict mode** — pausing a work pomodoro resets it to full time

UI preferences (language, pomodoro lengths, budget, sections, strict mode) persist to
`localStorage`. Tasks and completions persist to the SQLite database.

---

## 🛣️ Roadmap / out of scope

The following are **explicitly out of scope** for this app — by design:

- ☁️ Cloud sync / multi-device
- 🔐 Login / accounts
- 📱 Mobile / web build
- 🤖 Automatic time estimation from history

If you need any of these, fork it.

---

## 🤝 Contributing

1. Fork & branch from `main`
2. `npm install` and run `npm run tauri dev`
3. Keep `npx tsc --noEmit` clean before opening a Merge Request
4. New user-visible strings must be added to `src/shared/i18n/translations.ts`
   in **all three locales** (`it` / `en` / `zh`)

---

## 📄 License

[MIT](./LICENSE) © 2026 Andrea Pan

---

Made with 🍅 and a lot of focus.
