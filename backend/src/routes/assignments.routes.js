const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')
const { authorize } = require('../middleware/auth.middleware')
const {
  MAX_ATTACHMENTS,
  validateUploadedFiles,
  uploadFilesMiddleware,
  buildContentDisposition,
} = require('../utils/fileValidation')
const {
  notifyPublishedAssignment,
  notifyTeacherSubmission,
  notifyStudentEvaluation,
} = require('../utils/assignmentNotifications')

const TEACHING_ROLES = ['teacher', 'hod']
const OVERSIGHT_ROLES = ['super_admin', 'college_admin', 'director', 'dean', 'hod']
const VALID_STATUSES = ['draft', 'published', 'closed']
const STUDENT_FILTERS = ['all', 'pending', 'submitted', 'overdue', 'completed']
const MAX_INT32 = 2147483647

// Strictly parse positive 32-bit integer IDs (rejects arrays, floats, overflows, non-digits).
function parsePositiveInt(val) {
  if (typeof val === 'number') {
    return Number.isInteger(val) && val > 0 && val <= MAX_INT32 ? val : null
  }
  if (typeof val === 'string' && /^\d+$/.test(val.trim())) {
    const n = parseInt(val.trim(), 10)
    return Number.isInteger(n) && n > 0 && n <= MAX_INT32 ? n : null
  }
  return null
}

// Parse finite numeric score/marks cleanly.
function parseFiniteNumber(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : null
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val.trim())
    return Number.isFinite(n) ? n : null
  }
  return null
}

// Section-level only (e.g. 'A', 'B'): explicitly rejects batch suffixes like 'A-B1'.
function parseBaseSection(val) {
  if (typeof val !== 'string') return null
  const s = val.trim()
  if (!s || s.length > 20) return null
  if (!/^[A-Za-z0-9]+$/.test(s)) return null
  return s
}

function computeStudentStatus(latestStatus, hasSubmission, isOverdue) {
  if (hasSubmission && latestStatus === 'evaluated') return 'completed'
  if (hasSubmission) return 'submitted'
  if (isOverdue) return 'overdue'
  return 'pending'
}

async function isTeacherAuthorizedForCohort(userId, departmentId, semester, section, subject) {
  const res = await pool.query(
    `SELECT 1
     FROM timetable
     WHERE teacher_id = $1
       AND department_id = $2
       AND semester = $3
       AND SPLIT_PART(section, '-', 1) = $4
       AND subject = $5
     LIMIT 1`,
    [userId, departmentId, semester, section, subject]
  )
  return res.rows.length > 0
}

