const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const bcrypt = require('bcryptjs')
const protect = require('../middleware/auth.middleware')

// GET all students
router.get('/', protect, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT u.id, u.name, u.email, u.is_active,
             sp.roll_number, sp.semester, sp.section, sp.admission_year, sp.phone,
             sp.guardian_name, sp.guardian_phone, sp.address,
             d.name as department, d.code as dept_code, d.id as department_id
      FROM users u
      JOIN student_profiles sp ON sp.user_id = u.id
      JOIN departments d ON d.id = sp.department_id
      ORDER BY sp.roll_number
    `)
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

// GET departments
router.get('/departments', protect, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM departments ORDER BY name')
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// POST create student
router.post('/', protect, async (req, res) => {
  const { name, email, password, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address } = req.body
  if (!name || !email || !password || !roll_number || !department_id || !admission_year)
    return res.status(400).json({ message: 'Required fields missing' })
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const hash = await bcrypt.hash(password, 10)
    const userRes = await client.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
      [name, email, hash, 'student']
    )
    await client.query(
      'INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',
      [userRes.rows[0].id, roll_number, department_id, semester || 1, section, admission_year, phone, guardian_name, guardian_phone, address]
    )
    await client.query('COMMIT')
    res.status(201).json({ message: 'Student created' })
  } catch (err) {
    await client.query('ROLLBACK')
    if (err.code === '23505') return res.status(400).json({ message: 'Email or Roll Number already exists' })
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
})

// DELETE student
router.delete('/:id', protect, async (req, res) => {
  try {
    await pool.query('DELETE FROM users WHERE id = $1', [req.params.id])
    res.json({ message: 'Student deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
