-- Idempotent migration for Module 17: Advanced Smart Campus Features
-- Extends existing tables without duplicating attendance, timetable, exams, fees, library_books, placement, or events.

-- P2: QR-based Faculty-Controlled Attendance Sessions
CREATE TABLE IF NOT EXISTS qr_attendance_sessions (
  id SERIAL PRIMARY KEY,
  teacher_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
  semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
  section VARCHAR(20) NOT NULL,
  subject VARCHAR(150) NOT NULL,
  class_type VARCHAR(10) NOT NULL DEFAULT 'theory' CHECK (class_type IN ('theory', 'practical')),
  session_date DATE NOT NULL DEFAULT CURRENT_DATE,
  token VARCHAR(120) NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_qr_att_sessions_active ON qr_attendance_sessions (is_active, expires_at DESC);

-- P4: Exam Hall Tickets / Seat Allocation & Marks Correction Requests
CREATE TABLE IF NOT EXISTS exam_hall_tickets (
  id SERIAL PRIMARY KEY,
  exam_id INTEGER NOT NULL REFERENCES examinations(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  hall_ticket_no VARCHAR(60) NOT NULL UNIQUE,
  room_number VARCHAR(40) NOT NULL,
  seat_number VARCHAR(20) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'revoked')),
  attendance_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (attendance_status IN ('pending', 'present', 'absent')),
  issued_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (exam_id, student_id)
);

CREATE TABLE IF NOT EXISTS marks_correction_requests (
  id SERIAL PRIMARY KEY,
  exam_id INTEGER NOT NULL REFERENCES examinations(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  requested_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  current_marks NUMERIC(6,2) NULL,
  requested_marks NUMERIC(6,2) NOT NULL CHECK (requested_marks >= 0),
  reason TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  review_remarks TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- P6: Fee Scholarships & Concessions Approval Workflow
CREATE TABLE IF NOT EXISTS fee_concessions (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  concession_type VARCHAR(40) NOT NULL CHECK (concession_type IN ('scholarship', 'merit', 'financial_aid', 'installment_plan')),
  amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  reason TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  review_remarks TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- P8: Smart Library Issue/Return & Reservations
CREATE TABLE IF NOT EXISTS library_transactions (
  id SERIAL PRIMARY KEY,
  book_id INTEGER NOT NULL REFERENCES library_books(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE NOT NULL,
  return_date DATE NULL,
  fine_amount NUMERIC(8,2) NOT NULL DEFAULT 0 CHECK (fine_amount >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'returned', 'overdue')),
  issued_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS library_reservations (
  id SERIAL PRIMARY KEY,
  book_id INTEGER NOT NULL REFERENCES library_books(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'fulfilled', 'cancelled')),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (book_id, user_id, status)
);

-- P9: Multi-Role Campus Helpdesk & Grievance Escalation
CREATE TABLE IF NOT EXISTS helpdesk_tickets (
  id SERIAL PRIMARY KEY,
  requester_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  requester_role VARCHAR(20) NOT NULL,
  category VARCHAR(50) NOT NULL CHECK (category IN ('academic', 'it_support', 'hostel', 'transport', 'fees', 'grievance', 'general')),
  priority VARCHAR(15) NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  subject VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  is_confidential BOOLEAN NOT NULL DEFAULT false,
  assigned_department_id INTEGER NULL REFERENCES departments(id) ON DELETE SET NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'escalated', 'resolved', 'closed')),
  escalation_level INTEGER NOT NULL DEFAULT 0 CHECK (escalation_level BETWEEN 0 AND 3),
  resolution_notes TEXT NULL,
  handled_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_helpdesk_requester ON helpdesk_tickets (requester_id, created_at DESC);

-- P10: Smart Transport Management
CREATE TABLE IF NOT EXISTS transport_routes (
  id SERIAL PRIMARY KEY,
  route_code VARCHAR(30) NOT NULL UNIQUE,
  route_name VARCHAR(150) NOT NULL,
  stops JSONB NOT NULL DEFAULT '[]'::jsonb,
  vehicle_number VARCHAR(40) NOT NULL,
  driver_name VARCHAR(100) NOT NULL,
  driver_phone VARCHAR(20) NULL,
  capacity INTEGER NOT NULL DEFAULT 40 CHECK (capacity > 0),
  monthly_fee NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (monthly_fee >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS transport_allocations (
  id SERIAL PRIMARY KEY,
  route_id INTEGER NOT NULL REFERENCES transport_routes(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  stop_name VARCHAR(120) NOT NULL,
  fee_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (fee_status IN ('paid', 'pending', 'exempt')),
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- P11: Hostel Management
CREATE TABLE IF NOT EXISTS hostel_rooms (
  id SERIAL PRIMARY KEY,
  hostel_name VARCHAR(100) NOT NULL,
  room_number VARCHAR(30) NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 2 CHECK (capacity > 0),
  monthly_fee NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (monthly_fee >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'full', 'maintenance')),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (hostel_name, room_number)
);

CREATE TABLE IF NOT EXISTS hostel_allocations (
  id SERIAL PRIMARY KEY,
  room_id INTEGER NOT NULL REFERENCES hostel_rooms(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  fee_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (fee_status IN ('paid', 'pending')),
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'vacated')),
  allocated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hostel_requests (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  request_type VARCHAR(20) NOT NULL CHECK (request_type IN ('leave', 'visitor', 'maintenance')),
  details TEXT NOT NULL,
  from_date DATE NULL,
  to_date DATE NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'resolved')),
  reviewed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  review_remarks TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- P14: Polls & Surveys
CREATE TABLE IF NOT EXISTS campus_polls (
  id SERIAL PRIMARY KEY,
  question VARCHAR(250) NOT NULL,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  target_role VARCHAR(20) NOT NULL DEFAULT 'all',
  created_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS campus_poll_votes (
  id SERIAL PRIMARY KEY,
  poll_id INTEGER NOT NULL REFERENCES campus_polls(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  selected_option VARCHAR(200) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (poll_id, user_id)
);

-- P4/P7/P12 Extensions on existing tables (idempotent)
ALTER TABLE student_service_requests
  DROP CONSTRAINT IF EXISTS student_service_requests_service_type_check;
ALTER TABLE student_service_requests
  ADD CONSTRAINT student_service_requests_service_type_check
  CHECK (service_type IN ('leave', 'complaint', 'bonafide', 'id_card', 'character_certificate', 'transfer_certificate'));

ALTER TABLE placement_applications
  ADD COLUMN IF NOT EXISTS interview_date TIMESTAMP NULL,
  ADD COLUMN IF NOT EXISTS interview_mode VARCHAR(40) NULL,
  ADD COLUMN IF NOT EXISTS interview_location VARCHAR(150) NULL;

INSERT INTO system_settings (setting_key, setting_value, category)
VALUES ('library_policy', '{"daily_fine_inr":5,"default_loan_days":14}'::jsonb, 'library')
ON CONFLICT (setting_key) DO NOTHING;
