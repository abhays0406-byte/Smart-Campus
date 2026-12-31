const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const router = express.Router();
const pool = require('../config/db');
const { protect, authorize } = require('../middleware/auth.middleware');

const ALL_ROLES = ['super_admin', 'director', 'dean', 'hod', 'teacher', 'student', 'parent', 'college_admin'];

async function resolveAuthorizedDeptIds(user, db = pool) {
  if (user.role === 'hod') {
    const r = await db.query(`SELECT department_id FROM teacher_profiles WHERE user_id = $1 LIMIT 1`, [user.id]);
    return r.rows[0]?.department_id ? [r.rows[0].department_id] : [];
  }
  if (user.role === 'dean') {
    const r = await db.query(`SELECT department_id FROM dean_departments WHERE dean_id = $1`, [user.id]);
    return r.rows.map((x) => x.department_id);
  }
  return null; // institution-wide for super_admin, director, college_admin
}

async function isTeacherAssignedToExam(teacherId, exam, db = pool) {
  const r = await db.query(
    `SELECT 1 FROM timetable
     WHERE teacher_id = $1 AND department_id = $2 AND semester = $3 AND subject = $4
     LIMIT 1`,
    [teacherId, exam.department_id, exam.semester, exam.subject]
  );
  return r.rows.length > 0;
}

async function logWorkflowAudit(user, action, targetType, targetId, details, db = pool) {
  const payload = details ? JSON.stringify(details) : null;
  try {
    if (user.role === 'super_admin') {
      await db.query(
        `INSERT INTO super_admin_audit_logs (admin_id, action, target_type, target_id, details) VALUES ($1, $2, $3, $4, $5)`,
        [user.id, action, targetType, targetId || null, payload]
      );
    } else if (user.role === 'director') {
      await db.query(
        `INSERT INTO director_audit_logs (director_id, action, target_type, target_id, details) VALUES ($1, $2, $3, $4, $5)`,
        [user.id, action, targetType, targetId || null, payload]
      );
    } else if (user.role === 'dean') {
      await db.query(
        `INSERT INTO dean_audit_logs (dean_id, action, target_type, target_id, details) VALUES ($1, $2, $3, $4, $5)`,
        [user.id, action, targetType, targetId || null, payload]
      );
    } else if (user.role === 'hod') {
      const depts = await resolveAuthorizedDeptIds(user, db);
      await db.query(
        `INSERT INTO hod_audit_logs (hod_id, department_id, action, target_type, target_id, details) VALUES ($1, $2, $3, $4, $5, $6)`,
        [user.id, depts[0] || null, action, targetType, targetId || null, payload]
      );
    }
  } catch (err) {
    console.error('Audit log insert warning:', err.message);
  }
}

router.use(protect, authorize(...ALL_ROLES));

// P2: QR-based Attendance Sessions (HOD department-scoped)
router.post('/qr-attendance/sessions', authorize('teacher', 'hod'), async (req, res) => {
  const { department_id, semester, section, subject, class_type = 'theory', duration_minutes = 15 } = req.body || {};
  if (!department_id || !semester || !section || !subject) {
    return res.status(400).json({ message: 'department_id, semester, section, and subject are required' });
  }
  try {
    const reqDeptId = Number(department_id);
    if (req.user.role === 'hod') {
      const allowedDepts = await resolveAuthorizedDeptIds(req.user);
      if (!allowedDepts.includes(reqDeptId)) {
        return res.status(403).json({ message: 'HOD cannot create QR session for another department' });
      }
    }
    const token = crypto.randomBytes(18).toString('hex');
    const mins = Math.min(60, Math.max(1, Number(duration_minutes) || 15));
    const ins = await pool.query(
      `INSERT INTO qr_attendance_sessions (teacher_id, department_id, semester, section, subject, class_type, token, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW() + ($8 || ' minutes')::interval) RETURNING *`,
      [req.user.id, reqDeptId, Number(semester), String(section).trim(), String(subject).trim(), class_type, token, mins]
    );
    res.status(201).json({ session: ins.rows[0] });
  } catch (err) {
    console.error('POST /api/campus/qr-attendance/sessions error:', err);
    res.status(500).json({ message: 'Failed to create QR attendance session' });
  }
});

