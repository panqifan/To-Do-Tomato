-- v3: per-occurrence exceptions for recurring tasks
-- Stored as JSON array of ISO datetime strings. NULL = no exceptions.
ALTER TABLE tasks ADD COLUMN exdates TEXT;
