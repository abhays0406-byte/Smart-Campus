const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );
};

const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password)
    return res.status(400).json({ message: 'Email and password required' });

  try {
    // email field mein phone number ya employee ID bhi ho sakta hai
    // parent ka email = phone@parent.local, teacher login = employee_id
    let loginInput = email.trim()
    let normalizedInput = loginInput

    // Agar @ nahi hai toh check karo - phone (parent) ya employee ID (teacher)
    if (!loginInput.includes('@')) {
      // Pehle employee ID se teacher dhundho
      const teacherRes = await pool.query(
        `SELECT u.* FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = $1`,
        [loginInput]
      )
      if (teacherRes.rows.length > 0) {
        const user = teacherRes.rows[0]
        const isMatch = await bcrypt.compare(password, user.password_hash)
        if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' })
        return res.json({
          token: generateToken(user),
          user: { id: user.id, name: user.name, email: user.email, role: user.role },
        })
      }
      // Warna parent phone format
      normalizedInput = `${loginInput}@parent.local`
    }

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [normalizedInput])
    const user = result.rows[0]

    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

    res.json({
      token: generateToken(user),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

const getMe = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, email, role FROM users WHERE id = $1',
      [req.user.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { login, getMe };