// 1. GET authorized subjects/cohorts taught by the authenticated teacher or HOD.
router.get('/teacher/subjects', protect, authorize(...TEACHING_ROLES), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT DISTINCT
         t.subject,
         t.department_id,
         d.name AS department,
         d.code AS dept_code,
         t.semester,
         SPLIT_PART(t.section, '-', 1) AS section
       FROM timetable t
       JOIN departments d ON d.id = t.department_id
       WHERE t.teacher_id = $1
       ORDER BY d.code, t.semester, section, t.subject`,
      [req.user.id]
    )
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// 2. GET assignments created by the authenticated teacher or HOD with filters.
router.get('/teacher', protect, authorize(...TEACHING_ROLES), async (req, res) => {
  const { status, semester, section, subject, limit, offset } = req.query

  const conditions = ['a.teacher_id = $1']
  const params = [req.user.id]

  if (status !== undefined && status !== '') {
    if (typeof status !== 'string' || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${VALID_STATUSES.join(', ')}` })
    }
    params.push(status)
    conditions.push(`a.status = $${params.length}`)
  }

  if (semester !== undefined && semester !== '') {
    const sem = parsePositiveInt(semester)
    if (!sem || sem > 8) {
      return res.status(400).json({ message: 'Semester must be an integer between 1 and 8' })
    }
    params.push(sem)
    conditions.push(`a.semester = $${params.length}`)
  }

  if (section !== undefined && section !== '') {
    const sec = parseBaseSection(section)
    if (!sec) {
      return res.status(400).json({ message: 'Invalid section filter (batch-specific sections are not supported)' })
    }
    params.push(sec)
    conditions.push(`a.section = $${params.length}`)
  }

  if (subject !== undefined && subject !== '') {
    if (typeof subject !== 'string' || !subject.trim() || subject.trim().length > 150) {
      return res.status(400).json({ message: 'Invalid subject filter' })
    }
    params.push(subject.trim())
    conditions.push(`a.subject = $${params.length}`)
  }

  let limitVal = 50
  if (limit !== undefined && limit !== '') {
    const parsedLimit = parsePositiveInt(limit)
    if (!parsedLimit || parsedLimit > 100) {
      return res.status(400).json({ message: 'Limit must be an integer between 1 and 100' })
    }
    limitVal = parsedLimit
  }

  let offsetVal = 0
  if (offset !== undefined && offset !== '') {
    if (typeof offset !== 'string' || !/^\d+$/.test(offset.trim())) {
      return res.status(400).json({ message: 'Offset must be a non-negative integer' })
    }
    offsetVal = parseInt(offset.trim(), 10)
    if (offsetVal > MAX_INT32) {
      return res.status(400).json({ message: 'Invalid offset' })
    }
  }

  params.push(limitVal, offsetVal)
  const limitIdx = params.length - 1
  const offsetIdx = params.length

  try {
    const result = await pool.query(
      `SELECT
         a.id, a.teacher_id, a.department_id, d.name AS department, d.code AS dept_code,
         a.semester, a.section, a.course_id, a.subject, a.subject_code,
         a.title, a.description, a.due_at, a.max_marks,
         a.allow_late, a.allow_resubmission, a.status, a.created_at, a.updated_at,
         (
           SELECT COUNT(*)::int
           FROM assignment_attachments aa
           WHERE aa.assignment_id = a.id
         ) AS attachment_count,
         (
           SELECT COUNT(*)::int
           FROM student_profiles sp
           WHERE sp.department_id = a.department_id
             AND sp.semester = a.semester
             AND sp.section = a.section
         ) AS total_students,
         COUNT(DISTINCT s.student_id)::int AS submission_count,
         COUNT(DISTINCT s.student_id) FILTER (WHERE s.status = 'evaluated')::int AS evaluated_count
       FROM assignments a
       JOIN departments d ON d.id = a.department_id
       LEFT JOIN LATERAL (
         SELECT DISTINCT ON (s.student_id) s.student_id, s.status
         FROM assignment_submissions s
         WHERE s.assignment_id = a.id
         ORDER BY s.student_id, s.attempt_number DESC, s.submitted_at DESC
       ) s ON true
       WHERE ${conditions.join(' AND ')}
       GROUP BY a.id, d.name, d.code
       ORDER BY a.created_at DESC, a.id DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      params
    )
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// 3. GET read-only assignment oversight for HOD (own department) & Admin/Dean/Director.
router.get('/overview', protect, authorize(...OVERSIGHT_ROLES), async (req, res) => {
  const { department_id, semester, status } = req.query
  const conditions = []
  const params = []

  try {
    if (req.user.role === 'hod') {
      const tpRes = await pool.query(
        'SELECT department_id FROM teacher_profiles WHERE user_id = $1',
        [req.user.id]
      )
      if (!tpRes.rows.length || !tpRes.rows[0].department_id) {
        return res.status(403).json({ message: 'HOD department profile not found' })
      }
      const hodDeptId = tpRes.rows[0].department_id
      if (department_id !== undefined && department_id !== '') {
        const reqDeptId = parsePositiveInt(department_id)
        if (!reqDeptId) return res.status(400).json({ message: 'Invalid department_id' })
        if (reqDeptId !== hodDeptId) {
          return res.status(403).json({ message: 'HOD can only view assignments in their own department' })
        }
      }
      params.push(hodDeptId)
      conditions.push(`a.department_id = $${params.length}`)
    } else if (department_id !== undefined && department_id !== '') {
      const reqDeptId = parsePositiveInt(department_id)
      if (!reqDeptId) return res.status(400).json({ message: 'Invalid department_id' })
      params.push(reqDeptId)
      conditions.push(`a.department_id = $${params.length}`)
    }

    if (semester !== undefined && semester !== '') {
      const sem = parsePositiveInt(semester)
      if (!sem || sem > 8) {
        return res.status(400).json({ message: 'Semester must be an integer between 1 and 8' })
      }
      params.push(sem)
      conditions.push(`a.semester = $${params.length}`)
    }

    if (status !== undefined && status !== '') {
      if (typeof status !== 'string' || !VALID_STATUSES.includes(status)) {
        return res.status(400).json({ message: `Status must be one of: ${VALID_STATUSES.join(', ')}` })
      }
      params.push(status)
      conditions.push(`a.status = $${params.length}`)
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
    const result = await pool.query(
      `SELECT
         a.id, a.teacher_id, u.name AS teacher_name,
         a.department_id, d.name AS department, d.code AS dept_code,
         a.semester, a.section, a.subject, a.subject_code,
         a.title, a.due_at, a.max_marks, a.status, a.created_at,
         COUNT(DISTINCT s.student_id)::int AS submission_count,
         COUNT(DISTINCT s.student_id) FILTER (WHERE s.status = 'evaluated')::int AS evaluated_count,
         COALESCE(coh.cohort_students, 0)::int AS cohort_students
       FROM assignments a
       JOIN departments d ON d.id = a.department_id
       LEFT JOIN users u ON u.id = a.teacher_id
       LEFT JOIN (
         SELECT department_id, semester, section, COUNT(*)::int AS cohort_students
         FROM student_profiles
         GROUP BY department_id, semester, section
       ) coh ON coh.department_id = a.department_id AND coh.semester = a.semester AND coh.section = a.section
       LEFT JOIN LATERAL (
         SELECT DISTINCT ON (s.student_id) s.student_id, s.status
         FROM assignment_submissions s
         WHERE s.assignment_id = a.id
         ORDER BY s.student_id, s.attempt_number DESC, s.submitted_at DESC
       ) s ON true
       ${whereClause}
       GROUP BY a.id, u.name, d.name, d.code, coh.cohort_students
       ORDER BY a.created_at DESC, a.id DESC
       LIMIT 100`,
      params
    )

    const nowMs = Date.now()
    let activeAssignments = 0
    let overdueAssignments = 0
    let totalSubmissions = 0
    let pendingSubmissions = 0
    const teacherMap = new Map()
    const subjectMap = new Map()

    for (const row of result.rows) {
      const dueMs = new Date(row.due_at).getTime()
      const isPublished = row.status === 'published'
      if (isPublished && dueMs >= nowMs) activeAssignments += 1
      if (isPublished && dueMs < nowMs) overdueAssignments += 1
      totalSubmissions += row.submission_count
      if (isPublished) {
        pendingSubmissions += Math.max(0, (row.cohort_students || 0) - row.submission_count)
      }

      const tKey = row.teacher_id || 'unassigned'
      if (!teacherMap.has(tKey)) {
        teacherMap.set(tKey, {
          teacher_id: row.teacher_id,
          teacher_name: row.teacher_name || 'Unassigned',
          total_assignments: 0,
          published_count: 0,
          total_submissions: 0,
          evaluated_count: 0,
        })
      }
      const tAgg = teacherMap.get(tKey)
      tAgg.total_assignments += 1
      if (isPublished) tAgg.published_count += 1
      tAgg.total_submissions += row.submission_count
      tAgg.evaluated_count += row.evaluated_count

      const sKey = `${row.subject}|${row.semester}|${row.section}`
      if (!subjectMap.has(sKey)) {
        subjectMap.set(sKey, {
          subject: row.subject,
          subject_code: row.subject_code,
          semester: row.semester,
          section: row.section,
          total_assignments: 0,
          total_submissions: 0,
          cohort_students: row.cohort_students || 0,
          evaluated_count: 0,
        })
      }
      const sAgg = subjectMap.get(sKey)
      sAgg.total_assignments += 1
      sAgg.total_submissions += row.submission_count
      sAgg.evaluated_count += row.evaluated_count
    }

    res.json({
      summary: {
        total_assignments: result.rows.length,
        active_assignments: activeAssignments,
        overdue_assignments: overdueAssignments,
        total_submissions: totalSubmissions,
        pending_submissions: pendingSubmissions,
      },
      teacher_activity: Array.from(teacherMap.values()),
      subject_progress: Array.from(subjectMap.values()),
      assignments: result.rows,
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// 3b. Request-driven assignment deadline reminders for authenticated student (IST).
router.get('/reminders', protect, authorize('student'), async (req, res) => {
  const rawWin = req.query.window_hours !== undefined ? parsePositiveInt(req.query.window_hours) : 24
  if (!rawWin || rawWin > 168) {
    return res.status(400).json({ message: 'window_hours must be between 1 and 168' })
  }
  try {
    const spRes = await pool.query(
      'SELECT department_id, semester, section FROM student_profiles WHERE user_id = $1',
      [req.user.id]
    )
    const sp = spRes.rows[0]
    if (!sp) return res.status(404).json({ message: 'Student profile not found' })

    const dueRes = await pool.query(
      `SELECT a.id, a.title, a.subject, a.subject_code, a.due_at, a.max_marks,
              ROUND((EXTRACT(EPOCH FROM (a.due_at - NOW())) / 3600.0)::numeric, 1) AS hours_remaining
       FROM assignments a
       WHERE a.department_id = $1
         AND a.semester = $2
         AND a.section = $3
         AND a.status = 'published'
         AND a.due_at > NOW()
         AND a.due_at <= NOW() + ($4::int * INTERVAL '1 hour')
         AND NOT EXISTS (
           SELECT 1 FROM assignment_submissions s
           WHERE s.assignment_id = a.id AND s.student_id = $5
         )
       ORDER BY a.due_at ASC`,
      [sp.department_id, sp.semester, sp.section, rawWin, req.user.id]
    )

    res.json({
      window_hours: rawWin,
      count: dueRes.rows.length,
      upcoming: dueRes.rows,
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.post('/reminders/notify', protect, authorize('student'), async (req, res) => {
  const rawWin = req.body?.window_hours !== undefined ? parsePositiveInt(req.body.window_hours) : 24
  if (!rawWin || rawWin > 168) {
    return res.status(400).json({ message: 'window_hours must be between 1 and 168' })
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`assign_reminder:${req.user.id}`])

    const spRes = await client.query(
      'SELECT department_id, semester, section FROM student_profiles WHERE user_id = $1',
      [req.user.id]
    )
    const sp = spRes.rows[0]
    if (!sp) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Student profile not found' })
    }

    const dueRes = await client.query(
      `SELECT a.id, a.title, a.subject, a.due_at
       FROM assignments a
       WHERE a.department_id = $1
         AND a.semester = $2
         AND a.section = $3
         AND a.status = 'published'
         AND a.due_at > NOW()
         AND a.due_at <= NOW() + ($4::int * INTERVAL '1 hour')
         AND NOT EXISTS (
           SELECT 1 FROM assignment_submissions s
           WHERE s.assignment_id = a.id AND s.student_id = $5
         )
       ORDER BY a.due_at ASC`,
      [sp.department_id, sp.semester, sp.section, rawWin, req.user.id]
    )

    const created = []
    for (const a of dueRes.rows) {
      const dueLabel = new Date(a.due_at).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
      const title = `Assignment Due Soon: ${a.title}`.slice(0, 200)
      const message = `${a.subject} assignment "${a.title}" is due on ${dueLabel} IST [Ref #${a.id}].`

      const ins = await client.query(
        `INSERT INTO notifications (user_id, title, message, type)
         SELECT $1::int, $2::varchar(200), $3::text, 'warning'::varchar(20)
         WHERE NOT EXISTS (
           SELECT 1 FROM notifications n
           WHERE n.user_id = $1::int
             AND n.title = $2::varchar(200)
             AND n.message = $3::text
             AND (n.created_at AT TIME ZONE 'Asia/Kolkata')::date = (NOW() AT TIME ZONE 'Asia/Kolkata')::date
         )
         RETURNING *`,
        [req.user.id, title, message]
      )
      if (ins.rows.length > 0) created.push(ins.rows[0])
    }

    await client.query('COMMIT')
    res.status(created.length > 0 ? 201 : 200).json({
      notified_count: created.length,
      notifications: created,
    })
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {})
    console.error('POST /assignments/reminders/notify error:', err.message)
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
})

