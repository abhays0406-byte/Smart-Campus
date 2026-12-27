const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { protect, authorize } = require('../middleware/auth.middleware');

async function logDirectorAudit(directorId, departmentId, action, targetType, targetId, details, runner = pool) {
  await runner.query(
    `INSERT INTO director_audit_logs (director_id, department_id, action, target_type, target_id, details)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [directorId, departmentId || null, action, targetType, targetId || null, details ? JSON.stringify(details) : null]
  );
}

// Least-privilege Director authorization (separate from super_admin)
router.use(protect, authorize('director'));

/**
 * GET /api/director/dashboard
 */
router.get('/dashboard', async (req, res) => {
  try {
    const [
      deptRes,
      hodCountRes,
      deanCountRes,
      attOverallRes,
      perfOverallRes,
      upcomingExamsRes,
      pendingLeavesRes,
      feeCollectedRes,
      activitiesRes,
    ] = await Promise.all([
      pool.query(
        `SELECT d.id, d.name, d.code,
                COUNT(DISTINCT sp.user_id)::int AS students,
                COUNT(DISTINCT tp.user_id)::int AS faculty,
                ROUND(COUNT(a.id) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(a.id), 0), 1)::float AS attendance_pct,
                COALESCE(fp.collected, 0)::float AS fees_collected
         FROM departments d
         LEFT JOIN student_profiles sp ON sp.department_id = d.id
         LEFT JOIN teacher_profiles tp ON tp.department_id = d.id
         LEFT JOIN attendance a ON a.department_id = d.id
         LEFT JOIN (
           SELECT sp2.department_id, COALESCE(SUM(fp2.amount_paid), 0) AS collected
           FROM fee_payments fp2
           JOIN student_profiles sp2 ON sp2.user_id = fp2.student_id
           GROUP BY sp2.department_id
         ) fp ON fp.department_id = d.id
         GROUP BY d.id, d.name, d.code, fp.collected
         ORDER BY d.name ASC`
      ),
      pool.query(`SELECT COUNT(*)::int AS total FROM users WHERE role = 'hod'`),
      pool.query(`SELECT COUNT(*)::int AS total FROM users WHERE role = 'dean'`),
      pool.query(`SELECT ROUND(COUNT(*) FILTER (WHERE status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(*), 0), 1)::float AS avg_pct FROM attendance`),
      pool.query(
        `SELECT ROUND(AVG(CASE WHEN e.max_marks > 0 THEN (er.marks_obtained::numeric / e.max_marks) * 100 ELSE NULL END), 1)::float AS avg_pct
         FROM exam_results er
         JOIN examinations e ON e.id = er.exam_id
         WHERE e.results_published = true AND er.marks_obtained IS NOT NULL`
      ),
      pool.query(`SELECT COUNT(*)::int AS total FROM examinations WHERE exam_date >= CURRENT_DATE`),
      pool.query(`SELECT COUNT(*)::int AS total FROM faculty_leave_requests WHERE status = 'pending'`),
      pool.query(`SELECT COALESCE(SUM(amount_paid), 0)::float AS total FROM fee_payments`),
      pool.query(
        `SELECT 'notice' AS type, title AS description, created_at FROM notices
         UNION ALL
         SELECT 'exam' AS type, title || ' (' || subject || ')' AS description, created_at FROM examinations
         ORDER BY created_at DESC LIMIT 10`
      ),
    ]);

    const depts = deptRes.rows;
    res.json({
      stats: {
        total_departments: depts.length,
        total_students: depts.reduce((s, d) => s + d.students, 0),
        total_faculty: depts.reduce((s, d) => s + d.faculty, 0),
        total_hods: hodCountRes.rows[0].total,
        total_deans: deanCountRes.rows[0].total,
        overall_attendance_pct: attOverallRes.rows[0]?.avg_pct ?? null,
        academic_performance_pct: perfOverallRes.rows[0]?.avg_pct ?? null,
        upcoming_exams_count: upcomingExamsRes.rows[0].total,
        pending_approvals_count: pendingLeavesRes.rows[0].total,
        fees_collected: feeCollectedRes.rows[0].total,
      },
      departments: depts,
      recent_activities: activitiesRes.rows,
    });
  } catch (err) {
    console.error('GET /api/director/dashboard error:', err);
    res.status(500).json({ message: 'Failed to load Director dashboard' });
  }
});

/**
 * GET /api/director/departments
 */
router.get('/departments', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT d.id, d.name, d.code,
              COUNT(DISTINCT sp.user_id)::int AS students_count,
              COUNT(DISTINCT tp.user_id)::int AS faculty_count,
              ROUND(COUNT(a.id) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(a.id), 0), 1)::float AS attendance_pct,
              hod.hod_name, hod.hod_email,
              ex.avg_exam_pct::float AS published_exam_avg_pct,
              COALESCE(fp.collected, 0)::float AS fees_collected
       FROM departments d
       LEFT JOIN student_profiles sp ON sp.department_id = d.id
       LEFT JOIN teacher_profiles tp ON tp.department_id = d.id
       LEFT JOIN attendance a ON a.department_id = d.id
       LEFT JOIN (
         SELECT tp_h.department_id, u_h.name AS hod_name, u_h.email AS hod_email
         FROM users u_h JOIN teacher_profiles tp_h ON tp_h.user_id = u_h.id WHERE u_h.role = 'hod'
       ) hod ON hod.department_id = d.id
       LEFT JOIN (
         SELECT e.department_id, ROUND(AVG(CASE WHEN e.max_marks > 0 THEN (er.marks_obtained::numeric / e.max_marks) * 100 ELSE NULL END), 1) AS avg_exam_pct
         FROM examinations e JOIN exam_results er ON er.exam_id = e.id
         WHERE e.results_published = true AND er.marks_obtained IS NOT NULL
         GROUP BY e.department_id
       ) ex ON ex.department_id = d.id
       LEFT JOIN (
         SELECT sp2.department_id, COALESCE(SUM(fp2.amount_paid), 0) AS collected
         FROM fee_payments fp2 JOIN student_profiles sp2 ON sp2.user_id = fp2.student_id
         GROUP BY sp2.department_id
       ) fp ON fp.department_id = d.id
       GROUP BY d.id, d.name, d.code, hod.hod_name, hod.hod_email, ex.avg_exam_pct, fp.collected
       ORDER BY d.name ASC`
    );
    res.json({ departments: result.rows });
  } catch (err) {
    console.error('GET /api/director/departments error:', err);
    res.status(500).json({ message: 'Failed to load departments' });
  }
});

