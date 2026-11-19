const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')

router.get('/', protect, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.*, d.name as department, d.code as dept_code
      FROM courses c
      JOIN departments d ON d.id = c.department_id
      ORDER BY d.code, c.semester, c.name
    `)
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.post('/', protect, async (req, res) => {
  const { name, code, department_id, semester, credits, course_type, description } = req.body
  if (!name || !code || !department_id || !semester)
    return res.status(400).json({ message: 'Required fields missing' })
  try {
    const result = await pool.query(
      'INSERT INTO courses (name, code, department_id, semester, credits, course_type, description) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *',
      [name, code, department_id, semester, credits || 3, course_type || 'theory', description]
    )
    res.status(201).json(result.rows[0])
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ message: 'Course code already exists' })
    res.status(500).json({ message: 'Server error' })
  }
})

router.delete('/:id', protect, async (req, res) => {
  try {
    await pool.query('DELETE FROM courses WHERE id = $1', [req.params.id])
    res.json({ message: 'Deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
