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
        SELECT subject, class_type,
          COUNT(*) FILTER (WHERE status='present') as present,
          COUNT(*) as total,
          ROUND(COUNT(*) FILTER (WHERE status='present') * 100.0 / NULLIF(COUNT(*),0),1) as percentage
        FROM attendance WHERE student_id = $1
        GROUP BY subject, class_type
        ORDER BY class_type DESC, subject
      `, [req.user.id]),
      pool.query(`
        SELECT t.*, u.name AS teacher_name
        FROM timetable t
        LEFT JOIN users u ON u.id = t.teacher_id
        WHERE t.department_id = $1 AND t.semester = $2 AND t.section IN ($3, $4, $5)
        ORDER BY CASE t.day WHEN 'Monday' THEN 1 WHEN 'Tuesday' THEN 2 WHEN 'Wednesday' THEN 3
          WHEN 'Thursday' THEN 4 WHEN 'Friday' THEN 5 WHEN 'Saturday' THEN 6 END, t.start_time
      `, [sp.department_id, sp.semester, sp.section, sp.section+'-B1', sp.section+'-B2']),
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

    const [students, teachers, attendance, exams, notices, subjectAttendance] = await Promise.all([
      pool.query(`
        SELECT u.id, u.name, u.email, sp.roll_number, sp.semester, sp.section,
          ROUND(COUNT(a.id) FILTER (WHERE a.status='present') * 100.0 / NULLIF(COUNT(a.id),0),1) as attendance_pct
        FROM users u
        JOIN student_profiles sp ON sp.user_id = u.id
        LEFT JOIN attendance a ON a.student_id = u.id
        WHERE sp.department_id = $1
        GROUP BY u.id, u.name, u.email, sp.roll_number, sp.semester, sp.section
        ORDER BY sp.semester, sp.roll_number
      `, [tp.dept_id]),
      pool.query(`
        SELECT u.id, u.name, u.email, tp2.employee_id, tp2.designation, tp2.phone,
          COUNT(DISTINCT a.date) as classes_taken,
          COUNT(DISTINCT CASE WHEN a.date = CURRENT_DATE THEN a.date END) as today_marked,
          COUNT(DISTINCT CASE WHEN a.date >= CURRENT_DATE - INTERVAL '30 days' THEN a.date END) as monthly_classes
        FROM users u
        JOIN teacher_profiles tp2 ON tp2.user_id = u.id
        LEFT JOIN attendance a ON a.marked_by = u.id
        WHERE tp2.department_id = $1
        GROUP BY u.id, u.name, u.email, tp2.employee_id, tp2.designation, tp2.phone
        ORDER BY tp2.employee_id
      `, [tp.dept_id]),
      pool.query(`
        SELECT ROUND(COUNT(*) FILTER (WHERE status='present') * 100.0 / NULLIF(COUNT(*),0),1) as percentage
        FROM attendance a
        JOIN student_profiles sp ON sp.user_id = a.student_id
        WHERE sp.department_id = $1 AND a.date >= CURRENT_DATE - INTERVAL '30 days'
      `, [tp.dept_id]),
      pool.query(`
        SELECT * FROM examinations WHERE department_id = $1
        ORDER BY exam_date DESC LIMIT 10
      `, [tp.dept_id]),
      pool.query(`
        SELECT * FROM notices WHERE is_active = true
        AND (target_role = 'all' OR target_role = 'teacher')
        ORDER BY created_at DESC LIMIT 5
      `),
      pool.query(`
        SELECT a.subject, a.semester, a.class_type,
          COUNT(*) FILTER (WHERE a.status='present') as present,
          COUNT(*) as total,
          ROUND(COUNT(*) FILTER (WHERE a.status='present') * 100.0 / NULLIF(COUNT(*),0),1) as percentage
        FROM attendance a
        JOIN student_profiles sp ON sp.user_id = a.student_id
        WHERE sp.department_id = $1
        GROUP BY a.subject, a.semester, a.class_type
        ORDER BY a.semester, a.class_type DESC, a.subject
      `, [tp.dept_id])
    ])

    res.json({
      profile: tp,
      stats: {
        students: students.rows.length,
        teachers: teachers.rows.length,
        attendance: parseFloat(attendance.rows[0].percentage) || 0,
        low_attendance: students.rows.filter(s => s.attendance_pct !== null && parseFloat(s.attendance_pct) < 75).length
      },
      students: students.rows,
      teachers: teachers.rows,
      exams: exams.rows,
      notices: notices.rows,
      subjectAttendance: subjectAttendance.rows
    })
  } catch (err) {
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
          SELECT subject, class_type,
            COUNT(*) FILTER (WHERE status='present') as present,
            COUNT(*) as total,
            ROUND(COUNT(*) FILTER (WHERE status='present') * 100.0 / NULLIF(COUNT(*),0),1) as percentage
          FROM attendance WHERE student_id = $1 GROUP BY subject, class_type
          ORDER BY class_type DESC, subject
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

// Dean ka data
router.get('/dean', protect, async (req, res) => {
  try {
    const [depts, students, teachers, attendance, lowAtt, exams, notices, teacherAttendance] = await Promise.all([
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
      pool.query(`
        SELECT d.name as department, d.code, COUNT(*) as count
        FROM student_profiles sp
        JOIN departments d ON d.id = sp.department_id
        JOIN attendance a ON a.student_id = sp.user_id
        WHERE a.date >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY d.id, d.name, d.code
        HAVING ROUND(COUNT(*) FILTER (WHERE a.status='present') * 100.0 / NULLIF(COUNT(*),0),1) < 75
      `),
      pool.query(`
        SELECT e.*, d.code as dept_code,
          COUNT(er.id) as results_entered,
          (SELECT COUNT(*) FROM student_profiles sp2 WHERE sp2.department_id = e.department_id AND sp2.semester = e.semester) as total_students
        FROM examinations e
        JOIN departments d ON d.id = e.department_id
        LEFT JOIN exam_results er ON er.exam_id = e.id
        GROUP BY e.id, d.code
        ORDER BY e.exam_date DESC LIMIT 10
      `),
      pool.query(`
        SELECT * FROM notices WHERE is_active = true
        ORDER BY created_at DESC LIMIT 10
      `),
      pool.query(`
        SELECT u.id, u.name, u.email, tp.employee_id, tp.designation, tp.phone,
          d.name as department, d.code as dept_code,
          COUNT(DISTINCT a.date) as total_classes,
          COUNT(DISTINCT CASE WHEN a.date >= CURRENT_DATE - INTERVAL '30 days' THEN a.date END) as monthly_classes,
          COUNT(DISTINCT CASE WHEN a.date = CURRENT_DATE THEN a.date END) as today_marked
        FROM users u
        JOIN teacher_profiles tp ON tp.user_id = u.id
        JOIN departments d ON d.id = tp.department_id
        LEFT JOIN attendance a ON a.marked_by = u.id
        GROUP BY u.id, u.name, u.email, tp.employee_id, tp.designation, tp.phone, d.name, d.code
        ORDER BY d.code, tp.employee_id
      `)
    ])

    res.json({
      stats: {
        total_students: parseInt(students.rows[0].count),
        total_teachers: parseInt(teachers.rows[0].count),
        total_departments: depts.rows.length,
        attendance: parseFloat(attendance.rows[0].percentage) || 0,
      },
      departments: depts.rows,
      lowAttDepts: lowAtt.rows,
      exams: exams.rows,
      notices: notices.rows,
      teachers: teacherAttendance.rows
    })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

// Director/Dean ka data
router.get('/director', protect, async (req, res) => {
  try {
    const [depts, students, teachers, attendance, fees, recentExams, notices, teacherAttendance] = await Promise.all([
      pool.query(`
        SELECT d.id, d.name, d.code,
          COUNT(DISTINCT sp.user_id) as students,
          COUNT(DISTINCT tp.user_id) as teachers,
          ROUND(COUNT(a.id) FILTER (WHERE a.status='present') * 100.0 / NULLIF(COUNT(a.id),0),1) as attendance,
          COALESCE(SUM(fp.amount_paid),0) as fees_collected
        FROM departments d
        LEFT JOIN student_profiles sp ON sp.department_id = d.id
        LEFT JOIN teacher_profiles tp ON tp.department_id = d.id
        LEFT JOIN attendance a ON a.department_id = d.id AND a.date >= CURRENT_DATE - INTERVAL '30 days'
        LEFT JOIN fee_payments fp ON fp.student_id = sp.user_id
        GROUP BY d.id ORDER BY d.name
      `),
      pool.query('SELECT COUNT(*) FROM student_profiles'),
      pool.query('SELECT COUNT(*) FROM teacher_profiles'),
      pool.query(`SELECT ROUND(COUNT(*) FILTER (WHERE status='present') * 100.0 / NULLIF(COUNT(*),0),1) as percentage FROM attendance WHERE date >= CURRENT_DATE - INTERVAL '30 days'`),
      pool.query('SELECT COALESCE(SUM(amount_paid),0) as total FROM fee_payments'),
      pool.query(`SELECT e.*, d.code as dept_code FROM examinations e JOIN departments d ON d.id = e.department_id ORDER BY e.exam_date DESC LIMIT 10`),
      pool.query(`SELECT * FROM notices WHERE is_active = true ORDER BY created_at DESC LIMIT 20`),
      pool.query(`
        SELECT u.id, u.name, u.email, tp.employee_id, tp.designation, tp.phone,
          d.name as department, d.code as dept_code,
          COUNT(DISTINCT a.date) as total_classes,
          COUNT(DISTINCT CASE WHEN a.date >= CURRENT_DATE - INTERVAL '30 days' THEN a.date END) as monthly_classes,
          COUNT(DISTINCT CASE WHEN a.date = CURRENT_DATE THEN a.date END) as today_marked
        FROM users u
        JOIN teacher_profiles tp ON tp.user_id = u.id
        JOIN departments d ON d.id = tp.department_id
        LEFT JOIN attendance a ON a.marked_by = u.id
        GROUP BY u.id, u.name, u.email, tp.employee_id, tp.designation, tp.phone, d.name, d.code
        ORDER BY d.code, tp.employee_id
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
      recentExams: recentExams.rows,
      notices: notices.rows,
      teachers: teacherAttendance.rows
    })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