router.get('/qr-attendance/sessions', authorize('teacher', 'hod'), async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT q.*, d.code AS dept_code FROM qr_attendance_sessions q
       JOIN departments d ON d.id = q.department_id
       WHERE q.teacher_id = $1 ORDER BY q.created_at DESC LIMIT 20`,
      [req.user.id]
    );
    res.json({ sessions: r.rows });
  } catch (err) {
    console.error('GET /api/campus/qr-attendance/sessions error:', err);
    res.status(500).json({ message: 'Failed to load QR sessions' });
  }
});

router.post('/qr-attendance/check-in', authorize('student'), async (req, res) => {
  const { token } = req.body || {};
  if (!token) return res.status(400).json({ message: 'QR session token is required' });
  try {
    const sRes = await pool.query(
      `SELECT * FROM qr_attendance_sessions WHERE token = $1 AND is_active = true AND expires_at > NOW()`,
      [String(token).trim()]
    );
    if (sRes.rows.length === 0) return res.status(400).json({ message: 'Invalid or expired QR attendance session' });
    const sess = sRes.rows[0];
    const stuRes = await pool.query(`SELECT department_id, semester FROM student_profiles WHERE user_id = $1`, [req.user.id]);
    const stu = stuRes.rows[0];
    if (!stu || stu.department_id !== sess.department_id || stu.semester !== sess.semester) {
      return res.status(403).json({ message: 'Student does not belong to this session department/semester' });
    }
    const ins = await pool.query(
      `INSERT INTO attendance (student_id, department_id, semester, section, subject, date, class_type, status, marked_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'present', $8)
       ON CONFLICT (student_id, subject, class_type, date) DO NOTHING RETURNING id`,
      [req.user.id, sess.department_id, sess.semester, sess.section, sess.subject, sess.session_date, sess.class_type, sess.teacher_id]
    );
    if (ins.rows.length === 0) return res.status(409).json({ message: 'Attendance already marked for this session' });
    res.status(201).json({ message: 'QR attendance marked successfully', attendance_id: ins.rows[0].id });
  } catch (err) {
    console.error('POST /api/campus/qr-attendance/check-in error:', err);
    res.status(500).json({ message: 'Failed to mark QR attendance' });
  }
});

// P4: Exam Hall Tickets (HOD/Dean department-scoped) & Marks Corrections
router.get('/hall-tickets', async (req, res) => {
  try {
    if (req.user.role === 'student') {
      const r = await pool.query(
        `SELECT ht.*, e.title AS exam_title, e.subject, e.exam_date, e.start_time, e.end_time
         FROM exam_hall_tickets ht JOIN examinations e ON e.id = ht.exam_id
         WHERE ht.student_id = $1 ORDER BY e.exam_date ASC`,
        [req.user.id]
      );
      return res.json({ hall_tickets: r.rows });
    }
    if (req.user.role === 'parent') {
      const r = await pool.query(
        `SELECT ht.*, e.title AS exam_title, e.subject, e.exam_date, u.name AS student_name
         FROM exam_hall_tickets ht
         JOIN examinations e ON e.id = ht.exam_id
         JOIN guardian_student gs ON gs.student_id = ht.student_id AND gs.guardian_id = $1
         JOIN users u ON u.id = ht.student_id ORDER BY e.exam_date ASC`,
        [req.user.id]
      );
      return res.json({ hall_tickets: r.rows });
    }
    const allowedDepts = await resolveAuthorizedDeptIds(req.user);
    if (allowedDepts !== null && allowedDepts.length === 0) return res.json({ hall_tickets: [] });
    const params = [];
    const whereClause = allowedDepts !== null ? (params.push(allowedDepts), 'WHERE e.department_id = ANY($1)') : '';
    const r = await pool.query(
      `SELECT ht.*, e.title AS exam_title, e.subject, e.exam_date, e.department_id, u.name AS student_name, sp.roll_number
       FROM exam_hall_tickets ht
       JOIN examinations e ON e.id = ht.exam_id
       JOIN users u ON u.id = ht.student_id
       LEFT JOIN student_profiles sp ON sp.user_id = ht.student_id
       ${whereClause} ORDER BY e.exam_date DESC LIMIT 50`,
      params
    );
    res.json({ hall_tickets: r.rows });
  } catch (err) {
    console.error('GET /api/campus/hall-tickets error:', err);
    res.status(500).json({ message: 'Failed to load hall tickets' });
  }
});

router.post('/hall-tickets/issue', authorize('hod', 'dean', 'super_admin'), async (req, res) => {
  const { exam_id, student_id, room_number, seat_number } = req.body || {};
  if (!exam_id || !student_id || !room_number || !seat_number) {
    return res.status(400).json({ message: 'exam_id, student_id, room_number, and seat_number are required' });
  }
  try {
    const exRes = await pool.query(`SELECT id, department_id FROM examinations WHERE id = $1`, [Number(exam_id)]);
    if (exRes.rows.length === 0) return res.status(404).json({ message: 'Examination not found' });
    const allowedDepts = await resolveAuthorizedDeptIds(req.user);
    if (allowedDepts !== null && !allowedDepts.includes(exRes.rows[0].department_id)) {
      return res.status(403).json({ message: 'Cannot issue hall ticket outside authorized department(s)' });
    }
    const ticketNo = `HT-${exam_id}-${student_id}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const ins = await pool.query(
      `INSERT INTO exam_hall_tickets (exam_id, student_id, hall_ticket_no, room_number, seat_number)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (exam_id, student_id) DO UPDATE SET room_number = EXCLUDED.room_number, seat_number = EXCLUDED.seat_number
       RETURNING *`,
      [Number(exam_id), Number(student_id), ticketNo, String(room_number).trim(), String(seat_number).trim()]
    );
    await logWorkflowAudit(req.user, 'hall_ticket_issued', 'exam_hall_tickets', ins.rows[0].id, { exam_id, student_id });
    res.status(201).json({ hall_ticket: ins.rows[0] });
  } catch (err) {
    console.error('POST /api/campus/hall-tickets/issue error:', err);
    res.status(500).json({ message: 'Failed to issue hall ticket' });
  }
});

router.patch('/hall-tickets/:id/attendance', authorize('teacher', 'hod', 'dean', 'super_admin'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Valid hall ticket ID is required' });
  }
  const { attendance_status } = req.body || {};
  if (!['present', 'absent'].includes(attendance_status)) {
    return res.status(400).json({ message: 'attendance_status must be present or absent' });
  }
  try {
    const htRes = await pool.query(
      `SELECT ht.id, e.department_id, e.semester, e.subject
       FROM exam_hall_tickets ht JOIN examinations e ON e.id = ht.exam_id WHERE ht.id = $1`,
      [id]
    );
    if (htRes.rows.length === 0) return res.status(404).json({ message: 'Hall ticket not found' });
    if (req.user.role === 'teacher') {
      const assigned = await isTeacherAssignedToExam(req.user.id, htRes.rows[0]);
      if (!assigned) {
        return res.status(403).json({ message: 'Cannot update exam attendance for an unassigned examination' });
      }
    } else {
      const allowedDepts = await resolveAuthorizedDeptIds(req.user);
      if (allowedDepts !== null && !allowedDepts.includes(htRes.rows[0].department_id)) {
        return res.status(403).json({ message: 'Cannot update exam attendance outside authorized department(s)' });
      }
    }
    const up = await pool.query(`UPDATE exam_hall_tickets SET attendance_status = $1 WHERE id = $2 RETURNING *`, [attendance_status, id]);
    await logWorkflowAudit(req.user, 'exam_attendance_marked', 'exam_hall_tickets', id, { attendance_status });
    res.json({ hall_ticket: up.rows[0] });
  } catch (err) {
    console.error('PATCH /api/campus/hall-tickets/:id/attendance error:', err);
    res.status(500).json({ message: 'Failed to update exam attendance' });
  }
});

