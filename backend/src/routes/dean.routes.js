const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { protect, authorize } = require('../middleware/auth.middleware');

/**
 * Resolve the authenticated Dean's authorized department IDs strictly from DB.
 * If dean_departments rows exist for this dean, scope strictly to those IDs.
 * Otherwise, defaults to all departments in the institution.
 * Never trusts department_id from frontend without validating against this list.
 */
async function getDeanDepartmentIds(deanId, runner = pool) {
  const assigned = await runner.query(
    `SELECT department_id FROM dean_departments WHERE dean_id = $1 ORDER BY department_id`,
    [deanId]
  );
  if (assigned.rows.length > 0) {
    return assigned.rows.map((r) => r.department_id);
  }
  const all = await runner.query(`SELECT id FROM departments ORDER BY id`);
  return all.rows.map((r) => r.id);
}

/**
 * Validate optional ?department_id query param against Dean's allowed scope.
 * Returns { errorStatus, errorMsg, deptIds }.
 */
function resolveRequestedDepts(rawDeptId, allowedDeptIds) {
  if (rawDeptId === undefined || rawDeptId === null || rawDeptId === '') {
    return { deptIds: allowedDeptIds };
  }
  const parsed = Number(rawDeptId);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return { errorStatus: 400, errorMsg: 'Invalid department_id' };
  }
  if (!allowedDeptIds.includes(parsed)) {
    return { errorStatus: 403, errorMsg: 'Department is outside your Dean authorization scope' };
  }
  return { deptIds: [parsed] };
}

