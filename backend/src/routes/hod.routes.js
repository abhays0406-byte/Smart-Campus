const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { protect, authorize } = require('../middleware/auth.middleware');

/**
 * Resolve the authenticated HOD's authorized department strictly from DB.
 * Never trusts department_id from request query/body.
 */
async function getHodContext(userId, runner = pool) {
  const res = await runner.query(
    `SELECT u.id, u.name, u.email, u.role,
            tp.employee_id, tp.designation, tp.phone, tp.joining_date,
            tp.department_id, d.name AS department_name, d.code AS dept_code
     FROM users u
     JOIN teacher_profiles tp ON tp.user_id = u.id
     JOIN departments d ON d.id = tp.department_id
     WHERE u.id = $1`,
    [userId]
  );
  return res.rows[0] || null;
}

async function logHodAudit(hodId, departmentId, action, targetType, targetId, details, runner = pool) {
  await runner.query(
    `INSERT INTO hod_audit_logs (hod_id, department_id, action, target_type, target_id, details)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [hodId, departmentId, action, targetType, targetId || null, details ? JSON.stringify(details) : null]
  );
}

// All /api/hod routes require authenticated HOD role
router.use(protect, authorize('hod'));

/**
 * GET /api/hod/dashboard
 * Comprehensive departmental metrics derived strictly from DB records.
 */
router.get('/dashboard', async (req, res) => {
  try {
    const hod = await getHodContext(req.user.id);
    if (!hod) return res.status(403).json({ message: 'HOD department profile not found' });
    const deptId = hod.department_id;

    const [
      studentCountRes,
      facultyCountRes,
      attSummaryRes,
      lowAttRes,
      upcomingExamsRes,
      pendingAssignRes,
      syllabusRes,
      workloadRes,
      subjectPerfRes,
      activitiesRes,
      pendingLeavesRes,
    ] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS total FROM student_profiles WHERE department_id = $1`, [deptId]),
      pool.query(`SELECT COUNT(*)::int AS total FROM teacher_profiles WHERE department_id = $1`, [deptId]),
      pool.query(
        `SELECT ROUND(COUNT(*) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(*), 0), 1)::float AS avg_pct
         FROM attendance a
         JOIN student_profiles sp ON sp.user_id = a.student_id
         WHERE sp.department_id = $1`,
        [deptId]
      ),
      pool.query(
        `SELECT COUNT(*)::int AS low_count FROM (
           SELECT sp.user_id,
                  COUNT(*) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(a.id), 0) AS pct
           FROM student_profiles sp
           LEFT JOIN attendance a ON a.student_id = sp.user_id
           WHERE sp.department_id = $1
           GROUP BY sp.user_id
           HAVING COUNT(a.id) > 0 AND (COUNT(*) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / COUNT(a.id)) < 75
         ) sub`,
        [deptId]
      ),
      pool.query(
        `SELECT id, title, subject, semester, exam_date, start_time, end_time, exam_type, max_marks, results_published
         FROM examinations
         WHERE department_id = $1 AND exam_date >= CURRENT_DATE
         ORDER BY exam_date ASC LIMIT 10`,
        [deptId]
      ),
      pool.query(
        `SELECT COUNT(*)::int AS active_assignments
         FROM assignments
         WHERE department_id = $1 AND due_at >= NOW()`,
        [deptId]
      ),
      pool.query(
        `SELECT COUNT(*)::int AS total_units,
                COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_units,
                ROUND(COUNT(*) FILTER (WHERE status = 'completed') * 100.0 / NULLIF(COUNT(*), 0), 1)::float AS completion_pct
         FROM syllabus_units
         WHERE department_id = $1`,
        [deptId]
      ),
      pool.query(
        `SELECT u.id, u.name, tp.employee_id, tp.designation,
                COUNT(t.id)::int AS weekly_slots,
                COUNT(DISTINCT t.subject)::int AS subject_count
         FROM teacher_profiles tp
         JOIN users u ON u.id = tp.user_id
         LEFT JOIN timetable t ON t.teacher_id = u.id AND t.department_id = $1
         WHERE tp.department_id = $1
         GROUP BY u.id, u.name, tp.employee_id, tp.designation
         ORDER BY weekly_slots DESC, u.name ASC`,
        [deptId]
      ),
      pool.query(
        `SELECT e.subject, e.semester,
                COUNT(DISTINCT e.id)::int AS exam_count,
                ROUND(AVG(CASE WHEN e.max_marks > 0 THEN (er.marks_obtained::numeric / e.max_marks) * 100 ELSE NULL END), 1)::float AS avg_percentage
         FROM examinations e
         JOIN exam_results er ON er.exam_id = e.id
         WHERE e.department_id = $1 AND e.results_published = true AND er.marks_obtained IS NOT NULL
         GROUP BY e.subject, e.semester
         ORDER BY e.semester, e.subject`,
        [deptId]
      ),
      pool.query(
        `SELECT 'notice' AS type, title AS description, created_at FROM notices WHERE department_id = $1
         UNION ALL
         SELECT 'assignment' AS type, title AS description, created_at FROM assignments WHERE department_id = $1
         UNION ALL
         SELECT 'exam' AS type, title || ' (' || subject || ')' AS description, created_at FROM examinations WHERE department_id = $1
         ORDER BY created_at DESC LIMIT 10`,
        [deptId]
      ),
      pool.query(
        `SELECT COUNT(*)::int AS pending_leaves FROM faculty_leave_requests WHERE department_id = $1 AND status = 'pending'`,
        [deptId]
      ),
    ]);

    const syl = syllabusRes.rows[0] || { total_units: 0, completed_units: 0, completion_pct: null };
    const lowCount = lowAttRes.rows[0]?.low_count || 0;
    const pendingLeaves = pendingLeavesRes.rows[0]?.pending_leaves || 0;

    const alerts = [];
    if (lowCount > 0) alerts.push({ level: 'warning', message: `${lowCount} student(s) currently below 75% attendance.` });
    if (syl.total_units > 0 && (syl.completion_pct || 0) < 50) {
      alerts.push({ level: 'info', message: `Department syllabus completion is at ${syl.completion_pct}% (${syl.completed_units}/${syl.total_units} units).` });
    }
    if (pendingLeaves > 0) alerts.push({ level: 'warning', message: `${pendingLeaves} pending faculty leave request(s) awaiting review.` });

    res.json({
      department: { id: deptId, name: hod.department_name, code: hod.dept_code },
      stats: {
        total_students: studentCountRes.rows[0].total,
        total_faculty: facultyCountRes.rows[0].total,
        avg_attendance: attSummaryRes.rows[0].avg_pct,
        below_75_count: lowCount,
        upcoming_exams_count: upcomingExamsRes.rows.length,
        active_assignments_count: pendingAssignRes.rows[0].active_assignments,
        syllabus_completion_pct: syl.completion_pct,
        syllabus_total_units: syl.total_units,
        syllabus_completed_units: syl.completed_units,
        pending_leaves_count: pendingLeaves,
      },
      upcoming_exams: upcomingExamsRes.rows,
      faculty_workload: workloadRes.rows,
      subject_performance: subjectPerfRes.rows,
      alerts,
      recent_activities: activitiesRes.rows,
    });
  } catch (err) {
    console.error('GET /api/hod/dashboard error:', err);
    res.status(500).json({ message: 'Failed to load HOD dashboard' });
  }
});

