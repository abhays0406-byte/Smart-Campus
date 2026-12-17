-- SMART CAMPUS — Module 04 (P2): Timetable Management Database Foundation
-- Idempotent migration: safe to run multiple times without modifying existing data.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'timetable_semester_check') THEN
    ALTER TABLE timetable
      ADD CONSTRAINT timetable_semester_check CHECK (semester BETWEEN 1 AND 8);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'timetable_time_order_check') THEN
    ALTER TABLE timetable
      ADD CONSTRAINT timetable_time_order_check CHECK (end_time > start_time);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_timetable_cohort_day
  ON timetable (department_id, semester, section, day, start_time);

CREATE INDEX IF NOT EXISTS idx_timetable_teacher_day
  ON timetable (teacher_id, day, start_time);

ALTER TABLE student_profiles
  ADD COLUMN IF NOT EXISTS batch VARCHAR(10);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'student_profiles_batch_check') THEN
    ALTER TABLE student_profiles
      ADD CONSTRAINT student_profiles_batch_check CHECK (batch IS NULL OR batch IN ('B1', 'B2'));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS timetable_reminder_prefs (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  enabled BOOLEAN NOT NULL DEFAULT true,
  lead_minutes INTEGER NOT NULL DEFAULT 15 CHECK (lead_minutes BETWEEN 5 AND 120),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