/**
 * GET /api/director/deans
 */
router.get('/deans', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email,
              COALESCE(dp.employee_id, 'DEAN-001') AS employee_id,
              COALESCE(dp.designation, 'Dean of Academics') AS designation,
              dp.phone, dp.office_location,
              COALESCE(da.audit_actions, 0)::int AS audit_actions,
              COALESCE(
                (SELECT ARRAY_AGG(d.code ORDER BY d.code) FROM dean_departments dd JOIN departments d ON d.id = dd.department_id WHERE dd.dean_id = u.id),
                (SELECT ARRAY_AGG(d.code ORDER BY d.code) FROM departments d)
              ) AS authorized_departments
       FROM users u
       LEFT JOIN dean_profiles dp ON dp.user_id = u.id
       LEFT JOIN (
         SELECT dean_id, COUNT(*) AS audit_actions FROM dean_audit_logs GROUP BY dean_id
       ) da ON da.dean_id = u.id
       WHERE u.role = 'dean'
       ORDER BY u.name ASC`
    );
    res.json({ deans: result.rows });
  } catch (err) {
    console.error('GET /api/director/deans error:', err);
    res.status(500).json({ message: 'Failed to load Deans' });
  }
});

/**
 * GET /api/director/hods
 */
router.get('/hods', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, tp.employee_id, tp.designation,
              d.id AS department_id, d.name AS department_name, d.code AS dept_code,
              COALESCE(tt.weekly_slots, 0)::int AS weekly_slots,
              COALESCE(lv.leaves_reviewed, 0)::int AS leaves_reviewed,
              (SELECT COUNT(*)::int FROM student_profiles sp WHERE sp.department_id = d.id) AS dept_students,
              (SELECT COUNT(*)::int FROM teacher_profiles tp2 WHERE tp2.department_id = d.id) AS dept_faculty
       FROM users u
       JOIN teacher_profiles tp ON tp.user_id = u.id
       JOIN departments d ON d.id = tp.department_id
       LEFT JOIN (SELECT teacher_id, COUNT(*) AS weekly_slots FROM timetable GROUP BY teacher_id) tt ON tt.teacher_id = u.id
       LEFT JOIN (SELECT reviewed_by, COUNT(*) AS leaves_reviewed FROM faculty_leave_requests GROUP BY reviewed_by) lv ON lv.reviewed_by = u.id
       WHERE u.role = 'hod'
       ORDER BY d.name ASC, u.name ASC`
    );
    res.json({ hods: result.rows });
  } catch (err) {
    console.error('GET /api/director/hods error:', err);
    res.status(500).json({ message: 'Failed to load HODs' });
  }
});

