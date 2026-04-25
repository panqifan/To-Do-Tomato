CREATE TABLE IF NOT EXISTS tasks (
  id            TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  notes         TEXT,
  estimated_min INTEGER NOT NULL,
  scheduled_at  TEXT NOT NULL,
  rrule         TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  archived      INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS task_completions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id       TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  occurrence_at TEXT NOT NULL,
  completed_at  TEXT NOT NULL,
  actual_min    INTEGER,
  UNIQUE(task_id, occurrence_at)
);

CREATE INDEX IF NOT EXISTS idx_tasks_scheduled
  ON tasks(scheduled_at) WHERE archived = 0;

CREATE INDEX IF NOT EXISTS idx_completions_task
  ON task_completions(task_id);
