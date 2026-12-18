-- SMART CAMPUS — Module 06 (P2): Examination Management Database Foundation
-- Idempotent migration: safe to run multiple times without modifying existing data.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'examinations_semester_check') THEN
    ALTER TABLE examinations
      ADD CONSTRAINT examinations_semester_check CHECK (semester BETWEEN 1 AND 8);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'examinations_max_marks_check') THEN
    ALTER TABLE examinations
      ADD CONSTRAINT examinations_max_marks_check CHECK (max_marks > 0);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'examinations_time_order_check') THEN
    ALTER TABLE examinations
      ADD CONSTRAINT examinations_time_order_check
      CHECK (start_time IS NULL OR end_time IS NULL OR end_time > start_time);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'exam_results_marks_check') THEN
    ALTER TABLE exam_results
      ADD CONSTRAINT exam_results_marks_check
      CHECK (marks_obtained IS NULL OR marks_obtained >= 0);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_examinations_dept_sem_date
  ON examinations (department_id, semester, exam_date);

ALTER TABLE examinations
  ADD COLUMN IF NOT EXISTS results_published BOOLEAN NOT NULL DEFAULT false;