/**
 * GET /api/director/faculty
 */
router.get('/faculty', async (req, res) => {
  try {
    const params = [];
    const conds = ['1=1'];
    if (req.query.department_id) {
      const d = Number(req.query.department_id);
      if (!Number.isInteger(d) || d <= 0) return res.status(400).json({ message: 'Invalid department_id' });
      params.push(d);
      conds.push(`tp.department_id = $${params.length}`);
    }
    if (req.query.designation) {
      params.push(String(req.query.designation).trim());
      conds.push(`tp.designation = $${params.length}`);
    }

    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, tp.employee_id, tp.designation,
              d.id AS department_id, d.code AS dept_code, d.name AS department_name,
              COALESCE(tt.weekly_slots, 0)::int AS weekly_slots,
              COALESCE(tt.subject_count, 0)::int AS subject_count,
              COALESCE(att.classes_marked, 0)::int AS classes_marked
       FROM teacher_profiles tp
       JOIN users u ON u.id = tp.user_id
       JOIN departments d ON d.id = tp.department_id
       LEFT JOIN (SELECT teacher_id, COUNT(*) AS weekly_slots, COUNT(DISTINCT subject) AS subject_count FROM timetable GROUP BY teacher_id) tt ON tt.teacher_id = u.id
       LEFT JOIN (SELECT marked_by, COUNT(DISTINCT (date, subject, semester, section)) AS classes_marked FROM attendance GROUP BY marked_by) att ON att.marked_by = u.id
       WHERE ${conds.join(' AND ')}
       ORDER BY d.code ASC, u.name ASC`,
      params
    );
    res.json({ faculty: result.rows });
  } catch (err) {
    console.error('GET /api/director/faculty error:', err);
    res.status(500).json({ message: 'Failed to load faculty' });
  }
});

/**
 * GET /api/director/students
 */
router.get('/students', async (req, res) => {
  try {
    const params = [];
    const conds = ['1=1'];
    if (req.query.department_id) {
      const d = Number(req.query.department_id);
      if (!Number.isInteger(d) || d <= 0) return res.status(400).json({ message: 'Invalid department_id' });
      params.push(d);
      conds.push(`sp.department_id = $${params.length}`);
    }
    if (req.query.semester) {
      const sem = Number(req.query.semester);
      if (!Number.isInteger(sem) || sem < 1 || sem > 8) return res.status(400).json({ message: 'Semester must be 1–8' });
      params.push(sem);
      conds.push(`sp.semester = $${params.length}`);
    }
    if (req.query.section) {
      params.push(String(req.query.section).trim());
      conds.push(`sp.section = $${params.length}`);
    }

    const result = await pool.query(
      `SELECT u.id, u.name, sp.roll_number, sp.semester, sp.section, sp.batch,
              d.id AS department_id, d.code AS dept_code,
              COALESCE(att.total_classes, 0)::int AS total_classes,
              COALESCE(att.present_classes, 0)::int AS present_classes,
              CASE WHEN COALESCE(att.total_classes, 0) > 0
                THEN ROUND((att.present_classes::numeric / att.total_classes) * 100, 1)::float
                ELSE NULL END AS attendance_pct,
              COALESCE(ex.exams_count, 0)::int AS published_exams_count,
              ex.avg_pct::float AS published_avg_pct
       FROM student_profiles sp
       JOIN users u ON u.id = sp.user_id
       JOIN departments d ON d.id = sp.department_id
       LEFT JOIN (SELECT student_id, COUNT(*) AS total_classes, COUNT(*) FILTER (WHERE status IN ('present', 'late')) AS present_classes FROM attendance GROUP BY student_id) att ON att.student_id = u.id
       LEFT JOIN (
         SELECT er.student_id, COUNT(*) AS exams_count,
                ROUND(AVG(CASE WHEN e.max_marks > 0 THEN (er.marks_obtained::numeric / e.max_marks) * 100 ELSE NULL END), 1) AS avg_pct
         FROM exam_results er JOIN examinations e ON e.id = er.exam_id
         WHERE e.results_published = true AND er.marks_obtained IS NOT NULL
         GROUP BY er.student_id
       ) ex ON ex.student_id = u.id
       WHERE ${conds.join(' AND ')}
       ORDER BY d.code ASC, sp.semester ASC, sp.roll_number ASC`,
      params
    );

    const students = result.rows.map((st) => ({
      ...st,
      below_75: st.attendance_pct !== null && st.attendance_pct < 75,
      at_risk: (st.attendance_pct !== null && st.attendance_pct < 75) || (st.published_avg_pct !== null && st.published_avg_pct < 40),
    }));
    res.json({ students });
  } catch (err) {
    console.error('GET /api/director/students error:', err);
    res.status(500).json({ message: 'Failed to load students' });
  }
});

/**
 * GET /api/director/academics
 */
router.get('/academics', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT d.id AS department_id, d.name AS department_name, d.code AS dept_code,
              COUNT(DISTINCT c.id)::int AS courses_count,
              COUNT(DISTINCT su.id)::int AS total_units,
              COUNT(DISTINCT su.id) FILTER (WHERE su.status = 'completed')::int AS completed_units,
              ROUND(COUNT(DISTINCT su.id) FILTER (WHERE su.status = 'completed') * 100.0 / NULLIF(COUNT(DISTINCT su.id), 0), 1)::float AS syllabus_pct,
              (SELECT COUNT(*)::int FROM assignments a WHERE a.department_id = d.id) AS assignments_count,
              (SELECT COUNT(*)::int FROM study_materials sm WHERE sm.department_id = d.id) AS materials_count,
              (SELECT COUNT(*)::int FROM previous_year_papers py WHERE py.department_id = d.id) AS papers_count
       FROM departments d
       LEFT JOIN courses c ON c.department_id = d.id
       LEFT JOIN syllabus_units su ON su.department_id = d.id
       GROUP BY d.id, d.name, d.code
       ORDER BY d.name ASC`
    );
    res.json({ academics: result.rows });
  } catch (err) {
    console.error('GET /api/director/academics error:', err);
    res.status(500).json({ message: 'Failed to load academic overview' });
  }
});

