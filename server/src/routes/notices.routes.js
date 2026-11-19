const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')

router.get('/', protect, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT n.*, u.name as created_by_name, d.code as dept_code
      FROM notices n
      JOIN users u ON u.id = n.created_by
      LEFT JOIN departments d ON d.id = n.department_id
      WHERE n.is_active = true
      ORDER BY n.created_at DESC
    `)
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.post('/', protect, async (req, res) => {
  const { title, content, target_role, department_id } = req.body
  if (!title || !content) return res.status(400).json({ message: 'Title and content required' })
  try {
    const result = await pool.query(
      'INSERT INTO notices (title, content, target_role, department_id, created_by) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [title, content, target_role || 'all', department_id || null, req.user.id]
    )
    res.status(201).json(result.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.delete('/:id', protect, async (req, res) => {
  try {
    await pool.query('UPDATE notices SET is_active = false WHERE id = $1', [req.params.id])
    res.json({ message: 'Deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
