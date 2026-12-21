-- Module 09: Student Profile Enhancements (Idempotent Migration)

ALTER TABLE student_profiles
  ADD COLUMN IF NOT EXISTS dob DATE NULL,
  ADD COLUMN IF NOT EXISTS gender VARCHAR(30) NULL,
  ADD COLUMN IF NOT EXISTS registration_number VARCHAR(60) NULL,
  ADD COLUMN IF NOT EXISTS father_name VARCHAR(150) NULL,
  ADD COLUMN IF NOT EXISTS mother_name VARCHAR(150) NULL,
  ADD COLUMN IF NOT EXISTS emergency_contact VARCHAR(30) NULL,
  ADD COLUMN IF NOT EXISTS profile_photo BYTEA NULL,
  ADD COLUMN IF NOT EXISTS profile_photo_mime VARCHAR(50) NULL;

CREATE TABLE IF NOT EXISTS student_documents (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(150) NOT NULL,
  doc_type VARCHAR(50) NOT NULL DEFAULT 'other',
  file_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size INTEGER NOT NULL CHECK (file_size > 0 AND file_size <= 5242880),
  file_data BYTEA NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_documents_student_created
  ON student_documents (student_id, created_at DESC);

CREATE TABLE IF NOT EXISTS student_achievements (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(150) NOT NULL,
  category VARCHAR(30) NOT NULL DEFAULT 'academic'
    CHECK (category IN ('academic', 'extracurricular')),
  description TEXT NULL,
  achieved_on DATE NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_achievements_student_created
  ON student_achievements (student_id, created_at DESC);