/**
 * GET /api/director/exams
 */
router.get('/exams', async (req, res) => {
  try {
    const [examsRes, perfRes] = await Promise.all([
      pool.query(
        `SELECT e.id, e.department_id, d.code AS dept_code, e.title, e.subject, e.semester,
                e.exam_date, e.max_marks, e.exam_type, e.results_published
         FROM examinations e
         JOIN departments d ON d.id = e.department_id
         ORDER BY e.exam_date DESC`
      ),
      pool.query(
        `SELECT d.code AS dept_code, e.semester,
                COUNT(er.id)::int AS graded_students,
                COUNT(er.id) FILTER (WHERE e.max_marks > 0 AND (er.marks_obtained::numeric / e.max_marks) * 100 >= 40)::int AS passed_students,
                ROUND(AVG(CASE WHEN e.max_marks > 0 THEN (er.marks_obtained::numeric / e.max_marks) * 100 ELSE NULL END), 1)::float AS avg_pct
         FROM examinations e
         JOIN departments d ON d.id = e.department_id
         JOIN exam_results er ON er.exam_id = e.id
         WHERE e.results_published = true AND er.marks_obtained IS NOT NULL
         GROUP BY d.code, e.semester
         ORDER BY d.code, e.semester`
      ),
    ]);
    const published = examsRes.rows.filter((e) => e.results_published).length;
    res.json({
      exams: examsRes.rows,
      published_count: published,
      unpublished_count: examsRes.rows.length - published,
      performance: perfRes.rows,
    });
  } catch (err) {
    console.error('GET /api/director/exams error:', err);
    res.status(500).json({ message: 'Failed to load examinations' });
  }
});

