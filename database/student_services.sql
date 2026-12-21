-- Module 10: Student Services (Idempotent Migration)

CREATE TABLE IF NOT EXISTS student_service_requests (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  department_id INTEGER NULL REFERENCES departments(id) ON DELETE SET NULL,
  service_type VARCHAR(30) NOT NULL
    CHECK (service_type IN ('leave', 'complaint', 'bonafide', 'id_card')),
  title VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  details JSONB NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_review', 'approved', 'rejected', 'resolved', 'cancelled')),
  reviewed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  review_remarks TEXT NULL,
  reviewed_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_service_requests_student_created
  ON student_service_requests (student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_service_requests_dept_type_status
  ON student_service_requests (department_id, service_type, status);

CREATE TABLE IF NOT EXISTS service_request_attachments (
  id SERIAL PRIMARY KEY,
  request_id INTEGER NOT NULL REFERENCES student_service_requests(id) ON DELETE CASCADE,
  file_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size INTEGER NOT NULL CHECK (file_size > 0 AND file_size <= 5242880),
  file_data BYTEA NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS library_books (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  author VARCHAR(150) NOT NULL,
  isbn VARCHAR(40) NULL UNIQUE,
  category VARCHAR(80) NOT NULL DEFAULT 'General',
  total_copies INTEGER NOT NULL DEFAULT 1 CHECK (total_copies >= 0),
  available_copies INTEGER NOT NULL DEFAULT 1 CHECK (available_copies >= 0),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS campus_events (
  id SERIAL PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  description TEXT NULL,
  event_date TIMESTAMP NOT NULL,
  venue VARCHAR(150) NULL,
  department_id INTEGER NULL REFERENCES departments(id) ON DELETE SET NULL,
  max_participants INTEGER NULL CHECK (max_participants IS NULL OR max_participants > 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_clubs (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  description TEXT NULL,
  category VARCHAR(60) NOT NULL DEFAULT 'Technical',
  coordinator_id INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS event_registrations (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES campus_events(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'registered' CHECK (status IN ('registered', 'cancelled')),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (event_id, student_id)
);

CREATE TABLE IF NOT EXISTS club_memberships (
  id SERIAL PRIMARY KEY,
  club_id INTEGER NOT NULL REFERENCES student_clubs(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (club_id, student_id)
);

CREATE TABLE IF NOT EXISTS placement_drives (
  id SERIAL PRIMARY KEY,
  company_name VARCHAR(150) NOT NULL,
  role_title VARCHAR(150) NOT NULL,
  package_lpa VARCHAR(50) NULL,
  eligibility TEXT NULL,
  deadline TIMESTAMP NOT NULL,
  description TEXT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS placement_applications (
  id SERIAL PRIMARY KEY,
  drive_id INTEGER NOT NULL REFERENCES placement_drives(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(30) NOT NULL DEFAULT 'applied'
    CHECK (status IN ('applied', 'shortlisted', 'selected', 'rejected', 'withdrawn')),
  remarks TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (drive_id, student_id)
);

CREATE TABLE IF NOT EXISTS lost_found_items (
  id SERIAL PRIMARY KEY,
  reporter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_type VARCHAR(10) NOT NULL CHECK (item_type IN ('lost', 'found')),
  title VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(60) NOT NULL DEFAULT 'Other',
  location VARCHAR(150) NULL,
  incident_date DATE NOT NULL,
  contact_info VARCHAR(150) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'claimed', 'closed')),
  claimed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  reviewed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