/**
 * GET /api/hod/faculty
 * Department faculty directory, assigned subjects, workload, and attendance activity.
 */
router.get('/faculty', async (req, res) => {
  try {
    const hod = await getHodContext(req.user.id);
    if (!hod) return res.status(403).json({ message: 'HOD department profile not found' });
    const deptId = hod.department_id;

    const [facultyRes, allocRes] = await Promise.all([
      pool.query(
        `SELECT u.id, u.name, u.email, tp.employee_id, tp.designation, tp.phone, tp.joining_date,
                COALESCE(att.classes_marked, 0)::int AS classes_marked,
                COALESCE(att.recent_classes, 0)::int AS monthly_classes,
                COALESCE(asg.assignments_created, 0)::int AS assignments_created
         FROM teacher_profiles tp
         JOIN users u ON u.id = tp.user_id
         LEFT JOIN (
           SELECT marked_by,
                  COUNT(DISTINCT (date, subject, semester, section)) AS classes_marked,
                  COUNT(DISTINCT CASE WHEN date >= CURRENT_DATE - INTERVAL '30 days' THEN (date, subject, semester, section) END) AS recent_classes
           FROM attendance
           GROUP BY marked_by
         ) att ON att.marked_by = u.id
         LEFT JOIN (
           SELECT teacher_id, COUNT(*) AS assignments_created FROM assignments WHERE department_id = $1 GROUP BY teacher_id
         ) asg ON asg.teacher_id = u.id
         WHERE tp.department_id = $1
         ORDER BY tp.employee_id ASC, u.name ASC`,
        [deptId]
      ),
      pool.query(
        `SELECT t.teacher_id, t.semester, t.section, t.subject, COUNT(*)::int AS weekly_slots
         FROM timetable t
         WHERE t.department_id = $1 AND t.teacher_id IS NOT NULL
         GROUP BY t.teacher_id, t.semester, t.section, t.subject
         ORDER BY t.semester, t.subject`,
        [deptId]
      ),
    ]);

    const allocByTeacher = new Map();
    for (const a of allocRes.rows) {
      if (!allocByTeacher.has(a.teacher_id)) allocByTeacher.set(a.teacher_id, []);
      allocByTeacher.get(a.teacher_id).push(a);
    }

    const faculty = facultyRes.rows.map((f) => {
      const allocations = allocByTeacher.get(f.id) || [];
      const weekly_slots = allocations.reduce((sum, x) => sum + x.weekly_slots, 0);
      return { ...f, allocations, weekly_slots };
    });

    res.json({ faculty });
  } catch (err) {
    console.error('GET /api/hod/faculty error:', err);
    res.status(500).json({ message: 'Failed to load department faculty' });
  }
});