router.get('/marks-corrections', authorize('teacher', 'hod', 'dean', 'director', 'super_admin'), async (req, res) => {
  try {
    const allowedDepts = await resolveAuthorizedDeptIds(req.user);
    if (allowedDepts !== null && allowedDepts.length === 0) return res.json({ requests: [] });
    const params = [];
    const where = req.user.role === 'teacher'
      ? (params.push(req.user.id), 'WHERE mc.requested_by = $1')
      : allowedDepts !== null ? (params.push(allowedDepts), 'WHERE e.department_id = ANY($1)') : '';
    const r = await pool.query(
      `SELECT mc.*, e.title AS exam_title, e.subject, e.department_id, u.name AS student_name, sp.roll_number
       FROM marks_correction_requests mc
       JOIN examinations e ON e.id = mc.exam_id
       JOIN users u ON u.id = mc.student_id
       LEFT JOIN student_profiles sp ON sp.user_id = mc.student_id
       ${where} ORDER BY mc.created_at DESC LIMIT 50`,
      params
    );
    res.json({ requests: r.rows });
  } catch (err) {
    console.error('GET /api/campus/marks-corrections error:', err);
    res.status(500).json({ message: 'Failed to load marks correction requests' });
  }
});

router.post('/marks-corrections', authorize('teacher', 'hod'), async (req, res) => {
  const { exam_id, student_id, requested_marks, reason } = req.body || {};
  const examId = Number(exam_id);
  const studentId = Number(student_id);
  if (!Number.isInteger(examId) || examId <= 0 || !Number.isInteger(studentId) || studentId <= 0 || requested_marks == null || Number(requested_marks) < 0 || !reason) {
    return res.status(400).json({ message: 'Valid exam_id, student_id, non-negative requested_marks, and reason are required' });
  }
  try {
    const exRes = await pool.query(`SELECT id, department_id, semester, subject FROM examinations WHERE id = $1`, [examId]);
    if (exRes.rows.length === 0) return res.status(404).json({ message: 'Examination not found' });
    if (req.user.role === 'teacher') {
      const assigned = await isTeacherAssignedToExam(req.user.id, exRes.rows[0]);
      if (!assigned) {
        return res.status(403).json({ message: 'Cannot submit marks correction for an unassigned examination' });
      }
    } else {
      const allowedDepts = await resolveAuthorizedDeptIds(req.user);
      if (allowedDepts !== null && !allowedDepts.includes(exRes.rows[0].department_id)) {
        return res.status(403).json({ message: 'Cannot submit marks correction outside authorized department(s)' });
      }
    }
    const cur = await pool.query(`SELECT marks_obtained FROM exam_results WHERE exam_id = $1 AND student_id = $2`, [examId, studentId]);
    const ins = await pool.query(
      `INSERT INTO marks_correction_requests (exam_id, student_id, requested_by, current_marks, requested_marks, reason)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [examId, studentId, req.user.id, cur.rows[0]?.marks_obtained ?? null, Number(requested_marks), String(reason).trim()]
    );
    res.status(201).json({ request: ins.rows[0] });
  } catch (err) {
    console.error('POST /api/campus/marks-corrections error:', err);
    res.status(500).json({ message: 'Failed to submit marks correction request' });
  }
});

router.patch('/marks-corrections/:id/review', authorize('hod', 'dean', 'super_admin'), async (req, res) => {
  const id = Number(req.params.id);
  const { status, review_remarks } = req.body || {};
  if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ message: 'status must be approved or rejected' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const mcRes = await client.query(
      `SELECT mc.*, e.department_id FROM marks_correction_requests mc JOIN examinations e ON e.id = mc.exam_id WHERE mc.id = $1 FOR UPDATE`,
      [id]
    );
    if (mcRes.rows.length === 0) { await client.query('ROLLBACK'); return res.status(404).json({ message: 'Request not found' }); }
    const mc = mcRes.rows[0];
    const allowedDepts = await resolveAuthorizedDeptIds(req.user, client);
    if (allowedDepts !== null && !allowedDepts.includes(mc.department_id)) {
      await client.query('ROLLBACK');
      return res.status(403).json({ message: 'Cannot review marks correction outside authorized department(s)' });
    }
    const up = await client.query(
      `UPDATE marks_correction_requests SET status = $1, reviewed_by = $2, review_remarks = $3, updated_at = NOW() WHERE id = $4 RETURNING *`,
      [status, req.user.id, review_remarks || null, id]
    );
    if (status === 'approved') {
      await client.query(
        `INSERT INTO exam_results (exam_id, student_id, marks_obtained, remarks)
         VALUES ($1, $2, $3, 'Updated via approved marks correction')
         ON CONFLICT (exam_id, student_id) DO UPDATE SET marks_obtained = EXCLUDED.marks_obtained`,
        [mc.exam_id, mc.student_id, mc.requested_marks]
      );
    }
    await logWorkflowAudit(req.user, `marks_correction_${status}`, 'marks_correction_requests', id, { exam_id: mc.exam_id, student_id: mc.student_id }, client);
    await client.query('COMMIT');
    res.json({ request: up.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('PATCH /api/campus/marks-corrections/:id/review error:', err);
    res.status(500).json({ message: 'Failed to review marks correction' });
  } finally {
    client.release();
  }
});

// P5: Digital Campus ID & Verification
router.get('/digital-id', async (req, res) => {
  try {
    const uRes = await pool.query(`SELECT id, name, email, role, is_active FROM users WHERE id = $1`, [req.user.id]);
    const user = uRes.rows[0];
    if (!user) return res.status(404).json({ message: 'User not found' });
    let details = {};
    if (user.role === 'student') {
      details = (await pool.query(
        `SELECT sp.roll_number AS id_code, sp.semester, sp.section, sp.admission_year, d.name AS department, d.code AS dept_code
         FROM student_profiles sp LEFT JOIN departments d ON d.id = sp.department_id WHERE sp.user_id = $1`,
        [req.user.id]
      )).rows[0] || {};
    } else {
      details = (await pool.query(
        `SELECT tp.employee_id AS id_code, tp.designation, d.name AS department, d.code AS dept_code
         FROM teacher_profiles tp LEFT JOIN departments d ON d.id = tp.department_id WHERE tp.user_id = $1`,
        [req.user.id]
      )).rows[0] || {};
    }
    const qrToken = jwt.sign({ uid: user.id, role: user.role, typ: 'campus_id' }, process.env.JWT_SECRET, { expiresIn: '24h' });
    res.json({
      digital_id: {
        user_id: user.id, name: user.name, email: user.email, role: user.role,
        validity_status: user.is_active ? 'ACTIVE' : 'INACTIVE', ...details, qr_token: qrToken,
      },
    });
  } catch (err) {
    console.error('GET /api/campus/digital-id error:', err);
    res.status(500).json({ message: 'Failed to load Digital Campus ID' });
  }
});

router.post('/digital-id/verify', authorize('super_admin', 'director', 'dean', 'hod', 'teacher'), async (req, res) => {
  const { qr_token } = req.body || {};
  if (!qr_token) return res.status(400).json({ message: 'qr_token is required' });
  try {
    const decoded = jwt.verify(String(qr_token), process.env.JWT_SECRET);
    if (decoded.typ !== 'campus_id') return res.status(400).json({ message: 'Invalid ID token type' });
    const uRes = await pool.query(`SELECT id, name, role, is_active FROM users WHERE id = $1`, [decoded.uid]);
    if (uRes.rows.length === 0) return res.status(404).json({ message: 'User not found' });
    res.json({ verified: true, user: uRes.rows[0] });
  } catch {
    res.status(400).json({ verified: false, message: 'Invalid or expired Digital ID QR' });
  }
});

// P6: Fee Concessions & Scholarships (HOD/Dean department-scoped + audit logging)
router.get('/concessions', async (req, res) => {
  try {
    if (req.user.role === 'student') {
      const r = await pool.query(`SELECT * FROM fee_concessions WHERE student_id = $1 ORDER BY created_at DESC`, [req.user.id]);
      return res.json({ concessions: r.rows });
    }
    if (req.user.role === 'parent') {
      const r = await pool.query(
        `SELECT fc.*, u.name AS student_name FROM fee_concessions fc
         JOIN guardian_student gs ON gs.student_id = fc.student_id AND gs.guardian_id = $1
         JOIN users u ON u.id = fc.student_id ORDER BY fc.created_at DESC`,
        [req.user.id]
      );
      return res.json({ concessions: r.rows });
    }
    const allowedDepts = await resolveAuthorizedDeptIds(req.user);
    if (allowedDepts !== null && allowedDepts.length === 0) return res.json({ concessions: [] });
    const params = [];
    const where = allowedDepts !== null ? (params.push(allowedDepts), 'WHERE sp.department_id = ANY($1)') : '';
    const r = await pool.query(
      `SELECT fc.*, u.name AS student_name, sp.roll_number, sp.department_id FROM fee_concessions fc
       JOIN users u ON u.id = fc.student_id LEFT JOIN student_profiles sp ON sp.user_id = fc.student_id
       ${where} ORDER BY fc.created_at DESC`,
      params
    );
    res.json({ concessions: r.rows });
  } catch (err) {
    console.error('GET /api/campus/concessions error:', err);
    res.status(500).json({ message: 'Failed to load fee concessions' });
  }
});

router.post('/concessions', authorize('student'), async (req, res) => {
  const { concession_type, amount, reason } = req.body || {};
  if (!concession_type || !amount || Number(amount) <= 0 || !reason) {
    return res.status(400).json({ message: 'concession_type, positive amount, and reason are required' });
  }
  try {
    const ins = await pool.query(
      `INSERT INTO fee_concessions (student_id, concession_type, amount, reason) VALUES ($1, $2, $3, $4) RETURNING *`,
      [req.user.id, concession_type, Number(amount), String(reason).trim()]
    );
    res.status(201).json({ concession: ins.rows[0] });
  } catch (err) {
    console.error('POST /api/campus/concessions error:', err);
    res.status(500).json({ message: 'Failed to submit concession request' });
  }
});

router.patch('/concessions/:id/review', authorize('super_admin', 'director'), async (req, res) => {
  const id = Number(req.params.id);
  const { status, review_remarks } = req.body || {};
  if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ message: 'status must be approved or rejected' });
  try {
    const up = await pool.query(
      `UPDATE fee_concessions SET status = $1, reviewed_by = $2, review_remarks = $3, updated_at = NOW() WHERE id = $4 RETURNING *`,
      [status, req.user.id, review_remarks ? String(review_remarks).trim() : null, id]
    );
    if (up.rows.length === 0) return res.status(404).json({ message: 'Concession request not found' });
    await logWorkflowAudit(req.user, `fee_concession_${status}`, 'fee_concessions', id, { amount: up.rows[0].amount });
    res.json({ concession: up.rows[0] });
  } catch (err) {
    console.error('PATCH /api/campus/concessions/:id/review error:', err);
    res.status(500).json({ message: 'Failed to review concession' });
  }
});

// P8: Smart Library Issue, Return (with configurable fine policy), and Reservations
router.get('/library/transactions', async (req, res) => {
  try {
    const isAdmin = ['super_admin', 'college_admin', 'hod', 'teacher'].includes(req.user.role);
    const r = await pool.query(
      `SELECT lt.*, lb.title AS book_title, lb.author, u.name AS borrower_name
       FROM library_transactions lt JOIN library_books lb ON lb.id = lt.book_id JOIN users u ON u.id = lt.user_id
       ${isAdmin ? '' : 'WHERE lt.user_id = $1'} ORDER BY lt.created_at DESC LIMIT 50`,
      isAdmin ? [] : [req.user.id]
    );
    res.json({ transactions: r.rows });
  } catch (err) {
    console.error('GET /api/campus/library/transactions error:', err);
    res.status(500).json({ message: 'Failed to load library transactions' });
  }
});

router.post('/library/issue', authorize('super_admin', 'college_admin', 'hod', 'teacher'), async (req, res) => {
  const { book_id, user_id, loan_days } = req.body || {};
  if (!book_id || !user_id) return res.status(400).json({ message: 'book_id and user_id are required' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const bRes = await client.query(`SELECT id, available_copies FROM library_books WHERE id = $1 FOR UPDATE`, [Number(book_id)]);
    if (bRes.rows.length === 0) { await client.query('ROLLBACK'); return res.status(404).json({ message: 'Book not found' }); }
    if (bRes.rows[0].available_copies <= 0) { await client.query('ROLLBACK'); return res.status(400).json({ message: 'No available copies of this book' }); }

    const dup = await client.query(`SELECT id FROM library_transactions WHERE book_id = $1 AND user_id = $2 AND status = 'issued'`, [Number(book_id), Number(user_id)]);
    if (dup.rows.length > 0) { await client.query('ROLLBACK'); return res.status(409).json({ message: 'User already has an active issue for this book' }); }

    const polRes = await client.query(`SELECT setting_value FROM system_settings WHERE setting_key = 'library_policy'`);
    const days = Number(loan_days) || Number(polRes.rows[0]?.setting_value?.default_loan_days) || 14;
    await client.query(`UPDATE library_books SET available_copies = available_copies - 1, updated_at = NOW() WHERE id = $1`, [Number(book_id)]);
    const ins = await client.query(
      `INSERT INTO library_transactions (book_id, user_id, due_date, status, issued_by)
       VALUES ($1, $2, CURRENT_DATE + ($3 || ' days')::interval, 'issued', $4) RETURNING *`,
      [Number(book_id), Number(user_id), days, req.user.id]
    );
    await client.query('COMMIT');
    res.status(201).json({ transaction: ins.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('POST /api/campus/library/issue error:', err);
    res.status(500).json({ message: 'Failed to issue book' });
  } finally {
    client.release();
  }
});

router.patch('/library/transactions/:id/return', authorize('super_admin', 'college_admin', 'hod', 'teacher'), async (req, res) => {
  const id = Number(req.params.id);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const tRes = await client.query(`SELECT * FROM library_transactions WHERE id = $1 FOR UPDATE`, [id]);
    if (tRes.rows.length === 0) { await client.query('ROLLBACK'); return res.status(404).json({ message: 'Transaction not found' }); }
    const tx = tRes.rows[0];
    if (tx.status === 'returned') { await client.query('ROLLBACK'); return res.status(400).json({ message: 'Book already returned' }); }

    const polRes = await client.query(`SELECT setting_value FROM system_settings WHERE setting_key = 'library_policy'`);
    const dailyFine = Number(polRes.rows[0]?.setting_value?.daily_fine_inr ?? 5);
    const fineRes = await client.query(`SELECT GREATEST(0, (CURRENT_DATE - $1::date))::int AS overdue_days`, [tx.due_date]);
    const fineAmount = (fineRes.rows[0]?.overdue_days || 0) * dailyFine;

    const up = await client.query(
      `UPDATE library_transactions SET status = 'returned', return_date = CURRENT_DATE, fine_amount = $1 WHERE id = $2 RETURNING *`,
      [fineAmount, id]
    );
    await client.query(`UPDATE library_books SET available_copies = available_copies + 1, updated_at = NOW() WHERE id = $1`, [tx.book_id]);
    await client.query('COMMIT');
    res.json({ transaction: up.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('PATCH /api/campus/library/transactions/:id/return error:', err);
    res.status(500).json({ message: 'Failed to return book' });
  } finally {
    client.release();
  }
});

router.post('/library/reserve', authorize('student', 'teacher'), async (req, res) => {
  const { book_id } = req.body || {};
  if (!book_id) return res.status(400).json({ message: 'book_id is required' });
  try {
    const ins = await pool.query(
      `INSERT INTO library_reservations (book_id, user_id, status) VALUES ($1, $2, 'active') RETURNING *`,
      [Number(book_id), req.user.id]
    );
    res.status(201).json({ reservation: ins.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'Active reservation already exists' });
    console.error('POST /api/campus/library/reserve error:', err);
    res.status(500).json({ message: 'Failed to reserve book' });
  }
});

// P9: Campus Helpdesk & Grievance Escalation (with audit logging)
router.get('/helpdesk', async (req, res) => {
  try {
    const isTopAdmin = ['super_admin', 'director'].includes(req.user.role);
    const isStaff = ['dean', 'hod'].includes(req.user.role);
    let q = `SELECT ht.*, u.name AS requester_name FROM helpdesk_tickets ht JOIN users u ON u.id = ht.requester_id `;
    const params = [];
    if (isTopAdmin) {
      q += `ORDER BY ht.escalation_level DESC, ht.created_at DESC LIMIT 50`;
    } else if (isStaff) {
      params.push(req.user.id);
      q += `WHERE ht.is_confidential = false OR ht.requester_id = $1 ORDER BY ht.created_at DESC LIMIT 50`;
    } else {
      params.push(req.user.id);
      q += `WHERE ht.requester_id = $1 ORDER BY ht.created_at DESC LIMIT 50`;
    }
    const r = await pool.query(q, params);
    res.json({ tickets: r.rows });
  } catch (err) {
    console.error('GET /api/campus/helpdesk error:', err);
    res.status(500).json({ message: 'Failed to load helpdesk tickets' });
  }
});

router.post('/helpdesk', async (req, res) => {
  const { category = 'general', priority = 'medium', subject, description, is_confidential = false } = req.body || {};
  if (!subject || !description) return res.status(400).json({ message: 'subject and description are required' });
  try {
    const ins = await pool.query(
      `INSERT INTO helpdesk_tickets (requester_id, requester_role, category, priority, subject, description, is_confidential)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [req.user.id, req.user.role, category, priority, String(subject).trim(), String(description).trim(), !!is_confidential]
    );
    res.status(201).json({ ticket: ins.rows[0] });
  } catch (err) {
    console.error('POST /api/campus/helpdesk error:', err);
    res.status(500).json({ message: 'Failed to create helpdesk ticket' });
  }
});

