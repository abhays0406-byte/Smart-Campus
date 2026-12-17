const pool = require('../config/db')
const { mergeSubjectAttendance } = require('./attendanceCalc')

async function getStudentProfile(userId, runner = pool) {
  const res = await runner.query(
    `SELECT sp.*, d.name AS department, d.code AS dept_code
     FROM student_profiles sp
     JOIN departments d ON d.id = sp.department_id
     WHERE sp.user_id = $1`,
    [userId]
  )
  return res.rows[0] || null
}

async function getStudentCohortAttendance(studentId, semester, runner = pool) {
  const [rawRes, adjRes, semRes] = await Promise.all([
    runner.query(
      `SELECT subject, class_type,
         COUNT(*) FILTER (WHERE status = 'present')::int AS raw_present,
         COUNT(*) FILTER (WHERE status = 'absent')::int AS raw_absent,
         COUNT(*) FILTER (WHERE status = 'leave')::int AS raw_leave,
         COUNT(*)::int AS raw_total
       FROM attendance
       WHERE student_id = $1 AND semester = $2
       GROUP BY subject, class_type`,
      [studentId, semester]
    ),
    runner.query(
      `SELECT aa.subject, aa.class_type,
         COALESCE(SUM(aa.classes_added), 0)::int AS approved_adjustments
       FROM attendance_adjustments aa
       JOIN attendance_requests ar ON ar.id = aa.request_id
       WHERE aa.student_id = $1
         AND aa.semester = $2
         AND aa.status = 'approved'
         AND ar.status = 'approved'
       GROUP BY aa.subject, aa.class_type`,
      [studentId, semester]
    ),
    runner.query(
      `SELECT DISTINCT semester FROM attendance WHERE student_id = $1
       UNION
       SELECT DISTINCT semester FROM attendance_adjustments WHERE student_id = $1 AND status = 'approved'
       ORDER BY semester`,
      [studentId]
    ),
  ])

  const merged = mergeSubjectAttendance(rawRes.rows, adjRes.rows)
  const availableSemesters = semRes.rows.map(r => r.semester)
  if (!availableSemesters.includes(semester)) {
    availableSemesters.push(semester)
    availableSemesters.sort((a, b) => a - b)
  }

  return {
    ...merged,
    available_semesters: availableSemesters,
  }
}

async function getStudentRequestAllowance(studentId, semester, runner = pool) {
  const [totalRes, reqRes] = await Promise.all([
    runner.query(
      `SELECT COUNT(*)::int AS total
       FROM attendance
       WHERE student_id = $1 AND semester = $2`,
      [studentId, semester]
    ),
    runner.query(
      `SELECT
         COALESCE(SUM(no_of_classes) FILTER (WHERE status = 'approved'), 0)::int AS approved_classes,
         COALESCE(SUM(no_of_classes) FILTER (WHERE status = 'pending'), 0)::int AS pending_classes
       FROM attendance_requests
       WHERE student_id = $1 AND semester = $2`,
      [studentId, semester]
    ),
  ])

  const totalClasses = totalRes.rows[0]?.total || 0
  const approvedClasses = reqRes.rows[0]?.approved_classes || 0
  const pendingClasses = reqRes.rows[0]?.pending_classes || 0
  const maxAllowed = Math.floor(totalClasses * 0.15)
  const committedClasses = approvedClasses + pendingClasses
  const remainingClasses = Math.max(0, maxAllowed - committedClasses)

  return {
    semester,
    total_classes: totalClasses,
    max_allowed: maxAllowed,
    approved_classes: approvedClasses,
    pending_classes: pendingClasses,
    committed_classes: committedClasses,
    remaining_classes: remainingClasses,
  }
}

async function isStaffAuthorizedForCohort(
  user,
  { departmentId, semester, section, subject = null, requireSubject = false },
  runner = pool
) {
  if (!user || !user.role) return false
  if (['super_admin', 'college_admin'].includes(user.role)) {
    return true
  }

  if (user.role === 'hod') {
    const res = await runner.query(
      `SELECT department_id FROM teacher_profiles WHERE user_id = $1`,
      [user.id]
    )
    if (!res.rows.length) return false
    return res.rows[0].department_id === departmentId
  }

  if (user.role === 'teacher') {
    if (requireSubject && !subject) return false
    const params = [user.id, departmentId, semester, section]
    let sql = `
      SELECT 1
      FROM timetable
      WHERE teacher_id = $1
        AND department_id = $2
        AND semester = $3
        AND SPLIT_PART(section, '-', 1) = $4`
    if (requireSubject) {
      params.push(subject)
      sql += ` AND subject = $5`
    }
    sql += ` LIMIT 1`
    const res = await runner.query(sql, params)
    return res.rows.length > 0
  }

  return false
}

module.exports = {
  getStudentProfile,
  getStudentCohortAttendance,
  getStudentRequestAllowance,
  isStaffAuthorizedForCohort,
}