/**
 * GET /api/hod/students
 * Department student directory with attendance %, assignment completion, published exam avg %, and risk flags.
 */
router.get('/students', async (req, res) => {
  try {
    const hod = await getHodContext(req.user.id);
    if (!hod) return res.status(403).json({ message: 'HOD department profile not found' });
    const deptId = hod.department_id;

    const result = await pool.query(
      `SELECT u.id, u.name, u.email, sp.roll_number, sp.semester, sp.section, sp.batch, sp.admission_year,
              COALESCE(att.total_classes, 0)::int AS total_classes,
              COALESCE(att.present_classes, 0)::int AS present_classes,
              CASE WHEN COALESCE(att.total_classes, 0) > 0
                THEN ROUND((att.present_classes::numeric / att.total_classes) * 100, 1)::float
                ELSE NULL END AS attendance_pct,
              COALESCE(sub.submitted_count, 0)::int AS submitted_assignments,
              COALESCE(ex.exams_count, 0)::int AS published_exams_count,
              ex.avg_percentage::float AS published_avg_pct
       FROM student_profiles sp
       JOIN users u ON u.id = sp.user_id
       LEFT JOIN (
         SELECT student_id,
                COUNT(*) AS total_classes,
                COUNT(*) FILTER (WHERE status IN ('present', 'late')) AS present_classes
         FROM attendance
         GROUP BY student_id
       ) att ON att.student_id = u.id
       LEFT JOIN (
         SELECT student_id, COUNT(*) AS submitted_count
         FROM assignment_submissions
         GROUP BY student_id
       ) sub ON sub.student_id = u.id
       LEFT JOIN (
         SELECT er.student_id,
                COUNT(*) AS exams_count,
                ROUND(AVG(CASE WHEN e.max_marks > 0 THEN (er.marks_obtained::numeric / e.max_marks) * 100 ELSE NULL END), 1) AS avg_percentage
         FROM exam_results er
         JOIN examinations e ON e.id = er.exam_id
         WHERE e.results_published = true AND er.marks_obtained IS NOT NULL
         GROUP BY er.student_id
       ) ex ON ex.student_id = u.id
       WHERE sp.department_id = $1
       ORDER BY sp.semester ASC, sp.roll_number ASC, u.name ASC`,
      [deptId]
    );

    const students = result.rows.map((st) => ({
      ...st,
      below_75: st.attendance_pct !== null && st.attendance_pct < 75,
      academic_risk:
        (st.attendance_pct !== null && st.attendance_pct < 75) ||
        (st.published_avg_pct !== null && st.published_avg_pct < 40),
    }));

    res.json({ students });
  } catch (err) {
    console.error('GET /api/hod/students error:', err);
    res.status(500).json({ message: 'Failed to load department students' });
  }
});

