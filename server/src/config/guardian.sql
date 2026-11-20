CREATE TABLE IF NOT EXISTS guardian_student (
  id SERIAL PRIMARY KEY,
  guardian_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  student_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  relation VARCHAR(50) DEFAULT 'parent',
  UNIQUE(guardian_id, student_id)
);