/**
 * GET /api/director/attendance
 */
router.get('/attendance', async (req, res) => {
  try {
    const [byDeptRes, bySemRes, monthlyRes, lowRes] = await Promise.all([
      pool.query(
        `SELECT d.code AS dept_code, d.name AS department_name,
                COUNT(a.id)::int AS total_records,
                ROUND(COUNT(a.id) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(a.id), 0), 1)::float AS avg_pct
         FROM departments d
         LEFT JOIN attendance a ON a.department_id = d.id
         GROUP BY d.id, d.code, d.name ORDER BY d.code`
      ),
      pool.query(
        `SELECT semester,
                COUNT(*)::int AS total_records,
                ROUND(COUNT(*) FILTER (WHERE status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(*), 0), 1)::float AS avg_pct
         FROM attendance GROUP BY semester ORDER BY semester`
      ),
      pool.query(
        `SELECT TO_CHAR(date, 'YYYY-MM') AS month,
                ROUND(COUNT(*) FILTER (WHERE status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(*), 0), 1)::float AS avg_pct
         FROM attendance GROUP BY TO_CHAR(date, 'YYYY-MM') ORDER BY month DESC LIMIT 12`
      ),
      pool.query(
        `SELECT COUNT(*)::int AS below_75_count FROM (
           SELECT sp.user_id FROM student_profiles sp
           JOIN attendance a ON a.student_id = sp.user_id
           GROUP BY sp.user_id
           HAVING (COUNT(*) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / COUNT(a.id)) < 75
         ) s`
      ),
    ]);
    res.json({
      by_department: byDeptRes.rows,
      by_semester: bySemRes.rows,
      monthly_trend: monthlyRes.rows.reverse(),
      below_75_count: lowRes.rows[0]?.below_75_count || 0,
    });
  } catch (err) {
    console.error('GET /api/director/attendance error:', err);
    res.status(500).json({ message: 'Failed to load attendance analytics' });
  }
});

/**
 * GET /api/director/finance
 * Read-only institutional financial overview.
 */
router.get('/finance', async (req, res) => {
  try {
    const [deptFeeRes, semFeeRes, trendRes] = await Promise.all([
      pool.query(
        `SELECT d.id, d.code AS dept_code, d.name AS department_name,
                COALESCE(dem.total_demand, 0)::float AS total_demand,
                COALESCE(col.total_collected, 0)::float AS total_collected
         FROM departments d
         LEFT JOIN (
           SELECT sp.department_id, COALESCE(SUM(fs.amount), 0) AS total_demand
           FROM student_profiles sp
           JOIN fee_structures fs ON fs.department_id = sp.department_id AND fs.semester = sp.semester
           GROUP BY sp.department_id
         ) dem ON dem.department_id = d.id
         LEFT JOIN (
           SELECT sp.department_id, COALESCE(SUM(fp.amount_paid), 0) AS total_collected
           FROM fee_payments fp
           JOIN student_profiles sp ON sp.user_id = fp.student_id
           GROUP BY sp.department_id
         ) col ON col.department_id = d.id
         ORDER BY d.code`
      ),
      pool.query(
        `SELECT fs.semester,
                COALESCE(SUM(fs.amount), 0)::float AS structure_total
         FROM fee_structures fs GROUP BY fs.semester ORDER BY fs.semester`
      ),
      pool.query(
        `SELECT TO_CHAR(payment_date, 'YYYY-MM') AS month,
                COALESCE(SUM(amount_paid), 0)::float AS collected
         FROM fee_payments GROUP BY TO_CHAR(payment_date, 'YYYY-MM') ORDER BY month DESC LIMIT 12`
      ),
    ]);

    const depts = deptFeeRes.rows.map((d) => {
      const pending = Math.max(0, d.total_demand - d.total_collected);
      const pct = d.total_demand > 0 ? Number(((d.total_collected / d.total_demand) * 100).toFixed(1)) : 0;
      return { ...d, pending, collection_pct: pct };
    });

    const totalDemand = depts.reduce((s, d) => s + d.total_demand, 0);
    const totalCollected = depts.reduce((s, d) => s + d.total_collected, 0);
    const totalPending = Math.max(0, totalDemand - totalCollected);
    const collectionPct = totalDemand > 0 ? Number(((totalCollected / totalDemand) * 100).toFixed(1)) : 0;

    res.json({
      summary: { total_demand: totalDemand, total_collected: totalCollected, total_pending: totalPending, collection_pct: collectionPct },
      by_department: depts,
      by_semester: semFeeRes.rows,
      monthly_trend: trendRes.rows.reverse(),
    });
  } catch (err) {
    console.error('GET /api/director/finance error:', err);
    res.status(500).json({ message: 'Failed to load financial overview' });
  }
});