/**
 * GET /api/hod/attendance
 * Department-wide attendance overview with optional semester, section, subject, faculty_id, and month filters.
 */
router.get('/attendance', async (req, res) => {
  try {
    const hod = await getHodContext(req.user.id);
    if (!hod) return res.status(403).json({ message: 'HOD department profile not found' });
    const deptId = hod.department_id;

    const params = [deptId];
    const conds = ['sp.department_id = $1'];

    if (req.query.semester) {
      params.push(Number(req.query.semester));
      conds.push(`a.semester = $${params.length}`);
    }
    if (req.query.section) {
      params.push(String(req.query.section).trim());
      conds.push(`sp.section = $${params.length}`);
    }
    if (req.query.subject) {
      params.push(String(req.query.subject).trim());
      conds.push(`LOWER(a.subject) = LOWER($${params.length})`);
    }
    if (req.query.faculty_id) {
      params.push(Number(req.query.faculty_id));
      conds.push(`a.marked_by = $${params.length}`);
    }
    if (req.query.month && /^\d{4}-\d{2}$/.test(String(req.query.month))) {
      params.push(String(req.query.month));
      conds.push(`TO_CHAR(a.date, 'YYYY-MM') = $${params.length}`);
    }

    const whereSql = conds.join(' AND ');

    const [bySubjectRes, byStudentRes, monthlyTrendRes] = await Promise.all([
      pool.query(
        `SELECT a.subject, a.semester, a.class_type,
                COUNT(*) FILTER (WHERE a.status IN ('present', 'late'))::int AS present,
                COUNT(*)::int AS total,
                ROUND(COUNT(*) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(*), 0), 1)::float AS percentage
         FROM attendance a
         JOIN student_profiles sp ON sp.user_id = a.student_id
         WHERE ${whereSql}
         GROUP BY a.subject, a.semester, a.class_type
         ORDER BY a.semester, a.subject`,
        params
      ),
      pool.query(
        `SELECT u.id AS student_id, u.name, sp.roll_number, sp.semester, sp.section,
                COUNT(*) FILTER (WHERE a.status IN ('present', 'late'))::int AS present,
                COUNT(*)::int AS total,
                ROUND(COUNT(*) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(*), 0), 1)::float AS percentage
         FROM attendance a
         JOIN student_profiles sp ON sp.user_id = a.student_id
         JOIN users u ON u.id = sp.user_id
         WHERE ${whereSql}
         GROUP BY u.id, u.name, sp.roll_number, sp.semester, sp.section
         ORDER BY percentage ASC NULLS LAST, sp.roll_number ASC`,
        params
      ),
      pool.query(
        `SELECT TO_CHAR(a.date, 'YYYY-MM') AS month,
                COUNT(*) FILTER (WHERE a.status IN ('present', 'late'))::int AS present,
                COUNT(*)::int AS total,
                ROUND(COUNT(*) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(*), 0), 1)::float AS percentage
         FROM attendance a
         JOIN student_profiles sp ON sp.user_id = a.student_id
         WHERE ${whereSql}
         GROUP BY TO_CHAR(a.date, 'YYYY-MM')
         ORDER BY month DESC LIMIT 12`,
        params
      ),
    ]);

    res.json({
      subject_summary: bySubjectRes.rows,
      student_summary: byStudentRes.rows,
      shortage_students: byStudentRes.rows.filter((s) => s.percentage !== null && s.percentage < 75),
      monthly_trend: monthlyTrendRes.rows.reverse(),
    });
  } catch (err) {
    console.error('GET /api/hod/attendance error:', err);
    res.status(500).json({ message: 'Failed to load department attendance' });
  }
});

/**
 * GET /api/hod/academics
 * Department subjects, semester-wise syllabus completion, faculty progress, and resource availability.
 */
