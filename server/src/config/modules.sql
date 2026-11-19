CREATE TABLE IF NOT EXISTS timetable (
  id SERIAL PRIMARY KEY,
  department_id INTEGER REFERENCES departments(id),
  semester INTEGER NOT NULL,
  section VARCHAR(10) NOT NULL,
  day VARCHAR(10) NOT NULL CHECK (day IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday')),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  subject VARCHAR(100) NOT NULL,
  teacher_id INTEGER REFERENCES users(id),
  room VARCHAR(50)
);

CREATE TABLE IF NOT EXISTS examinations (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  department_id INTEGER REFERENCES departments(id),
  semester INTEGER NOT NULL,
  subject VARCHAR(100) NOT NULL,
  exam_date DATE NOT NULL,
  start_time TIME,
  end_time TIME,
  room VARCHAR(50),
  max_marks INTEGER DEFAULT 100,
  exam_type VARCHAR(20) DEFAULT 'internal' CHECK (exam_type IN ('internal','external','practical','viva')),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS exam_results (
  id SERIAL PRIMARY KEY,
  exam_id INTEGER REFERENCES examinations(id) ON DELETE CASCADE,
  student_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  marks_obtained NUMERIC(5,2),
  remarks TEXT,
  UNIQUE(exam_id, student_id)
);

CREATE TABLE IF NOT EXISTS notices (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  content TEXT NOT NULL,
  target_role VARCHAR(20) DEFAULT 'all',
  department_id INTEGER REFERENCES departments(id),
  created_by INTEGER REFERENCES users(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);
