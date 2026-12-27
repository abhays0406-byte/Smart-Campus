-- Idempotent migration for Module 14: Complete Director Portal
-- Adds director_profiles and director_audit_logs.

CREATE TABLE IF NOT EXISTS director_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  employee_id VARCHAR(50) NULL,
  designation VARCHAR(100) NOT NULL DEFAULT 'Director',
  phone VARCHAR(25) NULL,
  office_location VARCHAR(150) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS director_audit_logs (
  id SERIAL PRIMARY KEY,
  director_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  department_id INTEGER NULL REFERENCES departments(id) ON DELETE SET NULL,
  action VARCHAR(80) NOT NULL,
  target_type VARCHAR(50) NOT NULL,
  target_id INTEGER NULL,
  details JSONB NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_director_audit_created
  ON director_audit_logs (director_id, created_at DESC);