async function logDeanAudit(deanId, departmentId, action, targetType, targetId, details, runner = pool) {
  await runner.query(
    `INSERT INTO dean_audit_logs (dean_id, department_id, action, target_type, target_id, details)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [deanId, departmentId || null, action, targetType, targetId || null, details ? JSON.stringify(details) : null]
  );
}

// Least-privilege Dean authorization (separate from super_admin and director)
router.use(protect, authorize('dean'));

/**
 * GET /api/dean/dashboard
 */
router.get('/dashboard', async (req, res) => {
  try {
    const allowedDeptIds = await getDeanDepartmentIds(req.user.id);
    if (allowedDeptIds.length === 0) {
      return res.json({ stats: {}, departments: [], upcoming_exams: [], recent_activities: [] });
    }

    const [
      deptSummaryRes,
      hodCountRes,
      attOverallRes,
      perfOverallRes,
      upcomingExamsRes,
      pendingLeavesRes,
      activitiesRes,
    ] = await Promise.all([
      pool.query(
        `SELECT d.id, d.name, d.code,
                COUNT(DISTINCT sp.user_id)::int AS students,
                COUNT(DISTINCT tp.user_id)::int AS faculty,
                ROUND(COUNT(a.id) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(a.id), 0), 1)::float AS attendance_pct
         FROM departments d
         LEFT JOIN student_profiles sp ON sp.department_id = d.id
         LEFT JOIN teacher_profiles tp ON tp.department_id = d.id
         LEFT JOIN attendance a ON a.department_id = d.id
         WHERE d.id = ANY($1)
         GROUP BY d.id, d.name, d.code
         ORDER BY d.name ASC`,
        [allowedDeptIds]
      ),
      pool.query(
        `SELECT COUNT(DISTINCT u.id)::int AS hod_count
         FROM users u
         JOIN teacher_profiles tp ON tp.user_id = u.id
         WHERE u.role = 'hod' AND tp.department_id = ANY($1)`,
        [allowedDeptIds]
      ),
      pool.query(
        `SELECT ROUND(COUNT(*) FILTER (WHERE status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(*), 0), 1)::float AS avg_pct
         FROM attendance WHERE department_id = ANY($1)`,
        [allowedDeptIds]
      ),
      pool.query(
        `SELECT ROUND(AVG(CASE WHEN e.max_marks > 0 THEN (er.marks_obtained::numeric / e.max_marks) * 100 ELSE NULL END), 1)::float AS avg_pct
         FROM exam_results er
         JOIN examinations e ON e.id = er.exam_id
         WHERE e.department_id = ANY($1) AND e.results_published = true AND er.marks_obtained IS NOT NULL`,
        [allowedDeptIds]
      ),
      pool.query(
        `SELECT e.id, e.title, e.subject, e.semester, e.exam_date, e.exam_type, d.code AS dept_code
         FROM examinations e
         JOIN departments d ON d.id = e.department_id
         WHERE e.department_id = ANY($1) AND e.exam_date >= CURRENT_DATE
         ORDER BY e.exam_date ASC LIMIT 10`,
        [allowedDeptIds]
      ),
      pool.query(
        `SELECT COUNT(*)::int AS pending_leaves
         FROM faculty_leave_requests
         WHERE department_id = ANY($1) AND status = 'pending'`,
        [allowedDeptIds]
      ),
      pool.query(
        `SELECT 'notice' AS type, title AS description, created_at FROM notices WHERE department_id = ANY($1) OR department_id IS NULL
         UNION ALL
         SELECT 'exam' AS type, title || ' (' || subject || ')' AS description, created_at FROM examinations WHERE department_id = ANY($1)
         ORDER BY created_at DESC LIMIT 10`,
        [allowedDeptIds]
      ),
    ]);

    const depts = deptSummaryRes.rows;
    const totalStudents = depts.reduce((s, d) => s + d.students, 0);
    const totalFaculty = depts.reduce((s, d) => s + d.faculty, 0);

    res.json({
      stats: {
        total_departments: depts.length,
        total_hods: hodCountRes.rows[0]?.hod_count || 0,
        total_faculty: totalFaculty,
        total_students: totalStudents,
        overall_attendance_pct: attOverallRes.rows[0]?.avg_pct ?? null,
        academic_performance_pct: perfOverallRes.rows[0]?.avg_pct ?? null,
        upcoming_exams_count: upcomingExamsRes.rows.length,
        pending_approvals_count: pendingLeavesRes.rows[0]?.pending_leaves || 0,
      },
      departments: depts,
      upcoming_exams: upcomingExamsRes.rows,
      recent_activities: activitiesRes.rows,
    });
  } catch (err) {
    console.error('GET /api/dean/dashboard error:', err);
    res.status(500).json({ message: 'Failed to load Dean dashboard' });
  }
});

/**
 * GET /api/dean/departments
 */
router.get('/departments', async (req, res) => {
  try {
    const allowedDeptIds = await getDeanDepartmentIds(req.user.id);
    const result = await pool.query(
      `SELECT d.id, d.name, d.code,
              COUNT(DISTINCT sp.user_id)::int AS students_count,
              COUNT(DISTINCT tp.user_id)::int AS faculty_count,
              ROUND(COUNT(a.id) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(a.id), 0), 1)::float AS attendance_pct,
              hod.hod_name, hod.hod_email,
              ex.avg_exam_pct::float AS published_exam_avg_pct
       FROM departments d
       LEFT JOIN student_profiles sp ON sp.department_id = d.id
       LEFT JOIN teacher_profiles tp ON tp.department_id = d.id
       LEFT JOIN attendance a ON a.department_id = d.id
       LEFT JOIN (
         SELECT tp_h.department_id, u_h.name AS hod_name, u_h.email AS hod_email
         FROM users u_h
         JOIN teacher_profiles tp_h ON tp_h.user_id = u_h.id
         WHERE u_h.role = 'hod'
       ) hod ON hod.department_id = d.id
       LEFT JOIN (
         SELECT e.department_id,
                ROUND(AVG(CASE WHEN e.max_marks > 0 THEN (er.marks_obtained::numeric / e.max_marks) * 100 ELSE NULL END), 1) AS avg_exam_pct
         FROM examinations e
         JOIN exam_results er ON er.exam_id = e.id
         WHERE e.results_published = true AND er.marks_obtained IS NOT NULL
         GROUP BY e.department_id
       ) ex ON ex.department_id = d.id
       WHERE d.id = ANY($1)
       GROUP BY d.id, d.name, d.code, hod.hod_name, hod.hod_email, ex.avg_exam_pct
       ORDER BY d.name ASC`,
      [allowedDeptIds]
    );

    res.json({ departments: result.rows });
  } catch (err) {
    console.error('GET /api/dean/departments error:', err);
    res.status(500).json({ message: 'Failed to load departments' });
  }
});

/**
 * GET /api/dean/hods
 */
router.get('/hods', async (req, res) => {
  try {
    const allowedDeptIds = await getDeanDepartmentIds(req.user.id);
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, tp.employee_id, tp.designation, tp.phone,
              d.id AS department_id, d.name AS department_name, d.code AS dept_code,
              COALESCE(tt.weekly_slots, 0)::int AS weekly_slots,
              COALESCE(att.classes_marked, 0)::int AS classes_marked,
              COALESCE(lv.reviewed_leaves, 0)::int AS leaves_reviewed
       FROM users u
       JOIN teacher_profiles tp ON tp.user_id = u.id
       JOIN departments d ON d.id = tp.department_id
       LEFT JOIN (
         SELECT teacher_id, COUNT(*) AS weekly_slots FROM timetable GROUP BY teacher_id
       ) tt ON tt.teacher_id = u.id
       LEFT JOIN (
         SELECT marked_by, COUNT(DISTINCT (date, subject, semester, section)) AS classes_marked FROM attendance GROUP BY marked_by
       ) att ON att.marked_by = u.id
       LEFT JOIN (
         SELECT reviewed_by, COUNT(*) AS reviewed_leaves FROM faculty_leave_requests GROUP BY reviewed_by
       ) lv ON lv.reviewed_by = u.id
       WHERE u.role = 'hod' AND tp.department_id = ANY($1)
       ORDER BY d.name ASC, u.name ASC`,
      [allowedDeptIds]
    );

    res.json({ hods: result.rows });
  } catch (err) {
    console.error('GET /api/dean/hods error:', err);
    res.status(500).json({ message: 'Failed to load HODs' });
  }
});

