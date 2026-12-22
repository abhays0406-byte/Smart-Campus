const express = require('express')
const router = express.Router()
const { z } = require('zod')
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')
const { authorize } = require('../middleware/auth.middleware')
const {
  validateUploadedFiles,
  uploadFilesMiddleware,
  buildContentDisposition,
} = require('../utils/fileValidation')

const STAFF_ROLES = ['teacher', 'hod', 'college_admin', 'super_admin']
const MAX_INT32 = 2147483647

function parsePositiveInt(val) {
  if (typeof val === 'number') return Number.isInteger(val) && val > 0 && val <= MAX_INT32 ? val : null
  if (typeof val === 'string' && /^\d+$/.test(val.trim())) {
    const n = parseInt(val.trim(), 10)
    return Number.isInteger(n) && n > 0 && n <= MAX_INT32 ? n : null
  }
  return null
}

function parseSemester(val) {
  const n = parsePositiveInt(val)
  return n && n >= 1 && n <= 8 ? n : null
}

function isValidHttpUrl(val) {
  if (typeof val !== 'string' || !val.trim() || val.trim().length > 1000) return false
  try {
    const u = new URL(val.trim())
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

async function getStudentProfile(userId, runner = pool) {
  const res = await runner.query(
    `SELECT sp.user_id, sp.department_id, sp.semester, sp.section, d.name AS department, d.code AS dept_code
     FROM student_profiles sp
     JOIN departments d ON d.id = sp.department_id
     WHERE sp.user_id = $1`,
    [userId]
  )
  return res.rows[0] || null
}

async function resolveCourseId(departmentId, semester, subject, runner = pool) {
  const res = await runner.query(
    `SELECT id FROM courses WHERE department_id = $1 AND semester = $2 AND name = $3 LIMIT 1`,
    [departmentId, semester, subject]
  )
  return res.rows[0]?.id || null
}

async function isStaffAuthorizedForAcademic(user, { departmentId, semester, subject }, runner = pool) {
  if (!user || !user.role) return false
  if (['super_admin', 'college_admin'].includes(user.role)) return true

  if (user.role === 'hod') {
    const res = await runner.query(`SELECT department_id FROM teacher_profiles WHERE user_id = $1`, [user.id])
    return res.rows.length > 0 && res.rows[0].department_id === departmentId
  }

  if (user.role === 'teacher') {
    const res = await runner.query(
      `SELECT 1 FROM timetable
       WHERE teacher_id = $1 AND department_id = $2 AND semester = $3 AND subject = $4
       LIMIT 1`,
      [user.id, departmentId, semester, subject]
    )
    return res.rows.length > 0
  }

  return false
}

// ── Zod Schemas ────────────────────────────────────────────────────────
const syllabusCreateSchema = z.object({
  department_id: z.coerce.number().int().positive(),
  semester: z.coerce.number().int().min(1).max(8),
  subject: z.string().trim().min(1).max(150),
  unit_number: z.coerce.number().int().min(1).max(20),
  title: z.string().trim().min(1).max(200),
  topics: z.string().trim().max(4000).optional().nullable(),
  status: z.enum(['pending', 'in_progress', 'completed']).optional().default('pending'),
})

const syllabusUpdateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  topics: z.string().trim().max(4000).optional().nullable(),
  status: z.enum(['pending', 'in_progress', 'completed']).optional(),
}).refine(d => d.title !== undefined || d.topics !== undefined || d.status !== undefined, {
  message: 'At least one field (title, topics, status) is required',
})

const questionCreateSchema = z.object({
  department_id: z.coerce.number().int().positive(),
  semester: z.coerce.number().int().min(1).max(8),
  subject: z.string().trim().min(1).max(150),
  unit_number: z.preprocess(v => (v === '' || v === null || v === undefined ? null : v), z.coerce.number().int().min(1).max(20).nullable()),
  question_text: z.string().trim().min(1).max(4000),
  answer_hint: z.string().trim().max(4000).optional().nullable(),
  marks: z.preprocess(v => (v === '' || v === null || v === undefined ? null : v), z.coerce.number().int().min(1).max(100).nullable()),
  priority: z.enum(['high', 'medium', 'low']).optional().default('medium'),
})

const questionUpdateSchema = z.object({
  unit_number: z.preprocess(v => (v === '' ? null : v), z.coerce.number().int().min(1).max(20).nullable()).optional(),
  question_text: z.string().trim().min(1).max(4000).optional(),
  answer_hint: z.string().trim().max(4000).nullable().optional(),
  marks: z.preprocess(v => (v === '' ? null : v), z.coerce.number().int().min(1).max(100).nullable()).optional(),
  priority: z.enum(['high', 'medium', 'low']).optional(),
})

const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
})

