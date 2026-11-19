CREATE TABLE IF NOT EXISTS departments (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  code VARCHAR(20) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS student_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  roll_number VARCHAR(50) UNIQUE NOT NULL,
  department_id INTEGER REFERENCES departments(id),
  semester INTEGER NOT NULL DEFAULT 1,
  section VARCHAR(10),
  admission_year INTEGER NOT NULL,
  phone VARCHAR(15),
  address TEXT,
  guardian_name VARCHAR(100),
  guardian_phone VARCHAR(15)
);

INSERT INTO departments (name, code) VALUES
  ('Computer Science Engineering', 'CSE'),
  ('Information Technology', 'IT'),
  ('Electronics & Communication', 'ECE'),
  ('AI & Machine Learning', 'AIML')
ON CONFLICT (code) DO NOTHING;
