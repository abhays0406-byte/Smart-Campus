-- Extra Attendance Requests (student submits with proof)
-- Canonical schema synchronized with initTables.js and attendance_enhancements.sql
CREATE TABLE IF NOT EXISTS attendance_requests (
  id SERIAL PRIMARY KEY,
  student_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  from_date DATE NOT NULL,
  to_date DATE NOT NULL,
  no_of_classes INTEGER NOT NULL CHECK (no_of_classes > 0),
  no_of_days INTEGER CHECK (no_of_days IS NULL OR no_of_days > 0),
  subject VARCHAR(150) NOT NULL,
  class_type VARCHAR(10) NOT NULL DEFAULT 'theory' CHECK (class_type IN ('theory', 'practical')),
  semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
  reason TEXT NOT NULL,
  proof_url TEXT,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','withdrawn')),
  reviewed_by INTEGER REFERENCES users(id),
  reviewed_at TIMESTAMP,
  withdrawn_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  CHECK (to_date >= from_date)
);

-- Subject-wise Feedback
CREATE TABLE IF NOT EXISTS feedback (
  id SERIAL PRIMARY KEY,
  student_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  subject VARCHAR(100) NOT NULL,
  department_id INTEGER REFERENCES departments(id),
  semester INTEGER,
  teaching_quality INTEGER CHECK (teaching_quality BETWEEN 1 AND 5),
  content_clarity INTEGER CHECK (content_clarity BETWEEN 1 AND 5),
  punctuality INTEGER CHECK (punctuality BETWEEN 1 AND 5),
  overall INTEGER CHECK (overall BETWEEN 1 AND 5),
  comments TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(student_id, subject)
);
