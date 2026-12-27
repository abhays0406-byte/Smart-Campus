-- Idempotent migration for Module 13: Dean Portal
-- Adds dean_departments, dean_profiles, and dean_audit_logs.

CREATE TABLE IF NOT EXISTS dean_departments (
  id SERIAL PRIMARY KEY,
  dean_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (dean_id, department_id)
);

CREATE INDEX IF NOT EXISTS idx_dean_departments_dean
  ON dean_departments (dean_id, department_id);

CREATE TABLE IF NOT EXISTS dean_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  employee_id VARCHAR(50) NULL,
  designation VARCHAR(100) NOT NULL DEFAULT 'Dean of Academics',
  phone VARCHAR(25) NULL,
  office_location VARCHAR(150) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dean_audit_logs (
  id SERIAL PRIMARY KEY,
  dean_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  department_id INTEGER NULL REFERENCES departments(id) ON DELETE SET NULL,
  action VARCHAR(80) NOT NULL,
  target_type VARCHAR(50) NOT NULL,
  target_id INTEGER NULL,
  details JSONB NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dean_audit_dean_created
  ON dean_audit_logs (dean_id, created_at DESC);
