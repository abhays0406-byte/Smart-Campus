const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')
const { authorize } = require('../middleware/auth.middleware')
const {
  parsePositiveInt,
  parseSemester,
  parseClassType,
  parseAttendanceStatus,
  parseISODate,
  calculateMetrics,
} = require('../utils/attendanceCalc')
const { isStaffAuthorizedForCohort } = require('../utils/attendanceQueries')

const STAFF_ATTENDANCE_ROLES = ['teacher', 'hod', 'college_admin', 'super_admin']

function parseSection(val) {
  if (typeof val !== 'string') return null
  const s = val.trim()
  if (!s || s.length > 20 || !/^[A-Za-z0-9-]+$/.test(s)) return null
  return s.split('-')[0]
}

// GET students by department, semester, section (staff authorized by role/timetable/department)
router.get('/students', protect, authorize(...STAFF_ATTENDANCE_ROLES), async (req, res) => {
  const departmentId = parsePositiveInt(req.query.department_id)
  const semester = parseSemester(req.query.semester)
  const section = parseSection(req.query.section)

  if (!departmentId || !semester || !section) {
    return res.status(400).json({ message: 'Valid department_id, semester (1-8), and section are required' })
  }

  try {
    const allowed = await isStaffAuthorizedForCohort(req.user, {
      departmentId,
      semester,
      section,
      requireSubject: false,
    })
    if (!allowed) {
      return res.status(403).json({ message: 'Not authorized for this class cohort' })
    }

    const result = await pool.query(
      `SELECT u.id, u.name, sp.roll_number
       FROM users u
       JOIN student_profiles sp ON sp.user_id = u.id
       WHERE sp.department_id = $1 AND sp.semester = $2 AND sp.section = $3
       ORDER BY sp.roll_number`,
      [departmentId, semester, section]
    )
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// POST mark attendance (bulk)
router.post('/', protect, authorize(...STAFF_ATTENDANCE_ROLES), async (req, res) => {
  const { records, department_id, semester, section, subject, date, class_type } = req.body || {}

  if (!Array.isArray(records) || records.length === 0) {
    return res.status(400).json({ message: 'No records provided' })
  }

  const departmentId = parsePositiveInt(department_id)
  const sem = parseSemester(semester)
  const sec = parseSection(section)
  const subj = typeof subject === 'string' ? subject.trim() : ''
  const dateStr = parseISODate(date)
  const type = class_type === undefined || class_type === null || class_type === ''
    ? 'theory'
    : parseClassType(class_type)

  if (!departmentId || !sem || !sec || !subj || subj.length > 150 || !dateStr || !type) {
    return res.status(400).json({
      message: 'Valid department_id, semester, section, subject, date (YYYY-MM-DD), and class_type are required',
    })
  }

  const validatedRecords = []
  for (const r of records) {
    const sid = parsePositiveInt(r?.student_id)
    const st = parseAttendanceStatus(r?.status)
    if (!sid || !st) {
      return res.status(400).json({ message: 'Each attendance record requires valid student_id and status' })
    }
    validatedRecords.push({ student_id: sid, status: st })
  }

  const client = await pool.connect()
  try {
    const allowed = await isStaffAuthorizedForCohort(
      req.user,
      { departmentId, semester: sem, section: sec, subject: subj, requireSubject: true },
      client
    )
    if (!allowed) {
      return res.status(403).json({ message: 'Not authorized to mark attendance for this subject/cohort' })
    }

    const studentIds = [...new Set(validatedRecords.map(r => r.student_id))]
    const cohortCheck = await client.query(
      `SELECT user_id FROM student_profiles
       WHERE department_id = $1 AND semester = $2 AND section = $3 AND user_id = ANY($4::int[])`,
      [departmentId, sem, sec, studentIds]
    )
    if (cohortCheck.rows.length !== studentIds.length) {
      return res.status(400).json({ message: 'One or more students do not belong to the specified cohort' })
    }

    await client.query('BEGIN')
    for (const r of validatedRecords) {
      await client.query(
        `INSERT INTO attendance (student_id, department_id, semester, section, subject, date, class_type, status, marked_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (student_id, subject, class_type, date) DO UPDATE SET status = $8, marked_by = $9`,
        [r.student_id, departmentId, sem, sec, subj, dateStr, type, r.status, req.user.id]
      )
    }
    await client.query('COMMIT')
    res.json({ message: 'Attendance marked successfully' })
  } catch {
    await client.query('ROLLBACK').catch(() => {})
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
})

// GET attendance report by department/semester/section/subject (includes approved adjustments)
router.get('/report', protect, authorize(...STAFF_ATTENDANCE_ROLES), async (req, res) => {
  const departmentId = parsePositiveInt(req.query.department_id)
  const semester = parseSemester(req.query.semester)
  const section = parseSection(req.query.section)
  const subj = typeof req.query.subject === 'string' ? req.query.subject.trim() : ''
  const rawType = req.query.class_type
  const type = rawType === undefined || rawType === null || rawType === ''
    ? null
    : parseClassType(rawType)

  if (!departmentId || !semester || !section || !subj || subj.length > 150) {
    return res.status(400).json({ message: 'Valid department_id, semester, section, and subject are required' })
  }
  if (rawType !== undefined && rawType !== null && rawType !== '' && !type) {
    return res.status(400).json({ message: 'class_type must be theory or practical' })
  }

  try {
    const allowed = await isStaffAuthorizedForCohort(req.user, {
      departmentId,
      semester,
      section,
      subject: subj,
      requireSubject: true,
    })
    if (!allowed) {
      return res.status(403).json({ message: 'Not authorized to view report for this subject/cohort' })
    }

    const result = await pool.query(
      `SELECT u.id, u.name, sp.roll_number,
         COUNT(a.id) FILTER (WHERE a.status = 'present')::int AS raw_present,
         COUNT(a.id) FILTER (WHERE a.status = 'absent')::int AS raw_absent,
         COUNT(a.id) FILTER (WHERE a.status = 'leave')::int AS raw_leave,
         COUNT(a.id)::int AS raw_total,
         COALESCE(adj.approved_adjustments, 0)::int AS approved_adjustments
       FROM users u
       JOIN student_profiles sp ON sp.user_id = u.id
       LEFT JOIN attendance a
         ON a.student_id = u.id
        AND a.semester = $2
        AND a.subject = $4
        AND ($5::text IS NULL OR a.class_type = $5)
       LEFT JOIN (
         SELECT aa.student_id, SUM(aa.classes_added)::int AS approved_adjustments
         FROM attendance_adjustments aa
         JOIN attendance_requests ar ON ar.id = aa.request_id
         WHERE aa.semester = $2
           AND aa.subject = $4
           AND aa.status = 'approved'
           AND ar.status = 'approved'
           AND ($5::text IS NULL OR aa.class_type = $5)
         GROUP BY aa.student_id
       ) adj ON adj.student_id = u.id
       WHERE sp.department_id = $1 AND sp.semester = $2 AND sp.section = $3
       GROUP BY u.id, u.name, sp.roll_number, adj.approved_adjustments
       ORDER BY sp.roll_number`,
      [departmentId, semester, section, subj, type]
    )

    const formatted = result.rows.map(row => {
      const m = calculateMetrics({
        rawPresent: row.raw_present,
        rawAbsent: row.raw_absent,
        rawLeave: row.raw_leave,
        rawTotal: row.raw_total,
        approvedAdjustments: row.approved_adjustments,
      })
      return {
        id: row.id,
        name: row.name,
        roll_number: row.roll_number,
        ...m,
      }
    })

    res.json(formatted)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