router.patch('/helpdesk/:id', authorize('super_admin', 'director', 'dean', 'hod'), async (req, res) => {
  const id = Number(req.params.id);
  const { status, escalation_level, resolution_notes } = req.body || {};
  try {
    const up = await pool.query(
      `UPDATE helpdesk_tickets
       SET status = COALESCE($1, status), escalation_level = COALESCE($2, escalation_level),
           resolution_notes = COALESCE($3, resolution_notes), handled_by = $4, updated_at = NOW()
       WHERE id = $5 RETURNING *`,
      [status || null, escalation_level != null ? Number(escalation_level) : null, resolution_notes || null, req.user.id, id]
    );
    if (up.rows.length === 0) return res.status(404).json({ message: 'Ticket not found' });
    await logWorkflowAudit(req.user, 'helpdesk_updated', 'helpdesk_tickets', id, { status: up.rows[0].status, escalation_level: up.rows[0].escalation_level });
    res.json({ ticket: up.rows[0] });
  } catch (err) {
    console.error('PATCH /api/campus/helpdesk/:id error:', err);
    res.status(500).json({ message: 'Failed to update helpdesk ticket' });
  }
});

// P10: Smart Transport Management + Allocations
router.get('/transport', async (req, res) => {
  try {
    const routesRes = await pool.query(`SELECT * FROM transport_routes WHERE is_active = true ORDER BY route_code ASC`);
    let allocation = null;
    let allocations = [];
    if (req.user.role === 'student') {
      allocation = (await pool.query(
        `SELECT ta.*, tr.route_code, tr.route_name, tr.vehicle_number, tr.driver_name
         FROM transport_allocations ta JOIN transport_routes tr ON tr.id = ta.route_id WHERE ta.student_id = $1`,
        [req.user.id]
      )).rows[0] || null;
    } else if (['super_admin', 'college_admin', 'director'].includes(req.user.role)) {
      allocations = (await pool.query(
        `SELECT ta.*, tr.route_code, u.name AS student_name, sp.roll_number
         FROM transport_allocations ta JOIN transport_routes tr ON tr.id = ta.route_id
         JOIN users u ON u.id = ta.student_id LEFT JOIN student_profiles sp ON sp.user_id = ta.student_id
         ORDER BY ta.created_at DESC LIMIT 50`
      )).rows;
    }
    res.json({ routes: routesRes.rows, my_allocation: allocation, allocations });
  } catch (err) {
    console.error('GET /api/campus/transport error:', err);
    res.status(500).json({ message: 'Failed to load transport routes' });
  }
});

