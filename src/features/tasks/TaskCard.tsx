import type { DaySection, Task } from "../../shared/types";
import { sectionForHour } from "../../shared/types";
import { describePreset, rruleToPreset } from "../../shared/lib/recurrence";
import { formatTime } from "../../shared/lib/date";
import { useTimerStore } from "../timer/timerStore";
import { useTaskStore } from "./taskStore";
import { useSettingsStore } from "../settings/settingsStore";
import { format } from "date-fns";
import { useT, useDateLocale } from "../../shared/i18n/i18nStore";

type Props = {
  task: Task;
  occurrenceAt: Date | null; // null for Inbox tasks
  completed: boolean;
  onEdit: () => void;
  trailing?: React.ReactNode; // custom action (e.g. "Programma" in Inbox)
  /** When true, render the section-mover buttons inline (Today view). */
  showSectionMover?: boolean;
};

export function TaskCard({
  task,
  occurrenceAt,
  completed,
  onEdit,
  trailing,
  showSectionMover = false,
}: Props) {
  const t = useT();
  const dateLocale = useDateLocale();
  const startTimer = useTimerStore((s) => s.start);
  const activeTaskId = useTimerStore((s) => s.taskId);
  const activeOccurrence = useTimerStore((s) => s.occurrenceIso);
  const toggleComplete = useTaskStore((s) => s.toggleComplete);
  const editTaskAction = useTaskStore((s) => s.editTask);
  const pomodoroMinutes = useSettingsStore((s) => s.pomodoroMinutes);
  const afternoonStart = useSettingsStore((s) => s.afternoonStart);
  const eveningStart = useSettingsStore((s) => s.eveningStart);

  // Section-move is only safe for non-recurring tasks (recurring tasks have
  // dtstart embedded in the rrule string — moving the time would desync).
  const canMoveSection =
    showSectionMover && !task.rrule && !!occurrenceAt && !completed;
  const currentSection: DaySection | null = occurrenceAt
    ? sectionForHour(occurrenceAt.getHours(), afternoonStart, eveningStart)
    : null;

  const moveToSection = async (target: DaySection) => {
    if (!occurrenceAt || !canMoveSection) return;
    const startHour =
      target === "morning"
        ? Math.max(0, afternoonStart - 6) // e.g. afternoon=12 → morning slot starts 06
        : target === "afternoon"
        ? afternoonStart
        : eveningStart;
    const next = new Date(occurrenceAt);
    next.setHours(startHour, 0, 0, 0);
    await editTaskAction({ ...task, scheduledAt: next.toISOString() });
  };

  const occurrenceIso = occurrenceAt ? occurrenceAt.toISOString() : `inbox:${task.id}`;
  const isRunning =
    activeTaskId === task.id && activeOccurrence === occurrenceIso;

  const recurrenceLabel = task.rrule
    ? describePreset(rruleToPreset(task.rrule), t)
    : null;
  const dueDate = task.dueBy ? new Date(task.dueBy) : null;
  const dueLabel = dueDate ? format(dueDate, "d MMM", { locale: dateLocale }) : null;
  const overdue = dueDate ? dueDate.getTime() < Date.now() : false;

  const totalMinutes = task.estimatedPomodoros * pomodoroMinutes;

  return (
    <div
      className={`group flex items-center gap-3 px-4 py-3 bg-white border rounded-lg transition ${
        completed
          ? "border-slate-100 opacity-60"
          : "border-slate-200 hover:border-brand-500 hover:shadow-sm"
      }`}
    >
      {occurrenceAt && (
        <button
          onClick={() =>
            toggleComplete(
              task.id,
              occurrenceAt.toISOString(),
              completed ? null : totalMinutes
            )
          }
          className={`flex-shrink-0 w-6 h-6 rounded-full border-2 transition ${
            completed
              ? "bg-green-500 border-green-500 text-white"
              : "border-slate-300 hover:border-brand-500"
          }`}
          aria-label={
            completed ? t("task.mark_incomplete") : t("task.mark_complete")
          }
        >
          {completed ? "✓" : ""}
        </button>
      )}

      <div
        className="flex-1 min-w-0 cursor-pointer"
        onClick={onEdit}
      >
        <div
          className={`font-medium truncate ${
            completed ? "line-through text-slate-400" : "text-slate-800"
          }`}
        >
          {task.title}
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5 flex-wrap">
          {occurrenceAt && <span>{formatTime(occurrenceAt)}</span>}
          {occurrenceAt && task.estimatedPomodoros > 0 && <span>·</span>}
          {task.estimatedPomodoros > 0 && (
            <span>
              {t("task.estimate", {
                pomodoros: task.estimatedPomodoros,
                minutes: totalMinutes,
              })}
            </span>
          )}
          {recurrenceLabel && (
            <>
              <span>·</span>
              <span className="text-brand-600">{recurrenceLabel}</span>
            </>
          )}
          {dueLabel && (
            <>
              <span>·</span>
              <span
                className={
                  overdue ? "text-red-600 font-medium" : "text-amber-600"
                }
              >
                {t("task.due_by", { date: dueLabel })}
              </span>
            </>
          )}
        </div>
      </div>

      {canMoveSection && (
        <div
          className="flex items-center gap-1 flex-shrink-0"
          aria-label={t("today.move_to")}
        >
          {(["morning", "afternoon", "evening"] as DaySection[])
            .filter((s) => s !== currentSection)
            .map((s) => (
              <button
                key={s}
                onClick={(e) => {
                  e.stopPropagation();
                  moveToSection(s);
                }}
                title={t(`today.move.${s}`)}
                aria-label={t(`today.move.${s}`)}
                className="w-7 h-7 rounded-md text-base hover:bg-slate-100 transition flex items-center justify-center"
              >
                {s === "morning" ? "🌅" : s === "afternoon" ? "☀️" : "🌙"}
              </button>
            ))}
        </div>
      )}

      {trailing
        ? trailing
        : !completed && occurrenceAt && task.estimatedPomodoros > 0 && (
            <button
              onClick={() =>
                startTimer(
                  task.id,
                  occurrenceAt.toISOString(),
                  task.title,
                  task.estimatedPomodoros
                )
              }
              disabled={isRunning}
              className="flex-shrink-0 px-3 py-1.5 text-sm bg-brand-500 hover:bg-brand-600 text-white rounded-md disabled:opacity-50"
            >
              {isRunning ? t("task.running") : t("task.start")}
            </button>
          )}
    </div>
  );
}
