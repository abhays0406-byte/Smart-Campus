-- =============================================
-- Attendance: Theory / Practical support
-- Run this once on existing databases
-- =============================================

ALTER TABLE attendance
  ADD COLUMN IF NOT EXISTS class_type VARCHAR(10) NOT NULL DEFAULT 'theory'
  CHECK (class_type IN ('theory', 'practical'));

-- Unique constraint ab class_type bhi include karta hai
-- (same subject ki theory + practical same din alag rahengi)
ALTER TABLE attendance
  DROP CONSTRAINT IF EXISTS attendance_student_id_subject_date_key;

ALTER TABLE attendance
  DROP CONSTRAINT IF EXISTS attendance_student_subject_type_date_key;

ALTER TABLE attendance
  ADD CONSTRAINT attendance_student_subject_type_date_key
  UNIQUE (student_id, subject, class_type, date);
