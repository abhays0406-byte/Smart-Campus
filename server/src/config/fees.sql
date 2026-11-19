CREATE TABLE IF NOT EXISTS fee_structures (
  id SERIAL PRIMARY KEY,
  department_id INTEGER REFERENCES departments(id),
  semester INTEGER NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  due_date DATE,
  academic_year VARCHAR(20) NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS fee_payments (
  id SERIAL PRIMARY KEY,
  student_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  fee_structure_id INTEGER REFERENCES fee_structures(id),
  amount_paid NUMERIC(10,2) NOT NULL,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_mode VARCHAR(50) DEFAULT 'cash',
  receipt_no VARCHAR(50) UNIQUE NOT NULL,
  remarks TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
