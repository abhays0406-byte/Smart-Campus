-- Idempotent migration for Module 12: Complete HOD Portal
-- Adds faculty_leave_requests and hod_audit_logs without altering existing records.

CREATE TABLE IF NOT EXISTS faculty_leave_requests (
  id SERIAL PRIMARY KEY,
  teacher_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
  leave_type VARCHAR(30) NOT NULL DEFAULT 'casual'
    CHECK (leave_type IN ('casual', 'sick', 'earned', 'academic', 'other')),
  from_date DATE NOT NULL,
  to_date DATE NOT NULL,
  reason TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  reviewed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  review_remarks TEXT NULL,
  reviewed_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_faculty_leave_dates CHECK (to_date >= from_date)
);

CREATE INDEX IF NOT EXISTS idx_faculty_leaves_dept_status
  ON faculty_leave_requests (department_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_faculty_leaves_teacher
  ON faculty_leave_requests (teacher_id, created_at DESC);

CREATE TABLE IF NOT EXISTS hod_audit_logs (
  id SERIAL PRIMARY KEY,
  hod_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
  action VARCHAR(80) NOT NULL,
  target_type VARCHAR(50) NOT NULL,
  target_id INTEGER NULL,
  details JSONB NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hod_audit_dept_created
  ON hod_audit_logs (department_id, created_at DESC);
