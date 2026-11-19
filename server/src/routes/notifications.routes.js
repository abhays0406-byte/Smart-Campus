const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')

// GET notifications for current user
router.get('/', protect, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT * FROM notifications
      WHERE user_id = $1
      ORDER BY created_at DESC LIMIT 20
    `, [req.user.id])
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// POST create notification
router.post('/', protect, async (req, res) => {
  const { user_id, title, message, type } = req.body
  try {
    const result = await pool.query(
      'INSERT INTO notifications (user_id, title, message, type) VALUES ($1,$2,$3,$4) RETURNING *',
      [user_id, title, message, type || 'info']
    )
    res.status(201).json(result.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// PATCH mark as read
router.patch('/:id/read', protect, async (req, res) => {
  try {
    await pool.query('UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id])
    res.json({ message: 'Marked as read' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// PATCH mark all as read
router.patch('/read-all', protect, async (req, res) => {
  try {
    await pool.query('UPDATE notifications SET is_read = true WHERE user_id = $1', [req.user.id])
    res.json({ message: 'All marked as read' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
