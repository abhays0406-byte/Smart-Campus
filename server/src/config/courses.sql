CREATE TABLE IF NOT EXISTS courses (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  department_id INTEGER REFERENCES departments(id),
  semester INTEGER NOT NULL,
  credits INTEGER DEFAULT 3,
  course_type VARCHAR(20) DEFAULT 'theory' CHECK (course_type IN ('theory', 'practical', 'elective')),
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