/**
 * GET /api/dean/faculty
 */
router.get('/faculty', async (req, res) => {
  try {
    const allowedDeptIds = await getDeanDepartmentIds(req.user.id);
    const scope = resolveRequestedDepts(req.query.department_id, allowedDeptIds);
    if (scope.errorStatus) return res.status(scope.errorStatus).json({ message: scope.errorMsg });

    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, tp.employee_id, tp.designation, tp.phone,
              d.id AS department_id, d.name AS department_name, d.code AS dept_code,
              COALESCE(tt.weekly_slots, 0)::int AS weekly_slots,
              COALESCE(tt.subject_count, 0)::int AS subject_count,
              COALESCE(att.classes_marked, 0)::int AS classes_marked
       FROM teacher_profiles tp
       JOIN users u ON u.id = tp.user_id
       JOIN departments d ON d.id = tp.department_id
       LEFT JOIN (
         SELECT teacher_id, COUNT(*) AS weekly_slots, COUNT(DISTINCT subject) AS subject_count
         FROM timetable GROUP BY teacher_id
       ) tt ON tt.teacher_id = u.id
       LEFT JOIN (
         SELECT marked_by, COUNT(DISTINCT (date, subject, semester, section)) AS classes_marked
         FROM attendance GROUP BY marked_by
       ) att ON att.marked_by = u.id
       WHERE tp.department_id = ANY($1)
       ORDER BY d.code ASC, u.name ASC`,
      [scope.deptIds]
    );

    res.json({ faculty: result.rows });
  } catch (err) {
    console.error('GET /api/dean/faculty error:', err);
    res.status(500).json({ message: 'Failed to load faculty directory' });
  }
});

/**
 * GET /api/dean/students
 */
router.get('/students', async (req, res) => {
  try {
    const allowedDeptIds = await getDeanDepartmentIds(req.user.id);
    const scope = resolveRequestedDepts(req.query.department_id, allowedDeptIds);
    if (scope.errorStatus) return res.status(scope.errorStatus).json({ message: scope.errorMsg });

    const params = [scope.deptIds];
    const conds = ['sp.department_id = ANY($1)'];
    if (req.query.semester) {
      const sem = Number(req.query.semester);
      if (!Number.isInteger(sem) || sem < 1 || sem > 8) {
        return res.status(400).json({ message: 'Semester must be between 1 and 8' });
      }
      params.push(sem);
      conds.push(`sp.semester = $${params.length}`);
    }
    if (req.query.section) {
      params.push(String(req.query.section).trim());
      conds.push(`sp.section = $${params.length}`);
    }

    const result = await pool.query(
      `SELECT u.id, u.name, sp.roll_number, sp.semester, sp.section, sp.batch,
              d.id AS department_id, d.code AS dept_code, d.name AS department_name,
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
       LEFT JOIN (
         SELECT student_id, COUNT(*) AS total_classes,
                COUNT(*) FILTER (WHERE status IN ('present', 'late')) AS present_classes
         FROM attendance GROUP BY student_id
       ) att ON att.student_id = u.id
       LEFT JOIN (
         SELECT er.student_id, COUNT(*) AS exams_count,
                ROUND(AVG(CASE WHEN e.max_marks > 0 THEN (er.marks_obtained::numeric / e.max_marks) * 100 ELSE NULL END), 1) AS avg_pct
         FROM exam_results er
         JOIN examinations e ON e.id = er.exam_id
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
      at_risk:
        (st.attendance_pct !== null && st.attendance_pct < 75) ||
        (st.published_avg_pct !== null && st.published_avg_pct < 40),
    }));

    res.json({ students });
  } catch (err) {
    console.error('GET /api/dean/students error:', err);
    res.status(500).json({ message: 'Failed to load students' });
  }
});

