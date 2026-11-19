const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')

router.get('/', protect, async (req, res) => {
  const { department_id, semester, section } = req.query
  try {
    const result = await pool.query(`
      SELECT t.*, u.name as teacher_name, d.code as dept_code
      FROM timetable t
      LEFT JOIN users u ON u.id = t.teacher_id
      JOIN departments d ON d.id = t.department_id
      WHERE t.department_id = $1 AND t.semester = $2 AND t.section = $3
      ORDER BY CASE t.day
        WHEN 'Monday' THEN 1 WHEN 'Tuesday' THEN 2 WHEN 'Wednesday' THEN 3
        WHEN 'Thursday' THEN 4 WHEN 'Friday' THEN 5 WHEN 'Saturday' THEN 6
      END, t.start_time
    `, [department_id, semester, section])
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.post('/', protect, async (req, res) => {
  const { department_id, semester, section, day, start_time, end_time, subject, teacher_id, room } = req.body
  if (!department_id || !semester || !section || !day || !start_time || !end_time || !subject)
    return res.status(400).json({ message: 'Required fields missing' })
  try {
    const result = await pool.query(
      'INSERT INTO timetable (department_id, semester, section, day, start_time, end_time, subject, teacher_id, room) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *',
      [department_id, semester, section, day, start_time, end_time, subject, teacher_id || null, room]
    )
    res.status(201).json(result.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.delete('/:id', protect, async (req, res) => {
  try {
    await pool.query('DELETE FROM timetable WHERE id = $1', [req.params.id])
    res.json({ message: 'Deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
