-- =============================================
-- SMART CAMPUS - Module 03 P2: Academic Management
-- Idempotent migration: courses constraints/index,
-- verified CSE Sem 5 course catalog seeding, and
-- syllabus_units, study_materials, important_questions,
-- previous_year_papers tables.
-- =============================================

-- 1. Harden existing courses table constraints & index
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'courses'::regclass
      AND conname = 'courses_semester_check'
  ) THEN
    ALTER TABLE courses
      ADD CONSTRAINT courses_semester_check
      CHECK (semester BETWEEN 1 AND 8);
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'courses'::regclass
      AND conname = 'courses_credits_check'
  ) THEN
    ALTER TABLE courses DROP CONSTRAINT courses_credits_check;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM courses WHERE credits IS NULL) THEN
    ALTER TABLE courses ALTER COLUMN credits SET NOT NULL;
  END IF;

  ALTER TABLE courses
    ADD CONSTRAINT courses_credits_check
    CHECK (credits > 0);
END $$;

CREATE INDEX IF NOT EXISTS idx_courses_dept_sem
  ON courses (department_id, semester);

-- 2. Seed the 8 verified CSE Semester 5 subjects matching timetable.subject exactly
DO $$
DECLARE
  v_cse_id INTEGER;
BEGIN
  SELECT id INTO v_cse_id FROM departments WHERE code = 'CSE' LIMIT 1;
  IF v_cse_id IS NOT NULL THEN
    INSERT INTO courses (name, code, department_id, semester, credits, course_type, description)
    VALUES
      ('Theory Of Computation',         'CS501',   v_cse_id, 5, 3, 'theory',    NULL),
      ('Database Management System',    'CS502',   v_cse_id, 5, 3, 'theory',    NULL),
      ('Data Analytics',                'CS503',   v_cse_id, 5, 3, 'theory',    NULL),
      ('Internet and Web Technologies', 'CS504A',  v_cse_id, 5, 3, 'theory',    NULL),
      ('Linux',                         'CS505',   v_cse_id, 5, 3, 'practical', NULL),
      ('Python',                        'CS506',   v_cse_id, 5, 3, 'practical', NULL),
      ('VAC (TAP Cell)',                'SEMINAR', v_cse_id, 5, 3, 'theory',    NULL),
      ('Project Based Learning',        'PBL',     v_cse_id, 5, 3, 'practical', NULL)
    ON CONFLICT (code) DO NOTHING;
  END IF;
END $$;

-- 3. Syllabus Units (faculty-managed unit completion)
CREATE TABLE IF NOT EXISTS syllabus_units (
  id SERIAL PRIMARY KEY,
  department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
  semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
  course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
  subject VARCHAR(150) NOT NULL,
  unit_number INTEGER NOT NULL CHECK (unit_number BETWEEN 1 AND 20),
  title VARCHAR(200) NOT NULL,
  topics TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  completed_at TIMESTAMP,
  updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_syllabus_unit UNIQUE (department_id, semester, subject, unit_number)
);

CREATE INDEX IF NOT EXISTS idx_syllabus_dept_sem_subj
  ON syllabus_units (department_id, semester, subject, unit_number);

-- 4. Study Materials (secure PostgreSQL BYTEA or external HTTP/HTTPS link)
CREATE TABLE IF NOT EXISTS study_materials (
  id SERIAL PRIMARY KEY,
  department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
  semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
  course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
  subject VARCHAR(150) NOT NULL,
  unit_number INTEGER CHECK (unit_number IS NULL OR (unit_number BETWEEN 1 AND 20)),
  title VARCHAR(200) NOT NULL,
  description TEXT,
  material_type VARCHAR(30) NOT NULL DEFAULT 'notes' CHECK (material_type IN ('notes', 'pdf', 'slides', 'reference', 'link')),
  external_url TEXT,
  file_name VARCHAR(255),
  mime_type VARCHAR(100),
  file_size INTEGER CHECK (file_size IS NULL OR (file_size > 0 AND file_size <= 5242880)),
  file_data BYTEA,
  uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_study_materials_source CHECK (file_data IS NOT NULL OR external_url IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_materials_dept_sem_subj
  ON study_materials (department_id, semester, subject, unit_number, created_at DESC);

-- 5. Important Questions (subject-wise and unit-wise)
CREATE TABLE IF NOT EXISTS important_questions (
  id SERIAL PRIMARY KEY,
  department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
  semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
  course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
  subject VARCHAR(150) NOT NULL,
  unit_number INTEGER CHECK (unit_number IS NULL OR (unit_number BETWEEN 1 AND 20)),
  question_text TEXT NOT NULL,
  answer_hint TEXT,
  marks INTEGER CHECK (marks IS NULL OR (marks BETWEEN 1 AND 100)),
  priority VARCHAR(20) NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_questions_dept_sem_subj
  ON important_questions (department_id, semester, subject, unit_number);

-- 6. Previous Year Papers (semester-wise, subject-wise, BYTEA PDF/docs)
CREATE TABLE IF NOT EXISTS previous_year_papers (
  id SERIAL PRIMARY KEY,
  department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
  semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
  course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
  subject VARCHAR(150) NOT NULL,
  title VARCHAR(200) NOT NULL,
  exam_year INTEGER NOT NULL CHECK (exam_year BETWEEN 2000 AND 2100),
  exam_type VARCHAR(30) NOT NULL DEFAULT 'end_sem' CHECK (exam_type IN ('end_sem', 'mid_sem', 'internal', 'practical', 'supplementary')),
  file_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size INTEGER NOT NULL CHECK (file_size > 0 AND file_size <= 5242880),
  file_data BYTEA NOT NULL,
  uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_papers_dept_sem_subj_year
  ON previous_year_papers (department_id, semester, subject, exam_year DESC);

-- 7. Shared updated_at trigger for academic tables
CREATE OR REPLACE FUNCTION set_academic_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_syllabus_units_updated_at ON syllabus_units;
CREATE TRIGGER trg_syllabus_units_updated_at
  BEFORE UPDATE ON syllabus_units
  FOR EACH ROW EXECUTE FUNCTION set_academic_updated_at();

DROP TRIGGER IF EXISTS trg_study_materials_updated_at ON study_materials;
CREATE TRIGGER trg_study_materials_updated_at
  BEFORE UPDATE ON study_materials
  FOR EACH ROW EXECUTE FUNCTION set_academic_updated_at();

DROP TRIGGER IF EXISTS trg_important_questions_updated_at ON important_questions;
CREATE TRIGGER trg_important_questions_updated_at
  BEFORE UPDATE ON important_questions
  FOR EACH ROW EXECUTE FUNCTION set_academic_updated_at();

DROP TRIGGER IF EXISTS trg_previous_year_papers_updated_at ON previous_year_papers;
CREATE TRIGGER trg_previous_year_papers_updated_at
  BEFORE UPDATE ON previous_year_papers
  FOR EACH ROW EXECUTE FUNCTION set_academic_updated_at();
