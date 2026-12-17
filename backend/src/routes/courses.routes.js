const express = require('express')
const router = express.Router()
const { z } = require('zod')
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')
const { authorize } = require('../middleware/auth.middleware')

const COURSE_MANAGERS = ['super_admin', 'college_admin', 'hod']

const createCourseSchema = z.object({
  name: z.string().trim().min(1, 'Course name is required').max(100),
  code: z.string().trim().min(1, 'Course code is required').max(30),
  department_id: z.coerce.number().int().positive('Valid department_id is required'),
  semester: z.coerce.number().int().min(1, 'Semester must be 1-8').max(8, 'Semester must be 1-8'),
  credits: z.coerce.number().int().min(1, 'Credits must be positive').max(20).optional().default(3),
  course_type: z.enum(['theory', 'practical', 'elective']).optional().default('theory'),
  description: z.string().trim().max(2000).optional().nullable(),
})

function parsePositiveInt(val) {
  const n = Number(val)
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null
}

router.get('/', protect, async (req, res) => {
  try {
    const conditions = []
    const params = []

    if (req.user.role === 'student') {
      const sp = await pool.query('SELECT department_id FROM student_profiles WHERE user_id = $1', [req.user.id])
      if (!sp.rows.length) return res.status(404).json({ message: 'Student profile not found' })
      params.push(sp.rows[0].department_id)
      conditions.push(`c.department_id = $${params.length}`)
    } else if (['teacher', 'hod'].includes(req.user.role)) {
      const tp = await pool.query('SELECT department_id FROM teacher_profiles WHERE user_id = $1', [req.user.id])
      if (!tp.rows.length) return res.json([])
      params.push(tp.rows[0].department_id)
      conditions.push(`c.department_id = $${params.length}`)
    } else if (req.query.department_id !== undefined && req.query.department_id !== '') {
      const deptId = parsePositiveInt(req.query.department_id)
      if (!deptId) return res.status(400).json({ message: 'Invalid department_id' })
      params.push(deptId)
      conditions.push(`c.department_id = $${params.length}`)
    }

    if (req.query.semester !== undefined && req.query.semester !== '') {
      const sem = parsePositiveInt(req.query.semester)
      if (!sem || sem > 8) return res.status(400).json({ message: 'Semester must be 1-8' })
      params.push(sem)
      conditions.push(`c.semester = $${params.length}`)
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
    const result = await pool.query(
      `SELECT c.*, d.name AS department, d.code AS dept_code
       FROM courses c
       JOIN departments d ON d.id = c.department_id
       ${where}
       ORDER BY d.code, c.semester, c.name`,
      params
    )
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.post('/', protect, authorize(...COURSE_MANAGERS), async (req, res) => {
  const parsed = createCourseSchema.safeParse(req.body || {})
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid course payload' })
  }

  const { name, code, department_id, semester, credits, course_type, description } = parsed.data

  try {
    if (req.user.role === 'hod') {
      const tp = await pool.query('SELECT department_id FROM teacher_profiles WHERE user_id = $1', [req.user.id])
      if (!tp.rows.length || tp.rows[0].department_id !== department_id) {
        return res.status(403).json({ message: 'HODs can only manage courses in their own department' })
      }
    }

    const deptExists = await pool.query('SELECT 1 FROM departments WHERE id = $1', [department_id])
    if (!deptExists.rows.length) {
      return res.status(400).json({ message: 'Invalid department_id' })
    }

    const result = await pool.query(
      `INSERT INTO courses (name, code, department_id, semester, credits, course_type, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [name, code, department_id, semester, credits, course_type, description || null]
    )
    res.status(201).json(result.rows[0])
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ message: 'Course code already exists' })
    res.status(500).json({ message: 'Server error' })
  }
})

router.delete('/:id', protect, authorize(...COURSE_MANAGERS), async (req, res) => {
  const courseId = parsePositiveInt(req.params.id)
  if (!courseId) return res.status(400).json({ message: 'Invalid course ID' })

  try {
    const found = await pool.query('SELECT id, department_id FROM courses WHERE id = $1', [courseId])
    if (!found.rows.length) return res.status(404).json({ message: 'Course not found' })

    if (req.user.role === 'hod') {
      const tp = await pool.query('SELECT department_id FROM teacher_profiles WHERE user_id = $1', [req.user.id])
      if (!tp.rows.length || tp.rows[0].department_id !== found.rows[0].department_id) {
        return res.status(403).json({ message: 'HODs can only delete courses in their own department' })
      }
    }

    await pool.query('DELETE FROM courses WHERE id = $1', [courseId])
    res.json({ message: 'Deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
