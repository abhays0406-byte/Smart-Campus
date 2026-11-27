const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')

// GET students by department, semester, section
router.get('/students', protect, async (req, res) => {
  const { department_id, semester, section } = req.query
  try {
    const result = await pool.query(`
      SELECT u.id, u.name, sp.roll_number
      FROM users u
      JOIN student_profiles sp ON sp.user_id = u.id
      WHERE sp.department_id = $1 AND sp.semester = $2 AND sp.section = $3
      ORDER BY sp.roll_number
    `, [department_id, semester, section])
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// POST mark attendance (bulk)
router.post('/', protect, async (req, res) => {
  const { records, department_id, semester, section, subject, date } = req.body
  if (!records || !records.length)
    return res.status(400).json({ message: 'No records provided' })
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    for (const r of records) {
      await client.query(`
        INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (student_id, subject, date) DO UPDATE SET status = $7
      `, [r.student_id, department_id, semester, section, subject, date, r.status, req.user.id])
    }
    await client.query('COMMIT')
    res.json({ message: 'Attendance marked successfully' })
  } catch {
    await client.query('ROLLBACK')
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
})

// GET attendance report by department/semester/section/subject
router.get('/report', protect, async (req, res) => {
  const { department_id, semester, section, subject } = req.query
  try {
    const result = await pool.query(`
      SELECT u.name, sp.roll_number,
        COUNT(*) FILTER (WHERE a.status = 'present') as present,
        COUNT(*) FILTER (WHERE a.status = 'absent') as absent,
        COUNT(*) FILTER (WHERE a.status = 'leave') as leave,
        COUNT(*) as total,
        ROUND(COUNT(*) FILTER (WHERE a.status = 'present') * 100.0 / NULLIF(COUNT(*), 0), 1) as percentage
      FROM users u
      JOIN student_profiles sp ON sp.user_id = u.id
      LEFT JOIN attendance a ON a.student_id = u.id AND a.subject = $4
      WHERE sp.department_id = $1 AND sp.semester = $2 AND sp.section = $3
      GROUP BY u.id, u.name, sp.roll_number
      ORDER BY sp.roll_number
    `, [department_id, semester, section, subject])
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
