import { useMemo, useState } from "react";
import { useTaskStore } from "../tasks/taskStore";
import { TaskCard } from "../tasks/TaskCard";
import { Modal } from "../../shared/ui/Modal";
import { TaskForm } from "../tasks/TaskForm";
import type { Task } from "../../shared/types";
import { useTimerStore } from "../timer/timerStore";
import { useT } from "../../shared/i18n/i18nStore";

function toDateTimeLocal(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function ScheduleButton({ task }: { task: Task }) {
  const t = useT();
  const scheduleTask = useTaskStore((s) => s.scheduleTask);
  const startTimer = useTimerStore((s) => s.start);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(() => toDateTimeLocal(new Date()));

  return (
    <div className="flex gap-1">
      <button
        onClick={() => setOpen(true)}
        className="flex-shrink-0 px-3 py-1.5 text-sm bg-brand-50 text-brand-700 hover:bg-brand-100 rounded-md"
      >
        {t("inbox.schedule")}
      </button>
      <button
        onClick={() =>
          startTimer(task.id, `inbox:${task.id}`, task.title, task.estimatedPomodoros)
        }
        className="flex-shrink-0 px-3 py-1.5 text-sm bg-brand-500 hover:bg-brand-600 text-white rounded-md"
      >
        {t("inbox.start_now")}
      </button>

      <Modal
        open={open}
        title={t("inbox.schedule_dialog.title")}
        onClose={() => setOpen(false)}
      >
        <div className="space-y-3">
          <p className="text-sm text-slate-600">
            {t("inbox.schedule_dialog.prompt", { title: task.title })}
          </p>
          <input
            type="datetime-local"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-md focus:border-brand-500 focus:outline-none"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                now.setMinutes(now.getMinutes() + 5);
                setValue(toDateTimeLocal(now));
              }}
              className="px-3 py-1.5 text-xs bg-slate-100 hover:bg-slate-200 rounded-md text-slate-700"
            >
              {t("inbox.schedule_dialog.in_5_min")}
            </button>
            <button
              type="button"
              onClick={() => {
                const d = new Date();
                d.setHours(d.getHours() + 1, 0, 0, 0);
                setValue(toDateTimeLocal(d));
              }}
              className="px-3 py-1.5 text-xs bg-slate-100 hover:bg-slate-200 rounded-md text-slate-700"
            >
              {t("inbox.schedule_dialog.next_hour")}
            </button>
            <button
              type="button"
              onClick={() => {
                const d = new Date();
                d.setDate(d.getDate() + 1);
                d.setHours(9, 0, 0, 0);
                setValue(toDateTimeLocal(d));
              }}
              className="px-3 py-1.5 text-xs bg-slate-100 hover:bg-slate-200 rounded-md text-slate-700"
            >
              {t("inbox.schedule_dialog.tomorrow_9")}
            </button>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setOpen(false)}
              className="px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-md"
            >
              {t("common.cancel")}
            </button>
            <button
              onClick={async () => {
                await scheduleTask(task.id, new Date(value));
                setOpen(false);
              }}
              className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-md"
            >
              {t("inbox.schedule")}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function InboxView() {
  const t = useT();
  const tasks = useTaskStore((s) => s.tasks);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);

  const inbox = useMemo(
    () =>
      tasks.filter((task) => !task.scheduledAt && !task.archived && !task.rrule).sort((a, b) => {
        // overdue deadlines first, then by deadline, then by creation
        const da = a.dueBy ? new Date(a.dueBy).getTime() : Number.POSITIVE_INFINITY;
        const db = b.dueBy ? new Date(b.dueBy).getTime() : Number.POSITIVE_INFINITY;
        if (da !== db) return da - db;
        return a.createdAt.localeCompare(b.createdAt);
      }),
    [tasks]
  );

  return (
    <div className="max-w-3xl mx-auto p-6">
      <div className="flex items-baseline justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">{t("inbox.title")}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {t("inbox.subtitle", { count: inbox.length })}
          </p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-md font-medium"
        >
          {t("today.new_task")}
        </button>
      </div>

      {inbox.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <p className="text-lg mb-2">{t("inbox.empty.title")}</p>
          <p className="text-sm">{t("inbox.empty.subtitle")}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {inbox.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              occurrenceAt={null}
              completed={false}
              onEdit={() => setEditing(task)}
              trailing={<ScheduleButton task={task} />}
            />
          ))}
        </div>
      )}

      <Modal
        open={creating}
        title={t("task_form.modal.new")}
        onClose={() => setCreating(false)}
      >
        <TaskForm onClose={() => setCreating(false)} />
      </Modal>

      <Modal
        open={editing !== null}
        title={t("task_form.modal.edit")}
        onClose={() => setEditing(null)}
      >
        {editing && <TaskForm initial={editing} onClose={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}
