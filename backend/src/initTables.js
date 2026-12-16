const pool = require('./config/db')

async function initTables() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS attendance_requests (
        id SERIAL PRIMARY KEY,
        student_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        from_date DATE NOT NULL,
        to_date DATE NOT NULL,
        no_of_classes INTEGER NOT NULL,
        no_of_days INTEGER,
        reason TEXT NOT NULL,
        proof_url TEXT,
        status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
        reviewed_by INTEGER REFERENCES users(id),
        reviewed_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `)
    await pool.query(`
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
      )
    `)
    console.log('✓ attendance_requests & feedback tables ready')
  } catch (err) {
    console.error('Table init error:', err.message)
  }
}

module.exports = initTables
