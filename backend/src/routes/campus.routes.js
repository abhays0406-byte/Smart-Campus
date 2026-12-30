const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const router = express.Router();
const pool = require('../config/db');
const { protect, authorize } = require('../middleware/auth.middleware');

const ALL_ROLES = ['super_admin', 'director', 'dean', 'hod', 'teacher', 'student', 'parent', 'college_admin'];

router.use(protect, authorize(...ALL_ROLES));

// P2: QR-based Attendance Sessions
router.post('/qr-attendance/sessions', authorize('teacher', 'hod'), async (req, res) => {
  const { department_id, semester, section, subject, class_type = 'theory', duration_minutes = 15 } = req.body || {};
  if (!department_id || !semester || !section || !subject) {
    return res.status(400).json({ message: 'department_id, semester, section, and subject are required' });
  }
  try {
    const token = crypto.randomBytes(18).toString('hex');
    const mins = Math.min(60, Math.max(1, Number(duration_minutes) || 15));
    const ins = await pool.query(
      `INSERT INTO qr_attendance_sessions (teacher_id, department_id, semester, section, subject, class_type, token, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW() + ($8 || ' minutes')::interval)
       RETURNING *`,
      [req.user.id, Number(department_id), Number(semester), String(section).trim(), String(subject).trim(), class_type, token, mins]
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

    const stuRes = await pool.query(`SELECT department_id, semester, section FROM student_profiles WHERE user_id = $1`, [req.user.id]);
    const stu = stuRes.rows[0];
    if (!stu || stu.department_id !== sess.department_id || stu.semester !== sess.semester) {
      return res.status(403).json({ message: 'Student does not belong to this session department/semester' });
    }

    const ins = await pool.query(
      `INSERT INTO attendance (student_id, department_id, semester, section, subject, date, class_type, status, marked_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'present', $8)
       ON CONFLICT (student_id, subject, class_type, date) DO NOTHING
       RETURNING id`,
      [req.user.id, sess.department_id, sess.semester, sess.section, sess.subject, sess.session_date, sess.class_type, sess.teacher_id]
    );
    if (ins.rows.length === 0) return res.status(409).json({ message: 'Attendance already marked for this session' });
    res.status(201).json({ message: 'QR attendance marked successfully', attendance_id: ins.rows[0].id });
  } catch (err) {
    console.error('POST /api/campus/qr-attendance/check-in error:', err);
    res.status(500).json({ message: 'Failed to mark QR attendance' });
  }
});

// P4: Exam Hall Tickets & Marks Correction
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
         JOIN users u ON u.id = ht.student_id
         ORDER BY e.exam_date ASC`,
        [req.user.id]
      );
      return res.json({ hall_tickets: r.rows });
    }
    const r = await pool.query(
      `SELECT ht.*, e.title AS exam_title, e.subject, e.exam_date, u.name AS student_name, sp.roll_number
       FROM exam_hall_tickets ht
       JOIN examinations e ON e.id = ht.exam_id
       JOIN users u ON u.id = ht.student_id
       LEFT JOIN student_profiles sp ON sp.user_id = ht.student_id
       ORDER BY e.exam_date DESC LIMIT 50`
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
    const ticketNo = `HT-${exam_id}-${student_id}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const ins = await pool.query(
      `INSERT INTO exam_hall_tickets (exam_id, student_id, hall_ticket_no, room_number, seat_number)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (exam_id, student_id) DO UPDATE SET room_number = EXCLUDED.room_number, seat_number = EXCLUDED.seat_number
       RETURNING *`,
      [Number(exam_id), Number(student_id), ticketNo, String(room_number).trim(), String(seat_number).trim()]
    );
    res.status(201).json({ hall_ticket: ins.rows[0] });
  } catch (err) {
    console.error('POST /api/campus/hall-tickets/issue error:', err);
    res.status(500).json({ message: 'Failed to issue hall ticket' });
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
        user_id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        validity_status: user.is_active ? 'ACTIVE' : 'INACTIVE',
        ...details,
        qr_token: qrToken,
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

// P6: Fee Concessions & Scholarships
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
    const r = await pool.query(
      `SELECT fc.*, u.name AS student_name, sp.roll_number FROM fee_concessions fc
       JOIN users u ON u.id = fc.student_id LEFT JOIN student_profiles sp ON sp.user_id = fc.student_id
       ORDER BY fc.created_at DESC`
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
    res.json({ concession: up.rows[0] });
  } catch (err) {
    console.error('PATCH /api/campus/concessions/:id/review error:', err);
    res.status(500).json({ message: 'Failed to review concession' });
  }
});

