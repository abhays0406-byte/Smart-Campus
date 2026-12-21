const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')
const { authorize } = require('../middleware/auth.middleware')

const NOTICE_PUBLISHERS = ['super_admin', 'college_admin', 'director', 'dean', 'hod', 'teacher']
const INSTITUTIONAL_MANAGERS = ['super_admin', 'college_admin', 'director', 'dean']
const VALID_CATEGORIES = ['general', 'academic', 'exam', 'event', 'urgent']
const VALID_TARGET_ROLES = ['all', 'student', 'teacher', 'parent', 'hod', 'dean', 'director']

const isPositiveInt = v => Number.isInteger(v) && v > 0

async function getUserAudienceContext(user) {
  const uRes = await pool.query('SELECT id, role FROM users WHERE id = $1', [user.id])
  const dbUser = uRes.rows[0] || { id: user.id, role: user.role }
  let studentProfile = null
  let staffDeptId = null
  if (dbUser.role === 'student') {
    const sp = await pool.query(
      'SELECT department_id, semester, section, batch FROM student_profiles WHERE user_id = $1 LIMIT 1',
      [dbUser.id]
    )
    studentProfile = sp.rows[0] || null
  } else if (dbUser.role === 'parent') {
    const pp = await pool.query(
      `SELECT sp.department_id, sp.semester, sp.section, sp.batch
       FROM parent_student_links psl
       JOIN student_profiles sp ON sp.id = psl.student_id
       WHERE psl.parent_user_id = $1
       LIMIT 1`,
      [dbUser.id]
    ).catch(() => ({ rows: [] }))
    studentProfile = pp.rows[0] || null
  } else if (['hod', 'teacher', 'staff'].includes(dbUser.role)) {
    const tp = await pool.query(
      'SELECT department_id FROM teacher_profiles WHERE user_id = $1 LIMIT 1',
      [dbUser.id]
    ).catch(() => ({ rows: [] }))
    staffDeptId = tp.rows[0]?.department_id ?? null
  }
  return {
    id: dbUser.id,
    role: dbUser.role,
    department_id: studentProfile?.department_id ?? staffDeptId ?? null,
    semester: studentProfile?.semester ?? null,
    section: studentProfile?.section ?? null,
    batch: studentProfile?.batch ?? null,
  }
}

function buildNoticeVisibilityWhere(ctx, params, options = {}) {
  const { includeExpired = false, alias = 'n' } = options
  const conds = [`${alias}.is_active = true`]

  if (!includeExpired || !INSTITUTIONAL_MANAGERS.includes(ctx.role)) {
    conds.push(`(${alias}.expires_at IS NULL OR ${alias}.expires_at > NOW())`)
  }

  if (INSTITUTIONAL_MANAGERS.includes(ctx.role)) {
    return conds
  }

  params.push(ctx.role)
  const roleIdx = params.length
  conds.push(`(${alias}.target_role = 'all' OR ${alias}.target_role = $${roleIdx})`)

  if (ctx.department_id) {
    params.push(ctx.department_id)
    const deptIdx = params.length
    conds.push(`(${alias}.department_id IS NULL OR ${alias}.department_id = $${deptIdx})`)
  } else {
    conds.push(`${alias}.department_id IS NULL`)
  }

  if (ctx.role === 'student' || ctx.role === 'parent') {
    if (ctx.semester) {
      params.push(ctx.semester)
      const semIdx = params.length
      conds.push(`(${alias}.semester IS NULL OR ${alias}.semester = $${semIdx})`)
    } else {
      conds.push(`${alias}.semester IS NULL`)
    }

    if (ctx.section) {
      params.push(ctx.section)
      const secIdx = params.length
      if (ctx.batch) {
        params.push(`${ctx.section}-${ctx.batch}`)
        const batchIdx = params.length
        conds.push(`(${alias}.section IS NULL OR ${alias}.section = $${secIdx} OR ${alias}.section = $${batchIdx})`)
      } else {
        conds.push(`(${alias}.section IS NULL OR ${alias}.section = $${secIdx})`)
      }
    } else {
      conds.push(`${alias}.section IS NULL`)
    }
  }

  return conds
}

