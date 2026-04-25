import { useMemo, useState } from "react";
import { Calendar, dateFnsLocalizer, Views } from "react-big-calendar";
import { format, parse, startOfWeek, getDay, startOfMonth, endOfMonth } from "date-fns";
import { it, enUS, zhCN } from "date-fns/locale";
import { useTaskStore } from "../tasks/taskStore";
import { expandTask } from "../../shared/lib/recurrence";
import { Modal } from "../../shared/ui/Modal";
import { TaskForm } from "../tasks/TaskForm";
import type { Task } from "../../shared/types";
import { useT, useI18nStore } from "../../shared/i18n/i18nStore";
import "react-big-calendar/lib/css/react-big-calendar.css";

const locales = { it, en: enUS, zh: zhCN };
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: (date: Date) => startOfWeek(date, { weekStartsOn: 1 }),
  getDay,
  locales,
});

type CalEvent = {
  id: string;
  title: string;
  start: Date;
  end: Date;
  resource: { task: Task };
};

export function MonthView() {
  const t = useT();
  const locale = useI18nStore((s) => s.locale);
  const tasks = useTaskStore((s) => s.tasks);
  const [date, setDate] = useState(new Date());
  const [editing, setEditing] = useState<{ task: Task; occurrenceAt: Date } | null>(
    null
  );
  const [creatingOn, setCreatingOn] = useState<Date | null>(null);

  const messages = useMemo(
    () => ({
      next: "›",
      previous: "‹",
      today: t("common.today"),
      month: t("calendar.month"),
      week: t("calendar.week"),
      day: t("calendar.day"),
      agenda: t("calendar.agenda"),
      noEventsInRange: t("calendar.no_events"),
    }),
    [t]
  );

  const events = useMemo<CalEvent[]>(() => {
    const from = startOfMonth(date);
    const to = endOfMonth(date);
    const list: CalEvent[] = [];
    for (const task of tasks) {
      const dates = expandTask(task, from, to);
      for (const at of dates) {
        // Approximate duration using 25-min reference (actual depends on
        // user's pomodoro settings, but calendar blocks are visual only).
        const durationMin = task.estimatedPomodoros * 25;
        const end = new Date(at.getTime() + durationMin * 60 * 1000);
        list.push({
          id: `${task.id}-${at.toISOString()}`,
          title: task.title,
          start: at,
          end,
          resource: { task },
        });
      }
    }
    return list;
  }, [tasks, date]);

  return (
    <div className="p-6 h-[calc(100vh-64px)] flex flex-col">
      <h1 className="text-3xl font-bold text-slate-800 mb-4">
        {t("calendar.title")}
      </h1>
      <div className="flex-1 bg-white rounded-xl border border-slate-200 p-4 overflow-hidden">
        <Calendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          views={[Views.MONTH]}
          defaultView={Views.MONTH}
          date={date}
          onNavigate={setDate}
          culture={locale}
          messages={messages}
          onSelectEvent={(e) => {
            const ev = e as CalEvent;
            setEditing({ task: ev.resource.task, occurrenceAt: ev.start });
          }}
          onSelectSlot={(slot) => setCreatingOn(slot.start as Date)}
          selectable
          style={{ height: "100%" }}
          eventPropGetter={() => ({
            style: {
              backgroundColor: "#5170ff",
              border: "none",
              borderRadius: "4px",
              fontSize: "12px",
              padding: "2px 6px",
            },
          })}
        />
      </div>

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

      <Modal
        open={creatingOn !== null}
        title={t("task_form.modal.new")}
        onClose={() => setCreatingOn(null)}
      >
        {creatingOn && (
          <TaskForm
            defaultScheduledAt={creatingOn}
            onClose={() => setCreatingOn(null)}
          />
        )}
      </Modal>
    </div>
  );
}