// P8: Smart Library Transactions & Reservations
router.get('/library/transactions', async (req, res) => {
  try {
    const isAdmin = ['super_admin', 'college_admin', 'hod', 'teacher'].includes(req.user.role);
    const r = await pool.query(
      `SELECT lt.*, lb.title AS book_title, lb.author, u.name AS borrower_name
       FROM library_transactions lt
       JOIN library_books lb ON lb.id = lt.book_id
       JOIN users u ON u.id = lt.user_id
       ${isAdmin ? '' : 'WHERE lt.user_id = $1'}
       ORDER BY lt.created_at DESC LIMIT 50`,
      isAdmin ? [] : [req.user.id]
    );
    res.json({ transactions: r.rows });
  } catch (err) {
    console.error('GET /api/campus/library/transactions error:', err);
    res.status(500).json({ message: 'Failed to load library transactions' });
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

// P9: Campus Helpdesk & Grievance Escalation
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
       SET status = COALESCE($1, status),
           escalation_level = COALESCE($2, escalation_level),
           resolution_notes = COALESCE($3, resolution_notes),
           handled_by = $4,
           updated_at = NOW()
       WHERE id = $5 RETURNING *`,
      [status || null, escalation_level != null ? Number(escalation_level) : null, resolution_notes || null, req.user.id, id]
    );
    if (up.rows.length === 0) return res.status(404).json({ message: 'Ticket not found' });
    res.json({ ticket: up.rows[0] });
  } catch (err) {
    console.error('PATCH /api/campus/helpdesk/:id error:', err);
    res.status(500).json({ message: 'Failed to update helpdesk ticket' });
  }
});

// P10: Smart Transport Management
router.get('/transport', async (req, res) => {
  try {
    const routesRes = await pool.query(`SELECT * FROM transport_routes WHERE is_active = true ORDER BY route_code ASC`);
    let allocation = null;
    if (req.user.role === 'student') {
      const aRes = await pool.query(
        `SELECT ta.*, tr.route_code, tr.route_name, tr.vehicle_number, tr.driver_name
         FROM transport_allocations ta JOIN transport_routes tr ON tr.id = ta.route_id
         WHERE ta.student_id = $1`,
        [req.user.id]
      );
      allocation = aRes.rows[0] || null;
    }
    res.json({ routes: routesRes.rows, my_allocation: allocation });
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

// P11: Hostel Management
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
    } else if (['super_admin', 'director', 'hod', 'college_admin'].includes(req.user.role)) {
      requests = (await pool.query(
        `SELECT hreq.*, u.name AS student_name FROM hostel_requests hreq JOIN users u ON u.id = hreq.student_id ORDER BY hreq.created_at DESC LIMIT 30`
      )).rows;
    }
    res.json({ rooms, my_allocation: myAllocation, requests });
  } catch (err) {
    console.error('GET /api/campus/hostel error:', err);
    res.status(500).json({ message: 'Failed to load hostel data' });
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
  if (!['approved', 'rejected', 'resolved'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  try {
    const up = await pool.query(
      `UPDATE hostel_requests SET status = $1, reviewed_by = $2, review_remarks = $3 WHERE id = $4 RETURNING *`,
      [status, req.user.id, review_remarks || null, id]
    );
    if (up.rows.length === 0) return res.status(404).json({ message: 'Hostel request not found' });
    res.json({ request: up.rows[0] });
  } catch (err) {
    console.error('PATCH /api/campus/hostel/requests/:id/review error:', err);
    res.status(500).json({ message: 'Failed to review hostel request' });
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