router.post('/transport/routes', authorize('super_admin', 'college_admin', 'director'), async (req, res) => {
  const { route_code, route_name, stops = [], vehicle_number, driver_name, driver_phone, capacity = 40, monthly_fee = 0 } = req.body || {};
  if (!route_code || !route_name || !vehicle_number || !driver_name) {
    return res.status(400).json({ message: 'route_code, route_name, vehicle_number, and driver_name are required' });
  }
  try {
    const ins = await pool.query(
      `INSERT INTO transport_routes (route_code, route_name, stops, vehicle_number, driver_name, driver_phone, capacity, monthly_fee)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [String(route_code).trim().toUpperCase(), String(route_name).trim(), JSON.stringify(stops), String(vehicle_number).trim(), String(driver_name).trim(), driver_phone || null, Number(capacity), Number(monthly_fee)]
    );
    res.status(201).json({ route: ins.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'Route code already exists' });
    console.error('POST /api/campus/transport/routes error:', err);
    res.status(500).json({ message: 'Failed to create transport route' });
  }
});

router.post('/transport/allocate', authorize('super_admin', 'college_admin', 'director'), async (req, res) => {
  const { route_id, student_id, stop_name } = req.body || {};
  if (!route_id || !student_id || !stop_name) return res.status(400).json({ message: 'route_id, student_id, and stop_name are required' });
  try {
    const ins = await pool.query(
      `INSERT INTO transport_allocations (route_id, student_id, stop_name) VALUES ($1, $2, $3) RETURNING *`,
      [Number(route_id), Number(student_id), String(stop_name).trim()]
    );
    await logWorkflowAudit(req.user, 'transport_allocated', 'transport_allocations', ins.rows[0].id, { route_id, student_id });
    res.status(201).json({ allocation: ins.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'Student already has a transport allocation' });
    console.error('POST /api/campus/transport/allocate error:', err);
    res.status(500).json({ message: 'Failed to allocate transport' });
  }
});

// P11: Hostel Rooms, Allocations & Warden Approvals
router.get('/hostel', async (req, res) => {
  try {
    const rooms = (await pool.query(
      `SELECT hr.*, COUNT(ha.id) FILTER (WHERE ha.status = 'active')::int AS occupied
       FROM hostel_rooms hr LEFT JOIN hostel_allocations ha ON ha.room_id = hr.id
       GROUP BY hr.id ORDER BY hr.hostel_name, hr.room_number`
    )).rows;
    let myAllocation = null;
    let requests = [];
    if (req.user.role === 'student') {
      myAllocation = (await pool.query(
        `SELECT ha.*, hr.hostel_name, hr.room_number, hr.monthly_fee
         FROM hostel_allocations ha JOIN hostel_rooms hr ON hr.id = ha.room_id WHERE ha.student_id = $1`,
        [req.user.id]
      )).rows[0] || null;
      requests = (await pool.query(`SELECT * FROM hostel_requests WHERE student_id = $1 ORDER BY created_at DESC`, [req.user.id])).rows;
    } else if (['super_admin', 'director', 'dean', 'hod', 'college_admin'].includes(req.user.role)) {
      const allowedDepts = await resolveAuthorizedDeptIds(req.user);
      if (allowedDepts !== null && allowedDepts.length === 0) {
        requests = [];
      } else {
        const params = [];
        const where = allowedDepts !== null ? (params.push(allowedDepts), 'WHERE sp.department_id = ANY($1)') : '';
        requests = (await pool.query(
          `SELECT hreq.*, u.name AS student_name, sp.department_id
           FROM hostel_requests hreq
           JOIN users u ON u.id = hreq.student_id
           LEFT JOIN student_profiles sp ON sp.user_id = hreq.student_id
           ${where} ORDER BY hreq.created_at DESC LIMIT 30`,
          params
        )).rows;
      }
    }
    res.json({ rooms, my_allocation: myAllocation, requests });
  } catch (err) {
    console.error('GET /api/campus/hostel error:', err);
    res.status(500).json({ message: 'Failed to load hostel data' });
  }
});

router.post('/hostel/rooms', authorize('super_admin', 'college_admin', 'director'), async (req, res) => {
  const { hostel_name, room_number, capacity = 2, monthly_fee = 0 } = req.body || {};
  if (!hostel_name || !room_number || Number(capacity) <= 0) {
    return res.status(400).json({ message: 'hostel_name, room_number, and positive capacity are required' });
  }
  try {
    const ins = await pool.query(
      `INSERT INTO hostel_rooms (hostel_name, room_number, capacity, monthly_fee) VALUES ($1, $2, $3, $4) RETURNING *`,
      [String(hostel_name).trim(), String(room_number).trim(), Number(capacity), Number(monthly_fee)]
    );
    res.status(201).json({ room: ins.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'Hostel room already exists' });
    console.error('POST /api/campus/hostel/rooms error:', err);
    res.status(500).json({ message: 'Failed to create hostel room' });
  }
});

router.post('/hostel/allocate', authorize('super_admin', 'college_admin', 'director'), async (req, res) => {
  const { room_id, student_id } = req.body || {};
  if (!room_id || !student_id) return res.status(400).json({ message: 'room_id and student_id are required' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const rmRes = await client.query(`SELECT id, capacity FROM hostel_rooms WHERE id = $1 FOR UPDATE`, [Number(room_id)]);
    if (rmRes.rows.length === 0) { await client.query('ROLLBACK'); return res.status(404).json({ message: 'Hostel room not found' }); }
    const occRes = await client.query(`SELECT COUNT(*)::int AS occupied FROM hostel_allocations WHERE room_id = $1 AND status = 'active'`, [Number(room_id)]);
    if ((occRes.rows[0]?.occupied || 0) >= rmRes.rows[0].capacity) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Hostel room is already at full capacity' });
    }
    const ins = await client.query(
      `INSERT INTO hostel_allocations (room_id, student_id) VALUES ($1, $2) RETURNING *`,
      [Number(room_id), Number(student_id)]
    );
    if ((occRes.rows[0]?.occupied || 0) + 1 >= rmRes.rows[0].capacity) {
      await client.query(`UPDATE hostel_rooms SET status = 'full' WHERE id = $1`, [Number(room_id)]);
    }
    await logWorkflowAudit(req.user, 'hostel_allocated', 'hostel_allocations', ins.rows[0].id, { room_id, student_id }, client);
    await client.query('COMMIT');
    res.status(201).json({ allocation: ins.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') return res.status(409).json({ message: 'Student already has a hostel allocation' });
    console.error('POST /api/campus/hostel/allocate error:', err);
    res.status(500).json({ message: 'Failed to allocate hostel room' });
  } finally {
    client.release();
  }
});

router.post('/hostel/requests', authorize('student'), async (req, res) => {
  const { request_type, details, from_date, to_date } = req.body || {};
  if (!['leave', 'visitor', 'maintenance'].includes(request_type) || !details) {
    return res.status(400).json({ message: 'Valid request_type and details are required' });
  }
  try {
    const ins = await pool.query(
      `INSERT INTO hostel_requests (student_id, request_type, details, from_date, to_date) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.user.id, request_type, String(details).trim(), from_date || null, to_date || null]
    );
    res.status(201).json({ request: ins.rows[0] });
  } catch (err) {
    console.error('POST /api/campus/hostel/requests error:', err);
    res.status(500).json({ message: 'Failed to submit hostel request' });
  }
});

