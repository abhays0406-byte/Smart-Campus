const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')
const { authorize } = require('../middleware/auth.middleware')

const TEACHING_ROLES = ['teacher', 'hod']
const OVERSIGHT_ROLES = ['super_admin', 'college_admin', 'director', 'dean', 'hod']
const VALID_STATUSES = ['draft', 'published', 'closed']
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
         COUNT(DISTINCT s.student_id) FILTER (WHERE s.status = 'evaluated')::int AS evaluated_count
       FROM assignments a
       JOIN departments d ON d.id = a.department_id
       LEFT JOIN users u ON u.id = a.teacher_id
       LEFT JOIN LATERAL (
         SELECT DISTINCT ON (s.student_id) s.student_id, s.status
         FROM assignment_submissions s
         WHERE s.assignment_id = a.id
         ORDER BY s.student_id, s.attempt_number DESC, s.submitted_at DESC
       ) s ON true
       ${whereClause}
       GROUP BY a.id, u.name, d.name, d.code
       ORDER BY a.created_at DESC, a.id DESC
       LIMIT 100`,
      params
    )
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// 4. POST create assignment (teacher / HOD for taught timetable subjects/cohorts only).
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
    res.status(201).json(result.rows[0])
  } catch (err) {
    if (err.code === '23503' || err.code === '23514') {
      return res.status(400).json({ message: 'Invalid assignment data' })
    }
    res.status(500).json({ message: 'Server error' })
  }
})

// 5. PATCH evaluate a specific submission attempt (owning teacher / HOD only).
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
      `SELECT s.id, s.assignment_id, s.student_id, s.attempt_number, a.teacher_id, a.max_marks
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
    res.json(updated.rows[0])
  } catch (err) {
    if (err.code === '23514') {
      return res.status(400).json({ message: 'Marks exceed allowed assignment maximum' })
    }
    res.status(500).json({ message: 'Server error' })
  }
})

// 6. PATCH update assignment metadata/status (owning teacher / HOD only).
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
    res.json(updated.rows[0])
  } catch (err) {
    if (err.code === '23514') {
      return res.status(400).json({ message: 'Cannot lower max_marks below existing evaluated marks' })
    }
    res.status(500).json({ message: 'Server error' })
  }
})

// 7. GET submission roster for an assignment (cohort students + latest attempt + attempt history).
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

    const [rosterRes, attemptsRes] = await Promise.all([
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

    const attemptsByStudent = new Map()
    for (const att of attemptsRes.rows) {
      if (!attemptsByStudent.has(att.student_id)) attemptsByStudent.set(att.student_id, [])
      attemptsByStudent.get(att.student_id).push(att)
    }

    const roster = rosterRes.rows.map(r => {
      const history = attemptsByStudent.get(r.student_id) || []
      return {
        ...r,
        attempts_count: history.length,
        attempts: history,
      }
    })

    res.json({ assignment, roster })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
