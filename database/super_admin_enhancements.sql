-- Idempotent migration for Module 15: Super Admin Portal
-- Adds system_settings, role_permissions, super_admin_profiles, and super_admin_audit_logs.

CREATE TABLE IF NOT EXISTS system_settings (
  id SERIAL PRIMARY KEY,
  setting_key VARCHAR(100) NOT NULL UNIQUE,
  setting_value JSONB NOT NULL DEFAULT '{}'::jsonb,
  category VARCHAR(50) NOT NULL DEFAULT 'general',
  updated_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS role_permissions (
  id SERIAL PRIMARY KEY,
  role_name VARCHAR(40) NOT NULL UNIQUE,
  display_name VARCHAR(80) NOT NULL,
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS super_admin_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  employee_id VARCHAR(50) NULL,
  designation VARCHAR(100) NOT NULL DEFAULT 'Super Administrator',
  phone VARCHAR(25) NULL,
  office_location VARCHAR(150) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS super_admin_audit_logs (
  id SERIAL PRIMARY KEY,
  admin_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action VARCHAR(80) NOT NULL,
  target_type VARCHAR(50) NOT NULL,
  target_id INTEGER NULL,
  details JSONB NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_super_admin_audit_created
  ON super_admin_audit_logs (created_at DESC);

INSERT INTO system_settings (setting_key, setting_value, category)
VALUES
  ('institution_profile', '{"name":"ITM Gwalior — Smart Campus","code":"ITMG","address":"Gwalior, Madhya Pradesh","email":"info@smartcampus.com","phone":"+91-751-0000000"}'::jsonb, 'institution'),
  ('academic_session', '{"current_session":"2026-27","active_semester_cycle":"Odd/Even","min_attendance_pct":75}'::jsonb, 'academic'),
  ('security_policies', '{"min_password_length":6,"allow_self_registration":false,"audit_logging_enabled":true}'::jsonb, 'security'),
  ('notification_prefs', '{"email_alerts":false,"in_app_alerts":true,"exam_publish_notify":true}'::jsonb, 'notifications')
ON CONFLICT (setting_key) DO NOTHING;

INSERT INTO role_permissions (role_name, display_name, permissions)
VALUES
  ('super_admin', 'Super Admin', '["manage_users","manage_roles","manage_institution","manage_departments","manage_academics","view_finance","manage_approvals","manage_notices","view_reports","manage_settings","view_audit_logs"]'::jsonb),
  ('director', 'Director', '["view_institution","view_departments","view_leadership","view_faculty","view_students","view_academics","view_finance","review_approvals","manage_notices","view_reports"]'::jsonb),
  ('dean', 'Dean', '["view_assigned_departments","view_hods","view_faculty","view_students","view_academics","view_exams","review_approvals","manage_notices","view_reports"]'::jsonb),
  ('hod', 'HOD', '["view_department","manage_department_timetable","manage_department_exams","review_department_leaves","manage_department_notices","view_department_reports"]'::jsonb),
  ('teacher', 'Teacher', '["mark_attendance","manage_assignments","manage_academic_resources","enter_exam_marks","view_timetable"]'::jsonb),
  ('student', 'Student', '["view_dashboard","view_attendance","view_timetable","submit_assignments","view_published_results","view_fees","submit_services"]'::jsonb),
  ('parent', 'Parent', '["view_linked_children","view_child_attendance","view_child_results","view_child_fees"]'::jsonb),
  ('college_admin', 'College Admin', '["manage_users","view_students","view_faculty","manage_notices","view_reports"]'::jsonb)
ON CONFLICT (role_name) DO NOTHING;