/**
 * GET /api/director/infrastructure
 * Uses actual timetable.room, library_books, and campus_events data. Does not invent maintenance data.
 */
router.get('/infrastructure', async (req, res) => {
  try {
    const [roomsRes, libRes, eventsRes] = await Promise.all([
      pool.query(
        `SELECT t.room, d.code AS dept_code, COUNT(*)::int AS scheduled_slots
         FROM timetable t
         JOIN departments d ON d.id = t.department_id
         WHERE t.room IS NOT NULL AND TRIM(t.room) <> ''
         GROUP BY t.room, d.code
         ORDER BY scheduled_slots DESC, t.room ASC`
      ),
      pool.query(`SELECT COUNT(*)::int AS total_titles, COALESCE(SUM(total_copies), 0)::int AS total_copies, COALESCE(SUM(available_copies), 0)::int AS available_copies FROM library_books`),
      pool.query(`SELECT COUNT(*)::int AS total_events FROM campus_events`),
    ]);
    res.json({
      rooms: roomsRes.rows,
      library: libRes.rows[0] || { total_titles: 0, total_copies: 0, available_copies: 0 },
      campus_events_count: eventsRes.rows[0]?.total_events || 0,
      maintenance_supported: false,
      maintenance_note: 'Dedicated facility maintenance & asset inventory tables are not configured in the database.',
    });
  } catch (err) {
    console.error('GET /api/director/infrastructure error:', err);
    res.status(500).json({ message: 'Failed to load infrastructure overview' });
  }
});

/**
 * GET /api/director/approvals & PATCH /api/director/approvals/leaves/:id
 */
router.get('/approvals', async (req, res) => {
  try {
    const [leavesRes, auditRes] = await Promise.all([
      pool.query(
        `SELECT fl.*, u.name AS teacher_name, d.code AS dept_code, rev.name AS reviewer_name
         FROM faculty_leave_requests fl
         JOIN users u ON u.id = fl.teacher_id
         JOIN departments d ON d.id = fl.department_id
         LEFT JOIN users rev ON rev.id = fl.reviewed_by
         ORDER BY CASE WHEN fl.status = 'pending' THEN 0 ELSE 1 END, fl.created_at DESC`
      ),
      pool.query(
        `SELECT 'director' AS actor_role, u.name AS actor_name, al.action, al.target_type, al.target_id, al.created_at
         FROM director_audit_logs al JOIN users u ON u.id = al.director_id
         UNION ALL
         SELECT 'dean' AS actor_role, u.name AS actor_name, al.action, al.target_type, al.target_id, al.created_at
         FROM dean_audit_logs al JOIN users u ON u.id = al.dean_id
         UNION ALL
         SELECT 'hod' AS actor_role, u.name AS actor_name, al.action, al.target_type, al.target_id, al.created_at
         FROM hod_audit_logs al JOIN users u ON u.id = al.hod_id
         ORDER BY created_at DESC LIMIT 30`
      ),
    ]);
    res.json({ leaves: leavesRes.rows, audit_history: auditRes.rows });
  } catch (err) {
    console.error('GET /api/director/approvals error:', err);
    res.status(500).json({ message: 'Failed to load approvals' });
  }
});

