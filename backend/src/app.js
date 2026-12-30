require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  process.env.CLIENT_URL,
  'https://smart-campus-bay-ten.vercel.app'
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, Postman)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));
app.use(express.json());

// DB connection
require('./config/db')

// Init new tables
require('./initTables')();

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
app.use('/api/academics', require('./routes/academics.routes'))
app.use('/api/services', require('./routes/services.routes'))
app.use('/api/parent', require('./routes/parent.routes'));
app.use('/api/teacher', require('./routes/teacher.routes'));
app.use('/api/hod', require('./routes/hod.routes'));
app.use('/api/dean', require('./routes/dean.routes'));
app.use('/api/director', require('./routes/director.routes'));
app.use('/api/super-admin', require('./routes/superadmin.routes'));
app.use('/api/portal', require('./routes/portal.routes'));
app.use('/api/notifications', require('./routes/notifications.routes'));
app.use('/api/assignments', require('./routes/assignments.routes'));
app.use('/api/ai', require('./routes/ai.routes'));
app.use('/api/campus', require('./routes/campus.routes'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'SMART CAMPUS API is running' });
});

module.exports = app;