// ── Extra Attendance Request ──────────────────────────────────────────
// Student submits request (max 15% of total classes)
router.post('/student/attendance-request', protect, async (req, res) => {
  const { from_date, to_date, no_of_classes, no_of_days, reason, proof_url } = req.body
  if (!from_date || !to_date || !no_of_classes || !reason)
    return res.status(400).json({ message: 'from_date, to_date, no_of_classes and reason are required' })
  try {
    // 15% cap: based on total classes across all subjects
    const totalRes = await pool.query(
      `SELECT COUNT(*) as total FROM attendance WHERE student_id = $1`, [req.user.id]
    )
    const approvedRes = await pool.query(
      `SELECT COALESCE(SUM(no_of_classes),0) as approved FROM attendance_requests
       WHERE student_id = $1 AND status = 'approved'`, [req.user.id]
    )
    const total = parseInt(totalRes.rows[0].total) || 0
    const alreadyApproved = parseInt(approvedRes.rows[0].approved) || 0
    const cap = Math.floor(total * 0.15)
    if (cap > 0 && (alreadyApproved + parseInt(no_of_classes)) > cap)
      return res.status(400).json({ message: `Limit exceeded: max ${cap} extra classes allowed (15% of ${total} total classes). Already approved: ${alreadyApproved}` })

    await pool.query(
      `INSERT INTO attendance_requests (student_id, from_date, to_date, no_of_classes, no_of_days, reason, proof_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [req.user.id, from_date, to_date, no_of_classes, no_of_days || null, reason, proof_url || null]
    )
    res.json({ message: 'Request submitted successfully' })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Server error' })
  }
})

// Get student's own requests
router.get('/student/attendance-requests', protect, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ar.*, u.name as reviewed_by_name
       FROM attendance_requests ar
       LEFT JOIN users u ON u.id = ar.reviewed_by
       WHERE ar.student_id = $1 ORDER BY ar.created_at DESC`,
      [req.user.id]
    )
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// HOD/Teacher approves or rejects — on approve, insert present in attendance
router.patch('/attendance-request/:id', protect, async (req, res) => {
  const { status } = req.body // 'approved' or 'rejected'
  if (!['approved', 'rejected'].includes(status))
    return res.status(400).json({ message: 'Invalid status' })
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const reqRes = await client.query(
      `UPDATE attendance_requests SET status=$1, reviewed_by=$2, reviewed_at=NOW()
       WHERE id=$3 RETURNING *`,
      [status, req.user.id, req.params.id]
    )
    if (!reqRes.rows.length) return res.status(404).json({ message: 'Request not found' })
    const r = reqRes.rows[0]

    if (status === 'approved') {
      // Get student profile for dept/semester/section
      const sp = await client.query(
        `SELECT sp.department_id, sp.semester, sp.section FROM student_profiles sp WHERE sp.user_id=$1`,
        [r.student_id]
      )
      if (sp.rows.length) {
        const { department_id, semester, section } = sp.rows[0]
        await client.query(
          `INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
           VALUES ($1,$2,$3,$4,$5,$6,'present',$7)
           ON CONFLICT (student_id, subject, date) DO UPDATE SET status='present'`,
          [r.student_id, department_id, semester, section, r.subject, r.date, req.user.id]
        )
      }
    }
    await client.query('COMMIT')
    res.json({ message: `Request ${status}` })
  } catch (err) {
    await client.query('ROLLBACK')
    console.error(err)
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
})

// ── Subject Feedback ───────────────────────────────────────────────────
router.post('/student/feedback', protect, async (req, res) => {
  const { subject, teaching_quality, content_clarity, punctuality, overall, comments } = req.body
  if (!subject || !teaching_quality || !overall)
    return res.status(400).json({ message: 'subject and ratings are required' })
  try {
    const sp = await pool.query(
      `SELECT department_id, semester FROM student_profiles WHERE user_id=$1`, [req.user.id]
    )
    if (!sp.rows.length) return res.status(404).json({ message: 'Profile not found' })
    const { department_id, semester } = sp.rows[0]
    await pool.query(
      `INSERT INTO feedback (student_id, subject, department_id, semester, teaching_quality, content_clarity, punctuality, overall, comments)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (student_id, subject) DO UPDATE SET
         teaching_quality=$5, content_clarity=$6, punctuality=$7, overall=$8, comments=$9, created_at=NOW()`,
      [req.user.id, subject, department_id, semester, teaching_quality, content_clarity, punctuality, overall, comments || null]
    )
    res.json({ message: 'Feedback submitted successfully' })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Server error' })
  }
})

// Get student's own feedback
router.get('/student/feedback', protect, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM feedback WHERE student_id=$1 ORDER BY created_at DESC`, [req.user.id]
    )
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
