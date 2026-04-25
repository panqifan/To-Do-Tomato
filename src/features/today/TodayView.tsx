import { useEffect, useMemo, useState } from "react";
import { addDays, subDays, format, isSameDay } from "date-fns";
import { useTaskStore } from "../tasks/taskStore";
import { useSettingsStore } from "../settings/settingsStore";
import { expandTask } from "../../shared/lib/recurrence";
import { startOfDay, endOfDay, isToday as isTodayDate } from "../../shared/lib/date";
import { useT, useDateLocale } from "../../shared/i18n/i18nStore";
import { TaskCard } from "../tasks/TaskCard";
import { Modal } from "../../shared/ui/Modal";
import { TaskForm } from "../tasks/TaskForm";
import type { DaySection, Task } from "../../shared/types";
import { sectionForHour } from "../../shared/types";

const SECTION_ORDER: DaySection[] = ["morning", "afternoon", "evening"];
const SECTION_ICON: Record<DaySection, string> = {
  morning: "🌅",
  afternoon: "☀️",
  evening: "🌙",
};

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function TodayView() {
  const t = useT();
  const dateLocale = useDateLocale();
  const tasks = useTaskStore((s) => s.tasks);
  const completions = useTaskStore((s) => s.completions);
  const loadCompletionsForRange = useTaskStore(
    (s) => s.loadCompletionsForRange
  );
  const dailyBudget = useSettingsStore((s) => s.dailyPomodoroBudget);
  const pomodoroMinutes = useSettingsStore((s) => s.pomodoroMinutes);
  const afternoonStart = useSettingsStore((s) => s.afternoonStart);
  const eveningStart = useSettingsStore((s) => s.eveningStart);

  const [cursor, setCursor] = useState(() => startOfDay(new Date()));
  const [creating, setCreating] = useState<{ section: DaySection | null } | null>(
    null
  );
  const [editing, setEditing] = useState<{ task: Task; occurrenceAt: Date } | null>(
    null
  );

  const from = useMemo(() => startOfDay(cursor), [cursor]);
  const to = useMemo(() => endOfDay(cursor), [cursor]);

  useEffect(() => {
    loadCompletionsForRange(from, to).catch(console.error);
  }, [from, to, loadCompletionsForRange]);

  const occurrences = useMemo(() => {
    const items: { task: Task; at: Date }[] = [];
    for (const task of tasks) {
      const dates = expandTask(task, from, to);
      for (const at of dates) items.push({ task, at });
    }
    return items.sort((a, b) => a.at.getTime() - b.at.getTime());
  }, [tasks, from, to]);

  const completedSet = useMemo(
    () =>
      new Set(
        completions.map(
          (c) => `${c.taskId}|${new Date(c.occurrenceAt).toISOString()}`
        )
      ),
    [completions]
  );

  const pending = occurrences.filter(
    (o) => !completedSet.has(`${o.task.id}|${o.at.toISOString()}`)
  );
  const done = occurrences.filter((o) =>
    completedSet.has(`${o.task.id}|${o.at.toISOString()}`)
  );

  // Group pending tasks by day section based on the occurrence's hour
  const groupedPending = useMemo(() => {
    const groups: Record<DaySection, typeof pending> = {
      morning: [],
      afternoon: [],
      evening: [],
    };
    for (const o of pending) {
      const sec = sectionForHour(o.at.getHours(), afternoonStart, eveningStart);
      groups[sec].push(o);
    }
    return groups;
  }, [pending, afternoonStart, eveningStart]);

  const sectionPomodoros = (sec: DaySection) =>
    groupedPending[sec].reduce((s, o) => s + o.task.estimatedPomodoros, 0);

  const sectionRange = (sec: DaySection): { from: string; to: string } => {
    if (sec === "morning")
      return { from: "00:00", to: `${pad2(afternoonStart)}:00` };
    if (sec === "afternoon")
      return {
        from: `${pad2(afternoonStart)}:00`,
        to: `${pad2(eveningStart)}:00`,
      };
    return { from: `${pad2(eveningStart)}:00`, to: "24:00" };
  };

  const sectionDefaultDate = (sec: DaySection): Date => {
    const d = new Date(cursor);
    if (sec === "morning") {
      const h = Math.max(0, afternoonStart - 6); // e.g. 06 if afternoon=12
      d.setHours(h, 0, 0, 0);
    } else if (sec === "afternoon") {
      d.setHours(afternoonStart, 0, 0, 0);
    } else {
      d.setHours(eveningStart, 0, 0, 0);
    }
    return d;
  };

  const plannedPomodoros = occurrences.reduce(
    (s, o) => s + o.task.estimatedPomodoros,
    0
  );
  const completedPomodoros = done.reduce(
    (s, o) => s + o.task.estimatedPomodoros,
    0
  );
  const showBudget = dailyBudget > 0;
  const budgetPct = showBudget
    ? Math.min(100, (plannedPomodoros / dailyBudget) * 100)
    : 0;
  const overBudget = showBudget && plannedPomodoros > dailyBudget;
  const nearBudget =
    showBudget && !overBudget && plannedPomodoros >= dailyBudget * 0.8;
  const completedPct =
    showBudget && plannedPomodoros > 0
      ? Math.min(100, (completedPomodoros / dailyBudget) * 100)
      : 0;
  const remainingBudget = Math.max(0, dailyBudget - plannedPomodoros);

  const isToday = isTodayDate(cursor);
  const isPast = cursor.getTime() < startOfDay(new Date()).getTime();

  const goPrev = () => setCursor((d) => subDays(d, 1));
  const goNext = () => setCursor((d) => addDays(d, 1));
  const goToday = () => setCursor(startOfDay(new Date()));

  const onPickDate = (value: string) => {
    if (!value) return;
    const [y, m, d] = value.split("-").map(Number);
    if (!y || !m || !d) return;
    setCursor(startOfDay(new Date(y, m - 1, d)));
  };

  const dateInputValue = format(cursor, "yyyy-MM-dd");

  const longDate = format(cursor, "EEEE d MMMM", { locale: dateLocale });

  const relativeLabel = (() => {
    const now = startOfDay(new Date());
    const diffDays = Math.round(
      (cursor.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays === 0) return t("today.relative.today");
    if (diffDays === 1) return t("today.relative.tomorrow");
    if (diffDays === -1) return t("today.relative.yesterday");
    if (diffDays > 1 && diffDays <= 7)
      return t("today.relative.in_days", { count: diffDays });
    if (diffDays < -1 && diffDays >= -7)
      return t("today.relative.days_ago", { count: -diffDays });
    return null;
  })();

  return (
    <div className="max-w-3xl mx-auto p-6">
      <div className="flex items-baseline justify-between mb-4 flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-3xl font-bold text-slate-800 capitalize">
              {longDate}
            </h1>
            {relativeLabel && (
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                  isToday
                    ? "bg-brand-100 text-brand-700"
                    : isPast
                    ? "bg-slate-200 text-slate-600"
                    : "bg-amber-100 text-amber-700"
                }`}
              >
                {relativeLabel}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-1">
            {t("today.summary", {
              pending: pending.length,
              done: done.length,
            })}
          </p>
        </div>
        <button
          onClick={() => setCreating({ section: null })}
          className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-md font-medium"
        >
          {t("today.new_task")}
        </button>
      </div>

      <div className="flex items-center gap-2 mb-6 bg-white border border-slate-200 rounded-xl p-2">
        <button
          onClick={goPrev}
          className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition"
          aria-label={t("today.prev_day")}
          title={t("today.prev_day")}
        >
          ‹
        </button>
        <button
          onClick={goToday}
          disabled={isToday}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
            isToday
              ? "bg-brand-100 text-brand-700 cursor-default"
              : "hover:bg-slate-100 text-slate-700"
          }`}
        >
          {t("common.today")}
        </button>
        <input
          type="date"
          value={dateInputValue}
          onChange={(e) => onPickDate(e.target.value)}
          className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg text-sm focus:border-brand-500 focus:outline-none"
        />
        <button
          onClick={goNext}
          className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition"
          aria-label={t("today.next_day")}
          title={t("today.next_day")}
        >
          ›
        </button>
      </div>

      {showBudget && (
        <div
          className={`mb-6 rounded-xl border p-4 transition ${
            overBudget
              ? "bg-red-50 border-red-200"
              : nearBudget
              ? "bg-amber-50 border-amber-200"
              : "bg-white border-slate-200"
          }`}
        >
          <div className="flex items-baseline justify-between mb-2 flex-wrap gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-base">🍅</span>
              <span className="text-sm font-semibold text-slate-700">
                {t("budget.title")}
              </span>
              <span
                className={`text-2xl font-bold ${
                  overBudget
                    ? "text-red-600"
                    : nearBudget
                    ? "text-amber-600"
                    : "text-brand-600"
                }`}
              >
                {plannedPomodoros}
                <span className="text-base text-slate-400 font-normal">
                  {" "}
                  / {dailyBudget}
                </span>
              </span>
            </div>
            <div className="text-xs text-slate-500">
              {overBudget ? (
                <span className="text-red-600 font-medium">
                  {t("budget.over", {
                    count: plannedPomodoros - dailyBudget,
                    minutes:
                      (plannedPomodoros - dailyBudget) * pomodoroMinutes,
                  })}
                </span>
              ) : (
                t("budget.remaining", {
                  count: remainingBudget,
                  hours:
                    Math.round(
                      ((plannedPomodoros * pomodoroMinutes) / 60) * 10
                    ) / 10,
                })
              )}
            </div>
          </div>

          <div className="relative h-3 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`absolute inset-y-0 left-0 rounded-full transition-all ${
                overBudget
                  ? "bg-red-200"
                  : nearBudget
                  ? "bg-amber-200"
                  : "bg-brand-100"
              }`}
              style={{ width: `${budgetPct}%` }}
            />
            <div
              className={`absolute inset-y-0 left-0 rounded-full transition-all ${
                overBudget
                  ? "bg-gradient-to-r from-red-500 to-red-600"
                  : "bg-gradient-to-r from-brand-500 to-orange-500"
              }`}
              style={{ width: `${completedPct}%` }}
              title={t("budget.completed", { count: completedPomodoros })}
            />
          </div>

          <div className="flex items-center justify-between mt-2 text-[11px] text-slate-500">
            <span>
              <span
                className={`inline-block w-2 h-2 rounded-full mr-1.5 ${
                  overBudget
                    ? "bg-red-500"
                    : "bg-gradient-to-r from-brand-500 to-orange-500"
                }`}
              />
              {t("budget.completed", { count: completedPomodoros })}
            </span>
            <span>
              <span
                className={`inline-block w-2 h-2 rounded-full mr-1.5 ${
                  overBudget
                    ? "bg-red-200"
                    : nearBudget
                    ? "bg-amber-200"
                    : "bg-brand-100"
                }`}
              />
              {t("budget.planned", { count: plannedPomodoros })}
            </span>
            <span className="text-slate-400">
              {t("budget.capacity", { count: dailyBudget })}
            </span>
          </div>
        </div>
      )}

      {occurrences.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <p className="text-lg mb-2">
            {isToday
              ? t("today.empty.today.title")
              : isPast
              ? t("today.empty.past.title")
              : t("today.empty.future.title")}
          </p>
          <p className="text-sm">
            {isToday
              ? t("today.empty.today.subtitle")
              : t("today.empty.other.subtitle")}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {SECTION_ORDER.map((sec) => {
            const items = groupedPending[sec];
            const range = sectionRange(sec);
            const pomos = sectionPomodoros(sec);
            return (
              <section key={sec}>
                <header className="flex items-baseline justify-between mb-2 gap-2 flex-wrap">
                  <div className="flex items-baseline gap-2">
                    <span className="text-base" aria-hidden>
                      {SECTION_ICON[sec]}
                    </span>
                    <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">
                      {t(`today.section.${sec}`)}
                    </h2>
                    <span className="text-xs text-slate-400">
                      {t("today.section.range", range)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {items.length > 0 && (
                      <span className="text-xs text-slate-500">
                        {t("today.section.count", {
                          tasks: items.length,
                          pomodoros: pomos,
                        })}
                      </span>
                    )}
                    <button
                      onClick={() => setCreating({ section: sec })}
                      className="text-xs px-2 py-1 rounded-md text-brand-700 hover:bg-brand-50 transition"
                    >
                      +
                    </button>
                  </div>
                </header>
                {items.length === 0 ? (
                  <div className="px-3 py-4 text-xs text-slate-400 italic border border-dashed border-slate-200 rounded-md">
                    {t("today.section.empty")}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {items.map((o) => (
                      <TaskCard
                        key={`${o.task.id}-${o.at.toISOString()}`}
                        task={o.task}
                        occurrenceAt={o.at}
                        completed={false}
                        onEdit={() =>
                          setEditing({ task: o.task, occurrenceAt: o.at })
                        }
                        showSectionMover
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}

          {done.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">
                {t("today.completed_section")}
              </h2>
              <div className="space-y-2">
                {done.map((o) => (
                  <TaskCard
                    key={`${o.task.id}-${o.at.toISOString()}`}
                    task={o.task}
                    occurrenceAt={o.at}
                    completed={true}
                    onEdit={() => setEditing({ task: o.task, occurrenceAt: o.at })}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <Modal
        open={creating !== null}
        title={t("task_form.modal.new")}
        onClose={() => setCreating(null)}
      >
        {creating !== null && (
          <TaskForm
            onClose={() => setCreating(null)}
            defaultScheduledAt={
              creating.section
                ? sectionDefaultDate(creating.section)
                : isSameDay(cursor, new Date())
                ? new Date()
                : (() => {
                    const d = new Date(cursor);
                    d.setHours(9, 0, 0, 0);
                    return d;
                  })()
            }
          />
        )}
      </Modal>

      <Modal
        open={editing !== null}
        title={t("task_form.modal.edit")}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <TaskForm
            initial={editing.task}
            occurrenceAt={editing.occurrenceAt}
            onClose={() => setEditing(null)}
          />
        )}
      </Modal>
    </div>
  );
}
