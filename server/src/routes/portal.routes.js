const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')

// Student ka apna data
router.get('/student', protect, async (req, res) => {
  try {
    const profile = await pool.query(`
      SELECT sp.*, d.name as department, d.code as dept_code
      FROM student_profiles sp
      JOIN departments d ON d.id = sp.department_id
      WHERE sp.user_id = $1
    `, [req.user.id])

    if (!profile.rows.length) return res.status(404).json({ message: 'Profile not found' })
    const sp = profile.rows[0]

    const [attendance, timetable, exams, fees, notices] = await Promise.all([
      pool.query(`
        SELECT subject,
          COUNT(*) FILTER (WHERE status='present') as present,
          COUNT(*) as total,
          ROUND(COUNT(*) FILTER (WHERE status='present') * 100.0 / NULLIF(COUNT(*),0),1) as percentage
        FROM attendance WHERE student_id = $1
        GROUP BY subject
      `, [req.user.id]),
      pool.query(`
        SELECT * FROM timetable
        WHERE department_id = $1 AND semester = $2 AND section = $3
        ORDER BY CASE day WHEN 'Monday' THEN 1 WHEN 'Tuesday' THEN 2 WHEN 'Wednesday' THEN 3
          WHEN 'Thursday' THEN 4 WHEN 'Friday' THEN 5 WHEN 'Saturday' THEN 6 END, start_time
      `, [sp.department_id, sp.semester, sp.section]),
      pool.query(`
        SELECT e.*, er.marks_obtained
        FROM examinations e
        LEFT JOIN exam_results er ON er.exam_id = e.id AND er.student_id = $1
        WHERE e.department_id = $2 AND e.semester = $3
        ORDER BY e.exam_date DESC
      `, [req.user.id, sp.department_id, sp.semester]),
      pool.query(`
        SELECT fs.amount, fs.academic_year, fs.due_date,
          COALESCE(SUM(fp.amount_paid),0) as paid,
          fs.amount - COALESCE(SUM(fp.amount_paid),0) as pending
        FROM fee_structures fs
        LEFT JOIN fee_payments fp ON fp.student_id = $1 AND fp.fee_structure_id = fs.id
        WHERE fs.department_id = $2 AND fs.semester = $3
        GROUP BY fs.id
      `, [req.user.id, sp.department_id, sp.semester]),
      pool.query(`
        SELECT * FROM notices
        WHERE is_active = true AND (target_role = 'all' OR target_role = 'student')
        ORDER BY created_at DESC LIMIT 5
      `)
    ])

    res.json({
      profile: sp,
      attendance: attendance.rows,
      timetable: timetable.rows,
      exams: exams.rows,
      fees: fees.rows,
      notices: notices.rows
    })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

// Teacher ka apna data
router.get('/teacher', protect, async (req, res) => {
  try {
    const profile = await pool.query(`
      SELECT tp.*, d.name as department, d.code as dept_code
      FROM teacher_profiles tp
      JOIN departments d ON d.id = tp.department_id
      WHERE tp.user_id = $1
    `, [req.user.id])

    if (!profile.rows.length) return res.status(404).json({ message: 'Profile not found' })
    const tp = profile.rows[0]

    const [timetable, notices, stats] = await Promise.all([
      pool.query(`
        SELECT t.*, d.code as dept_code FROM timetable t
        JOIN departments d ON d.id = t.department_id
        WHERE t.teacher_id = $1
        ORDER BY CASE t.day WHEN 'Monday' THEN 1 WHEN 'Tuesday' THEN 2 WHEN 'Wednesday' THEN 3
          WHEN 'Thursday' THEN 4 WHEN 'Friday' THEN 5 WHEN 'Saturday' THEN 6 END, t.start_time
      `, [req.user.id]),
      pool.query(`
        SELECT * FROM notices WHERE is_active = true
        AND (target_role = 'all' OR target_role = 'teacher')
        ORDER BY created_at DESC LIMIT 5
      `),
      pool.query(`
        SELECT
          (SELECT COUNT(*) FROM student_profiles WHERE department_id = $1) as dept_students,
          (SELECT COUNT(DISTINCT date) FROM attendance WHERE marked_by = $2) as classes_taken,
          (SELECT COUNT(*) FROM attendance WHERE marked_by = $2 AND date = CURRENT_DATE) as today_marked
      `, [tp.department_id, req.user.id])
    ])

    res.json({ profile: tp, timetable: timetable.rows, notices: notices.rows, stats: stats.rows[0] })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// HOD ka data
router.get('/hod', protect, async (req, res) => {
  try {
    const profile = await pool.query(`
      SELECT tp.*, d.name as department, d.code as dept_code, d.id as dept_id
      FROM teacher_profiles tp
      JOIN departments d ON d.id = tp.department_id
      WHERE tp.user_id = $1
    `, [req.user.id])

    if (!profile.rows.length) return res.status(404).json({ message: 'Profile not found' })
    const tp = profile.rows[0]

    const [students, teachers, attendance, exams] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM student_profiles WHERE department_id = $1', [tp.dept_id]),
      pool.query('SELECT COUNT(*) FROM teacher_profiles WHERE department_id = $1', [tp.dept_id]),
      pool.query(`
        SELECT ROUND(COUNT(*) FILTER (WHERE status='present') * 100.0 / NULLIF(COUNT(*),0),1) as percentage
        FROM attendance a
        JOIN student_profiles sp ON sp.user_id = a.student_id
        WHERE sp.department_id = $1 AND a.date >= CURRENT_DATE - INTERVAL '30 days'
      `, [tp.dept_id]),
      pool.query(`
        SELECT * FROM examinations WHERE department_id = $1
        ORDER BY exam_date DESC LIMIT 5
      `, [tp.dept_id])
    ])

    res.json({
      profile: tp,
      stats: {
        students: parseInt(students.rows[0].count),
        teachers: parseInt(teachers.rows[0].count),
        attendance: parseFloat(attendance.rows[0].percentage) || 0
      },
      exams: exams.rows
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// Parent ka data - linked child ki info
router.get('/parent', protect, async (req, res) => {
  try {
    const children = await pool.query(`
      SELECT u.id, u.name, u.email,
        sp.roll_number, sp.semester, sp.section, sp.admission_year,
        d.name as department, d.code as dept_code, sp.department_id
      FROM student_profiles sp
      JOIN users u ON u.id = sp.user_id
      JOIN departments d ON d.id = sp.department_id
      JOIN guardian_student gs ON gs.student_id = u.id
      WHERE gs.guardian_id = $1
    `, [req.user.id])

    if (!children.rows.length) {
      return res.json({ children: [] })
    }

    const childrenData = await Promise.all(children.rows.map(async (child) => {
      const [attendance, exams, fees, notices] = await Promise.all([
        pool.query(`
          SELECT subject,
            COUNT(*) FILTER (WHERE status='present') as present,
            COUNT(*) as total,
            ROUND(COUNT(*) FILTER (WHERE status='present') * 100.0 / NULLIF(COUNT(*),0),1) as percentage
          FROM attendance WHERE student_id = $1 GROUP BY subject
        `, [child.id]),
        pool.query(`
          SELECT e.title, e.subject, e.exam_date, e.max_marks, er.marks_obtained
          FROM examinations e
          LEFT JOIN exam_results er ON er.exam_id = e.id AND er.student_id = $1
          WHERE e.department_id = $2 AND e.semester = $3
          ORDER BY e.exam_date DESC LIMIT 5
        `, [child.id, child.department_id, child.semester]),
        pool.query(`
          SELECT fs.amount, fs.academic_year,
            COALESCE(SUM(fp.amount_paid),0) as paid,
            fs.amount - COALESCE(SUM(fp.amount_paid),0) as pending
          FROM fee_structures fs
          LEFT JOIN fee_payments fp ON fp.student_id = $1 AND fp.fee_structure_id = fs.id
          WHERE fs.department_id = $2 AND fs.semester = $3
          GROUP BY fs.id
        `, [child.id, child.department_id, child.semester]),
        pool.query(`
          SELECT * FROM notices WHERE is_active = true
          AND (target_role = 'all' OR target_role = 'parent' OR target_role = 'student')
          ORDER BY created_at DESC LIMIT 5
        `)
      ])
      return { ...child, attendance: attendance.rows, exams: exams.rows, fees: fees.rows, notices: notices.rows }
    }))

    res.json({ children: childrenData })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

// Director/Dean ka data
router.get('/director', protect, async (req, res) => {
  try {
    const [depts, students, teachers, attendance, fees, recentExams] = await Promise.all([
      pool.query(`
        SELECT d.id, d.name, d.code,
          COUNT(DISTINCT sp.user_id) as students,
          COUNT(DISTINCT tp.user_id) as teachers,
          ROUND(COUNT(a.id) FILTER (WHERE a.status='present') * 100.0 / NULLIF(COUNT(a.id),0),1) as attendance
        FROM departments d
        LEFT JOIN student_profiles sp ON sp.department_id = d.id
        LEFT JOIN teacher_profiles tp ON tp.department_id = d.id
        LEFT JOIN attendance a ON a.department_id = d.id AND a.date >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY d.id ORDER BY d.name
      `),
      pool.query('SELECT COUNT(*) FROM student_profiles'),
      pool.query('SELECT COUNT(*) FROM teacher_profiles'),
      pool.query(`
        SELECT ROUND(COUNT(*) FILTER (WHERE status='present') * 100.0 / NULLIF(COUNT(*),0),1) as percentage
        FROM attendance WHERE date >= CURRENT_DATE - INTERVAL '30 days'
      `),
      pool.query('SELECT COALESCE(SUM(amount_paid),0) as total FROM fee_payments'),
      pool.query(`
        SELECT e.*, d.code as dept_code FROM examinations e
        JOIN departments d ON d.id = e.department_id
        ORDER BY e.exam_date DESC LIMIT 5
      `)
    ])

    res.json({
      stats: {
        total_students: parseInt(students.rows[0].count),
        total_teachers: parseInt(teachers.rows[0].count),
        attendance: parseFloat(attendance.rows[0].percentage) || 0,
        fees_collected: parseFloat(fees.rows[0].total)
      },
      departments: depts.rows,
      recentExams: recentExams.rows
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
