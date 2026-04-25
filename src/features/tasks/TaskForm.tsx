import { useState } from "react";
import type { RecurrencePreset, Task } from "../../shared/types";
import { RecurrencePicker } from "./RecurrencePicker";
import { ConfirmModal } from "../../shared/ui/ConfirmModal";
import { DeleteRecurringDialog } from "./DeleteRecurringDialog";
import type { DeleteRecurringChoice } from "./DeleteRecurringDialog";
import { presetToRRule, rruleToPreset } from "../../shared/lib/recurrence";
import { useTaskStore } from "./taskStore";
import { useT } from "../../shared/i18n/i18nStore";

type Props = {
  initial?: Task;
  defaultScheduledAt?: Date;
  /** If editing a recurring task from a specific occurrence, the occurrence date.
   * Enables the "this / this-and-future / all" delete dialog. */
  occurrenceAt?: Date;
  onClose: () => void;
};

function uuid(): string {
  if (crypto.randomUUID) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function toDateTimeLocal(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function toDateOnly(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function TaskForm({
  initial,
  defaultScheduledAt,
  occurrenceAt,
  onClose,
}: Props) {
  const t = useT();
  const addTask = useTaskStore((s) => s.addTask);
  const editTask = useTaskStore((s) => s.editTask);
  const removeTask = useTaskStore((s) => s.removeTask);
  const skipOccurrence = useTaskStore((s) => s.skipOccurrence);
  const endRecurrenceAt = useTaskStore((s) => s.endRecurrenceAt);

  const [title, setTitle] = useState(initial?.title ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [pomodoros, setPomodoros] = useState(initial?.estimatedPomodoros ?? 1);

  const [recurrence, setRecurrence] = useState<RecurrencePreset>(
    initial ? rruleToPreset(initial.rrule) : { kind: "none" }
  );

  // First-occurrence date: required only for recurring tasks, or inherited
  // from an initial task that was already scheduled.
  const initialScheduled =
    (initial && initial.scheduledAt ? new Date(initial.scheduledAt) : null) ??
    defaultScheduledAt ??
    null;
  const [scheduled, setScheduled] = useState<string>(
    initialScheduled ? toDateTimeLocal(initialScheduled) : toDateTimeLocal(new Date())
  );
  const [scheduledEnabled, setScheduledEnabled] = useState<boolean>(
    !!initialScheduled || recurrence.kind !== "none"
  );

  // Optional deadline
  const initialDueBy = initial?.dueBy ? new Date(initial.dueBy) : null;
  const [dueBy, setDueBy] = useState<string>(
    initialDueBy ? toDateOnly(initialDueBy) : ""
  );

  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [recurringDeleteOpen, setRecurringDeleteOpen] = useState(false);

  // Only offer the 3-option dialog when editing a recurring task from a
  // concrete occurrence context (TodayView, MonthView). Otherwise fall back
  // to a simple "delete entire task" confirmation.
  const isRecurringDelete = !!(initial?.rrule && occurrenceAt);

  const recurring = recurrence.kind !== "none";
  // For recurring tasks, scheduledAt is required (first occurrence).
  // For one-off tasks, it's optional — without it, the task goes to Inbox.
  const effectiveScheduledEnabled = recurring || scheduledEnabled;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const scheduledDate = effectiveScheduledEnabled ? new Date(scheduled) : null;
      const rrule =
        recurring && scheduledDate ? presetToRRule(recurrence, scheduledDate) : null;
      const dueByIso = dueBy ? new Date(dueBy + "T23:59:59").toISOString() : null;

      const task: Task = {
        id: initial?.id ?? uuid(),
        title: title.trim(),
        notes: notes.trim() || null,
        estimatedPomodoros: Math.max(0, Math.min(20, pomodoros)),
        scheduledAt: scheduledDate ? scheduledDate.toISOString() : null,
        dueBy: dueByIso,
        rrule,
        createdAt: initial?.createdAt ?? new Date().toISOString(),
        archived: false,
        // If recurrence pattern changes, previously-saved exceptions no longer
        // align with the new series — clear them. Otherwise keep them.
        exdates:
          initial && initial.rrule === rrule ? initial.exdates : [],
      };
      if (initial) await editTask(task);
      else await addTask(task);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!initial) return;
    await removeTask(initial.id);
    setConfirmingDelete(false);
    onClose();
  }

  async function handleRecurringDelete(choice: DeleteRecurringChoice) {
    if (!initial || !occurrenceAt) return;
    const iso = occurrenceAt.toISOString();
    if (choice === "only-this") {
      await skipOccurrence(initial.id, iso);
    } else if (choice === "this-and-future") {
      await endRecurrenceAt(initial.id, iso);
    } else {
      await removeTask(initial.id);
    }
    setRecurringDeleteOpen(false);
    onClose();
  }

  return (
    <>
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            {t("task_form.title")}
          </label>
          <input
            type="text"
            value={title}
            autoFocus
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-md focus:border-brand-500 focus:outline-none"
            placeholder={t("task_form.title_placeholder")}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            {t("task_form.notes")}
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="w-full px-3 py-2 border border-slate-200 rounded-md focus:border-brand-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {t("task_form.estimated")}
            </label>
            <input
              type="number"
              min={0}
              max={20}
              value={pomodoros}
              onChange={(e) => setPomodoros(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-200 rounded-md focus:border-brand-500 focus:outline-none"
            />
            <p className="text-xs text-slate-500 mt-1">
              {t("task_form.estimated_hint")}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {t("task_form.due_by")}
            </label>
            <input
              type="date"
              value={dueBy}
              onChange={(e) => setDueBy(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-md focus:border-brand-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            {t("task_form.recurrence")}
          </label>
          <RecurrencePicker value={recurrence} onChange={setRecurrence} />
        </div>

        {recurring && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {t("task_form.first_occurrence")}
            </label>
            <input
              type="datetime-local"
              value={scheduled}
              onChange={(e) => setScheduled(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-md focus:border-brand-500 focus:outline-none"
            />
          </div>
        )}

        {!recurring && (
          <div className="flex items-start gap-2 bg-slate-50 border border-slate-200 rounded-md px-3 py-2">
            <input
              type="checkbox"
              id="schedule-now"
              checked={scheduledEnabled}
              onChange={(e) => setScheduledEnabled(e.target.checked)}
              className="mt-1"
            />
            <div className="flex-1">
              <label htmlFor="schedule-now" className="text-sm text-slate-700 cursor-pointer">
                {t("task_form.assign_date")}
              </label>
              {scheduledEnabled && (
                <input
                  type="datetime-local"
                  value={scheduled}
                  onChange={(e) => setScheduled(e.target.value)}
                  className="w-full mt-2 px-3 py-2 border border-slate-200 rounded-md focus:border-brand-500 focus:outline-none text-sm"
                />
              )}
            </div>
          </div>
        )}

        <div className="flex justify-between pt-2">
          {initial ? (
            <button
              type="button"
              onClick={() =>
                isRecurringDelete
                  ? setRecurringDeleteOpen(true)
                  : setConfirmingDelete(true)
              }
              className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-md"
            >
              {t("common.delete")}
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-md"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={saving || !title.trim()}
              className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-md disabled:opacity-50"
            >
              {initial ? t("common.save") : t("common.create")}
            </button>
          </div>
        </div>
      </form>

      <ConfirmModal
        open={confirmingDelete}
        title={t("task_form.delete_confirm.title")}
        message={t("task_form.delete_confirm.message", {
          title: initial?.title ?? "",
        })}
        confirmLabel={t("common.delete")}
        danger
        onConfirm={handleDelete}
        onCancel={() => setConfirmingDelete(false)}
      />

      <DeleteRecurringDialog
        open={recurringDeleteOpen}
        taskTitle={initial?.title ?? ""}
        occurrenceAt={occurrenceAt ?? null}
        onConfirm={handleRecurringDelete}
        onCancel={() => setRecurringDeleteOpen(false)}
      />
    </>
  );
}