router.get('/academics', async (req, res) => {
  try {
    const hod = await getHodContext(req.user.id);
    if (!hod) return res.status(403).json({ message: 'HOD department profile not found' });
    const deptId = hod.department_id;

    const [coursesRes, syllabusRes, materialsRes, papersRes, questionsRes] = await Promise.all([
      pool.query(
        `SELECT id, name, code, semester, credits, course_type FROM courses WHERE department_id = $1 ORDER BY semester, name`,
        [deptId]
      ),
      pool.query(
        `SELECT su.subject, su.semester,
                COUNT(*)::int AS total_units,
                COUNT(*) FILTER (WHERE su.status = 'completed')::int AS completed_units,
                COUNT(*) FILTER (WHERE su.status = 'in_progress')::int AS in_progress_units,
                COUNT(*) FILTER (WHERE su.status = 'pending')::int AS pending_units,
                ROUND(COUNT(*) FILTER (WHERE su.status = 'completed') * 100.0 / NULLIF(COUNT(*), 0), 1)::float AS completion_pct
         FROM syllabus_units su
         WHERE su.department_id = $1
         GROUP BY su.subject, su.semester
         ORDER BY su.semester, su.subject`,
        [deptId]
      ),
      pool.query(
        `SELECT subject, semester, COUNT(*)::int AS materials_count FROM study_materials WHERE department_id = $1 GROUP BY subject, semester`,
        [deptId]
      ),
      pool.query(
        `SELECT subject, semester, COUNT(*)::int AS papers_count FROM previous_year_papers WHERE department_id = $1 GROUP BY subject, semester`,
        [deptId]
      ),
      pool.query(
        `SELECT subject, semester, COUNT(*)::int AS questions_count FROM important_questions WHERE department_id = $1 GROUP BY subject, semester`,
        [deptId]
      ),
    ]);

    res.json({
      courses: coursesRes.rows,
      syllabus_summary: syllabusRes.rows,
      materials_counts: materialsRes.rows,
      papers_counts: papersRes.rows,
      questions_counts: questionsRes.rows,
    });
  } catch (err) {
    console.error('GET /api/hod/academics error:', err);
    res.status(500).json({ message: 'Failed to load academic overview' });
  }
});

/**
 * GET /api/hod/exams/analytics
 * Department examination analytics. Unpublished marks are never exposed.
 */
router.get('/exams/analytics', async (req, res) => {
  try {
    const hod = await getHodContext(req.user.id);
    if (!hod) return res.status(403).json({ message: 'HOD department profile not found' });
    const deptId = hod.department_id;

    const [examsRes, subjectPerfRes, semPerfRes] = await Promise.all([
      pool.query(
        `SELECT id, title, subject, semester, exam_date, start_time, end_time, max_marks, exam_type, results_published
         FROM examinations
         WHERE department_id = $1
         ORDER BY exam_date DESC`,
        [deptId]
      ),
      pool.query(
        `SELECT e.subject, e.semester,
                COUNT(er.id)::int AS graded_students,
                COUNT(er.id) FILTER (WHERE e.max_marks > 0 AND (er.marks_obtained::numeric / e.max_marks) * 100 >= 40)::int AS passed_students,
                ROUND(AVG(CASE WHEN e.max_marks > 0 THEN (er.marks_obtained::numeric / e.max_marks) * 100 ELSE NULL END), 1)::float AS avg_percentage
         FROM examinations e
         JOIN exam_results er ON er.exam_id = e.id
         WHERE e.department_id = $1 AND e.results_published = true AND er.marks_obtained IS NOT NULL
         GROUP BY e.subject, e.semester
         ORDER BY e.semester, e.subject`,
        [deptId]
      ),
      pool.query(
        `SELECT e.semester,
                COUNT(er.id)::int AS total_results,
                COUNT(er.id) FILTER (WHERE e.max_marks > 0 AND (er.marks_obtained::numeric / e.max_marks) * 100 >= 40)::int AS passed_results,
                ROUND(AVG(CASE WHEN e.max_marks > 0 THEN (er.marks_obtained::numeric / e.max_marks) * 10 ELSE NULL END), 2)::float AS estimated_sgpa
         FROM examinations e
         JOIN exam_results er ON er.exam_id = e.id
         WHERE e.department_id = $1 AND e.results_published = true AND er.marks_obtained IS NOT NULL
         GROUP BY e.semester
         ORDER BY e.semester`,
        [deptId]
      ),
    ]);

    const publishedCount = examsRes.rows.filter((e) => e.results_published).length;
    const unpublishedCount = examsRes.rows.length - publishedCount;

    res.json({
      exams: examsRes.rows,
      published_count: publishedCount,
      unpublished_count: unpublishedCount,
      subject_performance: subjectPerfRes.rows,
      semester_performance: semPerfRes.rows,
    });
  } catch (err) {
    console.error('GET /api/hod/exams/analytics error:', err);
    res.status(500).json({ message: 'Failed to load exam analytics' });
  }
});

