const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const { z } = require('zod')
const protect = require('../middleware/auth.middleware')
const { authorize } = require('../middleware/auth.middleware')
const {
  uploadFilesMiddleware,
  validateUploadedFiles,
  buildContentDisposition,
} = require('../utils/fileValidation')

const ADMIN_ROLES = ['super_admin', 'college_admin', 'director', 'dean']
const REVIEW_ROLES = [...ADMIN_ROLES, 'hod']
const LIBRARY_MANAGERS = [...ADMIN_ROLES, 'staff']
const EVENT_MANAGERS = [...ADMIN_ROLES, 'hod', 'teacher']

const isPositiveInt = v => Number.isInteger(v) && v > 0
const parseId = raw => (/^\d+$/.test(String(raw)) ? parseInt(raw, 10) : NaN)

async function getStudentDeptId(userId) {
  const r = await pool.query('SELECT department_id FROM student_profiles WHERE user_id = $1 LIMIT 1', [userId])
  return r.rows[0]?.department_id ?? null
}

async function getHodDeptId(userId) {
  const r = await pool.query('SELECT department_id FROM teacher_profiles WHERE user_id = $1 LIMIT 1', [userId])
  return r.rows[0]?.department_id ?? null
}

async function notifyUser(client, userId, title, message, type = 'info') {
  const exists = await client.query(
    `SELECT 1 FROM notifications WHERE user_id = $1 AND title = $2 AND message = $3 AND created_at > NOW() - INTERVAL '5 minutes' LIMIT 1`,
    [userId, title, message]
  )
  if (!exists.rows.length) {
    await client.query(
      'INSERT INTO notifications (user_id, title, message, type) VALUES ($1,$2,$3,$4)',
      [userId, title, message, type]
    )
  }
}

// ============================================================================
// 1, 2, 3. SERVICE REQUESTS (leave, complaint, bonafide, id_card)
// ============================================================================
const createRequestSchema = z.object({
  service_type: z.enum(['leave', 'complaint', 'bonafide', 'id_card', 'character_certificate', 'transfer_certificate']),
  title: z.string().trim().min(1).max(150),
  description: z.string().trim().min(1).max(3000),
  details: z.record(z.string(), z.any()).nullable().optional(),
})