router.patch('/approvals/leaves/:id', async (req, res) => {
  const leaveId = Number(req.params.id);
  if (!Number.isInteger(leaveId) || leaveId <= 0) return res.status(400).json({ message: 'Invalid leave request ID' });
  const { status, review_remarks } = req.body || {};
  if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ message: 'Status must be approved or rejected' });

  try {
    const existing = await pool.query(`SELECT * FROM faculty_leave_requests WHERE id = $1`, [leaveId]);
    if (existing.rows.length === 0) return res.status(404).json({ message: 'Leave request not found' });
    const leave = existing.rows[0];
    if (leave.status !== 'pending') return res.status(409).json({ message: `Leave request is already ${leave.status}` });

    const updated = await pool.query(
      `UPDATE faculty_leave_requests
       SET status = $1, reviewed_by = $2, review_remarks = $3, reviewed_at = NOW(), updated_at = NOW()
       WHERE id = $4 RETURNING *`,
      [status, req.user.id, review_remarks ? String(review_remarks).trim() : null, leaveId]
    );

    await logDirectorAudit(req.user.id, leave.department_id, `leave_${status}`, 'faculty_leave_requests', leaveId, {
      teacher_id: leave.teacher_id,
      review_remarks: review_remarks || null,
    });

    await pool.query(
      `INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, $4)`,
      [
        leave.teacher_id,
        `Leave Request ${status === 'approved' ? 'Approved' : 'Rejected'}`,
        `Your ${leave.leave_type} leave (${String(leave.from_date).slice(0, 10)} to ${String(leave.to_date).slice(0, 10)}) was ${status} by Director.${review_remarks ? ` Remarks: ${review_remarks}` : ''}`,
        status === 'approved' ? 'success' : 'warning',
      ]
    );

    res.json({ message: `Leave request ${status}`, leave: updated.rows[0] });
  } catch (err) {
    console.error('PATCH /api/director/approvals/leaves/:id error:', err);
    res.status(500).json({ message: 'Failed to update leave request' });
  }
});

/**
 * GET /api/director/reports/:type
 */
router.get('/reports/:type', async (req, res) => {
  const reportType = req.params.type;
  const allowed = ['overview', 'comparison', 'students', 'workload', 'attendance', 'performance', 'exams', 'fees', 'approvals', 'infrastructure'];
  if (!allowed.includes(reportType)) return res.status(400).json({ message: 'Invalid report type' });

  try {
    let rows = [];
    if (reportType === 'overview' || reportType === 'comparison') {
      rows = (await pool.query(
        `SELECT d.code, d.name, COUNT(DISTINCT sp.user_id)::int AS students, COUNT(DISTINCT tp.user_id)::int AS faculty,
                ROUND(COUNT(a.id) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(a.id), 0), 1)::float AS attendance_pct
         FROM departments d
         LEFT JOIN student_profiles sp ON sp.department_id = d.id
         LEFT JOIN teacher_profiles tp ON tp.department_id = d.id
         LEFT JOIN attendance a ON a.department_id = d.id
         GROUP BY d.id, d.code, d.name ORDER BY d.code`
      )).rows;
    } else if (reportType === 'students' || reportType === 'attendance' || reportType === 'performance') {
      rows = (await pool.query(
        `SELECT d.code AS dept, sp.roll_number, u.name, sp.semester,
                ROUND(COUNT(a.id) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(a.id), 0), 1)::float AS attendance_pct,
                ex.avg_pct::float AS published_exam_avg_pct
         FROM student_profiles sp
         JOIN users u ON u.id = sp.user_id
         JOIN departments d ON d.id = sp.department_id
         LEFT JOIN attendance a ON a.student_id = sp.user_id
         LEFT JOIN (
           SELECT er.student_id, ROUND(AVG(CASE WHEN e.max_marks > 0 THEN (er.marks_obtained::numeric / e.max_marks) * 100 ELSE NULL END), 1) AS avg_pct
           FROM exam_results er JOIN examinations e ON e.id = er.exam_id
           WHERE e.results_published = true AND er.marks_obtained IS NOT NULL GROUP BY er.student_id
         ) ex ON ex.student_id = sp.user_id
         GROUP BY d.code, sp.roll_number, u.name, sp.semester, ex.avg_pct ORDER BY d.code, sp.semester, sp.roll_number`
      )).rows;
    } else if (reportType === 'workload') {
      rows = (await pool.query(
        `SELECT d.code AS dept, tp.employee_id, u.name, tp.designation, COUNT(t.id)::int AS weekly_slots
         FROM teacher_profiles tp JOIN users u ON u.id = tp.user_id JOIN departments d ON d.id = tp.department_id
         LEFT JOIN timetable t ON t.teacher_id = u.id
         GROUP BY d.code, tp.employee_id, u.name, tp.designation ORDER BY d.code, weekly_slots DESC`
      )).rows;
    } else if (reportType === 'exams') {
      rows = (await pool.query(
        `SELECT d.code AS dept, e.title, e.subject, e.semester, e.exam_date, e.results_published
         FROM examinations e JOIN departments d ON d.id = e.department_id ORDER BY e.exam_date DESC`
      )).rows;
    } else if (reportType === 'fees') {
      rows = (await pool.query(
        `SELECT d.code AS dept, d.name, COALESCE(SUM(fp.amount_paid), 0)::float AS collected
         FROM departments d
         LEFT JOIN student_profiles sp ON sp.department_id = d.id
         LEFT JOIN fee_payments fp ON fp.student_id = sp.user_id
         GROUP BY d.id, d.code, d.name ORDER BY d.code`
      )).rows;
    } else if (reportType === 'approvals') {
      rows = (await pool.query(
        `SELECT d.code AS dept, u.name AS teacher, fl.leave_type, fl.from_date, fl.to_date, fl.status
         FROM faculty_leave_requests fl JOIN users u ON u.id = fl.teacher_id JOIN departments d ON d.id = fl.department_id
         ORDER BY fl.created_at DESC`
      )).rows;
    } else if (reportType === 'infrastructure') {
      rows = (await pool.query(
        `SELECT t.room, d.code AS dept, COUNT(*)::int AS scheduled_slots
         FROM timetable t JOIN departments d ON d.id = t.department_id
         WHERE t.room IS NOT NULL AND TRIM(t.room) <> ''
         GROUP BY t.room, d.code ORDER BY scheduled_slots DESC`
      )).rows;
    }

    res.json({ report_type: reportType, generated_at: new Date().toISOString(), rows });
  } catch (err) {
    console.error('GET /api/director/reports error:', err);
    res.status(500).json({ message: 'Failed to generate Director report' });
  }
});

