const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')

router.get('/', protect, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT e.*, d.code as dept_code,
        COUNT(er.id) as results_count
      FROM examinations e
      JOIN departments d ON d.id = e.department_id
      LEFT JOIN exam_results er ON er.exam_id = e.id
      GROUP BY e.id, d.code
      ORDER BY e.exam_date DESC
    `)
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.post('/', protect, async (req, res) => {
  const { title, department_id, semester, subject, exam_date, start_time, end_time, room, max_marks, exam_type } = req.body
  if (!title || !department_id || !semester || !subject || !exam_date)
    return res.status(400).json({ message: 'Required fields missing' })
  try {
    const result = await pool.query(
      'INSERT INTO examinations (title, department_id, semester, subject, exam_date, start_time, end_time, room, max_marks, exam_type) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *',
      [title, department_id, semester, subject, exam_date, start_time || null, end_time || null, room, max_marks || 100, exam_type || 'internal']
    )
    res.status(201).json(result.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.get('/:id/results', protect, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT u.name, sp.roll_number, er.marks_obtained, er.remarks,
        e.max_marks
      FROM student_profiles sp
      JOIN users u ON u.id = sp.user_id
      JOIN examinations e ON e.id = $1
      LEFT JOIN exam_results er ON er.student_id = u.id AND er.exam_id = $1
      WHERE sp.department_id = (SELECT department_id FROM examinations WHERE id = $1)
        AND sp.semester = (SELECT semester FROM examinations WHERE id = $1)
      ORDER BY sp.roll_number
    `, [req.params.id])
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.post('/:id/results', protect, async (req, res) => {
  const { results } = req.body
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    for (const r of results) {
      await client.query(`
        INSERT INTO exam_results (exam_id, student_id, marks_obtained, remarks)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (exam_id, student_id) DO UPDATE SET marks_obtained = $3, remarks = $4
      `, [req.params.id, r.student_id, r.marks_obtained, r.remarks])
    }
    await client.query('COMMIT')
    res.json({ message: 'Results saved' })
  } catch {
    await client.query('ROLLBACK')
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
})

router.delete('/:id', protect, async (req, res) => {
  try {
    await pool.query('DELETE FROM examinations WHERE id = $1', [req.params.id])
    res.json({ message: 'Deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
