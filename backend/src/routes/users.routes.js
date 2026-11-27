const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const bcrypt = require('bcryptjs')
const protect = require('../middleware/auth.middleware')

// GET all users
router.get('/', protect, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, email, role, is_active, created_at FROM users ORDER BY created_at DESC'
    )
    res.json(result.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// POST create user
router.post('/', protect, async (req, res) => {
  const { name, email, password, role } = req.body
  if (!name || !email || !password || !role)
    return res.status(400).json({ message: 'All fields required' })
  try {
    const hash = await bcrypt.hash(password, 10)
    const result = await pool.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, is_active, created_at',
      [name, email, hash, role]
    )
    res.status(201).json(result.rows[0])
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ message: 'Email already exists' })
    res.status(500).json({ message: 'Server error' })
  }
})

// PATCH update profile
router.patch('/profile', protect, async (req, res) => {
  const { name } = req.body
  try {
    await pool.query('UPDATE users SET name = $1 WHERE id = $2', [name, req.user.id])
    res.json({ message: 'Profile updated' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// PATCH change password
router.patch('/password', protect, async (req, res) => {
  const { current, new_password } = req.body
  try {
    const result = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id])
    const isMatch = await bcrypt.compare(current, result.rows[0].password_hash)
    if (!isMatch) return res.status(400).json({ message: 'Current password is incorrect' })
    const hash = await bcrypt.hash(new_password, 10)
    await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.user.id])
    res.json({ message: 'Password changed' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// PATCH toggle active
router.patch('/:id/toggle', protect, async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE users SET is_active = NOT is_active WHERE id = $1 RETURNING id, is_active',
      [req.params.id]
    )
    res.json(result.rows[0])
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// DELETE user
router.delete('/:id', protect, async (req, res) => {
  try {
    await pool.query('DELETE FROM users WHERE id = $1', [req.params.id])
    res.json({ message: 'User deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