router.get('/', protect, async (req, res) => {
  try {
    const ctx = await getUserAudienceContext(req.user)
    const includeExpired = req.query.include_expired === 'true'
    const params = []
    const conds = buildNoticeVisibilityWhere(ctx, params, { includeExpired, alias: 'n' })

    if (req.query.category && VALID_CATEGORIES.includes(req.query.category)) {
      params.push(req.query.category)
      conds.push(`n.category = $${params.length}`)
    }
    if (req.query.target_role && VALID_TARGET_ROLES.includes(req.query.target_role)) {
      params.push(req.query.target_role)
      conds.push(`n.target_role = $${params.length}`)
    }
    if (req.query.department_id && /^\d+$/.test(String(req.query.department_id))) {
      params.push(parseInt(req.query.department_id, 10))
      conds.push(`n.department_id = $${params.length}`)
    }
    if (req.query.search && String(req.query.search).trim()) {
      params.push(`%${String(req.query.search).trim()}%`)
      conds.push(`(n.title ILIKE $${params.length} OR n.content ILIKE $${params.length})`)
    }

    const whereSql = conds.join(' AND ')
    const page = Math.max(1, parseInt(req.query.page, 10) || 1)
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10))
    const offset = (page - 1) * limit

    const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM notices n WHERE ${whereSql}`, params)
    const total = countRes.rows[0].total

    const dataParams = [...params, limit, offset]
    const result = await pool.query(
      `SELECT n.*, u.name AS created_by_name, u.role AS created_by_role, d.code AS dept_code, d.name AS dept_name
       FROM notices n
       JOIN users u ON u.id = n.created_by
       LEFT JOIN departments d ON d.id = n.department_id
       WHERE ${whereSql}
       ORDER BY n.is_pinned DESC, n.created_at DESC
       LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
      dataParams
    )

    res.json({
      notices: result.rows,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      viewer_department_id: ctx.department_id,
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

function validateNoticePayload(body, isPatch = false) {
  const errors = []
  const out = {}

  if (!isPatch || body.title !== undefined) {
    const t = typeof body.title === 'string' ? body.title.trim() : ''
    if (!t) errors.push('Title is required')
    else if (t.length > 200) errors.push('Title must be 200 characters or fewer')
    else out.title = t
  }

  if (!isPatch || body.content !== undefined) {
    const c = typeof body.content === 'string' ? body.content.trim() : ''
    if (!c) errors.push('Content is required')
    else if (c.length > 5000) errors.push('Content must be 5000 characters or fewer')
    else out.content = c
  }

  if (!isPatch || body.category !== undefined) {
    const cat = body.category === undefined || body.category === '' ? 'general' : body.category
    if (!VALID_CATEGORIES.includes(cat)) errors.push(`Category must be one of: ${VALID_CATEGORIES.join(', ')}`)
    else out.category = cat
  }

  if (!isPatch || body.target_role !== undefined) {
    const tr = body.target_role === undefined || body.target_role === '' ? 'all' : body.target_role
    if (!VALID_TARGET_ROLES.includes(tr)) errors.push(`Target role must be one of: ${VALID_TARGET_ROLES.join(', ')}`)
    else out.target_role = tr
  }

  if (body.semester !== undefined) {
    if (body.semester === null || body.semester === '') {
      out.semester = null
    } else {
      const sem = Number(body.semester)
      if (!Number.isInteger(sem) || sem < 1 || sem > 8) errors.push('Semester must be between 1 and 8')
      else out.semester = sem
    }
  } else if (!isPatch) {
    out.semester = null
  }

  if (body.section !== undefined) {
    if (body.section === null || String(body.section).trim() === '') {
      out.section = null
    } else {
      const sec = String(body.section).trim()
      if (sec.length > 20) errors.push('Section must be 20 characters or fewer')
      else out.section = sec
    }
  } else if (!isPatch) {
    out.section = null
  }

  if (body.expires_at !== undefined) {
    if (body.expires_at === null || body.expires_at === '') {
      out.expires_at = null
    } else {
      const dt = new Date(body.expires_at)
      if (Number.isNaN(dt.getTime())) errors.push('Invalid expires_at date')
      else out.expires_at = dt.toISOString()
    }
  } else if (!isPatch) {
    out.expires_at = null
  }

  if (body.is_pinned !== undefined) {
    out.is_pinned = Boolean(body.is_pinned)
  } else if (!isPatch) {
    out.is_pinned = false
  }

  return { errors, out }
}

router.post('/', protect, authorize(...NOTICE_PUBLISHERS), async (req, res) => {
  const { errors, out } = validateNoticePayload(req.body || {}, false)
  if (errors.length) return res.status(400).json({ message: errors[0] })

  try {
    const ctx = await getUserAudienceContext(req.user)
    let deptId = req.body?.department_id ? parseInt(req.body.department_id, 10) : null
    if (req.body?.department_id && !isPositiveInt(deptId)) {
      return res.status(400).json({ message: 'Invalid department_id' })
    }

    if (ctx.role === 'hod' || ctx.role === 'teacher') {
      if (!ctx.department_id) {
        return res.status(403).json({ message: 'No department assigned to your account' })
      }
      if (deptId !== null && deptId !== ctx.department_id) {
        return res.status(403).json({ message: 'You can only publish notices for your own department' })
      }
      deptId = ctx.department_id
    }

    const result = await pool.query(
      `INSERT INTO notices (title, content, category, target_role, department_id, semester, section, expires_at, is_pinned, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [out.title, out.content, out.category, out.target_role, deptId, out.semester, out.section, out.expires_at, out.is_pinned, req.user.id]
    )
    res.status(201).json(result.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

async function authorizeNoticeModification(req, res, noticeId) {
  const existing = await pool.query('SELECT * FROM notices WHERE id = $1 AND is_active = true', [noticeId])
  if (!existing.rows.length) {
    res.status(404).json({ message: 'Notice not found' })
    return null
  }
  const notice = existing.rows[0]
  if (INSTITUTIONAL_MANAGERS.includes(req.user.role)) return notice

  const ctx = await getUserAudienceContext(req.user)
  if (ctx.role === 'hod') {
    if (!ctx.department_id || notice.department_id !== ctx.department_id) {
      res.status(403).json({ message: 'You can only modify notices in your own department' })
      return null
    }
    return notice
  }
  if (ctx.role === 'teacher') {
    if (notice.created_by !== req.user.id || (ctx.department_id && notice.department_id !== ctx.department_id)) {
      res.status(403).json({ message: 'You can only modify notices you created in your department' })
      return null
    }
    return notice
  }
  res.status(403).json({ message: 'Not authorized to modify notices' })
  return null
}

router.patch('/:id', protect, authorize(...NOTICE_PUBLISHERS), async (req, res) => {
  const id = /^\d+$/.test(String(req.params.id)) ? parseInt(req.params.id, 10) : NaN
  if (!isPositiveInt(id)) return res.status(400).json({ message: 'Invalid notice id' })

  const { errors, out } = validateNoticePayload(req.body || {}, true)
  if (errors.length) return res.status(400).json({ message: errors[0] })

  try {
    const notice = await authorizeNoticeModification(req, res, id)
    if (!notice) return

    let deptId = notice.department_id
    if (req.body?.department_id !== undefined) {
      deptId = req.body.department_id === '' || req.body.department_id === null ? null : parseInt(req.body.department_id, 10)
      if (deptId !== null && !isPositiveInt(deptId)) return res.status(400).json({ message: 'Invalid department_id' })
      if ((req.user.role === 'hod' || req.user.role === 'teacher') && deptId !== notice.department_id) {
        return res.status(403).json({ message: 'You cannot move a notice to another department' })
      }
    }

    const result = await pool.query(
      `UPDATE notices
       SET title = $1, content = $2, category = $3, target_role = $4, department_id = $5,
           semester = $6, section = $7, expires_at = $8, is_pinned = $9, updated_at = NOW()
       WHERE id = $10
       RETURNING *`,
      [
        out.title ?? notice.title,
        out.content ?? notice.content,
        out.category ?? notice.category,
        out.target_role ?? notice.target_role,
        deptId,
        out.semester !== undefined ? out.semester : notice.semester,
        out.section !== undefined ? out.section : notice.section,
        out.expires_at !== undefined ? out.expires_at : notice.expires_at,
        out.is_pinned !== undefined ? out.is_pinned : notice.is_pinned,
        id,
      ]
    )
    res.json(result.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.delete('/:id', protect, authorize(...NOTICE_PUBLISHERS), async (req, res) => {
  const id = /^\d+$/.test(String(req.params.id)) ? parseInt(req.params.id, 10) : NaN
  if (!isPositiveInt(id)) return res.status(400).json({ message: 'Invalid notice id' })

  try {
    const notice = await authorizeNoticeModification(req, res, id)
    if (!notice) return

    await pool.query('UPDATE notices SET is_active = false, updated_at = NOW() WHERE id = $1', [id])
    res.json({ message: 'Deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

async function fetchVisibleNoticesForUser(user, limit = 5) {
  const ctx = await getUserAudienceContext(user)
  const params = []
  const conds = buildNoticeVisibilityWhere(ctx, params, { includeExpired: false, alias: 'n' })
  params.push(limit)
  return pool.query(
    `SELECT n.*, u.name AS created_by_name, d.code AS dept_code
     FROM notices n
     LEFT JOIN users u ON u.id = n.created_by
     LEFT JOIN departments d ON d.id = n.department_id
     WHERE ${conds.join(' AND ')}
     ORDER BY n.is_pinned DESC, n.created_at DESC
     LIMIT $${params.length}`,
    params
  )
}

module.exports = router
module.exports.buildNoticeVisibilityWhere = buildNoticeVisibilityWhere
module.exports.getUserAudienceContext = getUserAudienceContext
module.exports.fetchVisibleNoticesForUser = fetchVisibleNoticesForUser