router.patch('/hostel/requests/:id/review', authorize('super_admin', 'director', 'hod'), async (req, res) => {
  const id = Number(req.params.id);
  const { status, review_remarks } = req.body || {};
  if (!['approved', 'rejected', 'resolved'].includes(status)) return res.status(400).json({ message: 'Invalid status' });
  try {
    const up = await pool.query(
      `UPDATE hostel_requests SET status = $1, reviewed_by = $2, review_remarks = $3 WHERE id = $4 RETURNING *`,
      [status, req.user.id, review_remarks || null, id]
    );
    if (up.rows.length === 0) return res.status(404).json({ message: 'Hostel request not found' });
    await logWorkflowAudit(req.user, `hostel_request_${status}`, 'hostel_requests', id, { request_type: up.rows[0].request_type });
    res.json({ request: up.rows[0] });
  } catch (err) {
    console.error('PATCH /api/campus/hostel/requests/:id/review error:', err);
    res.status(500).json({ message: 'Failed to review hostel request' });
  }
});

// P12/P13: Placement Interviews & Event Participation Tracking
router.get('/placements/applications', async (req, res) => {
  try {
    const isAdmin = ['super_admin', 'director', 'dean', 'hod'].includes(req.user.role);
    if (!isAdmin) {
      const r = await pool.query(
        `SELECT pa.*, pd.company_name, pd.role_title, u.name AS student_name, sp.roll_number, sp.department_id
         FROM placement_applications pa
         JOIN placement_drives pd ON pd.id = pa.drive_id
         JOIN users u ON u.id = pa.student_id
         LEFT JOIN student_profiles sp ON sp.user_id = pa.student_id
         WHERE pa.student_id = $1 ORDER BY pa.created_at DESC LIMIT 50`,
        [req.user.id]
      );
      return res.json({ applications: r.rows });
    }
    const allowedDepts = await resolveAuthorizedDeptIds(req.user);
    if (allowedDepts !== null && allowedDepts.length === 0) return res.json({ applications: [] });
    const params = [];
    const where = allowedDepts !== null ? (params.push(allowedDepts), 'WHERE sp.department_id = ANY($1)') : '';
    const r = await pool.query(
      `SELECT pa.*, pd.company_name, pd.role_title, u.name AS student_name, sp.roll_number, sp.department_id
       FROM placement_applications pa
       JOIN placement_drives pd ON pd.id = pa.drive_id
       JOIN users u ON u.id = pa.student_id
       LEFT JOIN student_profiles sp ON sp.user_id = pa.student_id
       ${where} ORDER BY pa.created_at DESC LIMIT 50`,
      params
    );
    res.json({ applications: r.rows });
  } catch (err) {
    console.error('GET /api/campus/placements/applications error:', err);
    res.status(500).json({ message: 'Failed to load placement applications' });
  }
});

