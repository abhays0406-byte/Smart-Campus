const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')
const { authorize } = require('../middleware/auth.middleware')

// Only staff-side roles may create notifications.
// Students and parents are recipients, never senders.
// Roles verified server-side from the JWT payload (req.user.role).
const NOTIFICATION_SENDERS = ['super_admin', 'college_admin', 'director', 'dean', 'hod', 'teacher', 'staff']

// Mirrors the notifications.type CHECK constraint.
const VALID_TYPES = ['info', 'warning', 'success', 'error']

// Strict positive-integer id check (rejects '12a', '-3', '1e2', floats).
const isPositiveInt = v => Number.isInteger(v) && v > 0

// GET notifications for the authenticated user only.
// user_id always comes from the JWT — query params cannot widen scope.
router.get('/', protect, async (req, res) => {
  try {
    const params = [req.user.id]
    const conds = ['user_id = $1']

    if (req.query.is_read === 'true' || req.query.is_read === 'false') {
      params.push(req.query.is_read === 'true')
      conds.push(`is_read = $${params.length}`)
    }
    if (req.query.type && VALID_TYPES.includes(req.query.type)) {
      params.push(req.query.type)
      conds.push(`type = $${params.length}`)
    }

    const whereSql = conds.join(' AND ')

    if (req.query.page !== undefined) {
      const page = Math.max(1, parseInt(req.query.page, 10) || 1)
      const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10))
      const offset = (page - 1) * limit
      const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM notifications WHERE ${whereSql}`, params)
      const total = countRes.rows[0].total
      const result = await pool.query(
        `SELECT id, user_id, title, message, type, is_read, created_at
         FROM notifications
         WHERE ${whereSql}
         ORDER BY created_at DESC, id DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      )
      return res.json({
        notifications: result.rows,
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      })
    }

    const result = await pool.query(`
      SELECT id, user_id, title, message, type, is_read, created_at
      FROM notifications
      WHERE ${whereSql}
      ORDER BY created_at DESC LIMIT 20
    `, params)
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// POST create notification — staff-only authorization + full input validation.
router.post('/', protect, authorize(...NOTIFICATION_SENDERS), async (req, res) => {
  const { user_id, title, message, type } = req.body || {}

  // Recipient: required, strict positive integer, must exist as a user.
  const recipientId = typeof user_id === 'number' ? user_id : /^\d+$/.test(String(user_id)) ? parseInt(user_id, 10) : NaN
  if (!isPositiveInt(recipientId))
    return res.status(400).json({ message: 'A valid recipient user_id is required' })

  // Title: required, non-empty after trim, respects varchar(200).
  const t = typeof title === 'string' ? title.trim() : ''
  if (!t)
    return res.status(400).json({ message: 'Title is required' })
  if (t.length > 200)
    return res.status(400).json({ message: 'Title must be 200 characters or fewer' })

  // Message: required, non-empty after trim, app-level cap on TEXT column.
  const m = typeof message === 'string' ? message.trim() : ''
  if (!m)
    return res.status(400).json({ message: 'Message is required' })
  if (m.length > 1000)
    return res.status(400).json({ message: 'Message must be 1000 characters or fewer' })

  // Type: optional, defaults to 'info'; must match the allowed set exactly.
  const ty = type === undefined || type === null || type === '' ? 'info' : type
  if (!VALID_TYPES.includes(ty))
    return res.status(400).json({ message: `Type must be one of: ${VALID_TYPES.join(', ')}` })

  try {
    const exists = await pool.query('SELECT id FROM users WHERE id = $1', [recipientId])
    if (!exists.rows.length)
      return res.status(400).json({ message: 'Recipient user does not exist' })

    const result = await pool.query(
      'INSERT INTO notifications (user_id, title, message, type) VALUES ($1,$2,$3,$4) RETURNING id, user_id, title, message, type, is_read, created_at',
      [recipientId, t, m, ty]
    )
    res.status(201).json(result.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// PATCH mark one notification as read — own records only, with clear outcomes.
router.patch('/:id/read', protect, async (req, res) => {
  const id = /^\d+$/.test(String(req.params.id)) ? parseInt(req.params.id, 10) : NaN
  if (!isPositiveInt(id))
    return res.status(400).json({ message: 'Invalid notification id' })

  try {
    const result = await pool.query(
      'UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, req.user.id]
    )
    if (!result.rows.length) {
      const exists = await pool.query('SELECT id, user_id FROM notifications WHERE id = $1', [id])
      if (!exists.rows.length)
        return res.status(404).json({ message: 'Notification not found' })
      return res.status(403).json({ message: 'You cannot modify this notification' })
    }
    res.json({ message: 'Marked as read' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// PATCH mark all own notifications as read — scoped to the JWT user.
router.patch('/read-all', protect, async (req, res) => {
  try {
    await pool.query('UPDATE notifications SET is_read = true WHERE user_id = $1', [req.user.id])
    res.json({ message: 'All marked as read' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
