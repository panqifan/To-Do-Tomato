-- v2: scheduled_at nullable, add due_by and estimated_pomodoros
CREATE TABLE IF NOT EXISTS tasks_new (
  id                  TEXT PRIMARY KEY,
  title               TEXT NOT NULL,
  notes               TEXT,
  estimated_min       INTEGER NOT NULL DEFAULT 25,
  estimated_pomodoros INTEGER NOT NULL DEFAULT 1,
  scheduled_at        TEXT,
  due_by              TEXT,
  rrule               TEXT,
  created_at          TEXT NOT NULL DEFAULT (datetime('now')),
  archived            INTEGER NOT NULL DEFAULT 0
);

INSERT INTO tasks_new (id, title, notes, estimated_min, estimated_pomodoros, scheduled_at, due_by, rrule, created_at, archived)
SELECT
  id,
  title,
  notes,
  estimated_min,
  CASE
    WHEN estimated_min <= 25 THEN 1
    ELSE (estimated_min + 24) / 25
  END AS estimated_pomodoros,
  scheduled_at,
  NULL AS due_by,
  rrule,
  created_at,
  archived
FROM tasks;

DROP TABLE tasks;
ALTER TABLE tasks_new RENAME TO tasks;

CREATE INDEX IF NOT EXISTS idx_tasks_scheduled
  ON tasks(scheduled_at) WHERE archived = 0;
CREATE INDEX IF NOT EXISTS idx_tasks_inbox
  ON tasks(archived) WHERE scheduled_at IS NULL AND archived = 0;
