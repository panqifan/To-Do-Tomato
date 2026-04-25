import { useEffect, useMemo, useState } from "react";
import { TodayView } from "./features/today/TodayView";
import { MonthView } from "./features/calendar/MonthView";
import { InboxView } from "./features/inbox/InboxView";
import { MonthlySummary } from "./features/summary/MonthlySummary";
import { Timer } from "./features/timer/Timer";
import { SettingsDialog } from "./features/settings/SettingsDialog";
import { useTaskStore } from "./features/tasks/taskStore";
import { useT } from "./shared/i18n/i18nStore";

type View = "today" | "inbox" | "month" | "summary";

function App() {
  const t = useT();
  const [view, setView] = useState<View>("today");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const loadAll = useTaskStore((s) => s.loadAll);
  const loaded = useTaskStore((s) => s.loaded);
  const tasks = useTaskStore((s) => s.tasks);
  const [error, setError] = useState<string | null>(null);

  const inboxCount = useMemo(
    () => tasks.filter((t) => !t.scheduledAt && !t.rrule && !t.archived).length,
    [tasks]
  );

  useEffect(() => {
    loadAll().catch((e) => {
      console.error(e);
      setError(String(e));
    });
  }, [loadAll]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
        <div className="max-w-md bg-red-50 border border-red-200 rounded-lg p-4 text-red-800">
          <h2 className="font-semibold mb-2">{t("app.error.init")}</h2>
          <p className="text-sm whitespace-pre-wrap">{error}</p>
        </div>
      </div>
    );
  }

  if (!loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400 bg-slate-50">
        {t("app.loading")}
      </div>
    );
  }

  const tab = (id: View, label: string, icon: string, badge?: number) => {
    const active = view === id;
    return (
      <button
        key={id}
        onClick={() => setView(id)}
        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition flex items-center gap-1.5 relative ${
          active
            ? "bg-white text-brand-600 shadow-sm"
            : "text-slate-600 hover:bg-white/60 hover:text-slate-800"
        }`}
      >
        <span aria-hidden className="text-base leading-none">
          {icon}
        </span>
        <span>{label}</span>
        {badge !== undefined && badge > 0 && (
          <span className="px-1.5 py-0.5 rounded-full bg-brand-500 text-white text-[10px] leading-none font-bold">
            {badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50/30 to-amber-50/40">
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur border-b border-slate-200/70 px-6 py-3 flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl" aria-hidden>
            🍅
          </span>
          <h1 className="text-lg font-bold bg-gradient-to-r from-brand-600 to-orange-500 bg-clip-text text-transparent">
            {t("app.name")}
          </h1>
        </div>

        <nav className="flex gap-1 flex-1 bg-slate-100/60 rounded-xl p-1 ml-4 max-w-2xl">
          {tab("today", t("nav.today"), "📅")}
          {tab("inbox", t("nav.inbox"), "📥", inboxCount)}
          {tab("month", t("nav.calendar"), "🗓️")}
          {tab("summary", t("nav.summary"), "📊")}
        </nav>

        <button
          onClick={() => setSettingsOpen(true)}
          className="text-slate-500 hover:text-brand-600 p-2 rounded-lg hover:bg-slate-100 transition-transform hover:rotate-45"
          title={t("nav.settings")}
          aria-label={t("nav.settings")}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </header>

      <main className="animate-[fadeIn_0.2s_ease-in]">
        {view === "today" && <TodayView />}
        {view === "inbox" && <InboxView />}
        {view === "month" && <MonthView />}
        {view === "summary" && <MonthlySummary />}
      </main>

      <Timer />
      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}

export default App;
