const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')
const { fetchVisibleNoticesForUser } = require('./notices.routes')
const { authorize } = require('../middleware/auth.middleware')
const {
  parsePositiveInt,
  parseSemester,
  parseClassType,
  parseAttendanceStatus,
  parseISODate,
  parseYearMonth,
  getTodayIST,
  getCurrentMonthIST,
  isValidHttpUrl,
  calculateMetrics,
} = require('../utils/attendanceCalc')
const {
  getStudentProfile,
  getStudentCohortAttendance,
  getStudentRequestAllowance,
  isStaffAuthorizedForCohort,
} = require('../utils/attendanceQueries')
const {
  notifyAttendanceRequestReviewed,
  notifyAttendanceRequestWithdrawn,
} = require('../utils/attendanceNotifications')

const STAFF_ATTENDANCE_ROLES = ['teacher', 'hod', 'college_admin', 'super_admin']
const VALID_REQUEST_STATUSES = ['pending', 'approved', 'rejected', 'withdrawn']

// Student ka apna data
router.get('/student', protect, authorize('student'), async (req, res) => {
  try {
    const sp = await getStudentProfile(req.user.id)
    if (!sp) return res.status(404).json({ message: 'Profile not found' })

    const [cohortAttendance, timetable, exams, fees, notices] = await Promise.all([
      getStudentCohortAttendance(req.user.id, sp.semester),
      pool.query(`
        SELECT t.*, u.name AS teacher_name
        FROM timetable t
        LEFT JOIN users u ON u.id = t.teacher_id
        WHERE t.department_id = $1 AND t.semester = $2 AND t.section IN ($3, $4, $5)
        ORDER BY CASE t.day WHEN 'Monday' THEN 1 WHEN 'Tuesday' THEN 2 WHEN 'Wednesday' THEN 3
          WHEN 'Thursday' THEN 4 WHEN 'Friday' THEN 5 WHEN 'Saturday' THEN 6 END, t.start_time
      `, [sp.department_id, sp.semester, sp.section, sp.section + '-B1', sp.section + '-B2']),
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
      fetchVisibleNoticesForUser(req.user, 5)
    ])

    res.json({
      profile: sp,
      attendance: cohortAttendance.subjects,
      attendance_summary: {
        semester: sp.semester,
        overall: cohortAttendance.overall,
        theory: cohortAttendance.theory,
        practical: cohortAttendance.practical,
      },
      timetable: timetable.rows,
      exams: exams.rows,
      fees: fees.rows,
      notices: notices.rows
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// Teacher ka apna data
router.get('/teacher', protect, authorize('teacher', 'hod'), async (req, res) => {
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
      fetchVisibleNoticesForUser(req.user, 5),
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
router.get('/hod', protect, authorize('hod'), async (req, res) => {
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
      fetchVisibleNoticesForUser(req.user, 5),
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
router.get('/parent', protect, authorize('parent'), async (req, res) => {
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
      const [cohortAtt, exams, fees, notices] = await Promise.all([
        getStudentCohortAttendance(child.id, child.semester),
        pool.query(`
          SELECT e.title, e.subject, e.exam_date, e.max_marks,
            CASE WHEN e.results_published = true THEN er.marks_obtained ELSE NULL END AS marks_obtained,
            e.results_published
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
        fetchVisibleNoticesForUser(req.user, 5)
      ])
      return { ...child, attendance: cohortAtt.subjects, exams: exams.rows, fees: fees.rows, notices: notices.rows }
    }))

    res.json({ children: childrenData })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

// Dean ka data
router.get('/dean', protect, authorize('dean'), async (req, res) => {
  try {
    const assignedRes = await pool.query(
      `SELECT department_id FROM dean_departments WHERE dean_id = $1`,
      [req.user.id]
    )
    let allowedDeptIds = assignedRes.rows.map(r => r.department_id)
    if (allowedDeptIds.length === 0) {
      const allDepts = await pool.query(`SELECT id FROM departments ORDER BY id`)
      allowedDeptIds = allDepts.rows.map(r => r.id)
    }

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
        WHERE d.id = ANY($1)
        GROUP BY d.id ORDER BY d.name
      `, [allowedDeptIds]),
      pool.query('SELECT COUNT(*) FROM student_profiles WHERE department_id = ANY($1)', [allowedDeptIds]),
      pool.query('SELECT COUNT(*) FROM teacher_profiles WHERE department_id = ANY($1)', [allowedDeptIds]),
      pool.query(`
        SELECT ROUND(COUNT(*) FILTER (WHERE status='present') * 100.0 / NULLIF(COUNT(*),0),1) as percentage
        FROM attendance WHERE department_id = ANY($1) AND date >= CURRENT_DATE - INTERVAL '30 days'
      `, [allowedDeptIds]),
      pool.query(`
        SELECT d.name as department, d.code, COUNT(*) as count
        FROM student_profiles sp
        JOIN departments d ON d.id = sp.department_id
        JOIN attendance a ON a.student_id = sp.user_id
        WHERE sp.department_id = ANY($1) AND a.date >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY d.id, d.name, d.code
        HAVING ROUND(COUNT(*) FILTER (WHERE a.status='present') * 100.0 / NULLIF(COUNT(*),0),1) < 75
      `, [allowedDeptIds]),
      pool.query(`
        SELECT e.id, e.department_id, e.semester, e.title, e.subject, e.exam_date, e.start_time, e.end_time,
               e.max_marks, e.exam_type, e.results_published, d.code as dept_code,
          COUNT(er.id) as results_entered,
          (SELECT COUNT(*) FROM student_profiles sp2 WHERE sp2.department_id = e.department_id AND sp2.semester = e.semester) as total_students
        FROM examinations e
        JOIN departments d ON d.id = e.department_id
        LEFT JOIN exam_results er ON er.exam_id = e.id
        WHERE e.department_id = ANY($1)
        GROUP BY e.id, d.code
        ORDER BY e.exam_date DESC LIMIT 10
      `, [allowedDeptIds]),
      fetchVisibleNoticesForUser(req.user, 10),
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
        WHERE tp.department_id = ANY($1)
        GROUP BY u.id, u.name, u.email, tp.employee_id, tp.designation, tp.phone, d.name, d.code
        ORDER BY d.code, tp.employee_id
      `, [allowedDeptIds])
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
router.get('/director', protect, authorize('director'), async (req, res) => {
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
      fetchVisibleNoticesForUser(req.user, 20),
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

// ── Student Attendance Summary, Calendar & History ─────────────────────
router.get('/student/attendance/summary', protect, authorize('student'), async (req, res) => {
  try {
    const sp = await getStudentProfile(req.user.id)
    if (!sp) return res.status(404).json({ message: 'Profile not found' })

    const rawSem = req.query.semester
    const semester = rawSem !== undefined && rawSem !== ''
      ? parseSemester(rawSem)
      : sp.semester
    if (!semester) {
      return res.status(400).json({ message: 'Semester must be an integer between 1 and 8' })
    }

    const [cohortAttendance, adjItemsRes, allowance] = await Promise.all([
      getStudentCohortAttendance(req.user.id, semester),
      pool.query(
        `SELECT aa.id, aa.request_id, aa.semester, aa.subject, aa.class_type,
           aa.classes_added, aa.status, aa.approved_at,
           u.name AS approved_by_name,
           to_char(ar.from_date, 'YYYY-MM-DD') AS from_date,
           to_char(ar.to_date, 'YYYY-MM-DD') AS to_date
         FROM attendance_adjustments aa
         JOIN attendance_requests ar ON ar.id = aa.request_id
         LEFT JOIN users u ON u.id = aa.approved_by
         WHERE aa.student_id = $1
           AND aa.semester = $2
           AND aa.status = 'approved'
           AND ar.status = 'approved'
         ORDER BY aa.approved_at DESC`,
        [req.user.id, semester]
      ),
      getStudentRequestAllowance(req.user.id, semester),
    ])

    res.json({
      semester,
      current_semester: sp.semester,
      available_semesters: cohortAttendance.available_semesters,
      overall: cohortAttendance.overall,
      theory: cohortAttendance.theory,
      practical: cohortAttendance.practical,
      subjects: cohortAttendance.subjects,
      adjustments: {
        total_approved_classes: cohortAttendance.overall.approved_adjustments,
        items: adjItemsRes.rows,
      },
      request_allowance: allowance,
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.get('/student/attendance/calendar', protect, authorize('student'), async (req, res) => {
  try {
    const sp = await getStudentProfile(req.user.id)
    if (!sp) return res.status(404).json({ message: 'Profile not found' })

    const monthInput = req.query.month !== undefined && req.query.month !== ''
      ? req.query.month
      : getCurrentMonthIST()
    const parsedMonth = parseYearMonth(monthInput)
    if (!parsedMonth) {
      return res.status(400).json({ message: 'month must be formatted as YYYY-MM' })
    }

    const rawSem = req.query.semester
    const semester = rawSem !== undefined && rawSem !== ''
      ? parseSemester(rawSem)
      : sp.semester
    if (!semester) {
      return res.status(400).json({ message: 'Semester must be an integer between 1 and 8' })
    }

    const { monthStr, year, month } = parsedMonth
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
    const monthStart = `${monthStr}-01`
    const monthEnd = `${monthStr}-${String(daysInMonth).padStart(2, '0')}`

    const [attRes, ttRes, adjRes] = await Promise.all([
      pool.query(
        `SELECT id, to_char(date, 'YYYY-MM-DD') AS date, subject, class_type, status, semester
         FROM attendance
         WHERE student_id = $1
           AND semester = $2
           AND date >= $3::date
           AND date <= $4::date
         ORDER BY date ASC, class_type DESC, subject ASC`,
        [req.user.id, semester, monthStart, monthEnd]
      ),
      pool.query(
        `SELECT t.id, t.day, t.section, t.subject,
           to_char(t.start_time, 'HH24:MI') AS start_time,
           to_char(t.end_time, 'HH24:MI') AS end_time,
           t.room, u.name AS teacher_name
         FROM timetable t
         LEFT JOIN users u ON u.id = t.teacher_id
         WHERE t.department_id = $1
           AND t.semester = $2
           AND t.section IN ($3, $4, $5)
         ORDER BY t.start_time`,
        [sp.department_id, semester, sp.section, sp.section + '-B1', sp.section + '-B2']
      ),
      pool.query(
        `SELECT aa.id, aa.request_id, aa.subject, aa.class_type, aa.classes_added,
           aa.approved_at, u.name AS approved_by_name,
           to_char(ar.from_date, 'YYYY-MM-DD') AS from_date,
           to_char(ar.to_date, 'YYYY-MM-DD') AS to_date
         FROM attendance_adjustments aa
         JOIN attendance_requests ar ON ar.id = aa.request_id
         LEFT JOIN users u ON u.id = aa.approved_by
         WHERE aa.student_id = $1
           AND aa.semester = $2
           AND aa.status = 'approved'
           AND ar.status = 'approved'
           AND ar.from_date <= $4::date
           AND ar.to_date >= $3::date
         ORDER BY ar.from_date ASC, aa.id ASC`,
        [req.user.id, semester, monthStart, monthEnd]
      ),
    ])

    const days = {}
    let presentTotal = 0
    let absentTotal = 0
    let leaveTotal = 0

    for (const row of attRes.rows) {
      if (!days[row.date]) {
        days[row.date] = {
          date: row.date,
          present: 0,
          absent: 0,
          leave: 0,
          total: 0,
          records: [],
        }
      }
      const d = days[row.date]
      d.total += 1
      if (row.status === 'present') {
        d.present += 1
        presentTotal += 1
      } else if (row.status === 'absent') {
        d.absent += 1
        absentTotal += 1
      } else if (row.status === 'leave') {
        d.leave += 1
        leaveTotal += 1
      }
      d.records.push({
        id: row.id,
        subject: row.subject,
        class_type: row.class_type,
        status: row.status,
      })
    }

    const timetableByDay = {}
    for (const row of ttRes.rows) {
      if (!timetableByDay[row.day]) timetableByDay[row.day] = []
      timetableByDay[row.day].push({
        id: row.id,
        subject: row.subject,
        section: row.section,
        start_time: row.start_time,
        end_time: row.end_time,
        room: row.room,
        teacher_name: row.teacher_name,
      })
    }

    res.json({
      month: monthStr,
      year,
      month_number: month,
      days_in_month: daysInMonth,
      semester,
      holidays_supported: false,
      days,
      month_totals: {
        present: presentTotal,
        absent: absentTotal,
        leave: leaveTotal,
        total: presentTotal + absentTotal + leaveTotal,
      },
      timetable_by_day: timetableByDay,
      approved_adjustments: adjRes.rows,
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.get('/student/attendance/history', protect, authorize('student'), async (req, res) => {
  try {
    const sp = await getStudentProfile(req.user.id)
    if (!sp) return res.status(404).json({ message: 'Profile not found' })

    const { semester: semParam, subject, class_type, status, from_date, to_date, page, limit } = req.query

    let semesterFilter = sp.semester
    if (semParam !== undefined && semParam !== '') {
      if (semParam === 'all') {
        semesterFilter = null
      } else {
        semesterFilter = parseSemester(semParam)
        if (!semesterFilter) {
          return res.status(400).json({ message: 'Semester must be 1-8 or all' })
        }
      }
    }

    const conditions = ['student_id = $1']
    const params = [req.user.id]

    if (semesterFilter !== null) {
      params.push(semesterFilter)
      conditions.push(`semester = $${params.length}`)
    }

    if (subject !== undefined && subject !== '') {
      if (typeof subject !== 'string' || !subject.trim() || subject.trim().length > 150) {
        return res.status(400).json({ message: 'Invalid subject filter' })
      }
      params.push(subject.trim())
      conditions.push(`subject = $${params.length}`)
    }

    if (class_type !== undefined && class_type !== '') {
      const ct = parseClassType(class_type)
      if (!ct) {
        return res.status(400).json({ message: 'class_type must be theory or practical' })
      }
      params.push(ct)
      conditions.push(`class_type = $${params.length}`)
    }

    if (status !== undefined && status !== '') {
      const st = parseAttendanceStatus(status)
      if (!st) {
        return res.status(400).json({ message: 'status must be present, absent, or leave' })
      }
      params.push(st)
      conditions.push(`status = $${params.length}`)
    }

    let fromDateStr = null
    if (from_date !== undefined && from_date !== '') {
      fromDateStr = parseISODate(from_date)
      if (!fromDateStr) {
        return res.status(400).json({ message: 'from_date must be YYYY-MM-DD' })
      }
      params.push(fromDateStr)
      conditions.push(`date >= $${params.length}::date`)
    }

    let toDateStr = null
    if (to_date !== undefined && to_date !== '') {
      toDateStr = parseISODate(to_date)
      if (!toDateStr) {
        return res.status(400).json({ message: 'to_date must be YYYY-MM-DD' })
      }
      params.push(toDateStr)
      conditions.push(`date <= $${params.length}::date`)
    }

    if (fromDateStr && toDateStr && fromDateStr > toDateStr) {
      return res.status(400).json({ message: 'from_date cannot be after to_date' })
    }

    const pageNum = page !== undefined && page !== '' ? parsePositiveInt(page) : 1
    if (!pageNum) return res.status(400).json({ message: 'page must be a positive integer' })

    const limitNum = limit !== undefined && limit !== '' ? parsePositiveInt(limit) : 20
    if (!limitNum || limitNum > 100) {
      return res.status(400).json({ message: 'limit must be an integer between 1 and 100' })
    }

    const whereClause = conditions.join(' AND ')
    const offset = (pageNum - 1) * limitNum

    const countQuery = pool.query(
      `SELECT COUNT(*)::int AS total FROM attendance WHERE ${whereClause}`,
      params
    )

    const rowsParams = [...params, limitNum, offset]
    const rowsQuery = pool.query(
      `SELECT id, to_char(date, 'YYYY-MM-DD') AS date, subject, class_type, status, semester, section
       FROM attendance
       WHERE ${whereClause}
       ORDER BY date DESC, class_type DESC, subject ASC
       LIMIT $${rowsParams.length - 1} OFFSET $${rowsParams.length}`,
      rowsParams
    )

    const monthlyQuery = pool.query(
      `SELECT to_char(date, 'YYYY-MM') AS month,
         COUNT(*) FILTER (WHERE status = 'present')::int AS raw_present,
         COUNT(*) FILTER (WHERE status = 'absent')::int AS raw_absent,
         COUNT(*) FILTER (WHERE status = 'leave')::int AS raw_leave,
         COUNT(*)::int AS raw_total
       FROM attendance
       WHERE ${whereClause}
       GROUP BY 1
       ORDER BY 1 DESC`,
      params
    )

    const adjConditions = ['aa.student_id = $1', "aa.status = 'approved'", "ar.status = 'approved'"]
    const adjParams = [req.user.id]
    if (semesterFilter !== null) {
      adjParams.push(semesterFilter)
      adjConditions.push(`aa.semester = $${adjParams.length}`)
    }
    const adjQuery = pool.query(
      `SELECT aa.id, aa.request_id, aa.semester, aa.subject, aa.class_type,
         aa.classes_added, aa.approved_at, u.name AS approved_by_name,
         to_char(ar.from_date, 'YYYY-MM-DD') AS from_date,
         to_char(ar.to_date, 'YYYY-MM-DD') AS to_date
       FROM attendance_adjustments aa
       JOIN attendance_requests ar ON ar.id = aa.request_id
       LEFT JOIN users u ON u.id = aa.approved_by
       WHERE ${adjConditions.join(' AND ')}
       ORDER BY aa.approved_at DESC`,
      adjParams
    )

    const [countRes, rowsRes, monthlyRes, adjRes] = await Promise.all([
      countQuery,
      rowsQuery,
      monthlyQuery,
      adjQuery,
    ])

    const totalRecords = countRes.rows[0]?.total || 0
    const totalPages = Math.max(1, Math.ceil(totalRecords / limitNum))

    const monthlySummary = monthlyRes.rows.map(m => {
      const calc = calculateMetrics({
        rawPresent: m.raw_present,
        rawAbsent: m.raw_absent,
        rawLeave: m.raw_leave,
        rawTotal: m.raw_total,
        approvedAdjustments: 0,
      })
      return {
        month: m.month,
        ...calc,
      }
    })

    res.json({
      semester: semesterFilter ?? 'all',
      current_semester: sp.semester,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total_records: totalRecords,
        total_pages: totalPages,
      },
      records: rowsRes.rows,
      monthly_summary: monthlySummary,
      approved_adjustments: adjRes.rows,
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// ── Extra Attendance Request ──────────────────────────────────────────
router.get('/student/attendance-requests/allowance', protect, authorize('student'), async (req, res) => {
  try {
    const sp = await getStudentProfile(req.user.id)
    if (!sp) return res.status(404).json({ message: 'Profile not found' })
    const rawSem = req.query.semester
    const semester = rawSem !== undefined && rawSem !== '' ? parseSemester(rawSem) : sp.semester
    if (!semester) return res.status(400).json({ message: 'Semester must be 1-8' })

    const allowance = await getStudentRequestAllowance(req.user.id, semester)
    res.json(allowance)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// Student submits request (max 15% of total classes across pending + approved)
router.post('/student/attendance-request', protect, authorize('student'), async (req, res) => {
  const { from_date, to_date, no_of_classes, no_of_days, subject, class_type, semester, reason, proof_url } = req.body || {}

  const fromDateStr = parseISODate(from_date)
  const toDateStr = parseISODate(to_date)
  const classesCount = parsePositiveInt(no_of_classes)
  const daysCount = no_of_days === undefined || no_of_days === null || no_of_days === ''
    ? null
    : parsePositiveInt(no_of_days)
  const subj = typeof subject === 'string' ? subject.trim() : ''
  const cType = parseClassType(class_type)
  const reasonStr = typeof reason === 'string' ? reason.trim() : ''
  const proofStr = typeof proof_url === 'string' ? proof_url.trim() : ''

  if (!fromDateStr || !toDateStr) {
    return res.status(400).json({ message: 'Valid from_date and to_date (YYYY-MM-DD) are required' })
  }
  if (fromDateStr > toDateStr) {
    return res.status(400).json({ message: 'from_date cannot be after to_date' })
  }
  const todayStr = getTodayIST()
  if (fromDateStr > todayStr || toDateStr > todayStr) {
    return res.status(400).json({ message: 'Future dates are not allowed for extra attendance requests' })
  }
  if (!classesCount) {
    return res.status(400).json({ message: 'no_of_classes must be a positive integer' })
  }
  if (no_of_days !== undefined && no_of_days !== null && no_of_days !== '' && !daysCount) {
    return res.status(400).json({ message: 'no_of_days must be a positive integer' })
  }
  if (!subj || subj.length > 150) {
    return res.status(400).json({ message: 'A valid subject (1-150 characters) is required' })
  }
  if (!cType) {
    return res.status(400).json({ message: 'class_type must be theory or practical' })
  }
  if (!reasonStr || reasonStr.length > 1000) {
    return res.status(400).json({ message: 'Reason is required (max 1000 characters)' })
  }
  if (proofStr && !isValidHttpUrl(proofStr)) {
    return res.status(400).json({ message: 'proof_url must be a valid http or https URL' })
  }

  const client = await pool.connect()
  try {
    const sp = await getStudentProfile(req.user.id, client)
    if (!sp) return res.status(404).json({ message: 'Profile not found' })

    const targetSemester = semester !== undefined && semester !== null && semester !== ''
      ? parseSemester(semester)
      : sp.semester
    if (!targetSemester) {
      return res.status(400).json({ message: 'semester must be an integer between 1 and 8' })
    }
    if (targetSemester !== sp.semester) {
      return res.status(400).json({ message: `Requests can only be submitted for your current semester (Sem ${sp.semester})` })
    }

    const cohortSubjects = await client.query(
      `SELECT DISTINCT subject FROM (
         SELECT subject FROM timetable WHERE department_id = $1 AND semester = $2 AND SPLIT_PART(section, '-', 1) = $3
         UNION
         SELECT subject FROM attendance WHERE student_id = $4 AND semester = $2
       ) s`,
      [sp.department_id, targetSemester, sp.section, req.user.id]
    )
    if (cohortSubjects.rows.length > 0 && !cohortSubjects.rows.some(r => r.subject === subj)) {
      return res.status(400).json({ message: 'Subject does not belong to your current cohort timetable or attendance' })
    }

    await client.query('BEGIN')
    await client.query('SELECT pg_advisory_xact_lock(77001, $1)', [req.user.id])

    const allowance = await getStudentRequestAllowance(req.user.id, targetSemester, client)
    if (allowance.committed_classes + classesCount > allowance.max_allowed) {
      await client.query('ROLLBACK')
      return res.status(400).json({
        message: `Limit exceeded: max ${allowance.max_allowed} extra classes allowed (15% of ${allowance.total_classes} total classes). Approved: ${allowance.approved_classes}, Pending: ${allowance.pending_classes}, Remaining: ${allowance.remaining_classes}`,
        allowance,
      })
    }

    const insertRes = await client.query(
      `INSERT INTO attendance_requests
         (student_id, from_date, to_date, no_of_classes, no_of_days, subject, class_type, semester, reason, proof_url, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'pending')
       RETURNING id, student_id,
         to_char(from_date, 'YYYY-MM-DD') AS from_date,
         to_char(to_date, 'YYYY-MM-DD') AS to_date,
         no_of_classes, no_of_days, subject, class_type, semester, reason, proof_url, status, created_at`,
      [req.user.id, fromDateStr, toDateStr, classesCount, daysCount, subj, cType, targetSemester, reasonStr, proofStr || null]
    )

    const updatedAllowance = await getStudentRequestAllowance(req.user.id, targetSemester, client)
    await client.query('COMMIT')

    res.status(201).json({
      message: 'Request submitted successfully',
      request: insertRes.rows[0],
      allowance: updatedAllowance,
    })
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {})
    console.error(err)
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
})

// Get student's own requests
router.get('/student/attendance-requests', protect, authorize('student'), async (req, res) => {
  try {
    const sp = await getStudentProfile(req.user.id)
    if (!sp) return res.status(404).json({ message: 'Profile not found' })

    const conditions = ['ar.student_id = $1']
    const params = [req.user.id]

    if (req.query.status !== undefined && req.query.status !== '') {
      const st = String(req.query.status).trim().toLowerCase()
      if (!VALID_REQUEST_STATUSES.includes(st)) {
        return res.status(400).json({ message: `status must be one of: ${VALID_REQUEST_STATUSES.join(', ')}` })
      }
      params.push(st)
      conditions.push(`ar.status = $${params.length}`)
    }

    let semForAllowance = sp.semester
    if (req.query.semester !== undefined && req.query.semester !== '') {
      if (req.query.semester !== 'all') {
        const sem = parseSemester(req.query.semester)
        if (!sem) return res.status(400).json({ message: 'semester must be 1-8 or all' })
        semForAllowance = sem
        params.push(sem)
        conditions.push(`ar.semester = $${params.length}`)
      }
    }

    const result = await pool.query(
      `SELECT ar.id, ar.student_id,
         to_char(ar.from_date, 'YYYY-MM-DD') AS from_date,
         to_char(ar.to_date, 'YYYY-MM-DD') AS to_date,
         ar.no_of_classes, ar.no_of_days, ar.subject, ar.class_type, ar.semester,
         ar.reason, ar.proof_url, ar.status, ar.reviewed_by, ar.reviewed_at,
         ar.withdrawn_at, ar.created_at,
         u.name AS reviewed_by_name,
         aa.id AS adjustment_id, aa.classes_added AS adjusted_classes
       FROM attendance_requests ar
       LEFT JOIN users u ON u.id = ar.reviewed_by
       LEFT JOIN attendance_adjustments aa ON aa.request_id = ar.id AND aa.status = 'approved'
       WHERE ${conditions.join(' AND ')}
       ORDER BY ar.created_at DESC, ar.id DESC`,
      params
    )

    if (req.query.include_meta === 'true') {
      const allowance = await getStudentRequestAllowance(req.user.id, semForAllowance)
      return res.json({ requests: result.rows, allowance })
    }
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// Student withdraws their own pending request
router.patch('/student/attendance-requests/:id/withdraw', protect, authorize('student'), async (req, res) => {
  const reqId = parsePositiveInt(req.params.id)
  if (!reqId) return res.status(400).json({ message: 'Invalid request ID' })

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const found = await client.query(
      `SELECT id, student_id, status, subject, class_type, no_of_classes,
         to_char(from_date, 'YYYY-MM-DD') AS from_date,
         to_char(to_date, 'YYYY-MM-DD') AS to_date
       FROM attendance_requests
       WHERE id = $1
       FOR UPDATE`,
      [reqId]
    )
    if (!found.rows.length) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Request not found' })
    }

    const r = found.rows[0]
    if (r.student_id !== req.user.id) {
      await client.query('ROLLBACK')
      return res.status(403).json({ message: 'Not authorized to withdraw this request' })
    }
    if (r.status !== 'pending') {
      await client.query('ROLLBACK')
      return res.status(409).json({ message: `Cannot withdraw a request that is already ${r.status}` })
    }

    const updated = await client.query(
      `UPDATE attendance_requests
       SET status = 'withdrawn', withdrawn_at = NOW()
       WHERE id = $1
       RETURNING id, status, withdrawn_at`,
      [reqId]
    )
    await client.query('COMMIT')

    await notifyAttendanceRequestWithdrawn({
      studentId: req.user.id,
      requestId: r.id,
      subject: r.subject,
      classType: r.class_type,
      noOfClasses: r.no_of_classes,
      fromDate: r.from_date,
      toDate: r.to_date,
    })

    res.json({ message: 'Request withdrawn', request: updated.rows[0] })
  } catch {
    await client.query('ROLLBACK').catch(() => {})
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
})

// Staff view authorized extra attendance requests
router.get('/attendance-requests', protect, authorize(...STAFF_ATTENDANCE_ROLES), async (req, res) => {
  try {
    const conditions = []
    const params = []

    if (req.query.status !== undefined && req.query.status !== '') {
      const st = String(req.query.status).trim().toLowerCase()
      if (!VALID_REQUEST_STATUSES.includes(st)) {
        return res.status(400).json({ message: `status must be one of: ${VALID_REQUEST_STATUSES.join(', ')}` })
      }
      params.push(st)
      conditions.push(`ar.status = $${params.length}`)
    }

    if (req.query.semester !== undefined && req.query.semester !== '') {
      const sem = parseSemester(req.query.semester)
      if (!sem) return res.status(400).json({ message: 'semester must be 1-8' })
      params.push(sem)
      conditions.push(`ar.semester = $${params.length}`)
    }

    if (req.user.role === 'teacher') {
      params.push(req.user.id)
      conditions.push(`EXISTS (
        SELECT 1 FROM timetable t
        WHERE t.teacher_id = $${params.length}
          AND t.department_id = sp.department_id
          AND t.semester = ar.semester
          AND SPLIT_PART(t.section, '-', 1) = sp.section
          AND t.subject = ar.subject
      )`)
    } else if (req.user.role === 'hod') {
      const tp = await pool.query(`SELECT department_id FROM teacher_profiles WHERE user_id = $1`, [req.user.id])
      if (!tp.rows.length) return res.json([])
      params.push(tp.rows[0].department_id)
      conditions.push(`sp.department_id = $${params.length}`)
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
    const result = await pool.query(
      `SELECT ar.id, ar.student_id, u.name AS student_name, sp.roll_number,
         sp.department_id, d.code AS dept_code, sp.section,
         to_char(ar.from_date, 'YYYY-MM-DD') AS from_date,
         to_char(ar.to_date, 'YYYY-MM-DD') AS to_date,
         ar.no_of_classes, ar.no_of_days, ar.subject, ar.class_type, ar.semester,
         ar.reason, ar.proof_url, ar.status, ar.reviewed_by, ar.reviewed_at,
         ar.withdrawn_at, ar.created_at,
         rev.name AS reviewed_by_name,
         aa.id AS adjustment_id, aa.classes_added AS adjusted_classes
       FROM attendance_requests ar
       JOIN users u ON u.id = ar.student_id
       JOIN student_profiles sp ON sp.user_id = ar.student_id
       JOIN departments d ON d.id = sp.department_id
       LEFT JOIN users rev ON rev.id = ar.reviewed_by
       LEFT JOIN attendance_adjustments aa ON aa.request_id = ar.id AND aa.status = 'approved'
       ${whereClause}
       ORDER BY ar.created_at DESC, ar.id DESC`,
      params
    )
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// Staff (Teacher/HOD/Admin) approves or rejects — atomic adjustment creation without altering raw attendance
router.patch('/attendance-request/:id', protect, authorize(...STAFF_ATTENDANCE_ROLES), async (req, res) => {
  const reqId = parsePositiveInt(req.params.id)
  if (!reqId) return res.status(400).json({ message: 'Invalid request ID' })

  const { status } = req.body || {}
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status: must be approved or rejected' })
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const reqRes = await client.query(
      `SELECT ar.*, sp.department_id, sp.section,
         to_char(ar.from_date, 'YYYY-MM-DD') AS from_date_str,
         to_char(ar.to_date, 'YYYY-MM-DD') AS to_date_str
       FROM attendance_requests ar
       JOIN student_profiles sp ON sp.user_id = ar.student_id
       WHERE ar.id = $1
       FOR UPDATE OF ar`,
      [reqId]
    )
    if (!reqRes.rows.length) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Request not found' })
    }

    const r = reqRes.rows[0]

    const authorized = await isStaffAuthorizedForCohort(
      req.user,
      {
        departmentId: r.department_id,
        semester: r.semester,
        section: r.section,
        subject: r.subject,
        requireSubject: true,
      },
      client
    )
    if (!authorized) {
      await client.query('ROLLBACK')
      return res.status(403).json({ message: 'Not authorized to review this attendance request' })
    }

    if (r.status !== 'pending') {
      await client.query('ROLLBACK')
      return res.status(409).json({ message: `Request has already been ${r.status}` })
    }

    if (!r.subject || !['theory', 'practical'].includes(r.class_type) || !r.semester || !(r.no_of_classes > 0)) {
      await client.query('ROLLBACK')
      return res.status(400).json({ message: 'Request contains invalid adjustment metadata' })
    }

    let adjustment = null
    if (status === 'approved') {
      const existingAdj = await client.query(
        `SELECT id FROM attendance_adjustments WHERE request_id = $1`,
        [r.id]
      )
      if (existingAdj.rows.length) {
        await client.query('ROLLBACK')
        return res.status(409).json({ message: 'Adjustment already applied for this request' })
      }

      const adjRes = await client.query(
        `INSERT INTO attendance_adjustments
           (request_id, student_id, department_id, semester, subject, class_type, classes_added, status, approved_by, approved_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'approved', $8, NOW())
         RETURNING id, request_id, student_id, department_id, semester, subject, class_type, classes_added, status, approved_by, approved_at`,
        [r.id, r.student_id, r.department_id, r.semester, r.subject, r.class_type, r.no_of_classes, req.user.id]
      )
      adjustment = adjRes.rows[0]
    }

    const updatedReq = await client.query(
      `UPDATE attendance_requests
       SET status = $1, reviewed_by = $2, reviewed_at = NOW()
       WHERE id = $3
       RETURNING id, status, reviewed_by, reviewed_at`,
      [status, req.user.id, r.id]
    )

    await client.query('COMMIT')

    await notifyAttendanceRequestReviewed({
      studentId: r.student_id,
      requestId: r.id,
      status,
      subject: r.subject,
      classType: r.class_type,
      noOfClasses: r.no_of_classes,
      fromDate: r.from_date_str,
      toDate: r.to_date_str,
    })

    res.json({
      message: `Request ${status}`,
      request: updatedReq.rows[0],
      adjustment,
    })
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {})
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