/**
 * GET /api/dean/academics
 */
router.get('/academics', async (req, res) => {
  try {
    const allowedDeptIds = await getDeanDepartmentIds(req.user.id);
    const [deptProgressRes, assignmentsRes, resourcesRes] = await Promise.all([
      pool.query(
        `SELECT d.id AS department_id, d.name AS department_name, d.code AS dept_code,
                COUNT(DISTINCT c.id)::int AS courses_count,
                COUNT(DISTINCT su.id)::int AS total_units,
                COUNT(DISTINCT su.id) FILTER (WHERE su.status = 'completed')::int AS completed_units,
                ROUND(COUNT(DISTINCT su.id) FILTER (WHERE su.status = 'completed') * 100.0 / NULLIF(COUNT(DISTINCT su.id), 0), 1)::float AS syllabus_pct
         FROM departments d
         LEFT JOIN courses c ON c.department_id = d.id
         LEFT JOIN syllabus_units su ON su.department_id = d.id
         WHERE d.id = ANY($1)
         GROUP BY d.id, d.name, d.code
         ORDER BY d.name ASC`,
        [allowedDeptIds]
      ),
      pool.query(
        `SELECT d.code AS dept_code, COUNT(a.id)::int AS assignments_count
         FROM departments d
         LEFT JOIN assignments a ON a.department_id = d.id
         WHERE d.id = ANY($1)
         GROUP BY d.code ORDER BY d.code`,
        [allowedDeptIds]
      ),
      pool.query(
        `SELECT d.code AS dept_code,
                (SELECT COUNT(*)::int FROM study_materials sm WHERE sm.department_id = d.id) AS materials_count,
                (SELECT COUNT(*)::int FROM previous_year_papers py WHERE py.department_id = d.id) AS papers_count,
                (SELECT COUNT(*)::int FROM important_questions iq WHERE iq.department_id = d.id) AS questions_count
         FROM departments d
         WHERE d.id = ANY($1)
         ORDER BY d.code`,
        [allowedDeptIds]
      ),
    ]);

    res.json({
      department_progress: deptProgressRes.rows,
      assignments_by_dept: assignmentsRes.rows,
      resources_by_dept: resourcesRes.rows,
    });
  } catch (err) {
    console.error('GET /api/dean/academics error:', err);
    res.status(500).json({ message: 'Failed to load academic monitoring' });
  }
});

