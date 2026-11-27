const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const bcrypt = require('bcryptjs')
const protect = require('../middleware/auth.middleware')

// GET all teachers
router.get('/', protect, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT u.id, u.name, u.email, u.is_active,
             tp.employee_id, tp.designation, tp.phone, tp.joining_date,
             d.name as department, d.code as dept_code
      FROM users u
      JOIN teacher_profiles tp ON tp.user_id = u.id
      JOIN departments d ON d.id = tp.department_id
      ORDER BY tp.employee_id
    `)
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// POST create teacher
router.post('/', protect, async (req, res) => {
  const { name, email, password, employee_id, department_id, designation, phone, joining_date } = req.body
  if (!name || !email || !password || !employee_id || !department_id)
    return res.status(400).json({ message: 'Required fields missing' })
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const hash = await bcrypt.hash(password, 10)
    const userRes = await client.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
      [name, email, hash, 'teacher']
    )
    await client.query(
      'INSERT INTO teacher_profiles (user_id, employee_id, department_id, designation, phone, joining_date) VALUES ($1,$2,$3,$4,$5,$6)',
      [userRes.rows[0].id, employee_id, department_id, designation, phone, joining_date || null]
    )
    await client.query('COMMIT')
    res.status(201).json({ message: 'Teacher created' })
  } catch (err) {
    await client.query('ROLLBACK')
    if (err.code === '23505') return res.status(400).json({ message: 'Email or Employee ID already exists' })
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
})

// DELETE teacher
router.delete('/:id', protect, async (req, res) => {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    // timetable mein teacher_id null karo
    await client.query('UPDATE timetable SET teacher_id = NULL WHERE teacher_id = $1', [req.params.id])
    // attendance mein marked_by null karo
    await client.query('UPDATE attendance SET marked_by = NULL WHERE marked_by = $1', [req.params.id])
    // user delete karo (teacher_profiles cascade se delete hoga)
    await client.query('DELETE FROM users WHERE id = $1', [req.params.id])
    await client.query('COMMIT')
    res.json({ message: 'Teacher deleted' })
  } catch (err) {
    await client.query('ROLLBACK')
    res.status(500).json({ message: 'Server error: ' + err.message })
  } finally {
    client.release()
  }
})

module.exports = router