/**
 * GET /api/director/profile & PATCH /api/director/profile
 */
router.get('/profile', async (req, res) => {
  try {
    const userRes = await pool.query(`SELECT id, name, email, role FROM users WHERE id = $1`, [req.user.id]);
    if (userRes.rows.length === 0) return res.status(404).json({ message: 'User not found' });
    const profRes = await pool.query(`SELECT employee_id, designation, phone, office_location FROM director_profiles WHERE user_id = $1`, [req.user.id]);

    res.json({
      profile: {
        ...userRes.rows[0],
        employee_id: profRes.rows[0]?.employee_id || 'DIR-001',
        designation: profRes.rows[0]?.designation || 'Director',
        phone: profRes.rows[0]?.phone || '',
        office_location: profRes.rows[0]?.office_location || '',
      },
    });
  } catch (err) {
    console.error('GET /api/director/profile error:', err);
    res.status(500).json({ message: 'Failed to load Director profile' });
  }
});

router.patch('/profile', async (req, res) => {
  try {
    const protectedFields = ['employee_id', 'designation', 'role', 'email', 'name'];
    const attempted = protectedFields.filter((f) => req.body[f] !== undefined);
    if (attempted.length > 0) {
      return res.status(403).json({ message: `Cannot modify protected profile field(s): ${attempted.join(', ')}` });
    }
    const { phone, office_location } = req.body || {};
    if (phone !== undefined && phone !== '' && !/^[0-9+\-\s()]{7,20}$/.test(String(phone).trim())) {
      return res.status(400).json({ message: 'Invalid phone number format' });
    }
    const cleanPhone = phone !== undefined ? String(phone).trim() : null;
    const cleanOffice = office_location !== undefined ? String(office_location).trim().slice(0, 150) : null;

    const up = await pool.query(
      `INSERT INTO director_profiles (user_id, phone, office_location)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id) DO UPDATE
       SET phone = COALESCE($2, director_profiles.phone),
           office_location = COALESCE($3, director_profiles.office_location),
           updated_at = NOW()
       RETURNING user_id, employee_id, designation, phone, office_location`,
      [req.user.id, cleanPhone, cleanOffice]
    );
    res.json({ message: 'Profile updated', profile: up.rows[0] });
  } catch (err) {
    console.error('PATCH /api/director/profile error:', err);
    res.status(500).json({ message: 'Failed to update Director profile' });
  }
});

module.exports = router;