/**
 * GET /api/dean/exams
 */
router.get('/exams', async (req, res) => {
  try {
    const allowedDeptIds = await getDeanDepartmentIds(req.user.id);
    const scope = resolveRequestedDepts(req.query.department_id, allowedDeptIds);
    if (scope.errorStatus) return res.status(scope.errorStatus).json({ message: scope.errorMsg });

    const [examsRes, perfRes] = await Promise.all([
      pool.query(
        `SELECT e.id, e.department_id, d.code AS dept_code, d.name AS department_name,
                e.title, e.subject, e.semester, e.exam_date, e.start_time, e.end_time,
                e.max_marks, e.exam_type, e.results_published
         FROM examinations e
         JOIN departments d ON d.id = e.department_id
         WHERE e.department_id = ANY($1)
         ORDER BY e.exam_date DESC`,
        [scope.deptIds]
      ),
      pool.query(
        `SELECT d.code AS dept_code, e.subject, e.semester,
                COUNT(er.id)::int AS graded_students,
                COUNT(er.id) FILTER (WHERE e.max_marks > 0 AND (er.marks_obtained::numeric / e.max_marks) * 100 >= 40)::int AS passed_students,
                ROUND(AVG(CASE WHEN e.max_marks > 0 THEN (er.marks_obtained::numeric / e.max_marks) * 100 ELSE NULL END), 1)::float AS avg_pct
         FROM examinations e
         JOIN departments d ON d.id = e.department_id
         JOIN exam_results er ON er.exam_id = e.id
         WHERE e.department_id = ANY($1) AND e.results_published = true AND er.marks_obtained IS NOT NULL
         GROUP BY d.code, e.subject, e.semester
         ORDER BY d.code, e.semester, e.subject`,
        [scope.deptIds]
      ),
    ]);

    const published = examsRes.rows.filter((e) => e.results_published).length;
    res.json({
      exams: examsRes.rows,
      published_count: published,
      unpublished_count: examsRes.rows.length - published,
      subject_performance: perfRes.rows,
    });
  } catch (err) {
    console.error('GET /api/dean/exams error:', err);
    res.status(500).json({ message: 'Failed to load examination analytics' });
  }
});

/**
 * GET /api/dean/timetable
 */
router.get('/timetable', async (req, res) => {
  try {
    const allowedDeptIds = await getDeanDepartmentIds(req.user.id);
    const scope = resolveRequestedDepts(req.query.department_id, allowedDeptIds);
    if (scope.errorStatus) return res.status(scope.errorStatus).json({ message: scope.errorMsg });

    const [entriesRes, workloadRes, conflictsRes] = await Promise.all([
      pool.query(
        `SELECT t.id, t.department_id, d.code AS dept_code, t.semester, t.section,
                t.day, t.start_time, t.end_time, t.subject, t.room, u.name AS teacher_name
         FROM timetable t
         JOIN departments d ON d.id = t.department_id
         LEFT JOIN users u ON u.id = t.teacher_id
         WHERE t.department_id = ANY($1)
         ORDER BY d.code, t.semester, t.day, t.start_time LIMIT 200`,
        [scope.deptIds]
      ),
      pool.query(
        `SELECT u.id AS teacher_id, u.name AS teacher_name, d.code AS dept_code,
                COUNT(t.id)::int AS total_slots,
                COALESCE(SUM(EXTRACT(EPOCH FROM (t.end_time - t.start_time)) / 3600.0), 0)::float AS weekly_hours
         FROM teacher_profiles tp
         JOIN users u ON u.id = tp.user_id
         JOIN departments d ON d.id = tp.department_id
         LEFT JOIN timetable t ON t.teacher_id = u.id
         WHERE tp.department_id = ANY($1)
         GROUP BY u.id, u.name, d.code
         ORDER BY total_slots DESC, u.name ASC`,
        [scope.deptIds]
      ),
      pool.query(
        `SELECT a.id AS entry_a_id, b.id AS entry_b_id, a.day, u.name AS teacher_name, d.code AS dept_code,
                a.subject AS a_subject, b.subject AS b_subject
         FROM timetable a
         JOIN timetable b ON a.id < b.id AND a.teacher_id = b.teacher_id AND a.day = b.day
           AND a.start_time < b.end_time AND b.start_time < a.end_time
         JOIN users u ON u.id = a.teacher_id
         JOIN departments d ON d.id = a.department_id
         WHERE a.department_id = ANY($1)`,
        [scope.deptIds]
      ),
    ]);

    res.json({
      entries: entriesRes.rows,
      workload: workloadRes.rows,
      conflicts: conflictsRes.rows,
    });
  } catch (err) {
    console.error('GET /api/dean/timetable error:', err);
    res.status(500).json({ message: 'Failed to load timetable & workload' });
  }
});