router.patch('/placements/applications/:id', authorize('super_admin', 'director', 'dean', 'hod'), async (req, res) => {
  const id = Number(req.params.id);
  const { status, interview_date, interview_mode, interview_location, remarks } = req.body || {};
  try {
    const appRes = await pool.query(
      `SELECT pa.id, sp.department_id FROM placement_applications pa
       LEFT JOIN student_profiles sp ON sp.user_id = pa.student_id WHERE pa.id = $1`,
      [id]
    );
    if (appRes.rows.length === 0) return res.status(404).json({ message: 'Application not found' });
    const allowedDepts = await resolveAuthorizedDeptIds(req.user);
    if (allowedDepts !== null && !allowedDepts.includes(appRes.rows[0].department_id)) {
      return res.status(403).json({ message: 'Cannot update placement application outside authorized department(s)' });
    }
    const up = await pool.query(
      `UPDATE placement_applications
       SET status = COALESCE($1, status), interview_date = COALESCE($2, interview_date),
           interview_mode = COALESCE($3, interview_mode), interview_location = COALESCE($4, interview_location),
           remarks = COALESCE($5, remarks), updated_at = NOW()
       WHERE id = $6 RETURNING *`,
      [status || null, interview_date || null, interview_mode || null, interview_location || null, remarks || null, id]
    );
    await logWorkflowAudit(req.user, 'placement_application_updated', 'placement_applications', id, { status: up.rows[0].status });
    res.json({ application: up.rows[0] });
  } catch (err) {
    console.error('PATCH /api/campus/placements/applications/:id error:', err);
    res.status(500).json({ message: 'Failed to update placement application' });
  }
});