// ── STUDENT ACADEMIC ENDPOINTS ─────────────────────────────────────────
router.get('/student/subjects', protect, authorize('student'), async (req, res) => {
  try {
    const sp = await getStudentProfile(req.user.id)
    if (!sp) return res.status(404).json({ message: 'Profile not found' })

    const semester = req.query.semester !== undefined && req.query.semester !== ''
      ? parseSemester(req.query.semester)
      : sp.semester
    if (!semester) return res.status(400).json({ message: 'Semester must be between 1 and 8' })

    const [coursesRes, timetableRes, sylRes, matRes, qRes, paperRes] = await Promise.all([
      pool.query(
        `SELECT id, name, code, credits, course_type, description
         FROM courses
         WHERE department_id = $1 AND semester = $2
         ORDER BY code, name`,
        [sp.department_id, semester]
      ),
      pool.query(
        `SELECT DISTINCT t.subject, t.section, t.teacher_id, u.name AS teacher_name
         FROM timetable t
         LEFT JOIN users u ON u.id = t.teacher_id
         WHERE t.department_id = $1 AND t.semester = $2 AND t.section IN ($3, $4, $5)`,
        [sp.department_id, semester, sp.section, `${sp.section}-B1`, `${sp.section}-B2`]
      ),
      pool.query(
        `SELECT subject,
           COUNT(*)::int AS total_units,
           COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_units
         FROM syllabus_units
         WHERE department_id = $1 AND semester = $2
         GROUP BY subject`,
        [sp.department_id, semester]
      ),
      pool.query(
        `SELECT subject, COUNT(*)::int AS count
         FROM study_materials
         WHERE department_id = $1 AND semester = $2
         GROUP BY subject`,
        [sp.department_id, semester]
      ),
      pool.query(
        `SELECT subject, COUNT(*)::int AS count
         FROM important_questions
         WHERE department_id = $1 AND semester = $2
         GROUP BY subject`,
        [sp.department_id, semester]
      ),
      pool.query(
        `SELECT subject, COUNT(*)::int AS count
         FROM previous_year_papers
         WHERE department_id = $1 AND semester = $2
         GROUP BY subject`,
        [sp.department_id, semester]
      ),
    ])

    const map = new Map()
    for (const c of coursesRes.rows) {
      map.set(c.name, {
        subject: c.name,
        course_id: c.id,
        code: c.code,
        credits: c.credits,
        course_type: c.course_type,
        description: c.description || null,
        faculty: [],
        has_theory: c.course_type === 'theory' || c.course_type === 'elective',
        has_practical: c.course_type === 'practical',
        syllabus_total_units: 0,
        syllabus_completed_units: 0,
        materials_count: 0,
        questions_count: 0,
        papers_count: 0,
      })
    }

    for (const t of timetableRes.rows) {
      const isPractical = /-B\d+$/i.test(String(t.section || ''))
      if (!map.has(t.subject)) {
        map.set(t.subject, {
          subject: t.subject,
          course_id: null,
          code: null,
          credits: null,
          course_type: isPractical ? 'practical' : 'theory',
          description: null,
          faculty: [],
          has_theory: !isPractical,
          has_practical: isPractical,
          syllabus_total_units: 0,
          syllabus_completed_units: 0,
          materials_count: 0,
          questions_count: 0,
          papers_count: 0,
        })
      }
      const entry = map.get(t.subject)
      if (isPractical) entry.has_practical = true
      else entry.has_theory = true

      if (t.teacher_name && !entry.faculty.some(f => f.id === t.teacher_id)) {
        entry.faculty.push({ id: t.teacher_id, name: t.teacher_name })
      }
    }

    for (const r of sylRes.rows) {
      if (map.has(r.subject)) {
        map.get(r.subject).syllabus_total_units = r.total_units
        map.get(r.subject).syllabus_completed_units = r.completed_units
      }
    }
    for (const r of matRes.rows) {
      if (map.has(r.subject)) map.get(r.subject).materials_count = r.count
    }
    for (const r of qRes.rows) {
      if (map.has(r.subject)) map.get(r.subject).questions_count = r.count
    }
    for (const r of paperRes.rows) {
      if (map.has(r.subject)) map.get(r.subject).papers_count = r.count
    }

    const subjects = Array.from(map.values()).sort((a, b) => {
      if (a.code && b.code) return a.code.localeCompare(b.code)
      return a.subject.localeCompare(b.subject)
    })

    res.json({
      department: sp.department,
      dept_code: sp.dept_code,
      semester,
      current_semester: sp.semester,
      subjects,
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.get('/student/subjects/details', protect, authorize('student'), async (req, res) => {
  try {
    const sp = await getStudentProfile(req.user.id)
    if (!sp) return res.status(404).json({ message: 'Profile not found' })

    const subject = typeof req.query.subject === 'string' ? req.query.subject.trim() : ''
    const semester = req.query.semester !== undefined && req.query.semester !== ''
      ? parseSemester(req.query.semester)
      : sp.semester

    if (!subject || subject.length > 150 || !semester) {
      return res.status(400).json({ message: 'Valid subject and semester (1-8) are required' })
    }

    const [courseRes, ttRes, unitsRes, countsRes] = await Promise.all([
      pool.query(
        `SELECT id, name, code, credits, course_type, description
         FROM courses WHERE department_id = $1 AND semester = $2 AND name = $3 LIMIT 1`,
        [sp.department_id, semester, subject]
      ),
      pool.query(
        `SELECT t.id, t.day, t.section, to_char(t.start_time, 'HH24:MI') AS start_time,
           to_char(t.end_time, 'HH24:MI') AS end_time, t.room,
           t.teacher_id, u.name AS teacher_name
         FROM timetable t
         LEFT JOIN users u ON u.id = t.teacher_id
         WHERE t.department_id = $1 AND t.semester = $2 AND t.subject = $3
           AND t.section IN ($4, $5, $6)
         ORDER BY CASE t.day WHEN 'Monday' THEN 1 WHEN 'Tuesday' THEN 2 WHEN 'Wednesday' THEN 3
           WHEN 'Thursday' THEN 4 WHEN 'Friday' THEN 5 WHEN 'Saturday' THEN 6 END, t.start_time`,
        [sp.department_id, semester, subject, sp.section, `${sp.section}-B1`, `${sp.section}-B2`]
      ),
      pool.query(
        `SELECT su.id, su.unit_number, su.title, su.topics, su.status, su.completed_at, su.updated_at,
           u.name AS updated_by_name
         FROM syllabus_units su
         LEFT JOIN users u ON u.id = su.updated_by
         WHERE su.department_id = $1 AND su.semester = $2 AND su.subject = $3
         ORDER BY su.unit_number ASC`,
        [sp.department_id, semester, subject]
      ),
      pool.query(
        `SELECT
           (SELECT COUNT(*)::int FROM study_materials WHERE department_id = $1 AND semester = $2 AND subject = $3) AS materials,
           (SELECT COUNT(*)::int FROM important_questions WHERE department_id = $1 AND semester = $2 AND subject = $3) AS questions,
           (SELECT COUNT(*)::int FROM previous_year_papers WHERE department_id = $1 AND semester = $2 AND subject = $3) AS papers`,
        [sp.department_id, semester, subject]
      ),
    ])

    if (!courseRes.rows.length && !ttRes.rows.length) {
      return res.status(404).json({ message: 'Subject not found in your department/semester' })
    }

    const facultyMap = new Map()
    for (const slot of ttRes.rows) {
      if (slot.teacher_name && !facultyMap.has(slot.teacher_id)) {
        facultyMap.set(slot.teacher_id, { id: slot.teacher_id, name: slot.teacher_name })
      }
    }

    const units = unitsRes.rows
    const completed = units.filter(u => u.status === 'completed').length
    const inProgress = units.filter(u => u.status === 'in_progress').length
    const total = units.length

    res.json({
      subject,
      semester,
      course: courseRes.rows[0] || null,
      faculty: Array.from(facultyMap.values()),
      timetable_slots: ttRes.rows,
      syllabus: {
        units,
        progress: {
          total_units: total,
          completed_units: completed,
          in_progress_units: inProgress,
          pending_units: total - completed - inProgress,
          percentage: total > 0 ? Math.round((completed * 100) / total) : 0,
        },
      },
      counts: countsRes.rows[0],
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.get('/student/syllabus', protect, authorize('student'), async (req, res) => {
  try {
    const sp = await getStudentProfile(req.user.id)
    if (!sp) return res.status(404).json({ message: 'Profile not found' })

    const subject = typeof req.query.subject === 'string' ? req.query.subject.trim() : ''
    const semester = req.query.semester !== undefined && req.query.semester !== ''
      ? parseSemester(req.query.semester)
      : sp.semester
    if (!subject || !semester) return res.status(400).json({ message: 'Valid subject and semester are required' })

    const unitsRes = await pool.query(
      `SELECT su.id, su.unit_number, su.title, su.topics, su.status, su.completed_at, su.updated_at,
         u.name AS updated_by_name
       FROM syllabus_units su
       LEFT JOIN users u ON u.id = su.updated_by
       WHERE su.department_id = $1 AND su.semester = $2 AND su.subject = $3
       ORDER BY su.unit_number ASC`,
      [sp.department_id, semester, subject]
    )

    const units = unitsRes.rows
    const completed = units.filter(u => u.status === 'completed').length
    const inProgress = units.filter(u => u.status === 'in_progress').length
    const total = units.length

    res.json({
      subject,
      semester,
      units,
      progress: {
        total_units: total,
        completed_units: completed,
        in_progress_units: inProgress,
        pending_units: total - completed - inProgress,
        percentage: total > 0 ? Math.round((completed * 100) / total) : 0,
      },
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.get('/student/materials', protect, authorize('student'), async (req, res) => {
  try {
    const sp = await getStudentProfile(req.user.id)
    if (!sp) return res.status(404).json({ message: 'Profile not found' })

    const subject = typeof req.query.subject === 'string' ? req.query.subject.trim() : ''
    const semester = req.query.semester !== undefined && req.query.semester !== ''
      ? parseSemester(req.query.semester)
      : sp.semester
    const pgParsed = paginationQuerySchema.safeParse(req.query)
    if (!subject || !semester || !pgParsed.success) {
      return res.status(400).json({ message: 'Valid subject, semester, and pagination parameters required' })
    }

    const { page, limit } = pgParsed.data
    const conditions = ['m.department_id = $1', 'm.semester = $2', 'm.subject = $3']
    const params = [sp.department_id, semester, subject]

    if (req.query.unit_number !== undefined && req.query.unit_number !== '') {
      const unitNo = parsePositiveInt(req.query.unit_number)
      if (!unitNo || unitNo > 20) return res.status(400).json({ message: 'Invalid unit_number' })
      params.push(unitNo)
      conditions.push(`m.unit_number = $${params.length}`)
    }

    const where = conditions.join(' AND ')
    const offset = (page - 1) * limit

    const [countRes, rowsRes] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS total FROM study_materials m WHERE ${where}`, params),
      pool.query(
        `SELECT m.id, m.department_id, m.semester, m.subject, m.unit_number, m.title, m.description,
           m.material_type, m.external_url, m.file_name, m.mime_type, m.file_size,
           (m.file_data IS NOT NULL) AS has_file,
           m.created_at, m.updated_at, u.name AS uploaded_by_name
         FROM study_materials m
         LEFT JOIN users u ON u.id = m.uploaded_by
         WHERE ${where}
         ORDER BY COALESCE(m.unit_number, 999) ASC, m.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
    ])

    const total = countRes.rows[0]?.total || 0
    res.json({
      pagination: { page, limit, total_records: total, total_pages: Math.max(1, Math.ceil(total / limit)) },
      materials: rowsRes.rows,
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.get('/student/materials/:id/download', protect, authorize('student'), async (req, res) => {
  const matId = parsePositiveInt(req.params.id)
  if (!matId) return res.status(400).json({ message: 'Invalid material ID' })

  try {
    const sp = await getStudentProfile(req.user.id)
    if (!sp) return res.status(404).json({ message: 'Profile not found' })

    const matRes = await pool.query(
      `SELECT id, department_id, file_name, mime_type, file_data
       FROM study_materials WHERE id = $1`,
      [matId]
    )
    if (!matRes.rows.length) return res.status(404).json({ message: 'Material not found' })

    const mat = matRes.rows[0]
    if (mat.department_id !== sp.department_id) {
      return res.status(403).json({ message: 'Not authorized to access this department resource' })
    }
    if (!mat.file_data) {
      return res.status(404).json({ message: 'No downloadable file attached to this material' })
    }

    res.setHeader('Content-Type', mat.mime_type || 'application/octet-stream')
    res.setHeader('Content-Disposition', buildContentDisposition(mat.file_name || 'study-material'))
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.send(mat.file_data)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.get('/student/questions', protect, authorize('student'), async (req, res) => {
  try {
    const sp = await getStudentProfile(req.user.id)
    if (!sp) return res.status(404).json({ message: 'Profile not found' })

    const subject = typeof req.query.subject === 'string' ? req.query.subject.trim() : ''
    const semester = req.query.semester !== undefined && req.query.semester !== ''
      ? parseSemester(req.query.semester)
      : sp.semester
    const pgParsed = paginationQuerySchema.safeParse(req.query)
    if (!subject || !semester || !pgParsed.success) {
      return res.status(400).json({ message: 'Valid subject, semester, and pagination parameters required' })
    }

    const { page, limit } = pgParsed.data
    const conditions = ['q.department_id = $1', 'q.semester = $2', 'q.subject = $3']
    const params = [sp.department_id, semester, subject]

    if (req.query.unit_number !== undefined && req.query.unit_number !== '') {
      const unitNo = parsePositiveInt(req.query.unit_number)
      if (!unitNo || unitNo > 20) return res.status(400).json({ message: 'Invalid unit_number' })
      params.push(unitNo)
      conditions.push(`q.unit_number = $${params.length}`)
    }
    if (req.query.priority !== undefined && req.query.priority !== '') {
      const p = String(req.query.priority).trim().toLowerCase()
      if (!['high', 'medium', 'low'].includes(p)) return res.status(400).json({ message: 'Invalid priority' })
      params.push(p)
      conditions.push(`q.priority = $${params.length}`)
    }

    const where = conditions.join(' AND ')
    const offset = (page - 1) * limit

    const [countRes, rowsRes] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS total FROM important_questions q WHERE ${where}`, params),
      pool.query(
        `SELECT q.id, q.semester, q.subject, q.unit_number, q.question_text, q.answer_hint,
           q.marks, q.priority, q.created_at, u.name AS uploaded_by_name
         FROM important_questions q
         LEFT JOIN users u ON u.id = q.uploaded_by
         WHERE ${where}
         ORDER BY COALESCE(q.unit_number, 999) ASC,
           CASE q.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, q.id DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
    ])

    const total = countRes.rows[0]?.total || 0
    res.json({
      pagination: { page, limit, total_records: total, total_pages: Math.max(1, Math.ceil(total / limit)) },
      questions: rowsRes.rows,
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.get('/student/papers', protect, authorize('student'), async (req, res) => {
  try {
    const sp = await getStudentProfile(req.user.id)
    if (!sp) return res.status(404).json({ message: 'Profile not found' })

    const subject = typeof req.query.subject === 'string' ? req.query.subject.trim() : ''
    const semester = req.query.semester !== undefined && req.query.semester !== ''
      ? parseSemester(req.query.semester)
      : sp.semester
    const pgParsed = paginationQuerySchema.safeParse(req.query)
    if (!subject || !semester || !pgParsed.success) {
      return res.status(400).json({ message: 'Valid subject, semester, and pagination parameters required' })
    }

    const { page, limit } = pgParsed.data
    const conditions = ['p.department_id = $1', 'p.semester = $2', 'p.subject = $3']
    const params = [sp.department_id, semester, subject]

    if (req.query.exam_year !== undefined && req.query.exam_year !== '') {
      const yr = parsePositiveInt(req.query.exam_year)
      if (!yr || yr < 2000 || yr > 2100) return res.status(400).json({ message: 'Invalid exam_year' })
      params.push(yr)
      conditions.push(`p.exam_year = $${params.length}`)
    }

    const where = conditions.join(' AND ')
    const offset = (page - 1) * limit

    const [countRes, rowsRes] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS total FROM previous_year_papers p WHERE ${where}`, params),
      pool.query(
        `SELECT p.id, p.semester, p.subject, p.title, p.exam_year, p.exam_type,
           p.file_name, p.mime_type, p.file_size, p.created_at, u.name AS uploaded_by_name
         FROM previous_year_papers p
         LEFT JOIN users u ON u.id = p.uploaded_by
         WHERE ${where}
         ORDER BY p.exam_year DESC, p.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
    ])

    const total = countRes.rows[0]?.total || 0
    res.json({
      pagination: { page, limit, total_records: total, total_pages: Math.max(1, Math.ceil(total / limit)) },
      papers: rowsRes.rows,
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.get('/student/papers/:id/download', protect, authorize('student'), async (req, res) => {
  const paperId = parsePositiveInt(req.params.id)
  if (!paperId) return res.status(400).json({ message: 'Invalid paper ID' })

  try {
    const sp = await getStudentProfile(req.user.id)
    if (!sp) return res.status(404).json({ message: 'Profile not found' })

    const paperRes = await pool.query(
      `SELECT id, department_id, file_name, mime_type, file_data
       FROM previous_year_papers WHERE id = $1`,
      [paperId]
    )
    if (!paperRes.rows.length) return res.status(404).json({ message: 'Paper not found' })

    const paper = paperRes.rows[0]
    if (paper.department_id !== sp.department_id) {
      return res.status(403).json({ message: 'Not authorized to access this department paper' })
    }

    res.setHeader('Content-Type', paper.mime_type || 'application/octet-stream')
    res.setHeader('Content-Disposition', buildContentDisposition(paper.file_name || 'question-paper'))
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.send(paper.file_data)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// ── STAFF MANAGEMENT ENDPOINTS ─────────────────────────────────────────
router.get('/staff/subjects', protect, authorize(...STAFF_ROLES), async (req, res) => {
  try {
    if (req.user.role === 'teacher') {
      const result = await pool.query(
        `SELECT DISTINCT t.department_id, d.code AS dept_code, t.semester, t.subject
         FROM timetable t
         JOIN departments d ON d.id = t.department_id
         WHERE t.teacher_id = $1
         ORDER BY d.code, t.semester, t.subject`,
        [req.user.id]
      )
      return res.json(result.rows)
    }
    if (req.user.role === 'hod') {
      const tp = await pool.query('SELECT department_id FROM teacher_profiles WHERE user_id = $1', [req.user.id])
      if (!tp.rows.length) return res.json([])
      const result = await pool.query(
        `SELECT DISTINCT department_id, d.code AS dept_code, semester, subject FROM (
           SELECT department_id, semester, name AS subject FROM courses WHERE department_id = $1
           UNION
           SELECT department_id, semester, subject FROM timetable WHERE department_id = $1
         ) s
         JOIN departments d ON d.id = s.department_id
         ORDER BY semester, subject`,
        [tp.rows[0].department_id]
      )
      return res.json(result.rows)
    }

    const result = await pool.query(
      `SELECT DISTINCT s.department_id, d.code AS dept_code, s.semester, s.subject FROM (
         SELECT department_id, semester, name AS subject FROM courses
         UNION
         SELECT department_id, semester, subject FROM timetable
       ) s
       JOIN departments d ON d.id = s.department_id
       ORDER BY d.code, s.semester, s.subject`
    )
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.get('/staff/resources', protect, authorize(...STAFF_ROLES), async (req, res) => {
  const departmentId = parsePositiveInt(req.query.department_id)
  const semester = parseSemester(req.query.semester)
  const subject = typeof req.query.subject === 'string' ? req.query.subject.trim() : ''

  if (!departmentId || !semester || !subject) {
    return res.status(400).json({ message: 'department_id, semester, and subject are required' })
  }

  try {
    const allowed = await isStaffAuthorizedForAcademic(req.user, { departmentId, semester, subject })
    if (!allowed) {
      return res.status(403).json({ message: 'Not authorized to access resources for this subject' })
    }

    const [sylRes, matRes, qRes, paperRes] = await Promise.all([
      pool.query(
        `SELECT id, department_id, semester, subject, unit_number, title, topics, status, completed_at, updated_at
         FROM syllabus_units
         WHERE department_id = $1 AND semester = $2 AND subject = $3
         ORDER BY unit_number ASC`,
        [departmentId, semester, subject]
      ),
      pool.query(
        `SELECT id, department_id, semester, subject, unit_number, title, description, material_type,
                external_url, file_name, mime_type, file_size, (file_data IS NOT NULL) AS has_file, created_at
         FROM study_materials
         WHERE department_id = $1 AND semester = $2 AND subject = $3
         ORDER BY unit_number ASC NULLS LAST, created_at DESC`,
        [departmentId, semester, subject]
      ),
      pool.query(
        `SELECT id, department_id, semester, subject, unit_number, question_text, answer_hint, marks, priority, created_at
         FROM important_questions
         WHERE department_id = $1 AND semester = $2 AND subject = $3
         ORDER BY unit_number ASC NULLS LAST, created_at DESC`,
        [departmentId, semester, subject]
      ),
      pool.query(
        `SELECT id, department_id, semester, subject, title, exam_year, exam_type, file_name, mime_type, file_size, created_at
         FROM previous_year_papers
         WHERE department_id = $1 AND semester = $2 AND subject = $3
         ORDER BY exam_year DESC, created_at DESC`,
        [departmentId, semester, subject]
      ),
    ])

    res.json({
      syllabus_units: sylRes.rows,
      study_materials: matRes.rows,
      important_questions: qRes.rows,
      previous_year_papers: paperRes.rows,
    })
  } catch (err) {
    console.error('GET /api/academics/staff/resources error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

router.post('/staff/syllabus', protect, authorize(...STAFF_ROLES), async (req, res) => {
  const parsed = syllabusCreateSchema.safeParse(req.body || {})
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid syllabus unit payload' })
  }
  const { department_id, semester, subject, unit_number, title, topics, status } = parsed.data

  try {
    const allowed = await isStaffAuthorizedForAcademic(req.user, { departmentId: department_id, semester, subject })
    if (!allowed) return res.status(403).json({ message: 'Not authorized to manage syllabus for this subject' })

    const courseId = await resolveCourseId(department_id, semester, subject)
    const completedAt = status === 'completed' ? new Date() : null
    const result = await pool.query(
      `INSERT INTO syllabus_units
         (department_id, semester, course_id, subject, unit_number, title, topics, status, completed_at, updated_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [department_id, semester, courseId, subject, unit_number, title, topics || null, status, completedAt, req.user.id]
    )
    res.status(201).json(result.rows[0])
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: `Unit ${unit_number} already exists for ${subject}` })
    res.status(500).json({ message: 'Server error' })
  }
})

router.patch('/staff/syllabus/:id', protect, authorize(...STAFF_ROLES), async (req, res) => {
  const unitId = parsePositiveInt(req.params.id)
  if (!unitId) return res.status(400).json({ message: 'Invalid syllabus unit ID' })

  const parsed = syllabusUpdateSchema.safeParse(req.body || {})
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid update payload' })
  }

  try {
    const found = await pool.query('SELECT * FROM syllabus_units WHERE id = $1', [unitId])
    if (!found.rows.length) return res.status(404).json({ message: 'Syllabus unit not found' })
    const existing = found.rows[0]

    const allowed = await isStaffAuthorizedForAcademic(req.user, {
      departmentId: existing.department_id,
      semester: existing.semester,
      subject: existing.subject,
    })
    if (!allowed) return res.status(403).json({ message: 'Not authorized to update this syllabus unit' })

    const nextTitle = parsed.data.title ?? existing.title
    const nextTopics = parsed.data.topics !== undefined ? parsed.data.topics : existing.topics
    const nextStatus = parsed.data.status ?? existing.status
    const nextCompletedAt = nextStatus === 'completed' ? (existing.completed_at || new Date()) : null

    const updated = await pool.query(
      `UPDATE syllabus_units
       SET title = $1, topics = $2, status = $3, completed_at = $4, updated_by = $5
       WHERE id = $6
       RETURNING *`,
      [nextTitle, nextTopics, nextStatus, nextCompletedAt, req.user.id, unitId]
    )
    res.json(updated.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.delete('/staff/syllabus/:id', protect, authorize(...STAFF_ROLES), async (req, res) => {
  const unitId = parsePositiveInt(req.params.id)
  if (!unitId) return res.status(400).json({ message: 'Invalid syllabus unit ID' })

  try {
    const found = await pool.query('SELECT department_id, semester, subject FROM syllabus_units WHERE id = $1', [unitId])
    if (!found.rows.length) return res.status(404).json({ message: 'Syllabus unit not found' })
    const u = found.rows[0]

    const allowed = await isStaffAuthorizedForAcademic(req.user, {
      departmentId: u.department_id,
      semester: u.semester,
      subject: u.subject,
    })
    if (!allowed) return res.status(403).json({ message: 'Not authorized to delete this syllabus unit' })

    await pool.query('DELETE FROM syllabus_units WHERE id = $1', [unitId])
    res.json({ message: 'Deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.post(
  '/staff/materials',
  protect,
  authorize(...STAFF_ROLES),
  uploadFilesMiddleware('file', 1),
  async (req, res) => {
    const departmentId = parsePositiveInt(req.body?.department_id)
    const semester = parseSemester(req.body?.semester)
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : ''
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : ''
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : null
    const materialType = typeof req.body?.material_type === 'string' ? req.body.material_type.trim() : 'notes'
    const rawUnit = req.body?.unit_number
    const unitNumber = rawUnit !== undefined && rawUnit !== null && rawUnit !== '' ? parsePositiveInt(rawUnit) : null
    const externalUrl = typeof req.body?.external_url === 'string' ? req.body.external_url.trim() : ''

    if (!departmentId || !semester || !subject || subject.length > 150 || !title || title.length > 200) {
      return res.status(400).json({ message: 'Valid department_id, semester, subject, and title are required' })
    }
    if (!['notes', 'pdf', 'slides', 'reference', 'link'].includes(materialType)) {
      return res.status(400).json({ message: 'Invalid material_type' })
    }
    if (rawUnit !== undefined && rawUnit !== null && rawUnit !== '' && (!unitNumber || unitNumber > 20)) {
      return res.status(400).json({ message: 'unit_number must be between 1 and 20' })
    }
    if (externalUrl && !isValidHttpUrl(externalUrl)) {
      return res.status(400).json({ message: 'external_url must be a valid http or https URL' })
    }

    const uploaded = req.files || []
    if (uploaded.length === 0 && !externalUrl) {
      return res.status(400).json({ message: 'Either a file upload or a valid external_url is required' })
    }

    const fileCheck = validateUploadedFiles(uploaded)
    if (!fileCheck.ok) {
      return res.status(400).json({ message: fileCheck.message })
    }
    const f = fileCheck.files[0] || null

    const client = await pool.connect()
    try {
      const allowed = await isStaffAuthorizedForAcademic(
        req.user,
        { departmentId, semester, subject },
        client
      )
      if (!allowed) return res.status(403).json({ message: 'Not authorized to upload materials for this subject' })

      const courseId = await resolveCourseId(departmentId, semester, subject, client)
      await client.query('BEGIN')
      const insertRes = await client.query(
        `INSERT INTO study_materials
           (department_id, semester, course_id, subject, unit_number, title, description,
            material_type, external_url, file_name, mime_type, file_size, file_data, uploaded_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
         RETURNING id, department_id, semester, course_id, subject, unit_number, title, description,
           material_type, external_url, file_name, mime_type, file_size,
           (file_data IS NOT NULL) AS has_file, uploaded_by, created_at`,
        [
          departmentId,
          semester,
          courseId,
          subject,
          unitNumber,
          title,
          description || null,
          materialType,
          externalUrl || null,
          f ? f.filename : null,
          f ? f.mimeType : null,
          f ? f.size : null,
          f ? f.buffer : null,
          req.user.id,
        ]
      )
      await client.query('COMMIT')
      res.status(201).json(insertRes.rows[0])
    } catch {
      await client.query('ROLLBACK').catch(() => {})
      res.status(500).json({ message: 'Server error' })
    } finally {
      client.release()
    }
  }
)

router.delete('/staff/materials/:id', protect, authorize(...STAFF_ROLES), async (req, res) => {
  const matId = parsePositiveInt(req.params.id)
  if (!matId) return res.status(400).json({ message: 'Invalid material ID' })

  try {
    const found = await pool.query('SELECT department_id, semester, subject FROM study_materials WHERE id = $1', [matId])
    if (!found.rows.length) return res.status(404).json({ message: 'Material not found' })
    const m = found.rows[0]

    const allowed = await isStaffAuthorizedForAcademic(req.user, {
      departmentId: m.department_id,
      semester: m.semester,
      subject: m.subject,
    })
    if (!allowed) return res.status(403).json({ message: 'Not authorized to delete this material' })

    await pool.query('DELETE FROM study_materials WHERE id = $1', [matId])
    res.json({ message: 'Deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.get('/staff/materials/:id/download', protect, authorize(...STAFF_ROLES), async (req, res) => {
  const matId = parsePositiveInt(req.params.id)
  if (!matId) return res.status(400).json({ message: 'Invalid material ID' })

  try {
    const found = await pool.query(
      'SELECT department_id, semester, subject, file_name, mime_type, file_data FROM study_materials WHERE id = $1',
      [matId]
    )
    if (!found.rows.length) return res.status(404).json({ message: 'Material not found' })
    const m = found.rows[0]

    const allowed = await isStaffAuthorizedForAcademic(req.user, {
      departmentId: m.department_id,
      semester: m.semester,
      subject: m.subject,
    })
    if (!allowed) return res.status(403).json({ message: 'Not authorized to download this material' })
    if (!m.file_data) return res.status(404).json({ message: 'No downloadable file attached' })

    res.setHeader('Content-Type', m.mime_type || 'application/octet-stream')
    res.setHeader('Content-Disposition', buildContentDisposition(m.file_name || 'study-material'))
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.send(m.file_data)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.post('/staff/questions', protect, authorize(...STAFF_ROLES), async (req, res) => {
  const parsed = questionCreateSchema.safeParse(req.body || {})
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid question payload' })
  }
  const { department_id, semester, subject, unit_number, question_text, answer_hint, marks, priority } = parsed.data

  try {
    const allowed = await isStaffAuthorizedForAcademic(req.user, { departmentId: department_id, semester, subject })
    if (!allowed) return res.status(403).json({ message: 'Not authorized to add questions for this subject' })

    const courseId = await resolveCourseId(department_id, semester, subject)
    const result = await pool.query(
      `INSERT INTO important_questions
         (department_id, semester, course_id, subject, unit_number, question_text, answer_hint, marks, priority, uploaded_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [department_id, semester, courseId, subject, unit_number, question_text, answer_hint || null, marks, priority, req.user.id]
    )
    res.status(201).json(result.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.patch('/staff/questions/:id', protect, authorize(...STAFF_ROLES), async (req, res) => {
  const qId = parsePositiveInt(req.params.id)
  if (!qId) return res.status(400).json({ message: 'Invalid question ID' })

  const parsed = questionUpdateSchema.safeParse(req.body || {})
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid question update payload' })
  }

  try {
    const found = await pool.query('SELECT * FROM important_questions WHERE id = $1', [qId])
    if (!found.rows.length) return res.status(404).json({ message: 'Question not found' })
    const q = found.rows[0]

    const allowed = await isStaffAuthorizedForAcademic(req.user, {
      departmentId: q.department_id,
      semester: q.semester,
      subject: q.subject,
    })
    if (!allowed) return res.status(403).json({ message: 'Not authorized to update this question' })

    const updated = await pool.query(
      `UPDATE important_questions
       SET unit_number = $1, question_text = $2, answer_hint = $3, marks = $4, priority = $5
       WHERE id = $6 RETURNING *`,
      [
        parsed.data.unit_number !== undefined ? parsed.data.unit_number : q.unit_number,
        parsed.data.question_text ?? q.question_text,
        parsed.data.answer_hint !== undefined ? parsed.data.answer_hint : q.answer_hint,
        parsed.data.marks !== undefined ? parsed.data.marks : q.marks,
        parsed.data.priority ?? q.priority,
        qId,
      ]
    )
    res.json(updated.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.delete('/staff/questions/:id', protect, authorize(...STAFF_ROLES), async (req, res) => {
  const qId = parsePositiveInt(req.params.id)
  if (!qId) return res.status(400).json({ message: 'Invalid question ID' })

  try {
    const found = await pool.query('SELECT department_id, semester, subject FROM important_questions WHERE id = $1', [qId])
    if (!found.rows.length) return res.status(404).json({ message: 'Question not found' })
    const q = found.rows[0]

    const allowed = await isStaffAuthorizedForAcademic(req.user, {
      departmentId: q.department_id,
      semester: q.semester,
      subject: q.subject,
    })
    if (!allowed) return res.status(403).json({ message: 'Not authorized to delete this question' })

    await pool.query('DELETE FROM important_questions WHERE id = $1', [qId])
    res.json({ message: 'Deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.post(
  '/staff/papers',
  protect,
  authorize(...STAFF_ROLES),
  uploadFilesMiddleware('file', 1),
  async (req, res) => {
    const departmentId = parsePositiveInt(req.body?.department_id)
    const semester = parseSemester(req.body?.semester)
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : ''
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : ''
    const examYear = parsePositiveInt(req.body?.exam_year)
    const examType = typeof req.body?.exam_type === 'string' ? req.body.exam_type.trim() : 'end_sem'

    if (!departmentId || !semester || !subject || subject.length > 150 || !title || title.length > 200) {
      return res.status(400).json({ message: 'Valid department_id, semester, subject, and title are required' })
    }
    if (!examYear || examYear < 2000 || examYear > 2100) {
      return res.status(400).json({ message: 'exam_year must be between 2000 and 2100' })
    }
    if (!['end_sem', 'mid_sem', 'internal', 'practical', 'supplementary'].includes(examType)) {
      return res.status(400).json({ message: 'Invalid exam_type' })
    }

    const uploaded = req.files || []
    if (uploaded.length === 0) {
      return res.status(400).json({ message: 'Question paper file upload is required' })
    }

    const fileCheck = validateUploadedFiles(uploaded)
    if (!fileCheck.ok) {
      return res.status(400).json({ message: fileCheck.message })
    }
    const f = fileCheck.files[0]

    const client = await pool.connect()
    try {
      const allowed = await isStaffAuthorizedForAcademic(
        req.user,
        { departmentId, semester, subject },
        client
      )
      if (!allowed) return res.status(403).json({ message: 'Not authorized to upload papers for this subject' })

      const courseId = await resolveCourseId(departmentId, semester, subject, client)
      await client.query('BEGIN')
      const insertRes = await client.query(
        `INSERT INTO previous_year_papers
           (department_id, semester, course_id, subject, title, exam_year, exam_type,
            file_name, mime_type, file_size, file_data, uploaded_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         RETURNING id, department_id, semester, course_id, subject, title, exam_year, exam_type,
           file_name, mime_type, file_size, uploaded_by, created_at`,
        [
          departmentId,
          semester,
          courseId,
          subject,
          title,
          examYear,
          examType,
          f.filename,
          f.mimeType,
          f.size,
          f.buffer,
          req.user.id,
        ]
      )
      await client.query('COMMIT')
      res.status(201).json(insertRes.rows[0])
    } catch {
      await client.query('ROLLBACK').catch(() => {})
      res.status(500).json({ message: 'Server error' })
    } finally {
      client.release()
    }
  }
)

router.delete('/staff/papers/:id', protect, authorize(...STAFF_ROLES), async (req, res) => {
  const paperId = parsePositiveInt(req.params.id)
  if (!paperId) return res.status(400).json({ message: 'Invalid paper ID' })

  try {
    const found = await pool.query('SELECT department_id, semester, subject FROM previous_year_papers WHERE id = $1', [paperId])
    if (!found.rows.length) return res.status(404).json({ message: 'Paper not found' })
    const p = found.rows[0]

    const allowed = await isStaffAuthorizedForAcademic(req.user, {
      departmentId: p.department_id,
      semester: p.semester,
      subject: p.subject,
    })
    if (!allowed) return res.status(403).json({ message: 'Not authorized to delete this paper' })

    await pool.query('DELETE FROM previous_year_papers WHERE id = $1', [paperId])
    res.json({ message: 'Deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.get('/staff/papers/:id/download', protect, authorize(...STAFF_ROLES), async (req, res) => {
  const paperId = parsePositiveInt(req.params.id)
  if (!paperId) return res.status(400).json({ message: 'Invalid paper ID' })

  try {
    const found = await pool.query(
      'SELECT department_id, semester, subject, file_name, mime_type, file_data FROM previous_year_papers WHERE id = $1',
      [paperId]
    )
    if (!found.rows.length) return res.status(404).json({ message: 'Paper not found' })
    const p = found.rows[0]

    const allowed = await isStaffAuthorizedForAcademic(req.user, {
      departmentId: p.department_id,
      semester: p.semester,
      subject: p.subject,
    })
    if (!allowed) return res.status(403).json({ message: 'Not authorized to download this paper' })

    res.setHeader('Content-Type', p.mime_type || 'application/octet-stream')
    res.setHeader('Content-Disposition', buildContentDisposition(p.file_name || 'question-paper'))
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.send(p.file_data)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