/**
 * GET /api/dean/leaves & PATCH /api/dean/leaves/:id
 */
router.get('/leaves', async (req, res) => {
  try {
    const allowedDeptIds = await getDeanDepartmentIds(req.user.id);
    const scope = resolveRequestedDepts(req.query.department_id, allowedDeptIds);
    if (scope.errorStatus) return res.status(scope.errorStatus).json({ message: scope.errorMsg });

    const result = await pool.query(
      `SELECT fl.*, u.name AS teacher_name, d.code AS dept_code, d.name AS department_name,
              tp.employee_id, rev.name AS reviewer_name
       FROM faculty_leave_requests fl
       JOIN users u ON u.id = fl.teacher_id
       JOIN departments d ON d.id = fl.department_id
       LEFT JOIN teacher_profiles tp ON tp.user_id = fl.teacher_id
       LEFT JOIN users rev ON rev.id = fl.reviewed_by
       WHERE fl.department_id = ANY($1)
       ORDER BY CASE WHEN fl.status = 'pending' THEN 0 ELSE 1 END, fl.created_at DESC`,
      [scope.deptIds]
    );
    res.json({ leaves: result.rows });
  } catch (err) {
    console.error('GET /api/dean/leaves error:', err);
    res.status(500).json({ message: 'Failed to load leave requests' });
  }
});