router.get('/events/registrations', async (req, res) => {
  try {
    const isStaff = ['super_admin', 'director', 'dean', 'hod', 'teacher'].includes(req.user.role);
    const params = isStaff ? [] : [req.user.id];
    const r = await pool.query(
      `SELECT er.*, ce.title AS event_title, ce.event_date, u.name AS student_name, sp.roll_number
       FROM event_registrations er
       JOIN campus_events ce ON ce.id = er.event_id
       JOIN users u ON u.id = er.student_id
       LEFT JOIN student_profiles sp ON sp.user_id = er.student_id
       ${isStaff ? '' : 'WHERE er.student_id = $1'}
       ORDER BY er.created_at DESC LIMIT 50`,
      params
    );
    res.json({ registrations: r.rows });
  } catch (err) {
    console.error('GET /api/campus/events/registrations error:', err);
    res.status(500).json({ message: 'Failed to load event registrations' });
  }
});

router.patch('/events/registrations/:id/attendance', authorize('super_admin', 'director', 'dean', 'hod', 'teacher'), async (req, res) => {
  const id = Number(req.params.id);
  const { status = 'attended' } = req.body || {};
  try {
    const up = await pool.query(`UPDATE event_registrations SET status = $1 WHERE id = $2 RETURNING *`, [status, id]);
    if (up.rows.length === 0) return res.status(404).json({ message: 'Registration not found' });
    res.json({ registration: up.rows[0] });
  } catch (err) {
    console.error('PATCH /api/campus/events/registrations/:id/attendance error:', err);
    res.status(500).json({ message: 'Failed to update event participation' });
  }
});

// P14: Campus Polls & Surveys
router.get('/polls', async (req, res) => {
  try {
    const polls = (await pool.query(
      `SELECT p.*, (SELECT selected_option FROM campus_poll_votes v WHERE v.poll_id = p.id AND v.user_id = $1) AS my_vote,
              (SELECT COUNT(*)::int FROM campus_poll_votes v WHERE v.poll_id = p.id) AS total_votes
       FROM campus_polls p WHERE p.is_active = true AND (p.target_role = 'all' OR p.target_role = $2)
       ORDER BY p.created_at DESC`,
      [req.user.id, req.user.role]
    )).rows;
    res.json({ polls });
  } catch (err) {
    console.error('GET /api/campus/polls error:', err);
    res.status(500).json({ message: 'Failed to load polls' });
  }
});

router.post('/polls', authorize('super_admin', 'director', 'dean', 'hod'), async (req, res) => {
  const { question, options, target_role = 'all' } = req.body || {};
  if (!question || !Array.isArray(options) || options.length < 2) {
    return res.status(400).json({ message: 'question and at least 2 options are required' });
  }
  try {
    const ins = await pool.query(
      `INSERT INTO campus_polls (question, options, target_role, created_by) VALUES ($1, $2, $3, $4) RETURNING *`,
      [String(question).trim(), JSON.stringify(options), target_role, req.user.id]
    );
    res.status(201).json({ poll: ins.rows[0] });
  } catch (err) {
    console.error('POST /api/campus/polls error:', err);
    res.status(500).json({ message: 'Failed to create poll' });
  }
});

router.post('/polls/:id/vote', async (req, res) => {
  const pollId = Number(req.params.id);
  const { selected_option } = req.body || {};
  if (!selected_option) return res.status(400).json({ message: 'selected_option is required' });
  try {
    await pool.query(
      `INSERT INTO campus_poll_votes (poll_id, user_id, selected_option) VALUES ($1, $2, $3)`,
      [pollId, req.user.id, String(selected_option)]
    );
    res.status(201).json({ message: 'Vote recorded' });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'You have already voted in this poll' });
    console.error('POST /api/campus/polls/:id/vote error:', err);
    res.status(500).json({ message: 'Failed to submit vote' });
  }
});

module.exports = router;