/**
 * GET /api/hod/timetable/workload
 * Faculty weekly workload and timetable conflict detection within department.
 */
router.get('/timetable/workload', async (req, res) => {
  try {
    const hod = await getHodContext(req.user.id);
    if (!hod) return res.status(403).json({ message: 'HOD department profile not found' });
    const deptId = hod.department_id;

    const [workloadRes, conflictsRes] = await Promise.all([
      pool.query(
        `SELECT u.id AS teacher_id, u.name AS teacher_name, tp.employee_id,
                COUNT(t.id)::int AS total_slots,
                COUNT(DISTINCT t.subject)::int AS subjects_count,
                COALESCE(SUM(EXTRACT(EPOCH FROM (t.end_time - t.start_time)) / 3600.0), 0)::float AS weekly_hours
         FROM teacher_profiles tp
         JOIN users u ON u.id = tp.user_id
         LEFT JOIN timetable t ON t.teacher_id = u.id AND t.department_id = $1
         WHERE tp.department_id = $1
         GROUP BY u.id, u.name, tp.employee_id
         ORDER BY total_slots DESC, u.name ASC`,
        [deptId]
      ),
      pool.query(
        `SELECT a.id AS entry_a_id, b.id AS entry_b_id, a.day,
                a.start_time AS a_start, a.end_time AS a_end, a.subject AS a_subject,
                b.start_time AS b_start, b.end_time AS b_end, b.subject AS b_subject,
                u.name AS teacher_name
         FROM timetable a
         JOIN timetable b ON a.id < b.id
           AND a.teacher_id = b.teacher_id
           AND a.day = b.day
           AND a.start_time < b.end_time
           AND b.start_time < a.end_time
         JOIN users u ON u.id = a.teacher_id
         WHERE a.department_id = $1`,
        [deptId]
      ),
    ]);

    res.json({
      workload: workloadRes.rows,
      conflicts: conflictsRes.rows,
    });
  } catch (err) {
    console.error('GET /api/hod/timetable/workload error:', err);
    res.status(500).json({ message: 'Failed to load timetable workload' });
  }
});

/**
 * GET /api/hod/leaves
 * List faculty leave requests belonging strictly to HOD's department.
 */
router.get('/leaves', async (req, res) => {
  try {
    const hod = await getHodContext(req.user.id);
    if (!hod) return res.status(403).json({ message: 'HOD department profile not found' });

    const status = req.query.status ? String(req.query.status).trim() : '';
    const params = [hod.department_id];
    let statusClause = '';
    if (status && ['pending', 'approved', 'rejected', 'cancelled'].includes(status)) {
      params.push(status);
      statusClause = `AND fl.status = $${params.length}`;
    }

    const result = await pool.query(
      `SELECT fl.*, u.name AS teacher_name, u.email AS teacher_email,
              tp.employee_id, tp.designation, rev.name AS reviewer_name
       FROM faculty_leave_requests fl
       JOIN users u ON u.id = fl.teacher_id
       LEFT JOIN teacher_profiles tp ON tp.user_id = fl.teacher_id
       LEFT JOIN users rev ON rev.id = fl.reviewed_by
       WHERE fl.department_id = $1 ${statusClause}
       ORDER BY CASE WHEN fl.status = 'pending' THEN 0 ELSE 1 END, fl.created_at DESC`,
      params
    );

    res.json({ leaves: result.rows });
  } catch (err) {
    console.error('GET /api/hod/leaves error:', err);
    res.status(500).json({ message: 'Failed to load faculty leave requests' });
  }
});

