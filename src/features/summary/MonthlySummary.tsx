import { useEffect, useMemo, useState } from "react";
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  format,
  isSameMonth,
  addMonths,
  subMonths,
  getDaysInMonth,
} from "date-fns";
import { useTaskStore } from "../tasks/taskStore";
import { useSettingsStore } from "../settings/settingsStore";
import { expandTask } from "../../shared/lib/recurrence";
import { useT, useDateLocale } from "../../shared/i18n/i18nStore";

export function MonthlySummary() {
  const t = useT();
  const dateLocale = useDateLocale();
  const tasks = useTaskStore((s) => s.tasks);
  const completions = useTaskStore((s) => s.completions);
  const loadCompletionsForRange = useTaskStore((s) => s.loadCompletionsForRange);
  const pomodoroMinutes = useSettingsStore((s) => s.pomodoroMinutes);

  const [cursor, setCursor] = useState(() => new Date());

  const from = useMemo(() => startOfMonth(cursor), [cursor]);
  const to = useMemo(() => endOfMonth(cursor), [cursor]);

  // Ensure completions are loaded for the visible month
  useEffect(() => {
    loadCompletionsForRange(from, to).catch(console.error);
  }, [from, to, loadCompletionsForRange]);

  // Planned occurrences in month
  const occurrences = useMemo(() => {
    const list: { taskId: string; at: Date; pomodoros: number }[] = [];
    for (const task of tasks) {
      if (task.archived) continue;
      const dates = expandTask(task, from, to);
      for (const at of dates) {
        list.push({ taskId: task.id, at, pomodoros: task.estimatedPomodoros });
      }
    }
    return list;
  }, [tasks, from, to]);

  // Completions filtered to the month
  const monthCompletions = useMemo(() => {
    return completions.filter((c) => {
      const d = new Date(c.occurrenceAt);
      return isSameMonth(d, cursor);
    });
  }, [completions, cursor]);

  // Stats
  const plannedCount = occurrences.length;
  const completedCount = monthCompletions.length;
  const completionRate =
    plannedCount > 0 ? Math.round((completedCount / plannedCount) * 100) : 0;
  const totalMinutes = monthCompletions.reduce(
    (sum, c) => sum + (c.actualMin ?? 0),
    0
  );
  const totalHours = Math.floor(totalMinutes / 60);
  const totalMinsRest = totalMinutes % 60;
  const estimatedPomodoros = occurrences.reduce((s, o) => s + o.pomodoros, 0);
  const estimatedCompletedPomodoros = monthCompletions.reduce((s, c) => {
    const task = tasks.find((tk) => tk.id === c.taskId);
    return s + (task?.estimatedPomodoros ?? 0);
  }, 0);

  // Daily series (completed minutes per day)
  const days = useMemo(() => eachDayOfInterval({ start: from, end: to }), [
    from,
    to,
  ]);
  const dailyMinutes = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of days) map.set(format(d, "yyyy-MM-dd"), 0);
    for (const c of monthCompletions) {
      const key = format(new Date(c.occurrenceAt), "yyyy-MM-dd");
      if (map.has(key)) {
        map.set(key, (map.get(key) ?? 0) + (c.actualMin ?? pomodoroMinutes));
      }
    }
    return map;
  }, [days, monthCompletions, pomodoroMinutes]);

  const maxMinutes = Math.max(1, ...Array.from(dailyMinutes.values()));

  // Top tasks by completions
  const topTasks = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of monthCompletions) {
      counts.set(c.taskId, (counts.get(c.taskId) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([taskId, count]) => ({
        task: tasks.find((tk) => tk.id === taskId),
        count,
      }))
      .filter((x) => x.task);
  }, [monthCompletions, tasks]);

  const monthLabel = format(cursor, "MMMM yyyy", { locale: dateLocale });
  const daysInMonth = getDaysInMonth(cursor);
  const activeDays = Array.from(dailyMinutes.values()).filter((v) => v > 0).length;

  const goPrev = () => setCursor((c) => subMonths(c, 1));
  const goNext = () => setCursor((c) => addMonths(c, 1));
  const goNow = () => setCursor(new Date());

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex items-baseline justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 capitalize">
            {t("summary.title", { month: monthLabel })}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t("summary.active_days", { active: activeDays, total: daysInMonth })}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={goPrev}
            className="px-3 py-1.5 bg-white border border-slate-200 hover:border-brand-500 rounded-md text-sm"
          >
            ‹ {t("common.previous")}
          </button>
          <button
            onClick={goNow}
            className="px-3 py-1.5 bg-white border border-slate-200 hover:border-brand-500 rounded-md text-sm"
          >
            {t("common.today")}
          </button>
          <button
            onClick={goNext}
            className="px-3 py-1.5 bg-white border border-slate-200 hover:border-brand-500 rounded-md text-sm"
          >
            {t("common.next")} ›
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard
          label={t("summary.stat.completed")}
          value={`${completedCount}`}
          sub={t("summary.stat.completed_sub", { total: plannedCount })}
          accent="bg-gradient-to-br from-green-500 to-emerald-600"
        />
        <StatCard
          label={t("summary.stat.completion_rate")}
          value={`${completionRate}%`}
          sub={`${completedCount}/${plannedCount || 0}`}
          accent="bg-gradient-to-br from-brand-500 to-orange-600"
        />
        <StatCard
          label={t("summary.stat.time_worked")}
          value={
            totalMinutes > 0
              ? totalHours > 0
                ? `${totalHours}h ${totalMinsRest}m`
                : `${totalMinsRest}m`
              : "0m"
          }
          sub={t("summary.stat.pomodoros_completed", {
            count: estimatedCompletedPomodoros,
          })}
          accent="bg-gradient-to-br from-purple-500 to-indigo-600"
        />
        <StatCard
          label={t("summary.stat.pomodoros_planned")}
          value={`${estimatedPomodoros}`}
          sub={t("summary.stat.estimated_hours", {
            hours: Math.round((estimatedPomodoros * pomodoroMinutes) / 60),
          })}
          accent="bg-gradient-to-br from-sky-500 to-blue-600"
        />
      </div>

      {/* Daily chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 mb-6">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">
            {t("summary.chart.title")}
          </h2>
          <span className="text-xs text-slate-500">
            {t("summary.chart.max", { minutes: maxMinutes })}
          </span>
        </div>
        <div className="flex items-end gap-1 h-40">
          {days.map((d) => {
            const key = format(d, "yyyy-MM-dd");
            const mins = dailyMinutes.get(key) ?? 0;
            const heightPct = (mins / maxMinutes) * 100;
            const dayNum = format(d, "d");
            const isToday =
              format(d, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd");
            return (
              <div
                key={key}
                className="flex-1 flex flex-col items-center justify-end gap-1 min-w-0"
                title={`${format(d, "d MMM", { locale: dateLocale })}: ${mins} min`}
              >
                <div
                  className={`w-full rounded-t transition-all ${
                    mins > 0
                      ? "bg-gradient-to-t from-brand-500 to-orange-400 hover:from-brand-600 hover:to-orange-500"
                      : "bg-slate-100"
                  }`}
                  style={{ height: `${Math.max(mins > 0 ? 6 : 2, heightPct)}%` }}
                />
                <span
                  className={`text-[9px] ${
                    isToday ? "font-bold text-brand-600" : "text-slate-400"
                  }`}
                >
                  {dayNum}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top tasks */}
      {topTasks.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider mb-3">
            {t("summary.top_tasks")}
          </h2>
          <div className="space-y-2">
            {topTasks.map(({ task, count }) => (
              <div
                key={task!.id}
                className="flex items-center justify-between px-3 py-2 bg-slate-50 rounded-md"
              >
                <span className="font-medium text-slate-800 truncate">
                  {task!.title}
                </span>
                <span className="text-sm text-slate-600 flex-shrink-0">
                  {count === 1
                    ? t("summary.times.one", { count })
                    : t("summary.times.other", { count })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {plannedCount === 0 && completedCount === 0 && (
        <div className="text-center py-10 text-slate-400 text-sm">
          {t("summary.empty")}
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub: string;
  accent: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-xl bg-white border border-slate-200 p-4">
      <div
        className={`absolute top-0 left-0 right-0 h-1 ${accent}`}
        aria-hidden
      />
      <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">
        {label}
      </div>
      <div className="text-2xl font-bold text-slate-800 mt-1">{value}</div>
      <div className="text-xs text-slate-500 mt-0.5">{sub}</div>
    </div>
  );
}