router.patch('/leaves/:id', async (req, res) => {
  const leaveId = Number(req.params.id);
  if (!Number.isInteger(leaveId) || leaveId <= 0) {
    return res.status(400).json({ message: 'Invalid leave request ID' });
  }
  const { status, review_remarks } = req.body || {};
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'Status must be approved or rejected' });
  }

  try {
    const allowedDeptIds = await getDeanDepartmentIds(req.user.id);
    const existing = await pool.query(`SELECT * FROM faculty_leave_requests WHERE id = $1`, [leaveId]);
    if (existing.rows.length === 0) return res.status(404).json({ message: 'Leave request not found' });

    const leave = existing.rows[0];
    if (!allowedDeptIds.includes(leave.department_id)) {
      return res.status(403).json({ message: 'Leave request is outside your Dean authorization scope' });
    }
    if (leave.status !== 'pending') {
      return res.status(409).json({ message: `Leave request is already ${leave.status}` });
    }

    const updated = await pool.query(
      `UPDATE faculty_leave_requests
       SET status = $1, reviewed_by = $2, review_remarks = $3, reviewed_at = NOW(), updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [status, req.user.id, review_remarks ? String(review_remarks).trim() : null, leaveId]
    );

    await logDeanAudit(req.user.id, leave.department_id, `leave_${status}`, 'faculty_leave_requests', leaveId, {
      teacher_id: leave.teacher_id,
      review_remarks: review_remarks || null,
    });

    await pool.query(
      `INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, $4)`,
      [
        leave.teacher_id,
        `Leave Request ${status === 'approved' ? 'Approved' : 'Rejected'}`,
        `Your ${leave.leave_type} leave (${String(leave.from_date).slice(0, 10)} to ${String(leave.to_date).slice(0, 10)}) was ${status} by Dean.${review_remarks ? ` Remarks: ${review_remarks}` : ''}`,
        status === 'approved' ? 'success' : 'warning',
      ]
    );

    res.json({ message: `Leave request ${status}`, leave: updated.rows[0] });
  } catch (err) {
    console.error('PATCH /api/dean/leaves/:id error:', err);
    res.status(500).json({ message: 'Failed to review leave request' });
  }
});

/**
 * GET /api/dean/reports/:type
 */
router.get('/reports/:type', async (req, res) => {
  const reportType = req.params.type;
  const allowed = ['comparison', 'attendance', 'performance', 'workload', 'exams', 'risk'];
  if (!allowed.includes(reportType)) {
    return res.status(400).json({ message: 'Invalid report type' });
  }

  try {
    const allowedDeptIds = await getDeanDepartmentIds(req.user.id);
    const scope = resolveRequestedDepts(req.query.department_id, allowedDeptIds);
    if (scope.errorStatus) return res.status(scope.errorStatus).json({ message: scope.errorMsg });

    let rows = [];
    if (reportType === 'comparison') {
      const r = await pool.query(
        `SELECT d.code, d.name, COUNT(DISTINCT sp.user_id)::int AS students, COUNT(DISTINCT tp.user_id)::int AS faculty,
                ROUND(COUNT(a.id) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(a.id), 0), 1)::float AS attendance_pct
         FROM departments d
         LEFT JOIN student_profiles sp ON sp.department_id = d.id
         LEFT JOIN teacher_profiles tp ON tp.department_id = d.id
         LEFT JOIN attendance a ON a.department_id = d.id
         WHERE d.id = ANY($1)
         GROUP BY d.id, d.code, d.name ORDER BY d.code`,
        [scope.deptIds]
      );
      rows = r.rows;
    } else if (reportType === 'attendance') {
      const r = await pool.query(
        `SELECT d.code AS dept, sp.roll_number, u.name, sp.semester, sp.section,
                COUNT(*) FILTER (WHERE a.status IN ('present', 'late'))::int AS present,
                COUNT(a.id)::int AS total,
                ROUND(COUNT(*) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(a.id), 0), 1)::float AS attendance_pct
         FROM student_profiles sp
         JOIN users u ON u.id = sp.user_id
         JOIN departments d ON d.id = sp.department_id
         LEFT JOIN attendance a ON a.student_id = sp.user_id
         WHERE sp.department_id = ANY($1)
         GROUP BY d.code, sp.roll_number, u.name, sp.semester, sp.section
         ORDER BY d.code, sp.semester, sp.roll_number`,
        [scope.deptIds]
      );
      rows = r.rows;
    } else if (reportType === 'performance' || reportType === 'risk') {
      const r = await pool.query(
        `SELECT d.code AS dept, sp.roll_number, u.name, sp.semester,
                ROUND(COUNT(*) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(a.id), 0), 1)::float AS attendance_pct,
                ex.avg_pct::float AS published_exam_avg_pct
         FROM student_profiles sp
         JOIN users u ON u.id = sp.user_id
         JOIN departments d ON d.id = sp.department_id
         LEFT JOIN attendance a ON a.student_id = sp.user_id
         LEFT JOIN (
           SELECT er.student_id, ROUND(AVG(CASE WHEN e.max_marks > 0 THEN (er.marks_obtained::numeric / e.max_marks) * 100 ELSE NULL END), 1) AS avg_pct
           FROM exam_results er JOIN examinations e ON e.id = er.exam_id
           WHERE e.results_published = true AND er.marks_obtained IS NOT NULL
           GROUP BY er.student_id
         ) ex ON ex.student_id = sp.user_id
         WHERE sp.department_id = ANY($1)
         GROUP BY d.code, sp.roll_number, u.name, sp.semester, ex.avg_pct
         ORDER BY d.code, sp.semester, sp.roll_number`,
        [scope.deptIds]
      );
      rows = reportType === 'risk'
        ? r.rows.filter((x) => (x.attendance_pct !== null && x.attendance_pct < 75) || (x.published_exam_avg_pct !== null && x.published_exam_avg_pct < 40))
        : r.rows;
    } else if (reportType === 'workload') {
      const r = await pool.query(
        `SELECT d.code AS dept, tp.employee_id, u.name, tp.designation, COUNT(t.id)::int AS weekly_slots
         FROM teacher_profiles tp
         JOIN users u ON u.id = tp.user_id
         JOIN departments d ON d.id = tp.department_id
         LEFT JOIN timetable t ON t.teacher_id = u.id
         WHERE tp.department_id = ANY($1)
         GROUP BY d.code, tp.employee_id, u.name, tp.designation
         ORDER BY d.code, weekly_slots DESC`,
        [scope.deptIds]
      );
      rows = r.rows;
    } else if (reportType === 'exams') {
      const r = await pool.query(
        `SELECT d.code AS dept, e.title, e.subject, e.semester, e.exam_date, e.results_published
         FROM examinations e
         JOIN departments d ON d.id = e.department_id
         WHERE e.department_id = ANY($1)
         ORDER BY e.exam_date DESC`,
        [scope.deptIds]
      );
      rows = r.rows;
    }

    res.json({ report_type: reportType, generated_at: new Date().toISOString(), rows });
  } catch (err) {
    console.error('GET /api/dean/reports error:', err);
    res.status(500).json({ message: 'Failed to generate Dean report' });
  }
});

/**
 * GET /api/dean/profile & PATCH /api/dean/profile
 */
router.get('/profile', async (req, res) => {
  try {
    const userRes = await pool.query(`SELECT id, name, email, role FROM users WHERE id = $1`, [req.user.id]);
    if (userRes.rows.length === 0) return res.status(404).json({ message: 'User not found' });

    const profRes = await pool.query(`SELECT employee_id, designation, phone, office_location FROM dean_profiles WHERE user_id = $1`, [req.user.id]);
    const assignedDepts = await getDeanDepartmentIds(req.user.id);
    const deptNamesRes = await pool.query(`SELECT id, name, code FROM departments WHERE id = ANY($1) ORDER BY name`, [assignedDepts]);

    res.json({
      profile: {
        ...userRes.rows[0],
        employee_id: profRes.rows[0]?.employee_id || 'DEAN-001',
        designation: profRes.rows[0]?.designation || 'Dean of Academics',
        phone: profRes.rows[0]?.phone || '',
        office_location: profRes.rows[0]?.office_location || '',
        assigned_departments: deptNamesRes.rows,
      },
    });
  } catch (err) {
    console.error('GET /api/dean/profile error:', err);
    res.status(500).json({ message: 'Failed to load Dean profile' });
  }
});

router.patch('/profile', async (req, res) => {
  try {
    const protectedFields = ['employee_id', 'designation', 'role', 'email', 'name', 'department_id', 'assigned_departments'];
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
      `INSERT INTO dean_profiles (user_id, phone, office_location)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id) DO UPDATE
       SET phone = COALESCE($2, dean_profiles.phone),
           office_location = COALESCE($3, dean_profiles.office_location),
           updated_at = NOW()
       RETURNING user_id, employee_id, designation, phone, office_location`,
      [req.user.id, cleanPhone, cleanOffice]
    );

    res.json({ message: 'Profile updated', profile: up.rows[0] });
  } catch (err) {
    console.error('PATCH /api/dean/profile error:', err);
    res.status(500).json({ message: 'Failed to update Dean profile' });
  }
});

module.exports = router;
