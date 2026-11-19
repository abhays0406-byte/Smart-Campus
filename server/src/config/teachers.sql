CREATE TABLE IF NOT EXISTS teacher_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  employee_id VARCHAR(50) UNIQUE NOT NULL,
  department_id INTEGER REFERENCES departments(id),
  designation VARCHAR(100),
  phone VARCHAR(15),
  joining_date DATE
);
