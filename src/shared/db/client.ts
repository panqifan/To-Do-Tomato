import Database from "@tauri-apps/plugin-sql";
import type { Task, TaskCompletion } from "../types";

let dbPromise: Promise<Database> | null = null;

function getDb(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = Database.load("sqlite:todo.db");
  }
  return dbPromise;
}

type TaskRow = {
  id: string;
  title: string;
  notes: string | null;
  estimated_min: number;
  estimated_pomodoros: number;
  scheduled_at: string | null;
  due_by: string | null;
  rrule: string | null;
  created_at: string;
  archived: number;
  exdates: string | null;
};

type CompletionRow = {
  id: number;
  task_id: string;
  occurrence_at: string;
  completed_at: string;
  actual_min: number | null;
};

function mapTask(row: TaskRow): Task {
  let exdates: string[] = [];
  if (row.exdates) {
    try {
      const parsed = JSON.parse(row.exdates);
      if (Array.isArray(parsed)) {
        exdates = parsed.filter((x): x is string => typeof x === "string");
      }
    } catch {
      // malformed, keep empty
    }
  }
  return {
    id: row.id,
    title: row.title,
    notes: row.notes,
    estimatedPomodoros: row.estimated_pomodoros ?? 1,
    scheduledAt: row.scheduled_at,
    dueBy: row.due_by,
    rrule: row.rrule,
    createdAt: row.created_at,
    archived: row.archived === 1,
    exdates,
  };
}

function mapCompletion(row: CompletionRow): TaskCompletion {
  return {
    id: row.id,
    taskId: row.task_id,
    occurrenceAt: row.occurrence_at,
    completedAt: row.completed_at,
    actualMin: row.actual_min,
  };
}

export async function listTasks(): Promise<Task[]> {
  const db = await getDb();
  const rows = await db.select<TaskRow[]>(
    `SELECT * FROM tasks WHERE archived = 0
     ORDER BY scheduled_at IS NULL, scheduled_at ASC, created_at ASC`
  );
  return rows.map(mapTask);
}

function serializeExdates(exdates: string[]): string | null {
  return exdates.length > 0 ? JSON.stringify(exdates) : null;
}

export async function insertTask(task: Task): Promise<void> {
  const db = await getDb();
  // estimated_min kept for backward compat: store a reasonable approximation
  // (updated by client later if user changes pomodoro duration — approximate only).
  const estMin = Math.max(1, task.estimatedPomodoros * 25);
  await db.execute(
    `INSERT INTO tasks
       (id, title, notes, estimated_min, estimated_pomodoros, scheduled_at, due_by, rrule, archived, exdates)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [
      task.id,
      task.title,
      task.notes,
      estMin,
      task.estimatedPomodoros,
      task.scheduledAt,
      task.dueBy,
      task.rrule,
      task.archived ? 1 : 0,
      serializeExdates(task.exdates),
    ]
  );
}

export async function updateTask(task: Task): Promise<void> {
  const db = await getDb();
  const estMin = Math.max(1, task.estimatedPomodoros * 25);
  await db.execute(
    `UPDATE tasks
        SET title = $1,
            notes = $2,
            estimated_min = $3,
            estimated_pomodoros = $4,
            scheduled_at = $5,
            due_by = $6,
            rrule = $7,
            exdates = $8
      WHERE id = $9`,
    [
      task.title,
      task.notes,
      estMin,
      task.estimatedPomodoros,
      task.scheduledAt,
      task.dueBy,
      task.rrule,
      serializeExdates(task.exdates),
      task.id,
    ]
  );
}

export async function deleteTask(id: string): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM tasks WHERE id = $1", [id]);
}

export async function archiveTask(id: string): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE tasks SET archived = 1 WHERE id = $1", [id]);
}

export async function scheduleTask(id: string, when: string | null): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE tasks SET scheduled_at = $1 WHERE id = $2", [when, id]);
}

export async function listCompletionsInRange(
  fromIso: string,
  toIso: string
): Promise<TaskCompletion[]> {
  const db = await getDb();
  const rows = await db.select<CompletionRow[]>(
    `SELECT * FROM task_completions
     WHERE occurrence_at >= $1 AND occurrence_at <= $2`,
    [fromIso, toIso]
  );
  return rows.map(mapCompletion);
}

export async function markCompletion(
  taskId: string,
  occurrenceIso: string,
  actualMin: number | null
): Promise<void> {
  const db = await getDb();
  await db.execute(
    `INSERT INTO task_completions (task_id, occurrence_at, completed_at, actual_min)
     VALUES ($1, $2, datetime('now'), $3)
     ON CONFLICT(task_id, occurrence_at) DO UPDATE SET
       completed_at = excluded.completed_at,
       actual_min   = excluded.actual_min`,
    [taskId, occurrenceIso, actualMin]
  );
}

export async function unmarkCompletion(
  taskId: string,
  occurrenceIso: string
): Promise<void> {
  const db = await getDb();
  await db.execute(
    "DELETE FROM task_completions WHERE task_id = $1 AND occurrence_at = $2",
    [taskId, occurrenceIso]
  );
}