/**
 * PATCH /api/hod/leaves/:id
 * Approve or reject a pending faculty leave request in HOD's own department.
 * Logs audit entry and sends notification to the concerned faculty member.
 */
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
    const hod = await getHodContext(req.user.id);
    if (!hod) return res.status(403).json({ message: 'HOD department profile not found' });

    const existing = await pool.query(`SELECT * FROM faculty_leave_requests WHERE id = $1`, [leaveId]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ message: 'Leave request not found' });
    }
    const leave = existing.rows[0];
    if (leave.department_id !== hod.department_id) {
      return res.status(403).json({ message: 'Cannot review leave requests outside your department' });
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

    await logHodAudit(req.user.id, hod.department_id, `leave_${status}`, 'faculty_leave_requests', leaveId, {
      teacher_id: leave.teacher_id,
      review_remarks: review_remarks || null,
    });

    await pool.query(
      `INSERT INTO notifications (user_id, title, message, type)
       VALUES ($1, $2, $3, $4)`,
      [
        leave.teacher_id,
        `Leave Request ${status === 'approved' ? 'Approved' : 'Rejected'}`,
        `Your ${leave.leave_type} leave (${String(leave.from_date).slice(0, 10)} to ${String(leave.to_date).slice(0, 10)}) was ${status} by HOD.${review_remarks ? ` Remarks: ${review_remarks}` : ''}`,
        status === 'approved' ? 'success' : 'warning',
      ]
    );

    res.json({ message: `Leave request ${status}`, leave: updated.rows[0] });
  } catch (err) {
    console.error('PATCH /api/hod/leaves/:id error:', err);
    res.status(500).json({ message: 'Failed to update leave request' });
  }
});

/**
 * GET /api/hod/profile & PATCH /api/hod/profile
 * Read-only institutional fields; only phone is editable.
 */
router.get('/profile', async (req, res) => {
  try {
    const hod = await getHodContext(req.user.id);
    if (!hod) return res.status(404).json({ message: 'HOD profile not found' });
    res.json({ profile: hod });
  } catch (err) {
    console.error('GET /api/hod/profile error:', err);
    res.status(500).json({ message: 'Failed to load HOD profile' });
  }
});

router.patch('/profile', async (req, res) => {
  try {
    const protectedFields = ['employee_id', 'designation', 'department_id', 'role', 'joining_date', 'email', 'name'];
    const attempted = protectedFields.filter((f) => req.body[f] !== undefined);
    if (attempted.length > 0) {
      return res.status(403).json({ message: `Cannot modify protected profile field(s): ${attempted.join(', ')}` });
    }
    const { phone } = req.body || {};
    const cleanPhone = String(phone || '').trim();
    if (!/^[0-9+\-\s()]{7,20}$/.test(cleanPhone)) {
      return res.status(400).json({ message: 'Invalid phone number format' });
    }

    const updated = await pool.query(
      `UPDATE teacher_profiles SET phone = $1 WHERE user_id = $2 RETURNING id, user_id, employee_id, department_id, designation, phone`,
      [cleanPhone, req.user.id]
    );
    if (updated.rows.length === 0) return res.status(404).json({ message: 'HOD profile not found' });
    res.json({ message: 'Profile updated', profile: updated.rows[0] });
  } catch (err) {
    console.error('PATCH /api/hod/profile error:', err);
    res.status(500).json({ message: 'Failed to update HOD profile' });
  }
});

/**
 * GET /api/hod/reports/:type
 * Returns department-scoped rows for downloadable PDF/CSV reports.
 */
