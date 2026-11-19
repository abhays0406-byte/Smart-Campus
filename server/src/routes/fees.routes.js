const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')

// GET all fee structures
router.get('/structures', protect, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT fs.*, d.name as department, d.code as dept_code
      FROM fee_structures fs
      JOIN departments d ON d.id = fs.department_id
      ORDER BY fs.academic_year DESC, fs.semester
    `)
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// POST create fee structure
router.post('/structures', protect, async (req, res) => {
  const { department_id, semester, amount, due_date, academic_year, description } = req.body
  if (!department_id || !semester || !amount || !academic_year)
    return res.status(400).json({ message: 'Required fields missing' })
  try {
    const result = await pool.query(
      'INSERT INTO fee_structures (department_id, semester, amount, due_date, academic_year, description) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
      [department_id, semester, amount, due_date || null, academic_year, description]
    )
    res.status(201).json(result.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// GET student fee status
router.get('/students', protect, async (req, res) => {
  const { department_id, semester, academic_year } = req.query
  try {
    const result = await pool.query(`
      SELECT u.id, u.name, sp.roll_number,
        fs.amount as total_fee, fs.id as fee_structure_id, fs.due_date,
        COALESCE(SUM(fp.amount_paid), 0) as paid,
        fs.amount - COALESCE(SUM(fp.amount_paid), 0) as pending
      FROM users u
      JOIN student_profiles sp ON sp.user_id = u.id
      JOIN fee_structures fs ON fs.department_id = sp.department_id AND fs.semester = sp.semester
      LEFT JOIN fee_payments fp ON fp.student_id = u.id AND fp.fee_structure_id = fs.id
      WHERE sp.department_id = $1 AND sp.semester = $2 AND fs.academic_year = $3
      GROUP BY u.id, u.name, sp.roll_number, fs.amount, fs.id, fs.due_date
      ORDER BY sp.roll_number
    `, [department_id, semester, academic_year])
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// POST record payment
router.post('/pay', protect, async (req, res) => {
  const { student_id, fee_structure_id, amount_paid, payment_mode, remarks } = req.body
  if (!student_id || !fee_structure_id || !amount_paid)
    return res.status(400).json({ message: 'Required fields missing' })
  try {
    const receipt_no = 'RCP' + Date.now()
    const result = await pool.query(
      'INSERT INTO fee_payments (student_id, fee_structure_id, amount_paid, payment_mode, receipt_no, remarks) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
      [student_id, fee_structure_id, amount_paid, payment_mode || 'cash', receipt_no, remarks]
    )
    res.status(201).json(result.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
