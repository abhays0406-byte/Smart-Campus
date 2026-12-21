const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const bcrypt = require('bcryptjs')
const { z } = require('zod')
const protect = require('../middleware/auth.middleware')
const { authorize } = require('../middleware/auth.middleware')
const {
  uploadFilesMiddleware,
  validateUploadedFiles,
  buildContentDisposition,
} = require('../utils/fileValidation')

const STUDENT_ADMIN_ROLES = ['super_admin', 'college_admin', 'director', 'dean']
const STUDENT_LIST_ROLES = [...STUDENT_ADMIN_ROLES, 'hod']
const isPositiveInt = v => Number.isInteger(v) && v > 0

const FORBIDDEN_SELF_FIELDS = [
  'roll_number', 'registration_number', 'department_id', 'semester',
  'section', 'batch', 'admission_year', 'role', 'email', 'user_id', 'student_id', 'is_active'
]

const selfProfileSchema = z.object({
  phone: z.string().trim().max(30).nullable().optional(),
  address: z.string().trim().max(1000).nullable().optional(),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  gender: z.string().trim().max(30).nullable().optional(),
  emergency_contact: z.string().trim().max(30).nullable().optional(),
  father_name: z.string().trim().max(150).nullable().optional(),
  mother_name: z.string().trim().max(150).nullable().optional(),
}).strict()

const achievementSchema = z.object({
  title: z.string().trim().min(1).max(150),
  category: z.enum(['academic', 'extracurricular']).default('academic'),
  description: z.string().trim().max(2000).nullable().optional(),
  achieved_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
})

async function getHodDeptId(userId) {
  const r = await pool.query('SELECT department_id FROM teacher_profiles WHERE user_id = $1 LIMIT 1', [userId])
  return r.rows[0]?.department_id ?? null
}

