const pool = require('../config/db')

function formatDueLabel(dueAt) {
  if (!dueAt) return ''
  const dt = new Date(dueAt)
  if (Number.isNaN(dt.getTime())) return ''
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// 1. Notify eligible cohort students when an assignment becomes published.
async function notifyPublishedAssignment(assignment) {
  if (!assignment || assignment.status !== 'published') return
  try {
    const deptRes = await pool.query('SELECT code FROM departments WHERE id = $1', [assignment.department_id])
    const deptCode = deptRes.rows[0]?.code || ''
    const title = `New Assignment: ${assignment.title}`.slice(0, 200)
    const dueLabel = formatDueLabel(assignment.due_at)
    const message = `${assignment.subject} (${deptCode} Sem ${assignment.semester}-${assignment.section})${dueLabel ? ` · Due ${dueLabel}` : ''} [Ref #${assignment.id}]`

    await pool.query(
      `INSERT INTO notifications (user_id, title, message, type)
       SELECT sp.user_id, $4::varchar(200), $5::text, 'info'::varchar(20)
       FROM student_profiles sp
       JOIN users u ON u.id = sp.user_id
       WHERE sp.department_id = $1
         AND sp.semester = $2
         AND sp.section = $3
         AND COALESCE(u.is_active, true) = true
         AND NOT EXISTS (
           SELECT 1 FROM notifications n
           WHERE n.user_id = sp.user_id
             AND n.title = $4::varchar(200)
             AND n.message = $5::text
         )`,
      [assignment.department_id, assignment.semester, assignment.section, title, message]
    )
  } catch (err) {
    console.error('Notification error (publish):', err.message)
  }
}

// 2. Notify assignment owner when a student submits an attempt (never expose submission content).
async function notifyTeacherSubmission({ assignment, studentId, attemptNumber, isLate }) {
  if (!assignment?.teacher_id) return
  try {
    const stuRes = await pool.query('SELECT name FROM users WHERE id = $1', [studentId])
    const studentName = stuRes.rows[0]?.name || 'A student'
    const title = `New Submission: ${assignment.title}`.slice(0, 200)
    const message = `${studentName} submitted Attempt #${attemptNumber}${isLate ? ' (Late)' : ''} for "${assignment.title}" [Ref #${assignment.id}].`
    const type = isLate ? 'warning' : 'info'

    await pool.query(
      `INSERT INTO notifications (user_id, title, message, type)
       SELECT $1::int, $2::varchar(200), $3::text, $4::varchar(20)
       WHERE NOT EXISTS (
         SELECT 1 FROM notifications n
         WHERE n.user_id = $1::int
           AND n.title = $2::varchar(200)
           AND n.message = $3::text
       )`,
      [assignment.teacher_id, title, message, type]
    )
  } catch (err) {
    console.error('Notification error (submission):', err.message)
  }
}

// 3. Notify student when their submission attempt is evaluated.
async function notifyStudentEvaluation({ studentId, assignmentId, assignmentTitle, attemptNumber, marks, maxMarks }) {
  if (!studentId) return
  try {
    const title = `Assignment Evaluated: ${assignmentTitle}`.slice(0, 200)
    const message = `Attempt #${attemptNumber} for "${assignmentTitle}" has been evaluated: ${marks} / ${maxMarks} marks [Ref #${assignmentId}].`

    await pool.query(
      `INSERT INTO notifications (user_id, title, message, type)
       SELECT $1::int, $2::varchar(200), $3::text, 'success'::varchar(20)
       WHERE NOT EXISTS (
         SELECT 1 FROM notifications n
         WHERE n.user_id = $1::int
           AND n.title = $2::varchar(200)
           AND n.message = $3::text
       )`,
      [studentId, title, message]
    )
  } catch (err) {
    console.error('Notification error (evaluation):', err.message)
  }
}

module.exports = {
  notifyPublishedAssignment,
  notifyTeacherSubmission,
  notifyStudentEvaluation,
}
