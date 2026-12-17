-- =============================================
-- SMART CAMPUS - Module 02 P2: Attendance Enhancements
-- Idempotent migration: performance indexes, request fields,
-- withdrawal status, and auditable attendance_adjustments table.
-- =============================================

-- 1. Performance Indexes (non-duplicative composite indexes)
CREATE INDEX IF NOT EXISTS idx_attendance_student_sem_date
  ON attendance (student_id, semester, date DESC);

CREATE INDEX IF NOT EXISTS idx_att_requests_student_created
  ON attendance_requests (student_id, created_at DESC);

-- 2. Reconcile & extend attendance_requests schema safely
ALTER TABLE attendance_requests
  ADD COLUMN IF NOT EXISTS subject VARCHAR(150),
  ADD COLUMN IF NOT EXISTS class_type VARCHAR(10),
  ADD COLUMN IF NOT EXISTS semester INTEGER,
  ADD COLUMN IF NOT EXISTS withdrawn_at TIMESTAMP;

-- Replace legacy status check so 'withdrawn' is permitted
ALTER TABLE attendance_requests
  DROP CONSTRAINT IF EXISTS attendance_requests_status_check;

ALTER TABLE attendance_requests
  ADD CONSTRAINT attendance_requests_status_check
  CHECK (status IN ('pending', 'approved', 'rejected', 'withdrawn'));

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'attendance_requests'::regclass
      AND conname = 'attendance_requests_class_type_check'
  ) THEN
    ALTER TABLE attendance_requests
      ADD CONSTRAINT attendance_requests_class_type_check
      CHECK (class_type IS NULL OR class_type IN ('theory', 'practical'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'attendance_requests'::regclass
      AND conname = 'attendance_requests_semester_check'
  ) THEN
    ALTER TABLE attendance_requests
      ADD CONSTRAINT attendance_requests_semester_check
      CHECK (semester IS NULL OR semester BETWEEN 1 AND 8);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'attendance_requests'::regclass
      AND conname = 'attendance_requests_no_of_classes_check'
  ) THEN
    ALTER TABLE attendance_requests
      ADD CONSTRAINT attendance_requests_no_of_classes_check
      CHECK (no_of_classes > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'attendance_requests'::regclass
      AND conname = 'attendance_requests_no_of_days_check'
  ) THEN
    ALTER TABLE attendance_requests
      ADD CONSTRAINT attendance_requests_no_of_days_check
      CHECK (no_of_days IS NULL OR no_of_days > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'attendance_requests'::regclass
      AND conname = 'attendance_requests_date_range_check'
  ) THEN
    ALTER TABLE attendance_requests
      ADD CONSTRAINT attendance_requests_date_range_check
      CHECK (to_date >= from_date);
  END IF;

  -- Enforce NOT NULL on new fields only if no legacy NULL rows exist
  IF NOT EXISTS (
    SELECT 1 FROM attendance_requests
    WHERE subject IS NULL OR class_type IS NULL OR semester IS NULL
  ) THEN
    ALTER TABLE attendance_requests
      ALTER COLUMN subject SET NOT NULL,
      ALTER COLUMN class_type SET DEFAULT 'theory',
      ALTER COLUMN class_type SET NOT NULL,
      ALTER COLUMN semester SET NOT NULL;
  END IF;
END $$;

-- 3. Auditable attendance adjustments table (never mutates historical attendance rows)
CREATE TABLE IF NOT EXISTS attendance_adjustments (
  id SERIAL PRIMARY KEY,
  request_id INTEGER NOT NULL REFERENCES attendance_requests(id) ON DELETE RESTRICT,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  department_id INTEGER REFERENCES departments(id) ON DELETE RESTRICT,
  semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
  subject VARCHAR(150) NOT NULL,
  class_type VARCHAR(10) NOT NULL CHECK (class_type IN ('theory', 'practical')),
  classes_added INTEGER NOT NULL CHECK (classes_added > 0),
  status VARCHAR(20) NOT NULL DEFAULT 'approved' CHECK (status IN ('approved', 'revoked')),
  approved_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  approved_at TIMESTAMP NOT NULL DEFAULT NOW(),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_attendance_adjustments_request UNIQUE (request_id)
);

CREATE INDEX IF NOT EXISTS idx_att_adjustments_student_sem_subj
  ON attendance_adjustments (student_id, semester, subject, class_type);