// GET /api/students/me — Student's own profile
router.get('/me', protect, authorize('student'), async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, u.is_active,
              sp.roll_number, sp.registration_number, sp.department_id,
              d.name AS department, d.code AS dept_code,
              sp.semester, sp.section, sp.batch, sp.admission_year,
              sp.dob, sp.gender, sp.phone, sp.address, sp.emergency_contact,
              sp.father_name, sp.mother_name,
              sp.guardian_name, sp.guardian_phone, sp.guardian_email,
              (sp.profile_photo IS NOT NULL) AS has_photo
       FROM users u
       JOIN student_profiles sp ON sp.user_id = u.id
       LEFT JOIN departments d ON d.id = sp.department_id
       WHERE u.id = $1`,
      [req.user.id]
    )
    if (!r.rows.length) return res.status(404).json({ message: 'Student profile not found' })
    res.json(r.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// PATCH /api/students/me — Update permitted personal fields only
router.patch('/me', protect, authorize('student'), async (req, res) => {
  const body = req.body || {}
  for (const key of FORBIDDEN_SELF_FIELDS) {
    if (key in body) {
      return res.status(403).json({ message: `Cannot modify restricted field: ${key}` })
    }
  }
  const parsed = selfProfileSchema.safeParse(body)
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid profile input' })
  }
  const d = parsed.data
  try {
    const cur = await pool.query('SELECT * FROM student_profiles WHERE user_id = $1', [req.user.id])
    if (!cur.rows.length) return res.status(404).json({ message: 'Student profile not found' })
    const p = cur.rows[0]
    await pool.query(
      `UPDATE student_profiles
       SET phone = $1, address = $2, dob = $3, gender = $4,
           emergency_contact = $5, father_name = $6, mother_name = $7
       WHERE user_id = $8`,
      [
        d.phone !== undefined ? d.phone : p.phone,
        d.address !== undefined ? d.address : p.address,
        d.dob !== undefined ? d.dob : p.dob,
        d.gender !== undefined ? d.gender : p.gender,
        d.emergency_contact !== undefined ? d.emergency_contact : p.emergency_contact,
        d.father_name !== undefined ? d.father_name : p.father_name,
        d.mother_name !== undefined ? d.mother_name : p.mother_name,
        req.user.id,
      ]
    )
    res.json({ message: 'Profile updated' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// POST /api/students/me/photo — Upload profile photo (PNG/JPG, <= 5 MB)
router.post('/me/photo', protect, authorize('student'), uploadFilesMiddleware, async (req, res) => {
  const files = req.files || []
  if (files.length !== 1) return res.status(400).json({ message: 'Exactly one photo file is required' })
  const check = await validateUploadedFiles(files)
  if (!check.ok) return res.status(400).json({ message: check.message })
  const f = check.files[0]
  if (!['image/png', 'image/jpeg'].includes(f.mime_type)) {
    return res.status(400).json({ message: 'Profile photo must be PNG or JPG' })
  }
  try {
    await pool.query(
      'UPDATE student_profiles SET profile_photo = $1, profile_photo_mime = $2 WHERE user_id = $3',
      [f.file_data, f.mime_type, req.user.id]
    )
    res.json({ message: 'Profile photo updated' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// GET /api/students/me/photo — Stream own profile photo
router.get('/me/photo', protect, authorize('student'), async (req, res) => {
  try {
    const r = await pool.query(
      'SELECT profile_photo, profile_photo_mime FROM student_profiles WHERE user_id = $1',
      [req.user.id]
    )
    const row = r.rows[0]
    if (!row || !row.profile_photo) return res.status(404).json({ message: 'No profile photo' })
    res.setHeader('Content-Type', row.profile_photo_mime || 'image/jpeg')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.send(row.profile_photo)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// DELETE /api/students/me/photo
router.delete('/me/photo', protect, authorize('student'), async (req, res) => {
  try {
    await pool.query(
      'UPDATE student_profiles SET profile_photo = NULL, profile_photo_mime = NULL WHERE user_id = $1',
      [req.user.id]
    )
    res.json({ message: 'Profile photo removed' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// GET /api/students/me/documents
router.get('/me/documents', protect, authorize('student'), async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT id, title, doc_type, file_name, mime_type, file_size, created_at
       FROM student_documents WHERE student_id = $1 ORDER BY created_at DESC`,
      [req.user.id]
    )
    res.json(r.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// POST /api/students/me/documents
router.post('/me/documents', protect, authorize('student'), uploadFilesMiddleware, async (req, res) => {
  const files = req.files || []
  if (files.length !== 1) return res.status(400).json({ message: 'Exactly one document file is required' })
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : ''
  const docType = typeof req.body?.doc_type === 'string' && req.body.doc_type.trim() ? req.body.doc_type.trim().slice(0, 50) : 'other'
  if (!title || title.length > 150) return res.status(400).json({ message: 'Valid document title is required' })

  const check = await validateUploadedFiles(files)
  if (!check.ok) return res.status(400).json({ message: check.message })
  const f = check.files[0]

  try {
    const r = await pool.query(
      `INSERT INTO student_documents (student_id, title, doc_type, file_name, mime_type, file_size, file_data)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING id, title, doc_type, file_name, mime_type, file_size, created_at`,
      [req.user.id, title, docType, f.file_name, f.mime_type, f.file_size, f.file_data]
    )
    res.status(201).json(r.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// GET /api/students/me/documents/:id/download
router.get('/me/documents/:id/download', protect, authorize('student'), async (req, res) => {
  const id = /^\d+$/.test(String(req.params.id)) ? parseInt(req.params.id, 10) : NaN
  if (!isPositiveInt(id)) return res.status(400).json({ message: 'Invalid document id' })
  try {
    const r = await pool.query('SELECT * FROM student_documents WHERE id = $1', [id])
    if (!r.rows.length) return res.status(404).json({ message: 'Document not found' })
    const doc = r.rows[0]
    if (doc.student_id !== req.user.id) return res.status(403).json({ message: 'Access denied' })
    res.setHeader('Content-Type', doc.mime_type)
    res.setHeader('Content-Disposition', buildContentDisposition(doc.file_name))
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.send(doc.file_data)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// DELETE /api/students/me/documents/:id
router.delete('/me/documents/:id', protect, authorize('student'), async (req, res) => {
  const id = /^\d+$/.test(String(req.params.id)) ? parseInt(req.params.id, 10) : NaN
  if (!isPositiveInt(id)) return res.status(400).json({ message: 'Invalid document id' })
  try {
    const r = await pool.query('SELECT id, student_id FROM student_documents WHERE id = $1', [id])
    if (!r.rows.length) return res.status(404).json({ message: 'Document not found' })
    if (r.rows[0].student_id !== req.user.id) return res.status(403).json({ message: 'Access denied' })
    await pool.query('DELETE FROM student_documents WHERE id = $1 AND student_id = $2', [id, req.user.id])
    res.json({ message: 'Document deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// GET /api/students/me/achievements
router.get('/me/achievements', protect, authorize('student'), async (req, res) => {
  try {
    const r = await pool.query(
      'SELECT id, title, category, description, achieved_on, created_at FROM student_achievements WHERE student_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    )
    res.json(r.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// POST /api/students/me/achievements
router.post('/me/achievements', protect, authorize('student'), async (req, res) => {
  const parsed = achievementSchema.safeParse(req.body || {})
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid input' })
  const d = parsed.data
  try {
    const r = await pool.query(
      `INSERT INTO student_achievements (student_id, title, category, description, achieved_on)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING id, title, category, description, achieved_on, created_at`,
      [req.user.id, d.title, d.category, d.description || null, d.achieved_on || null]
    )
    res.status(201).json(r.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// PATCH /api/students/me/achievements/:id
router.patch('/me/achievements/:id', protect, authorize('student'), async (req, res) => {
  const id = /^\d+$/.test(String(req.params.id)) ? parseInt(req.params.id, 10) : NaN
  if (!isPositiveInt(id)) return res.status(400).json({ message: 'Invalid achievement id' })
  const parsed = achievementSchema.partial().safeParse(req.body || {})
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid input' })
  try {
    const cur = await pool.query('SELECT * FROM student_achievements WHERE id = $1', [id])
    if (!cur.rows.length) return res.status(404).json({ message: 'Achievement not found' })
    if (cur.rows[0].student_id !== req.user.id) return res.status(403).json({ message: 'Access denied' })
    const a = cur.rows[0]
    const d = parsed.data
    const r = await pool.query(
      `UPDATE student_achievements
       SET title = $1, category = $2, description = $3, achieved_on = $4, updated_at = NOW()
       WHERE id = $5 AND student_id = $6
       RETURNING id, title, category, description, achieved_on, created_at`,
      [
        d.title ?? a.title,
        d.category ?? a.category,
        d.description !== undefined ? d.description : a.description,
        d.achieved_on !== undefined ? d.achieved_on : a.achieved_on,
        id,
        req.user.id,
      ]
    )
    res.json(r.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// DELETE /api/students/me/achievements/:id
router.delete('/me/achievements/:id', protect, authorize('student'), async (req, res) => {
  const id = /^\d+$/.test(String(req.params.id)) ? parseInt(req.params.id, 10) : NaN
  if (!isPositiveInt(id)) return res.status(400).json({ message: 'Invalid achievement id' })
  try {
    const cur = await pool.query('SELECT id, student_id FROM student_achievements WHERE id = $1', [id])
    if (!cur.rows.length) return res.status(404).json({ message: 'Achievement not found' })
    if (cur.rows[0].student_id !== req.user.id) return res.status(403).json({ message: 'Access denied' })
    await pool.query('DELETE FROM student_achievements WHERE id = $1 AND student_id = $2', [id, req.user.id])
    res.json({ message: 'Achievement deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// GET all students (Admin/Director/Dean; HOD scoped to own department)
router.get('/', protect, authorize(...STUDENT_LIST_ROLES), async (req, res) => {
  try {
    const params = []
    let where = ''
    if (req.user.role === 'hod') {
      const deptId = await getHodDeptId(req.user.id)
      if (!deptId) return res.status(403).json({ message: 'No department assigned' })
      params.push(deptId)
      where = 'WHERE sp.department_id = $1'
    }
    const result = await pool.query(`
      SELECT u.id, u.name, u.email, u.is_active,
             sp.roll_number, sp.semester, sp.section, sp.admission_year, sp.phone,
             sp.guardian_name, sp.guardian_phone, sp.address,
             d.name as department, d.code as dept_code, d.id as department_id
      FROM users u
      JOIN student_profiles sp ON sp.user_id = u.id
      JOIN departments d ON d.id = sp.department_id
      ${where}
      ORDER BY sp.roll_number
    `, params)
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// GET departments
router.get('/departments', protect, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM departments ORDER BY name')
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// POST create student (authorized admin roles only)
router.post('/', protect, authorize(...STUDENT_ADMIN_ROLES), async (req, res) => {
  const { name, email, password, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, guardian_email, address } = req.body
  if (!name || !email || !password || !roll_number || !department_id || !admission_year)
    return res.status(400).json({ message: 'Required fields missing' })
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const hash = await bcrypt.hash(password, 10)
    const userRes = await client.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
      [name, email, hash, 'student']
    )
    const studentId = userRes.rows[0].id
    await client.query(
      'INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, guardian_email, address) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',
      [studentId, roll_number, department_id, semester || 1, section, admission_year, phone, guardian_name, guardian_phone, guardian_email || null, address]
    )
    if (guardian_phone) {
      const parentEmail = `${guardian_phone}@parent.local`
      const existing = await client.query('SELECT id FROM users WHERE email = $1', [parentEmail])
      let parentId
      if (existing.rows.length > 0) {
        parentId = existing.rows[0].id
      } else {
        const parentPass = await bcrypt.hash(guardian_phone, 10)
        const parentName = guardian_name || 'Parent of ' + name
        const parentRes = await client.query(
          'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
          [parentName, parentEmail, parentPass, 'parent']
        )
        parentId = parentRes.rows[0].id
      }
      await client.query(
        'INSERT INTO guardian_student (guardian_id, student_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [parentId, studentId]
      )
    }
    await client.query('COMMIT')
    res.status(201).json({ message: 'Student created', parent_created: !!guardian_email })
  } catch (err) {
    await client.query('ROLLBACK')
    if (err.code === '23505') return res.status(400).json({ message: 'Email or Roll Number already exists' })
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
})

// DELETE student (Admin/Director/Dean; HOD scoped to own department)
router.delete('/:id', protect, authorize(...STUDENT_LIST_ROLES), async (req, res) => {
  const id = /^\d+$/.test(String(req.params.id)) ? parseInt(req.params.id, 10) : NaN
  if (!isPositiveInt(id)) return res.status(400).json({ message: 'Invalid student id' })
  try {
    if (req.user.role === 'hod') {
      const deptId = await getHodDeptId(req.user.id)
      const sp = await pool.query('SELECT department_id FROM student_profiles WHERE user_id = $1', [id])
      if (!sp.rows.length) return res.status(404).json({ message: 'Student not found' })
      if (!deptId || sp.rows[0].department_id !== deptId) {
        return res.status(403).json({ message: 'Cannot delete student from another department' })
      }
    }
    await pool.query('DELETE FROM users WHERE id = $1 AND role = $2', [id, 'student'])
    res.json({ message: 'Student deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