// 4. GET published assignments for the authenticated student's cohort.
router.get('/student', protect, authorize('student'), async (req, res) => {
  const filterParam = req.query.filter === undefined || req.query.filter === '' ? 'all' : req.query.filter
  if (typeof filterParam !== 'string' || !STUDENT_FILTERS.includes(filterParam)) {
    return res.status(400).json({ message: `Filter must be one of: ${STUDENT_FILTERS.join(', ')}` })
  }

  try {
    const spRes = await pool.query(
      'SELECT department_id, semester, section FROM student_profiles WHERE user_id = $1',
      [req.user.id]
    )
    if (!spRes.rows.length) {
      return res.status(404).json({ message: 'Student profile not found' })
    }
    const sp = spRes.rows[0]

    const result = await pool.query(
      `SELECT
         a.id, a.department_id, d.name AS department, d.code AS dept_code,
         a.semester, a.section, a.subject, a.subject_code,
         a.title, a.description, a.due_at, a.max_marks,
         a.allow_late, a.allow_resubmission, a.created_at,
         u.name AS teacher_name,
         (NOW() > a.due_at) AS is_overdue,
         (
           SELECT COUNT(*)::int
           FROM assignment_attachments aa
           WHERE aa.assignment_id = a.id
         ) AS attachment_count,
         latest.id AS latest_submission_id,
         latest.status AS latest_status,
         latest.attempt_number AS latest_attempt_number,
         latest.submitted_at AS latest_submitted_at,
         latest.is_late AS latest_is_late,
         latest.marks_obtained AS latest_marks_obtained,
         latest.feedback AS latest_feedback,
         latest.evaluated_at AS latest_evaluated_at
       FROM assignments a
       JOIN departments d ON d.id = a.department_id
       LEFT JOIN users u ON u.id = a.teacher_id
       LEFT JOIN LATERAL (
         SELECT s.id, s.status, s.attempt_number, s.submitted_at, s.is_late,
                s.marks_obtained, s.feedback, s.evaluated_at
         FROM assignment_submissions s
         WHERE s.assignment_id = a.id AND s.student_id = $4
         ORDER BY s.attempt_number DESC, s.submitted_at DESC
         LIMIT 1
       ) latest ON true
       WHERE a.status = 'published'
         AND a.department_id = $1
         AND a.semester = $2
         AND a.section = $3
       ORDER BY a.due_at ASC, a.id ASC`,
      [sp.department_id, sp.semester, sp.section, req.user.id]
    )

    const mapped = result.rows.map(row => {
      const hasSubmission = row.latest_submission_id !== null
      const submissionStatus = computeStudentStatus(row.latest_status, hasSubmission, row.is_overdue)
      return {
        ...row,
        submission_status: submissionStatus,
        latest_attempt_number: row.latest_attempt_number ?? null,
      }
    })

    const filtered = filterParam === 'all'
      ? mapped
      : mapped.filter(r => r.submission_status === filterParam)

    res.json(filtered)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// 5. GET assignment details + attachment metadata + full attempt history for student.
router.get('/student/:id', protect, authorize('student'), async (req, res) => {
  const assignmentId = parsePositiveInt(req.params.id)
  if (!assignmentId) {
    return res.status(400).json({ message: 'Invalid assignment id' })
  }

  try {
    const spRes = await pool.query(
      'SELECT department_id, semester, section FROM student_profiles WHERE user_id = $1',
      [req.user.id]
    )
    if (!spRes.rows.length) {
      return res.status(404).json({ message: 'Student profile not found' })
    }
    const sp = spRes.rows[0]

    const aRes = await pool.query(
      `SELECT
         a.id, a.department_id, d.name AS department, d.code AS dept_code,
         a.semester, a.section, a.subject, a.subject_code,
         a.title, a.description, a.due_at, a.max_marks,
         a.allow_late, a.allow_resubmission, a.status, a.created_at, a.updated_at,
         u.name AS teacher_name,
         (NOW() > a.due_at) AS is_overdue
       FROM assignments a
       JOIN departments d ON d.id = a.department_id
       LEFT JOIN users u ON u.id = a.teacher_id
       WHERE a.id = $1`,
      [assignmentId]
    )
    if (!aRes.rows.length || aRes.rows[0].status !== 'published') {
      return res.status(404).json({ message: 'Assignment not found' })
    }

    const assignment = aRes.rows[0]
    if (
      assignment.department_id !== sp.department_id ||
      assignment.semester !== sp.semester ||
      assignment.section !== sp.section
    ) {
      return res.status(403).json({ message: 'Forbidden: assignment is not accessible to your class' })
    }

    const [attRes, subRes] = await Promise.all([
      pool.query(
        `SELECT id, assignment_id, filename, mime_type, file_size, uploaded_at
         FROM assignment_attachments
         WHERE assignment_id = $1
         ORDER BY id ASC`,
        [assignmentId]
      ),
      pool.query(
        `SELECT id, assignment_id, submission_text, status, is_late,
                attempt_number, submitted_at, marks_obtained, feedback, evaluated_at
         FROM assignment_submissions
         WHERE assignment_id = $1 AND student_id = $2
         ORDER BY attempt_number DESC, submitted_at DESC`,
        [assignmentId, req.user.id]
      ),
    ])

    const subIds = subRes.rows.map(s => s.id)
    const subAttachmentsMap = new Map()
    if (subIds.length) {
      const saRes = await pool.query(
        `SELECT id, submission_id, file_name, mime_type, file_size, uploaded_at
         FROM submission_attachments
         WHERE submission_id = ANY($1)
         ORDER BY id ASC`,
        [subIds]
      )
      for (const sa of saRes.rows) {
        if (!subAttachmentsMap.has(sa.submission_id)) subAttachmentsMap.set(sa.submission_id, [])
        subAttachmentsMap.get(sa.submission_id).push(sa)
      }
    }

    const attempts = subRes.rows.map((s, idx) => ({
      ...s,
      is_latest: idx === 0,
      attachments: subAttachmentsMap.get(s.id) || [],
    }))

    const latest = attempts[0] || null
    const submissionStatus = computeStudentStatus(latest?.status, Boolean(latest), assignment.is_overdue)

    res.json({
      assignment,
      attachments: attRes.rows,
      submission_status: submissionStatus,
      latest_submission: latest,
      attempts,
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// 6. GET secure download for an assignment attachment (owning teacher/HOD or eligible student).
router.get('/attachments/:attachmentId/download', protect, authorize('teacher', 'hod', 'student'), async (req, res) => {
  const attachmentId = parsePositiveInt(req.params.attachmentId)
  if (!attachmentId) {
    return res.status(400).json({ message: 'Invalid attachment id' })
  }

  try {
    const resAtt = await pool.query(
      `SELECT aa.id, aa.filename, aa.mime_type, aa.file_size, aa.file_data,
              a.teacher_id, a.department_id, a.semester, a.section, a.status
       FROM assignment_attachments aa
       JOIN assignments a ON a.id = aa.assignment_id
       WHERE aa.id = $1`,
      [attachmentId]
    )
    if (!resAtt.rows.length) {
      return res.status(404).json({ message: 'Attachment not found' })
    }
    const row = resAtt.rows[0]

    if (req.user.role === 'student') {
      if (row.status !== 'published') {
        return res.status(404).json({ message: 'Attachment not found' })
      }
      const spRes = await pool.query(
        'SELECT department_id, semester, section FROM student_profiles WHERE user_id = $1',
        [req.user.id]
      )
      if (!spRes.rows.length) {
        return res.status(403).json({ message: 'Forbidden' })
      }
      const sp = spRes.rows[0]
      if (
        sp.department_id !== row.department_id ||
        sp.semester !== row.semester ||
        sp.section !== row.section
      ) {
        return res.status(403).json({ message: 'Forbidden: attachment is not accessible to your class' })
      }
    } else if (row.teacher_id !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden: you do not own this assignment' })
    }

    res.setHeader('Content-Type', row.mime_type)
    res.setHeader('Content-Length', row.file_data.length)
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('Content-Disposition', buildContentDisposition(row.filename))
    res.send(row.file_data)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// 7. GET secure download for a submission attachment (submitting student or assignment owner).
router.get('/submissions/attachments/:attachmentId/download', protect, authorize('teacher', 'hod', 'student'), async (req, res) => {
  const attachmentId = parsePositiveInt(req.params.attachmentId)
  if (!attachmentId) {
    return res.status(400).json({ message: 'Invalid attachment id' })
  }

  try {
    const resAtt = await pool.query(
      `SELECT sa.id, sa.file_name, sa.mime_type, sa.file_size, sa.file_data,
              s.student_id, a.teacher_id
       FROM submission_attachments sa
       JOIN assignment_submissions s ON s.id = sa.submission_id
       JOIN assignments a ON a.id = s.assignment_id
       WHERE sa.id = $1`,
      [attachmentId]
    )
    if (!resAtt.rows.length) {
      return res.status(404).json({ message: 'Attachment not found' })
    }
    const row = resAtt.rows[0]

    if (req.user.role === 'student') {
      if (row.student_id !== req.user.id) {
        return res.status(403).json({ message: 'Forbidden: you can only download your own submission files' })
      }
    } else if (row.teacher_id !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden: you do not own this assignment' })
    }

    res.setHeader('Content-Type', row.mime_type)
    res.setHeader('Content-Length', row.file_data.length)
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('Content-Disposition', buildContentDisposition(row.file_name))
    res.send(row.file_data)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// 8. POST create assignment (teacher / HOD for taught timetable subjects/cohorts only).
router.post('/', protect, authorize(...TEACHING_ROLES), async (req, res) => {
  const {
    department_id,
    semester,
    section,
    subject,
    subject_code,
    title,
    description,
    due_at,
    max_marks,
    allow_late,
    allow_resubmission,
    status,
  } = req.body || {}

  const deptId = parsePositiveInt(department_id)
  if (!deptId) return res.status(400).json({ message: 'A valid department_id is required' })

  const sem = parsePositiveInt(semester)
  if (!sem || sem > 8) return res.status(400).json({ message: 'Semester must be an integer between 1 and 8' })

  const sec = parseBaseSection(section)
  if (!sec) {
    return res.status(400).json({
      message: 'A valid section (e.g. A) is required; batch-specific assignments are not allowed',
    })
  }

  const subj = typeof subject === 'string' ? subject.trim() : ''
  if (!subj || subj.length > 150) {
    return res.status(400).json({ message: 'Subject is required and must be 150 characters or fewer' })
  }

  let subjCode = null
  if (subject_code !== undefined && subject_code !== null && subject_code !== '') {
    if (typeof subject_code !== 'string' || subject_code.trim().length > 30) {
      return res.status(400).json({ message: 'Subject code must be a string of 30 characters or fewer' })
    }
    subjCode = subject_code.trim()
  }

  const cleanTitle = typeof title === 'string' ? title.trim() : ''
  if (!cleanTitle || cleanTitle.length > 200) {
    return res.status(400).json({ message: 'Title is required and must be 200 characters or fewer' })
  }

  let cleanDesc = null
  if (description !== undefined && description !== null && description !== '') {
    if (typeof description !== 'string' || description.trim().length > 5000) {
      return res.status(400).json({ message: 'Description must be 5000 characters or fewer' })
    }
    cleanDesc = description.trim()
  }

  if (typeof due_at !== 'string' || !due_at.trim() || Number.isNaN(Date.parse(due_at))) {
    return res.status(400).json({ message: 'A valid due_at date/time is required' })
  }
  const dueDate = new Date(due_at)

  const marks = parseFiniteNumber(max_marks)
  if (marks === null || marks <= 0 || marks > 9999.99) {
    return res.status(400).json({ message: 'max_marks must be a number greater than 0 and at most 9999.99' })
  }

  if (allow_late !== undefined && typeof allow_late !== 'boolean') {
    return res.status(400).json({ message: 'allow_late must be a boolean' })
  }
  if (allow_resubmission !== undefined && typeof allow_resubmission !== 'boolean') {
    return res.status(400).json({ message: 'allow_resubmission must be a boolean' })
  }

  const st = status === undefined || status === null || status === '' ? 'draft' : status
  if (typeof st !== 'string' || !VALID_STATUSES.includes(st)) {
    return res.status(400).json({ message: `Status must be one of: ${VALID_STATUSES.join(', ')}` })
  }

  try {
    const authorized = await isTeacherAuthorizedForCohort(req.user.id, deptId, sem, sec, subj)
    if (!authorized) {
      return res.status(403).json({
        message: 'Forbidden: you are not assigned to teach this subject for the specified class',
      })
    }

    const result = await pool.query(
      `INSERT INTO assignments (
         teacher_id, department_id, semester, section, subject, subject_code,
         title, description, due_at, max_marks, allow_late, allow_resubmission, status
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING id, teacher_id, department_id, semester, section, course_id,
                 subject, subject_code, title, description, due_at, max_marks,
                 allow_late, allow_resubmission, status, created_at, updated_at`,
      [
        req.user.id,
        deptId,
        sem,
        sec,
        subj,
        subjCode,
        cleanTitle,
        cleanDesc,
        dueDate.toISOString(),
        marks,
        allow_late ?? false,
        allow_resubmission ?? false,
        st,
      ]
    )
    const created = result.rows[0]
    if (created.status === 'published') {
      await notifyPublishedAssignment(created)
    }
    res.status(201).json(created)
  } catch (err) {
    if (err.code === '23503' || err.code === '23514') {
      return res.status(400).json({ message: 'Invalid assignment data' })
    }
    res.status(500).json({ message: 'Server error' })
  }
})

// 9. POST upload attachments to an assignment (owning teacher/HOD only, max 3 total).
router.post(
  '/:id/attachments',
  protect,
  authorize(...TEACHING_ROLES),
  uploadFilesMiddleware('files', MAX_ATTACHMENTS),
  async (req, res) => {
    const assignmentId = parsePositiveInt(req.params.id)
    if (!assignmentId) {
      return res.status(400).json({ message: 'Invalid assignment id' })
    }

    if (!Array.isArray(req.files) || req.files.length === 0) {
      return res.status(400).json({ message: 'At least one file is required' })
    }

    const validation = validateUploadedFiles(req.files)
    if (!validation.ok) {
      return res.status(400).json({ message: validation.message })
    }

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const aRes = await client.query(
        'SELECT id, teacher_id FROM assignments WHERE id = $1 FOR UPDATE',
        [assignmentId]
      )
      if (!aRes.rows.length) {
        await client.query('ROLLBACK')
        return res.status(404).json({ message: 'Assignment not found' })
      }
      if (aRes.rows[0].teacher_id !== req.user.id) {
        await client.query('ROLLBACK')
        return res.status(403).json({ message: 'Forbidden: you can only upload attachments to your own assignments' })
      }

      const cntRes = await client.query(
        'SELECT COUNT(*)::int AS cnt FROM assignment_attachments WHERE assignment_id = $1',
        [assignmentId]
      )
      if (cntRes.rows[0].cnt + validation.files.length > MAX_ATTACHMENTS) {
        await client.query('ROLLBACK')
        return res.status(400).json({ message: `Maximum ${MAX_ATTACHMENTS} attachments allowed per assignment` })
      }

      const inserted = []
      for (const f of validation.files) {
        const ins = await client.query(
          `INSERT INTO assignment_attachments (assignment_id, filename, mime_type, file_size, file_data)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id, assignment_id, filename, mime_type, file_size, uploaded_at`,
          [assignmentId, f.filename, f.mimeType, f.size, f.buffer]
        )
        inserted.push(ins.rows[0])
      }

      await client.query('COMMIT')
      res.status(201).json(inserted)
    } catch (err) {
      try { await client.query('ROLLBACK') } catch {}
      if (err.code === '23514') {
        return res.status(400).json({ message: 'Attachment violates size constraints' })
      }
      res.status(500).json({ message: 'Server error' })
    } finally {
      client.release()
    }
  }
)

// 10. DELETE an assignment attachment (owning teacher/HOD only).
router.delete('/:id/attachments/:attachmentId', protect, authorize(...TEACHING_ROLES), async (req, res) => {
  const assignmentId = parsePositiveInt(req.params.id)
  const attachmentId = parsePositiveInt(req.params.attachmentId)
  if (!assignmentId || !attachmentId) {
    return res.status(400).json({ message: 'Invalid assignment or attachment id' })
  }

  try {
    const aRes = await pool.query('SELECT id, teacher_id FROM assignments WHERE id = $1', [assignmentId])
    if (!aRes.rows.length) {
      return res.status(404).json({ message: 'Assignment not found' })
    }
    if (aRes.rows[0].teacher_id !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden: you can only modify your own assignments' })
    }

    const del = await pool.query(
      'DELETE FROM assignment_attachments WHERE id = $1 AND assignment_id = $2 RETURNING id',
      [attachmentId, assignmentId]
    )
    if (!del.rows.length) {
      return res.status(404).json({ message: 'Attachment not found' })
    }
    res.json({ message: 'Attachment deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// 11. POST student submission attempt (text and/or up to 3 validated files; concurrency-safe).
router.post(
  '/:id/submit',
  protect,
  authorize('student'),
  uploadFilesMiddleware('files', MAX_ATTACHMENTS),
  async (req, res) => {
    const assignmentId = parsePositiveInt(req.params.id)
    if (!assignmentId) {
      return res.status(400).json({ message: 'Invalid assignment id' })
    }

    const rawText = req.body ? req.body.submission_text : undefined
    let cleanText = null
    if (rawText !== undefined && rawText !== null && rawText !== '') {
      if (typeof rawText !== 'string' || rawText.trim().length > 10000) {
        return res.status(400).json({ message: 'submission_text must be a string of 10000 characters or fewer' })
      }
      cleanText = rawText.trim()
    }

    const validation = validateUploadedFiles(req.files || [])
    if (!validation.ok) {
      return res.status(400).json({ message: validation.message })
    }

    if (!cleanText && validation.files.length === 0) {
      return res.status(400).json({ message: 'Provide submission_text or at least one valid attachment' })
    }

    const client = await pool.connect()
    try {
      await client.query('BEGIN')

      const spRes = await client.query(
        'SELECT department_id, semester, section FROM student_profiles WHERE user_id = $1',
        [req.user.id]
      )
      if (!spRes.rows.length) {
        await client.query('ROLLBACK')
        return res.status(404).json({ message: 'Student profile not found' })
      }
      const sp = spRes.rows[0]

      const aRes = await client.query(
        `SELECT id, teacher_id, title, subject, department_id, semester, section, due_at, allow_late, allow_resubmission, status,
                (NOW() > due_at) AS is_overdue
         FROM assignments
         WHERE id = $1`,
        [assignmentId]
      )
      if (!aRes.rows.length || aRes.rows[0].status === 'draft') {
        await client.query('ROLLBACK')
        return res.status(404).json({ message: 'Assignment not found' })
      }
      const assignment = aRes.rows[0]

      if (
        assignment.department_id !== sp.department_id ||
        assignment.semester !== sp.semester ||
        assignment.section !== sp.section
      ) {
        await client.query('ROLLBACK')
        return res.status(403).json({ message: 'Forbidden: assignment is not assigned to your class' })
      }

      if (assignment.status === 'closed') {
        await client.query('ROLLBACK')
        return res.status(400).json({ message: 'Assignment is closed for submissions' })
      }

      if (assignment.is_overdue && !assignment.allow_late) {
        await client.query('ROLLBACK')
        return res.status(400).json({ message: 'Assignment deadline has passed and late submissions are not allowed' })
      }

      // Serialize concurrent attempts for the same (assignment, student) pair.
      await client.query('SELECT pg_advisory_xact_lock($1::int, $2::int)', [assignmentId, req.user.id])

      const prevRes = await client.query(
        `SELECT COALESCE(MAX(attempt_number), 0)::int AS max_attempt
         FROM assignment_submissions
         WHERE assignment_id = $1 AND student_id = $2`,
        [assignmentId, req.user.id]
      )
      const maxAttempt = prevRes.rows[0].max_attempt
      if (maxAttempt >= 1 && !assignment.allow_resubmission) {
        await client.query('ROLLBACK')
        return res.status(409).json({ message: 'Resubmission is not allowed for this assignment' })
      }

      const nextAttempt = maxAttempt + 1
      const subIns = await client.query(
        `INSERT INTO assignment_submissions (
           assignment_id, student_id, submission_text, status, is_late, attempt_number
         )
         VALUES ($1, $2, $3, 'submitted', $4, $5)
         RETURNING id, assignment_id, student_id, submission_text, status, is_late,
                   attempt_number, submitted_at, marks_obtained, feedback, evaluated_at`,
        [assignmentId, req.user.id, cleanText, assignment.is_overdue, nextAttempt]
      )
      const submission = subIns.rows[0]

      const attachments = []
      for (const f of validation.files) {
        const attIns = await client.query(
          `INSERT INTO submission_attachments (submission_id, file_name, mime_type, file_size, file_data)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id, submission_id, file_name, mime_type, file_size, uploaded_at`,
          [submission.id, f.filename, f.mimeType, f.size, f.buffer]
        )
        attachments.push(attIns.rows[0])
      }

      await client.query('COMMIT')
      await notifyTeacherSubmission({
        assignment,
        studentId: req.user.id,
        attemptNumber: nextAttempt,
        isLate: assignment.is_overdue,
      })
      res.status(201).json({ ...submission, attachments })
    } catch (err) {
      try { await client.query('ROLLBACK') } catch {}
      if (err.code === '23505') {
        return res.status(409).json({ message: 'Duplicate submission attempt conflict, please retry' })
      }
      if (err.code === '23514') {
        return res.status(400).json({ message: 'Submission violates assignment constraints' })
      }
      res.status(500).json({ message: 'Server error' })
    } finally {
      client.release()
    }
  }
)

// 12. PATCH evaluate a specific submission attempt (owning teacher / HOD only).
router.patch('/submissions/:submissionId/evaluate', protect, authorize(...TEACHING_ROLES), async (req, res) => {
  const submissionId = parsePositiveInt(req.params.submissionId)
  if (!submissionId) {
    return res.status(400).json({ message: 'Invalid submission id' })
  }

  const { marks_obtained, feedback } = req.body || {}
  const marks = parseFiniteNumber(marks_obtained)
  if (marks === null || marks < 0) {
    return res.status(400).json({ message: 'marks_obtained must be a non-negative number' })
  }

  let cleanFeedback = null
  if (feedback !== undefined && feedback !== null && feedback !== '') {
    if (typeof feedback !== 'string' || feedback.trim().length > 2000) {
      return res.status(400).json({ message: 'Feedback must be a string of 2000 characters or fewer' })
    }
    cleanFeedback = feedback.trim()
  }

  try {
    const subRes = await pool.query(
      `SELECT s.id, s.assignment_id, s.student_id, s.attempt_number, a.teacher_id, a.max_marks, a.title AS assignment_title
       FROM assignment_submissions s
       JOIN assignments a ON a.id = s.assignment_id
       WHERE s.id = $1`,
      [submissionId]
    )
    if (!subRes.rows.length) {
      return res.status(404).json({ message: 'Submission attempt not found' })
    }

    const row = subRes.rows[0]
    if (row.teacher_id !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden: you cannot evaluate submissions for this assignment' })
    }

    const maxMarks = Number(row.max_marks)
    if (marks > maxMarks) {
      return res.status(400).json({ message: `marks_obtained cannot exceed max_marks (${maxMarks})` })
    }

    const updated = await pool.query(
      `UPDATE assignment_submissions
       SET marks_obtained = $1,
           feedback = $2,
           status = 'evaluated',
           evaluated_by = $3,
           evaluated_at = NOW()
       WHERE id = $4
       RETURNING id, assignment_id, student_id, submission_text, status, is_late,
                 attempt_number, submitted_at, marks_obtained, feedback, evaluated_by, evaluated_at`,
      [marks, cleanFeedback, req.user.id, submissionId]
    )
    await notifyStudentEvaluation({
      studentId: row.student_id,
      assignmentId: row.assignment_id,
      assignmentTitle: row.assignment_title,
      attemptNumber: row.attempt_number,
      marks,
      maxMarks,
    })
    res.json(updated.rows[0])
  } catch (err) {
    if (err.code === '23514') {
      return res.status(400).json({ message: 'Marks exceed allowed assignment maximum' })
    }
    res.status(500).json({ message: 'Server error' })
  }
})

// 13. PATCH update assignment metadata/status (owning teacher / HOD only).
router.patch('/:id', protect, authorize(...TEACHING_ROLES), async (req, res) => {
  const assignmentId = parsePositiveInt(req.params.id)
  if (!assignmentId) {
    return res.status(400).json({ message: 'Invalid assignment id' })
  }

  const body = req.body || {}
  const immutableFields = ['id', 'teacher_id', 'department_id', 'semester', 'section', 'subject', 'course_id', 'created_at']
  for (const field of immutableFields) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      return res.status(400).json({ message: `Field '${field}' cannot be modified` })
    }
  }

  try {
    const existingRes = await pool.query('SELECT * FROM assignments WHERE id = $1', [assignmentId])
    if (!existingRes.rows.length) {
      return res.status(404).json({ message: 'Assignment not found' })
    }
    const existing = existingRes.rows[0]

    if (existing.teacher_id !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden: you can only modify your own assignments' })
    }

    const updates = []
    const params = []

    if (Object.prototype.hasOwnProperty.call(body, 'title')) {
      const t = typeof body.title === 'string' ? body.title.trim() : ''
      if (!t || t.length > 200) {
        return res.status(400).json({ message: 'Title must be between 1 and 200 characters' })
      }
      params.push(t)
      updates.push(`title = $${params.length}`)
    }

    if (Object.prototype.hasOwnProperty.call(body, 'description')) {
      if (body.description === null || body.description === '') {
        params.push(null)
      } else if (typeof body.description === 'string' && body.description.trim().length <= 5000) {
        params.push(body.description.trim())
      } else {
        return res.status(400).json({ message: 'Description must be 5000 characters or fewer' })
      }
      updates.push(`description = $${params.length}`)
    }

    if (Object.prototype.hasOwnProperty.call(body, 'subject_code')) {
      if (body.subject_code === null || body.subject_code === '') {
        params.push(null)
      } else if (typeof body.subject_code === 'string' && body.subject_code.trim().length <= 30) {
        params.push(body.subject_code.trim())
      } else {
        return res.status(400).json({ message: 'Subject code must be 30 characters or fewer' })
      }
      updates.push(`subject_code = $${params.length}`)
    }

    if (Object.prototype.hasOwnProperty.call(body, 'due_at')) {
      if (typeof body.due_at !== 'string' || !body.due_at.trim() || Number.isNaN(Date.parse(body.due_at))) {
        return res.status(400).json({ message: 'Invalid due_at date/time' })
      }
      params.push(new Date(body.due_at).toISOString())
      updates.push(`due_at = $${params.length}`)
    }

    if (Object.prototype.hasOwnProperty.call(body, 'max_marks')) {
      const m = parseFiniteNumber(body.max_marks)
      if (m === null || m <= 0 || m > 9999.99) {
        return res.status(400).json({ message: 'max_marks must be greater than 0 and at most 9999.99' })
      }
      params.push(m)
      updates.push(`max_marks = $${params.length}`)
    }

    if (Object.prototype.hasOwnProperty.call(body, 'allow_late')) {
      if (typeof body.allow_late !== 'boolean') {
        return res.status(400).json({ message: 'allow_late must be a boolean' })
      }
      params.push(body.allow_late)
      updates.push(`allow_late = $${params.length}`)
    }

    if (Object.prototype.hasOwnProperty.call(body, 'allow_resubmission')) {
      if (typeof body.allow_resubmission !== 'boolean') {
        return res.status(400).json({ message: 'allow_resubmission must be a boolean' })
      }
      params.push(body.allow_resubmission)
      updates.push(`allow_resubmission = $${params.length}`)
    }

    if (Object.prototype.hasOwnProperty.call(body, 'status')) {
      if (typeof body.status !== 'string' || !VALID_STATUSES.includes(body.status)) {
        return res.status(400).json({ message: `Status must be one of: ${VALID_STATUSES.join(', ')}` })
      }
      params.push(body.status)
      updates.push(`status = $${params.length}`)
    }

    if (!updates.length) {
      return res.status(400).json({ message: 'No updatable fields provided' })
    }

    params.push(assignmentId)
    const updated = await pool.query(
      `UPDATE assignments
       SET ${updates.join(', ')}
       WHERE id = $${params.length}
       RETURNING id, teacher_id, department_id, semester, section, course_id,
                 subject, subject_code, title, description, due_at, max_marks,
                 allow_late, allow_resubmission, status, created_at, updated_at`,
      params
    )
    const updatedRow = updated.rows[0]
    if (existing.status !== 'published' && updatedRow.status === 'published') {
      await notifyPublishedAssignment(updatedRow)
    }
    res.json(updatedRow)
  } catch (err) {
    if (err.code === '23514') {
      return res.status(400).json({ message: 'Cannot lower max_marks below existing evaluated marks' })
    }
    res.status(500).json({ message: 'Server error' })
  }
})

// 14. GET submission roster for an assignment (cohort students + latest attempt + attempt & attachment metadata).
router.get('/:id/submissions', protect, authorize(...TEACHING_ROLES), async (req, res) => {
  const assignmentId = parsePositiveInt(req.params.id)
  if (!assignmentId) {
    return res.status(400).json({ message: 'Invalid assignment id' })
  }

  try {
    const aRes = await pool.query(
      `SELECT a.id, a.teacher_id, a.department_id, d.name AS department, d.code AS dept_code,
              a.semester, a.section, a.subject, a.subject_code, a.title, a.due_at,
              a.max_marks, a.allow_late, a.allow_resubmission, a.status
       FROM assignments a
       JOIN departments d ON d.id = a.department_id
       WHERE a.id = $1`,
      [assignmentId]
    )
    if (!aRes.rows.length) {
      return res.status(404).json({ message: 'Assignment not found' })
    }
    const assignment = aRes.rows[0]

    if (assignment.teacher_id !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden: you can only view submissions for your own assignments' })
    }

    const [assignAttRes, rosterRes, attemptsRes] = await Promise.all([
      pool.query(
        `SELECT id, assignment_id, filename, mime_type, file_size, uploaded_at
         FROM assignment_attachments
         WHERE assignment_id = $1
         ORDER BY id ASC`,
        [assignmentId]
      ),
      pool.query(
        `SELECT
           u.id AS student_id,
           u.name AS student_name,
           sp.roll_number,
           latest.id AS submission_id,
           COALESCE(latest.status, 'not_submitted') AS submission_status,
           latest.attempt_number AS latest_attempt_number,
           latest.submitted_at,
           latest.is_late,
           latest.marks_obtained,
           latest.feedback,
           latest.evaluated_at,
           latest.submission_text
         FROM student_profiles sp
         JOIN users u ON u.id = sp.user_id
         LEFT JOIN LATERAL (
           SELECT s.*
           FROM assignment_submissions s
           WHERE s.assignment_id = $1 AND s.student_id = u.id
           ORDER BY s.attempt_number DESC, s.submitted_at DESC
           LIMIT 1
         ) latest ON true
         WHERE sp.department_id = $2
           AND sp.semester = $3
           AND sp.section = $4
         ORDER BY sp.roll_number`,
        [assignmentId, assignment.department_id, assignment.semester, assignment.section]
      ),
      pool.query(
        `SELECT id, assignment_id, student_id, submission_text, status, is_late,
                attempt_number, submitted_at, marks_obtained, feedback, evaluated_by, evaluated_at
         FROM assignment_submissions
         WHERE assignment_id = $1
         ORDER BY student_id, attempt_number DESC`,
        [assignmentId]
      ),
    ])

    const attemptIds = attemptsRes.rows.map(a => a.id)
    const subAttMap = new Map()
    if (attemptIds.length) {
      const saRes = await pool.query(
        `SELECT id, submission_id, file_name, mime_type, file_size, uploaded_at
         FROM submission_attachments
         WHERE submission_id = ANY($1)
         ORDER BY id ASC`,
        [attemptIds]
      )
      for (const sa of saRes.rows) {
        if (!subAttMap.has(sa.submission_id)) subAttMap.set(sa.submission_id, [])
        subAttMap.get(sa.submission_id).push(sa)
      }
    }

    const attemptsByStudent = new Map()
    for (const att of attemptsRes.rows) {
      if (!attemptsByStudent.has(att.student_id)) attemptsByStudent.set(att.student_id, [])
      attemptsByStudent.get(att.student_id).push({
        ...att,
        attachments: subAttMap.get(att.id) || [],
      })
    }

    const roster = rosterRes.rows.map(r => {
      const history = attemptsByStudent.get(r.student_id) || []
      return {
        ...r,
        attempts_count: history.length,
        attempts: history,
      }
    })

    res.json({
      assignment: {
        ...assignment,
        attachments: assignAttRes.rows,
      },
      roster,
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.delete(
  '/:id',
  protect,
  authorize('teacher', 'hod', 'college_admin', 'super_admin'),
  async (req, res) => {
    const id = parsePositiveInt(req.params.id)
    if (!id) return res.status(400).json({ message: 'Invalid assignment id' })

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const aRes = await client.query(
        'SELECT id, teacher_id, department_id, status, title FROM assignments WHERE id = $1 FOR UPDATE',
        [id]
      )
      if (aRes.rows.length === 0) {
        await client.query('ROLLBACK')
        return res.status(404).json({ message: 'Assignment not found' })
      }
      const assignment = aRes.rows[0]

      if (req.user.role === 'teacher' && Number(assignment.teacher_id) !== Number(req.user.id)) {
        await client.query('ROLLBACK')
        return res.status(403).json({ message: 'Forbidden: you can only delete your own assignments' })
      }

      if (req.user.role === 'hod') {
        const tpRes = await client.query('SELECT department_id FROM teacher_profiles WHERE user_id = $1', [req.user.id])
        const hodDeptId = tpRes.rows[0]?.department_id
        if (!hodDeptId || Number(assignment.department_id) !== Number(hodDeptId)) {
          await client.query('ROLLBACK')
          return res.status(403).json({ message: 'Forbidden: HOD can only delete assignments in their own department' })
        }
      }

      const subRes = await client.query(
        'SELECT COUNT(*)::int AS cnt FROM assignment_submissions WHERE assignment_id = $1',
        [id]
      )
      if (subRes.rows[0].cnt > 0) {
        await client.query('ROLLBACK')
        return res.status(409).json({
          message: 'Cannot delete assignment because student submissions already exist. Close the assignment instead to preserve submission history.',
        })
      }

      await client.query('DELETE FROM assignments WHERE id = $1', [id])
      await client.query('COMMIT')
      res.json({ message: 'Assignment deleted', id })
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {})
      console.error('DELETE /assignments/:id error:', err.message)
      res.status(500).json({ message: 'Server error' })
    } finally {
      client.release()
    }
  }
)

module.exports = router
