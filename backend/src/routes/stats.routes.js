const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')

router.get('/', protect, async (req, res) => {
  try {
    const [students, teachers, fees, attendance] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM student_profiles'),
      pool.query('SELECT COUNT(*) FROM teacher_profiles'),
      pool.query('SELECT COALESCE(SUM(amount_paid), 0) as total FROM fee_payments'),
      pool.query(`
        SELECT 
          ROUND(COUNT(*) FILTER (WHERE status = 'present') * 100.0 / NULLIF(COUNT(*), 0), 1) as percentage
        FROM attendance
        WHERE date >= CURRENT_DATE - INTERVAL '30 days'
      `)
    ])

    res.json({
      total_students: parseInt(students.rows[0].count),
      total_teachers: parseInt(teachers.rows[0].count),
      fees_collected: parseFloat(fees.rows[0].total),
      attendance_percentage: parseFloat(attendance.rows[0].percentage) || 0
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