router.get('/reports/:type', async (req, res) => {
  const reportType = req.params.type;
  const allowedTypes = ['attendance', 'performance', 'workload', 'syllabus', 'exams', 'shortage', 'risk'];
  if (!allowedTypes.includes(reportType)) {
    return res.status(400).json({ message: 'Invalid report type' });
  }

  try {
    const hod = await getHodContext(req.user.id);
    if (!hod) return res.status(403).json({ message: 'HOD department profile not found' });
    const deptId = hod.department_id;

    let rows = [];
    if (reportType === 'attendance' || reportType === 'shortage') {
      const r = await pool.query(
        `SELECT sp.roll_number, u.name, sp.semester, sp.section,
                COUNT(*) FILTER (WHERE a.status IN ('present', 'late'))::int AS present,
                COUNT(a.id)::int AS total,
                ROUND(COUNT(*) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(a.id), 0), 1)::float AS attendance_pct
         FROM student_profiles sp
         JOIN users u ON u.id = sp.user_id
         LEFT JOIN attendance a ON a.student_id = sp.user_id
         WHERE sp.department_id = $1
         GROUP BY sp.roll_number, u.name, sp.semester, sp.section
         ORDER BY sp.semester, sp.roll_number`,
        [deptId]
      );
      rows = reportType === 'shortage'
        ? r.rows.filter((x) => x.attendance_pct !== null && x.attendance_pct < 75)
        : r.rows;
    } else if (reportType === 'performance' || reportType === 'risk') {
      const r = await pool.query(
        `SELECT sp.roll_number, u.name, sp.semester, sp.section,
                ROUND(COUNT(*) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(a.id), 0), 1)::float AS attendance_pct,
                ex.avg_pct::float AS published_exam_avg_pct
         FROM student_profiles sp
         JOIN users u ON u.id = sp.user_id
         LEFT JOIN attendance a ON a.student_id = sp.user_id
         LEFT JOIN (
           SELECT er.student_id, ROUND(AVG(CASE WHEN e.max_marks > 0 THEN (er.marks_obtained::numeric / e.max_marks) * 100 ELSE NULL END), 1) AS avg_pct
           FROM exam_results er JOIN examinations e ON e.id = er.exam_id
           WHERE e.results_published = true AND er.marks_obtained IS NOT NULL
           GROUP BY er.student_id
         ) ex ON ex.student_id = sp.user_id
         WHERE sp.department_id = $1
         GROUP BY sp.roll_number, u.name, sp.semester, sp.section, ex.avg_pct
         ORDER BY sp.semester, sp.roll_number`,
        [deptId]
      );
      rows = reportType === 'risk'
        ? r.rows.filter((x) => (x.attendance_pct !== null && x.attendance_pct < 75) || (x.published_exam_avg_pct !== null && x.published_exam_avg_pct < 40))
        : r.rows;
    } else if (reportType === 'workload') {
      const r = await pool.query(
        `SELECT tp.employee_id, u.name, tp.designation,
                COUNT(t.id)::int AS weekly_slots,
                COUNT(DISTINCT t.subject)::int AS subjects_count
         FROM teacher_profiles tp
         JOIN users u ON u.id = tp.user_id
         LEFT JOIN timetable t ON t.teacher_id = u.id AND t.department_id = $1
         WHERE tp.department_id = $1
         GROUP BY tp.employee_id, u.name, tp.designation
         ORDER BY weekly_slots DESC, u.name`,
        [deptId]
      );
      rows = r.rows;
    } else if (reportType === 'syllabus') {
      const r = await pool.query(
        `SELECT semester, subject,
                COUNT(*)::int AS total_units,
                COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_units,
                ROUND(COUNT(*) FILTER (WHERE status = 'completed') * 100.0 / NULLIF(COUNT(*), 0), 1)::float AS completion_pct
         FROM syllabus_units
         WHERE department_id = $1
         GROUP BY semester, subject
         ORDER BY semester, subject`,
        [deptId]
      );
      rows = r.rows;
    } else if (reportType === 'exams') {
      const r = await pool.query(
        `SELECT e.title, e.subject, e.semester, e.exam_date, e.exam_type, e.max_marks, e.results_published,
                ROUND(AVG(CASE WHEN e.results_published = true AND er.marks_obtained IS NOT NULL AND e.max_marks > 0 THEN (er.marks_obtained::numeric / e.max_marks) * 100 ELSE NULL END), 1)::float AS avg_pct
         FROM examinations e
         LEFT JOIN exam_results er ON er.exam_id = e.id
         WHERE e.department_id = $1
         GROUP BY e.id
         ORDER BY e.exam_date DESC`,
        [deptId]
      );
      rows = r.rows;
    }

    res.json({ report_type: reportType, department: hod.department_name, generated_at: new Date().toISOString(), rows });
  } catch (err) {
    console.error('GET /api/hod/reports error:', err);
    res.status(500).json({ message: 'Failed to generate report' });
  }
});

module.exports = router;
