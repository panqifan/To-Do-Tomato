import { create } from "zustand";
import type { Task, TaskCompletion } from "../../shared/types";
import {
  listTasks,
  insertTask,
  updateTask as dbUpdateTask,
  deleteTask as dbDeleteTask,
  scheduleTask as dbScheduleTask,
  listCompletionsInRange,
  markCompletion,
  unmarkCompletion,
} from "../../shared/db/client";
import { endOfDay, startOfDay, startOfMonth, endOfMonth } from "date-fns";
import { truncateRRuleBefore } from "../../shared/lib/recurrence";

type TaskStore = {
  tasks: Task[];
  completions: TaskCompletion[];
  loaded: boolean;
  loadAll: () => Promise<void>;
  loadCompletionsForRange: (from: Date, to: Date) => Promise<void>;
  addTask: (t: Task) => Promise<void>;
  editTask: (t: Task) => Promise<void>;
  removeTask: (id: string) => Promise<void>;
  scheduleTask: (id: string, when: Date | null) => Promise<void>;
  /** Skip one occurrence of a recurring task (adds it to exdates). */
  skipOccurrence: (taskId: string, occurrenceIso: string) => Promise<void>;
  /** Truncate a recurring task so it no longer produces occurrences from the given
   * date onward (inclusive). If this removes the entire series, the task is deleted. */
  endRecurrenceAt: (taskId: string, occurrenceIso: string) => Promise<void>;
  toggleComplete: (
    taskId: string,
    occurrenceIso: string,
    actualMin: number | null
  ) => Promise<void>;
};

export const useTaskStore = create<TaskStore>((set, get) => ({
  tasks: [],
  completions: [],
  loaded: false,

  async loadAll() {
    const tasks = await listTasks();
    set({ tasks, loaded: true });
    const today = new Date();
    // Load completions for the current month to cover both today and month view
    await get().loadCompletionsForRange(
      startOfMonth(today),
      endOfMonth(today)
    );
    // And today specifically (superset — already covered, but explicit)
    await get().loadCompletionsForRange(startOfDay(today), endOfDay(today));
  },

  async loadCompletionsForRange(from, to) {
    const completions = await listCompletionsInRange(
      from.toISOString(),
      to.toISOString()
    );
    set({ completions });
  },

  async addTask(task) {
    await insertTask(task);
    set({ tasks: [...get().tasks, task] });
  },

  async editTask(task) {
    await dbUpdateTask(task);
    set({
      tasks: get().tasks.map((t) => (t.id === task.id ? task : t)),
    });
  },

  async removeTask(id) {
    await dbDeleteTask(id);
    set({
      tasks: get().tasks.filter((t) => t.id !== id),
      completions: get().completions.filter((c) => c.taskId !== id),
    });
  },

  async skipOccurrence(id, occurrenceIso) {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;
    if (task.exdates.includes(occurrenceIso)) return;
    const next: Task = { ...task, exdates: [...task.exdates, occurrenceIso] };
    await dbUpdateTask(next);
    set({
      tasks: get().tasks.map((t) => (t.id === id ? next : t)),
      completions: get().completions.filter(
        (c) => !(c.taskId === id && c.occurrenceAt === occurrenceIso)
      ),
    });
  },

  async endRecurrenceAt(id, occurrenceIso) {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;
    if (!task.rrule || !task.scheduledAt) {
      // nothing to truncate — just delete
      await dbDeleteTask(id);
      set({
        tasks: get().tasks.filter((t) => t.id !== id),
        completions: get().completions.filter((c) => c.taskId !== id),
      });
      return;
    }
    const occurrenceDate = new Date(occurrenceIso);
    const newRRule = truncateRRuleBefore(
      task.rrule,
      new Date(task.scheduledAt),
      occurrenceDate
    );
    if (newRRule === null) {
      // Truncating removes the entire series → delete the task entirely
      await dbDeleteTask(id);
      set({
        tasks: get().tasks.filter((t) => t.id !== id),
        completions: get().completions.filter((c) => c.taskId !== id),
      });
      return;
    }
    // Also drop any exdates and completions that fall on/after the cut-off
    const cutoff = occurrenceDate.getTime();
    const newExdates = task.exdates.filter(
      (iso) => new Date(iso).getTime() < cutoff
    );
    const next: Task = { ...task, rrule: newRRule, exdates: newExdates };
    await dbUpdateTask(next);
    set({
      tasks: get().tasks.map((t) => (t.id === id ? next : t)),
      completions: get().completions.filter(
        (c) =>
          !(
            c.taskId === id &&
            new Date(c.occurrenceAt).getTime() >= cutoff
          )
      ),
    });
  },

  async scheduleTask(id, when) {
    const iso = when ? when.toISOString() : null;
    await dbScheduleTask(id, iso);
    set({
      tasks: get().tasks.map((t) =>
        t.id === id ? { ...t, scheduledAt: iso } : t
      ),
    });
  },

  async toggleComplete(taskId, occurrenceIso, actualMin) {
    const existing = get().completions.find(
      (c) => c.taskId === taskId && c.occurrenceAt === occurrenceIso
    );
    if (existing) {
      await unmarkCompletion(taskId, occurrenceIso);
      set({
        completions: get().completions.filter(
          (c) => !(c.taskId === taskId && c.occurrenceAt === occurrenceIso)
        ),
      });
    } else {
      await markCompletion(taskId, occurrenceIso, actualMin);
      set({
        completions: [
          ...get().completions,
          {
            id: Date.now(),
            taskId,
            occurrenceAt: occurrenceIso,
            completedAt: new Date().toISOString(),
            actualMin,
          },
        ],
      });
    }
  },
}));
