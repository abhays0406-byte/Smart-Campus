CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('super_admin', 'college_admin', 'director', 'dean', 'hod', 'teacher', 'staff', 'student', 'parent')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Default Super Admin user (password: admin123)
INSERT INTO users (name, email, password_hash, role) VALUES (
  'Super Admin',
  'admin@smartcampus.com',
  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  'super_admin'
) ON CONFLICT (email) DO NOTHING;