router.get('/requests', protect, authorize('student', ...REVIEW_ROLES), async (req, res) => {
  try {
    const params = []
    const conds = []

    if (req.user.role === 'student') {
      params.push(req.user.id)
      conds.push(`r.student_id = $${params.length}`)
    } else if (req.user.role === 'hod') {
      const deptId = await getHodDeptId(req.user.id)
      if (!deptId) return res.status(403).json({ message: 'No department assigned' })
      params.push(deptId)
      conds.push(`r.department_id = $${params.length}`)
    } else if (req.query.department_id && /^\d+$/.test(String(req.query.department_id))) {
      params.push(parseInt(req.query.department_id, 10))
      conds.push(`r.department_id = $${params.length}`)
    }

    if (req.query.service_type && ['leave', 'complaint', 'bonafide', 'id_card'].includes(req.query.service_type)) {
      params.push(req.query.service_type)
      conds.push(`r.service_type = $${params.length}`)
    }
    if (req.query.status && ['pending', 'in_review', 'approved', 'rejected', 'resolved', 'cancelled'].includes(req.query.status)) {
      params.push(req.query.status)
      conds.push(`r.status = $${params.length}`)
    }

    const whereSql = conds.length ? `WHERE ${conds.join(' AND ')}` : ''
    const q = await pool.query(
      `SELECT r.*, u.name AS student_name, sp.roll_number, d.code AS dept_code,
              COALESCE((SELECT json_agg(json_build_object('id', a.id, 'file_name', a.file_name, 'file_size', a.file_size))
                        FROM service_request_attachments a WHERE a.request_id = r.id), '[]'::json) AS attachments
       FROM student_service_requests r
       JOIN users u ON u.id = r.student_id
       LEFT JOIN student_profiles sp ON sp.user_id = r.student_id
       LEFT JOIN departments d ON d.id = r.department_id
       ${whereSql}
       ORDER BY r.created_at DESC`,
      params
    )
    res.json(q.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

const optionalUpload = (req, res, next) => (req.is('multipart/form-data') ? uploadFilesMiddleware(req, res, next) : next())

router.post('/requests', protect, authorize('student'), optionalUpload, async (req, res) => {
  let details = null
  if (req.body?.details) {
    try {
      details = typeof req.body.details === 'string' ? JSON.parse(req.body.details) : req.body.details
    } catch {
      return res.status(400).json({ message: 'Invalid details JSON' })
    }
  }
  const parsed = createRequestSchema.safeParse({
    service_type: req.body?.service_type,
    title: req.body?.title,
    description: req.body?.description,
    details,
  })
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid request' })

  const files = req.files || []
  let validFiles = []
  if (files.length > 0) {
    const check = await validateUploadedFiles(files)
    if (!check.ok) return res.status(400).json({ message: check.message })
    validFiles = check.files
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const deptId = await getStudentDeptId(req.user.id)
    const d = parsed.data
    const ins = await client.query(
      `INSERT INTO student_service_requests (student_id, department_id, service_type, title, description, details)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [req.user.id, deptId, d.service_type, d.title, d.description, d.details ? JSON.stringify(d.details) : null]
    )
    const reqRow = ins.rows[0]
    for (const f of validFiles) {
      await client.query(
        `INSERT INTO service_request_attachments (request_id, file_name, mime_type, file_size, file_data)
         VALUES ($1,$2,$3,$4,$5)`,
        [reqRow.id, f.file_name, f.mime_type, f.file_size, f.file_data]
      )
    }
    await client.query('COMMIT')
    res.status(201).json(reqRow)
  } catch {
    await client.query('ROLLBACK')
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
})

router.patch('/requests/:id/review', protect, authorize(...REVIEW_ROLES), async (req, res) => {
  const id = parseId(req.params.id)
  if (!isPositiveInt(id)) return res.status(400).json({ message: 'Invalid request id' })
  const status = req.body?.status
  const remarks = typeof req.body?.review_remarks === 'string' ? req.body.review_remarks.trim().slice(0, 1000) : null
  if (!['in_review', 'approved', 'rejected', 'resolved'].includes(status)) {
    return res.status(400).json({ message: 'Invalid review status' })
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const cur = await client.query('SELECT * FROM student_service_requests WHERE id = $1 FOR UPDATE', [id])
    if (!cur.rows.length) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Request not found' })
    }
    const row = cur.rows[0]
    if (req.user.role === 'hod') {
      const deptId = await getHodDeptId(req.user.id)
      if (!deptId || row.department_id !== deptId) {
        await client.query('ROLLBACK')
        return res.status(403).json({ message: 'Cannot review request outside your department' })
      }
    }
    if (['approved', 'rejected', 'resolved', 'cancelled'].includes(row.status)) {
      await client.query('ROLLBACK')
      return res.status(409).json({ message: `Request is already ${row.status}` })
    }

    const upd = await client.query(
      `UPDATE student_service_requests
       SET status = $1, reviewed_by = $2, review_remarks = $3, reviewed_at = NOW(), updated_at = NOW()
       WHERE id = $4 RETURNING *`,
      [status, req.user.id, remarks, id]
    )
    await notifyUser(
      client,
      row.student_id,
      `Service Request ${status.toUpperCase()}`,
      `Your ${row.service_type} request "${row.title}" is now ${status}.`,
      status === 'rejected' ? 'warning' : 'success'
    )
    await client.query('COMMIT')
    res.json(upd.rows[0])
  } catch {
    await client.query('ROLLBACK')
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
})

router.patch('/requests/:id/cancel', protect, authorize('student'), async (req, res) => {
  const id = parseId(req.params.id)
  if (!isPositiveInt(id)) return res.status(400).json({ message: 'Invalid request id' })
  try {
    const cur = await pool.query('SELECT * FROM student_service_requests WHERE id = $1', [id])
    if (!cur.rows.length) return res.status(404).json({ message: 'Request not found' })
    if (cur.rows[0].student_id !== req.user.id) return res.status(403).json({ message: 'Access denied' })
    if (cur.rows[0].status !== 'pending') return res.status(409).json({ message: 'Only pending requests can be cancelled' })
    const upd = await pool.query(
      `UPDATE student_service_requests SET status = 'cancelled', updated_at = NOW() WHERE id = $1 RETURNING *`,
      [id]
    )
    res.json(upd.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.get('/requests/:id/attachments/:attId/download', protect, authorize('student', ...REVIEW_ROLES), async (req, res) => {
  const id = parseId(req.params.id)
  const attId = parseId(req.params.attId)
  if (!isPositiveInt(id) || !isPositiveInt(attId)) return res.status(400).json({ message: 'Invalid id' })
  try {
    const q = await pool.query(
      `SELECT a.*, r.student_id, r.department_id
       FROM service_request_attachments a
       JOIN student_service_requests r ON r.id = a.request_id
       WHERE a.id = $1 AND a.request_id = $2`,
      [attId, id]
    )
    if (!q.rows.length) return res.status(404).json({ message: 'Attachment not found' })
    const att = q.rows[0]
    if (req.user.role === 'student' && att.student_id !== req.user.id) return res.status(403).json({ message: 'Access denied' })
    if (req.user.role === 'hod') {
      const deptId = await getHodDeptId(req.user.id)
      if (!deptId || att.department_id !== deptId) return res.status(403).json({ message: 'Access denied' })
    }
    res.setHeader('Content-Type', att.mime_type)
    res.setHeader('Content-Disposition', buildContentDisposition(att.file_name))
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.send(att.file_data)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// ============================================================================
// 4. LIBRARY
// ============================================================================
router.get('/library', protect, async (req, res) => {
  try {
    const params = []
    const conds = []
    if (req.query.search && String(req.query.search).trim()) {
      params.push(`%${String(req.query.search).trim()}%`)
      conds.push(`(title ILIKE $${params.length} OR author ILIKE $${params.length} OR isbn ILIKE $${params.length})`)
    }
    if (req.query.category && String(req.query.category).trim()) {
      params.push(String(req.query.category).trim())
      conds.push(`category = $${params.length}`)
    }
    const whereSql = conds.length ? `WHERE ${conds.join(' AND ')}` : ''
    const r = await pool.query(`SELECT * FROM library_books ${whereSql} ORDER BY title ASC`, params)
    res.json(r.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.post('/library', protect, authorize(...LIBRARY_MANAGERS), async (req, res) => {
  const { title, author, isbn, category, total_copies, available_copies } = req.body || {}
  if (!title || !author) return res.status(400).json({ message: 'Title and author required' })
  try {
    const tc = Math.max(0, parseInt(total_copies, 10) || 1)
    const ac = Math.min(tc, Math.max(0, parseInt(available_copies ?? tc, 10) || 0))
    const r = await pool.query(
      `INSERT INTO library_books (title, author, isbn, category, total_copies, available_copies)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [String(title).trim(), String(author).trim(), isbn ? String(isbn).trim() : null, category || 'General', tc, ac]
    )
    res.status(201).json(r.rows[0])
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'ISBN already exists' })
    res.status(500).json({ message: 'Server error' })
  }
})

router.delete('/library/:id', protect, authorize(...LIBRARY_MANAGERS), async (req, res) => {
  const id = parseId(req.params.id)
  if (!isPositiveInt(id)) return res.status(400).json({ message: 'Invalid book id' })
  try {
    await pool.query('DELETE FROM library_books WHERE id = $1', [id])
    res.json({ message: 'Book deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// ============================================================================
// 5. EVENTS & CLUBS
// ============================================================================
router.get('/events', protect, async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT e.*,
              (SELECT COUNT(*)::int FROM event_registrations er WHERE er.event_id = e.id AND er.status = 'registered') AS registered_count,
              EXISTS(SELECT 1 FROM event_registrations er WHERE er.event_id = e.id AND er.student_id = $1 AND er.status = 'registered') AS is_registered
       FROM campus_events e
       WHERE e.is_active = true
       ORDER BY e.event_date ASC`,
      [req.user.id]
    )
    res.json(r.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.post('/events', protect, authorize(...EVENT_MANAGERS), async (req, res) => {
  const { title, description, event_date, venue, max_participants } = req.body || {}
  if (!title || !event_date) return res.status(400).json({ message: 'Title and event_date required' })
  try {
    const r = await pool.query(
      `INSERT INTO campus_events (title, description, event_date, venue, max_participants, created_by)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [String(title).trim(), description || null, event_date, venue || null, max_participants ? parseInt(max_participants, 10) : null, req.user.id]
    )
    res.status(201).json(r.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.post('/events/:id/register', protect, authorize('student'), async (req, res) => {
  const id = parseId(req.params.id)
  if (!isPositiveInt(id)) return res.status(400).json({ message: 'Invalid event id' })
  try {
    await pool.query(
      `INSERT INTO event_registrations (event_id, student_id, status)
       VALUES ($1,$2,'registered')
       ON CONFLICT (event_id, student_id) DO UPDATE SET status = 'registered'`,
      [id, req.user.id]
    )
    res.status(201).json({ message: 'Registered' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.delete('/events/:id/register', protect, authorize('student'), async (req, res) => {
  const id = parseId(req.params.id)
  if (!isPositiveInt(id)) return res.status(400).json({ message: 'Invalid event id' })
  try {
    await pool.query(
      `UPDATE event_registrations SET status = 'cancelled' WHERE event_id = $1 AND student_id = $2`,
      [id, req.user.id]
    )
    res.json({ message: 'Registration cancelled' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.get('/clubs', protect, async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT c.*,
              (SELECT cm.status FROM club_memberships cm WHERE cm.club_id = c.id AND cm.student_id = $1 LIMIT 1) AS membership_status
       FROM student_clubs c
       WHERE c.is_active = true
       ORDER BY c.name ASC`,
      [req.user.id]
    )
    res.json(r.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.post('/clubs', protect, authorize(...ADMIN_ROLES), async (req, res) => {
  const { name, description, category } = req.body || {}
  if (!name) return res.status(400).json({ message: 'Club name required' })
  try {
    const r = await pool.query(
      `INSERT INTO student_clubs (name, description, category) VALUES ($1,$2,$3) RETURNING *`,
      [String(name).trim(), description || null, category || 'Technical']
    )
    res.status(201).json(r.rows[0])
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'Club already exists' })
    res.status(500).json({ message: 'Server error' })
  }
})

router.post('/clubs/:id/join', protect, authorize('student'), async (req, res) => {
  const id = parseId(req.params.id)
  if (!isPositiveInt(id)) return res.status(400).json({ message: 'Invalid club id' })
  try {
    await pool.query(
      `INSERT INTO club_memberships (club_id, student_id, status)
       VALUES ($1,$2,'pending')
       ON CONFLICT (club_id, student_id) DO NOTHING`,
      [id, req.user.id]
    )
    res.status(201).json({ message: 'Membership requested' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// ============================================================================
// 6. PLACEMENTS
// ============================================================================
router.get('/placements', protect, async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT d.*,
              (SELECT pa.status FROM placement_applications pa WHERE pa.drive_id = d.id AND pa.student_id = $1 LIMIT 1) AS application_status
       FROM placement_drives d
       WHERE d.is_active = true
       ORDER BY d.deadline ASC`,
      [req.user.id]
    )
    res.json(r.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.post('/placements', protect, authorize(...ADMIN_ROLES), async (req, res) => {
  const { company_name, role_title, package_lpa, eligibility, deadline, description } = req.body || {}
  if (!company_name || !role_title || !deadline) return res.status(400).json({ message: 'Company, role, and deadline required' })
  try {
    const r = await pool.query(
      `INSERT INTO placement_drives (company_name, role_title, package_lpa, eligibility, deadline, description, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [String(company_name).trim(), String(role_title).trim(), package_lpa || null, eligibility || null, deadline, description || null, req.user.id]
    )
    res.status(201).json(r.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.post('/placements/:id/apply', protect, authorize('student'), async (req, res) => {
  const id = parseId(req.params.id)
  if (!isPositiveInt(id)) return res.status(400).json({ message: 'Invalid drive id' })
  try {
    const drv = await pool.query('SELECT deadline FROM placement_drives WHERE id = $1 AND is_active = true', [id])
    if (!drv.rows.length) return res.status(404).json({ message: 'Drive not found' })
    if (new Date(drv.rows[0].deadline) < new Date()) return res.status(409).json({ message: 'Application deadline passed' })
    await pool.query(
      `INSERT INTO placement_applications (drive_id, student_id, status)
       VALUES ($1,$2,'applied')
       ON CONFLICT (drive_id, student_id) DO NOTHING`,
      [id, req.user.id]
    )
    res.status(201).json({ message: 'Applied' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// ============================================================================
// 7. LOST & FOUND
// ============================================================================
router.get('/lost-found', protect, async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT l.*, u.name AS reporter_name
       FROM lost_found_items l
       JOIN users u ON u.id = l.reporter_id
       ORDER BY l.created_at DESC`
    )
    res.json(r.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.post('/lost-found', protect, authorize('student', ...EVENT_MANAGERS), async (req, res) => {
  const { item_type, title, description, category, location, incident_date, contact_info } = req.body || {}
  if (!['lost', 'found'].includes(item_type) || !title || !description || !incident_date) {
    return res.status(400).json({ message: 'Valid item_type, title, description, and incident_date required' })
  }
  try {
    const r = await pool.query(
      `INSERT INTO lost_found_items (reporter_id, item_type, title, description, category, location, incident_date, contact_info)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [req.user.id, item_type, String(title).trim(), String(description).trim(), category || 'Other', location || null, incident_date, contact_info || null]
    )
    res.status(201).json(r.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.patch('/lost-found/:id/claim', protect, authorize('student', ...EVENT_MANAGERS), async (req, res) => {
  const id = parseId(req.params.id)
  if (!isPositiveInt(id)) return res.status(400).json({ message: 'Invalid item id' })
  try {
    const cur = await pool.query('SELECT * FROM lost_found_items WHERE id = $1', [id])
    if (!cur.rows.length) return res.status(404).json({ message: 'Item not found' })
    if (cur.rows[0].status !== 'open') return res.status(409).json({ message: 'Item is not open for claim' })
    const upd = await pool.query(
      `UPDATE lost_found_items SET status = 'claimed', claimed_by = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [req.user.id, id]
    )
    res.json(upd.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.patch('/lost-found/:id/close', protect, authorize(...REVIEW_ROLES), async (req, res) => {
  const id = parseId(req.params.id)
  if (!isPositiveInt(id)) return res.status(400).json({ message: 'Invalid item id' })
  try {
    const upd = await pool.query(
      `UPDATE lost_found_items SET status = 'closed', reviewed_by = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [req.user.id, id]
    )
    if (!upd.rows.length) return res.status(404).json({ message: 'Item not found' })
    res.json(upd.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
