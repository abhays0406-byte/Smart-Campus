require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// DB connection
require('./config/db');

// Routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', require('./routes/users.routes'));
app.use('/api/students', require('./routes/students.routes'));
app.use('/api/teachers', require('./routes/teachers.routes'));
app.use('/api/attendance', require('./routes/attendance.routes'));
app.use('/api/fees', require('./routes/fees.routes'));
app.use('/api/stats', require('./routes/stats.routes'));
app.use('/api/exams', require('./routes/exams.routes'));
app.use('/api/timetable', require('./routes/timetable.routes'));
app.use('/api/notices', require('./routes/notices.routes'));
app.use('/api/courses', require('./routes/courses.routes'));
app.use('/api/portal', require('./routes/portal.routes'));
app.use('/api/notifications', require('./routes/notifications.routes'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'SMART CAMPUS API is running' });
});

module.exports = app;
