const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { protect, authorize } = require('../middleware/auth.middleware');

const VALID_ROLES = ['super_admin', 'director', 'dean', 'hod', 'teacher', 'student', 'parent', 'college_admin'];

async function logSuperAdminAudit(adminId, action, targetType, targetId, details, runner = pool) {
  await runner.query(
    `INSERT INTO super_admin_audit_logs (admin_id, action, target_type, target_id, details)
     VALUES ($1, $2, $3, $4, $5)`,
    [adminId, action, targetType, targetId || null, details ? JSON.stringify(details) : null]
  );
}

// Strict Super Admin authorization (separate from Director and all other roles)
router.use(protect, authorize('super_admin'));

/**
 * GET /api/super-admin/dashboard
 */
router.get('/dashboard', async (req, res) => {
  try {
    const [
      roleCountsRes,
      activeCountsRes,
      deptRes,
      attOverallRes,
      perfOverallRes,
      feeRes,
      pendingLeavesRes,
      unreadNotifRes,
      activitiesRes,
    ] = await Promise.all([
      pool.query(`SELECT role, COUNT(*)::int AS count FROM users GROUP BY role`),
      pool.query(
        `SELECT COUNT(*) FILTER (WHERE is_active = true)::int AS active_users,
                COUNT(*) FILTER (WHERE is_active = false)::int AS inactive_users
         FROM users`
      ),
      pool.query(
        `SELECT d.id, d.name, d.code,
                COUNT(DISTINCT sp.user_id)::int AS students,
                COUNT(DISTINCT tp.user_id)::int AS faculty,
                ROUND(COUNT(a.id) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(a.id), 0), 1)::float AS attendance_pct
         FROM departments d
         LEFT JOIN student_profiles sp ON sp.department_id = d.id
         LEFT JOIN teacher_profiles tp ON tp.department_id = d.id
         LEFT JOIN attendance a ON a.department_id = d.id
         GROUP BY d.id, d.name, d.code ORDER BY d.name`
      ),
      pool.query(`SELECT ROUND(COUNT(*) FILTER (WHERE status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(*), 0), 1)::float AS avg_pct FROM attendance`),
      pool.query(
        `SELECT ROUND(AVG(CASE WHEN e.max_marks > 0 THEN (er.marks_obtained::numeric / e.max_marks) * 100 ELSE NULL END), 1)::float AS avg_pct
         FROM exam_results er JOIN examinations e ON e.id = er.exam_id
         WHERE e.results_published = true AND er.marks_obtained IS NOT NULL`
      ),
      pool.query(`SELECT COALESCE(SUM(amount_paid), 0)::float AS collected FROM fee_payments`),
      pool.query(`SELECT COUNT(*)::int AS total FROM faculty_leave_requests WHERE status = 'pending'`),
      pool.query(`SELECT COUNT(*)::int AS total FROM notifications WHERE user_id = $1 AND is_read = false`, [req.user.id]),
      pool.query(
        `SELECT sa.id, sa.action, sa.target_type, sa.target_id, sa.created_at, u.name AS actor_name
         FROM super_admin_audit_logs sa JOIN users u ON u.id = sa.admin_id
         ORDER BY sa.created_at DESC LIMIT 10`
      ),
    ]);

    const roleMap = {};
    for (const r of roleCountsRes.rows) roleMap[r.role] = r.count;

    res.json({
      stats: {
        total_students: roleMap.student || 0,
        total_faculty: roleMap.teacher || 0,
        total_hods: roleMap.hod || 0,
        total_deans: roleMap.dean || 0,
        total_directors: roleMap.director || 0,
        total_parents: roleMap.parent || 0,
        total_staff: (roleMap.teacher || 0) + (roleMap.hod || 0) + (roleMap.dean || 0) + (roleMap.director || 0) + (roleMap.college_admin || 0),
        total_departments: deptRes.rows.length,
        active_users: activeCountsRes.rows[0]?.active_users || 0,
        inactive_users: activeCountsRes.rows[0]?.inactive_users || 0,
        overall_attendance_pct: attOverallRes.rows[0]?.avg_pct ?? null,
        academic_performance_pct: perfOverallRes.rows[0]?.avg_pct ?? null,
        fees_collected: feeRes.rows[0]?.collected || 0,
        pending_approvals: pendingLeavesRes.rows[0]?.total || 0,
        unread_notifications: unreadNotifRes.rows[0]?.total || 0,
      },
      departments: deptRes.rows,
      recent_activities: activitiesRes.rows,
    });
  } catch (err) {
    console.error('GET /api/super-admin/dashboard error:', err);
    res.status(500).json({ message: 'Failed to load Super Admin dashboard' });
  }
});

/**
 * USER MANAGEMENT
 * Never exposes password_hash or secrets. Prevents self-lockout and duplicate emails.
 */
router.get('/users', async (req, res) => {
  try {
    const params = [];
    const conds = ['1=1'];
    if (req.query.role && VALID_ROLES.includes(req.query.role)) {
      params.push(req.query.role);
      conds.push(`u.role = $${params.length}`);
    }
    if (req.query.status === 'active' || req.query.status === 'inactive') {
      params.push(req.query.status === 'active');
      conds.push(`u.is_active = $${params.length}`);
    }
    if (req.query.department_id) {
      const deptId = Number(req.query.department_id);
      if (!Number.isInteger(deptId) || deptId <= 0) return res.status(400).json({ message: 'Invalid department_id' });
      params.push(deptId);
      conds.push(`COALESCE(sp.department_id, tp.department_id) = $${params.length}`);
    }

    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, u.is_active, u.created_at,
              COALESCE(sp.roll_number, tp.employee_id) AS institutional_id,
              COALESCE(sp.department_id, tp.department_id) AS department_id,
              d.code AS dept_code, d.name AS department_name
       FROM users u
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
       LEFT JOIN teacher_profiles tp ON tp.user_id = u.id
       LEFT JOIN departments d ON d.id = COALESCE(sp.department_id, tp.department_id)
       WHERE ${conds.join(' AND ')}
       ORDER BY u.created_at DESC, u.id DESC`,
      params
    );
    res.json({ users: result.rows });
  } catch (err) {
    console.error('GET /api/super-admin/users error:', err);
    res.status(500).json({ message: 'Failed to load users' });
  }
});

router.post('/users', async (req, res) => {
  const { name, email, password, role } = req.body || {};
  if (!name || !email || !password || !role) {
    return res.status(400).json({ message: 'name, email, password, and role are required' });
  }
  if (!VALID_ROLES.includes(role)) {
    return res.status(400).json({ message: 'Invalid role' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }

  try {
    const hash = await bcrypt.hash(String(password), 10);
    const created = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, is_active, created_at`,
      [String(name).trim(), String(email).trim().toLowerCase(), hash, role]
    );
    const user = created.rows[0];
    await logSuperAdminAudit(req.user.id, 'user_created', 'users', user.id, { role: user.role, email: user.email });
    res.status(201).json({ user });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'Email already exists' });
    console.error('POST /api/super-admin/users error:', err);
    res.status(500).json({ message: 'Failed to create user' });
  }
});

router.patch('/users/:id', async (req, res) => {
  const targetId = Number(req.params.id);
  if (!Number.isInteger(targetId) || targetId <= 0) return res.status(400).json({ message: 'Invalid user ID' });

  const { name, role, is_active } = req.body || {};
  if (role !== undefined && !VALID_ROLES.includes(role)) {
    return res.status(400).json({ message: 'Invalid role' });
  }
  if (targetId === req.user.id && (is_active === false || (role && role !== 'super_admin'))) {
    return res.status(400).json({ message: 'Cannot deactivate or demote your own Super Admin account' });
  }

  try {
    const existing = await pool.query(`SELECT id, name, role, is_active FROM users WHERE id = $1`, [targetId]);
    if (existing.rows.length === 0) return res.status(404).json({ message: 'User not found' });

    const updated = await pool.query(
      `UPDATE users
       SET name = COALESCE($1, name),
           role = COALESCE($2, role),
           is_active = COALESCE($3, is_active)
       WHERE id = $4
       RETURNING id, name, email, role, is_active, created_at`,
      [name ? String(name).trim() : null, role || null, typeof is_active === 'boolean' ? is_active : null, targetId]
    );
    await logSuperAdminAudit(req.user.id, 'user_updated', 'users', targetId, { name, role, is_active });
    res.json({ user: updated.rows[0] });
  } catch (err) {
    console.error('PATCH /api/super-admin/users/:id error:', err);
    res.status(500).json({ message: 'Failed to update user' });
  }
});

router.patch('/users/:id/toggle', async (req, res) => {
  const targetId = Number(req.params.id);
  if (!Number.isInteger(targetId) || targetId <= 0) return res.status(400).json({ message: 'Invalid user ID' });
  if (targetId === req.user.id) {
    return res.status(400).json({ message: 'Cannot deactivate your own Super Admin account' });
  }
  try {
    const result = await pool.query(
      `UPDATE users SET is_active = NOT is_active WHERE id = $1 RETURNING id, name, email, role, is_active`,
      [targetId]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'User not found' });
    await logSuperAdminAudit(req.user.id, 'user_toggled', 'users', targetId, { is_active: result.rows[0].is_active });
    res.json({ user: result.rows[0] });
  } catch (err) {
    console.error('PATCH /api/super-admin/users/:id/toggle error:', err);
    res.status(500).json({ message: 'Failed to toggle user status' });
  }
});

router.post('/users/:id/reset-password', async (req, res) => {
  const targetId = Number(req.params.id);
  if (!Number.isInteger(targetId) || targetId <= 0) return res.status(400).json({ message: 'Invalid user ID' });
  const { new_password } = req.body || {};
  if (!new_password || String(new_password).length < 6) {
    return res.status(400).json({ message: 'new_password must be at least 6 characters' });
  }
  try {
    const hash = await bcrypt.hash(String(new_password), 10);
    const r = await pool.query(`UPDATE users SET password_hash = $1 WHERE id = $2 RETURNING id`, [hash, targetId]);
    if (r.rows.length === 0) return res.status(404).json({ message: 'User not found' });
    await logSuperAdminAudit(req.user.id, 'password_reset', 'users', targetId, { reset_by: req.user.id });
    res.json({ message: 'Password reset successfully' });
  } catch (err) {
    console.error('POST /api/super-admin/users/:id/reset-password error:', err);
    res.status(500).json({ message: 'Failed to reset password' });
  }
});

/**
 * ROLES & PERMISSIONS
 */
router.get('/roles', async (req, res) => {
  try {
    const r = await pool.query(`SELECT role_name, display_name, permissions, updated_at FROM role_permissions ORDER BY id ASC`);
    res.json({ roles: r.rows });
  } catch (err) {
    console.error('GET /api/super-admin/roles error:', err);
    res.status(500).json({ message: 'Failed to load roles' });
  }
});

router.patch('/roles/:roleName', async (req, res) => {
  const { roleName } = req.params;
  if (!VALID_ROLES.includes(roleName)) return res.status(400).json({ message: 'Invalid role name' });
  const { permissions } = req.body || {};
  if (!Array.isArray(permissions)) return res.status(400).json({ message: 'permissions array is required' });
  if (roleName !== 'super_admin' && permissions.includes('manage_roles')) {
    return res.status(403).json({ message: 'Privilege escalation blocked: only Super Admin may hold manage_roles' });
  }

  try {
    const up = await pool.query(
      `UPDATE role_permissions SET permissions = $1, updated_by = $2, updated_at = NOW() WHERE role_name = $3 RETURNING *`,
      [JSON.stringify(permissions), req.user.id, roleName]
    );
    if (up.rows.length === 0) return res.status(404).json({ message: 'Role not found' });
    await logSuperAdminAudit(req.user.id, 'role_permissions_updated', 'role_permissions', up.rows[0].id, { roleName, permissions });
    res.json({ role: up.rows[0] });
  } catch (err) {
    console.error('PATCH /api/super-admin/roles/:roleName error:', err);
    res.status(500).json({ message: 'Failed to update role permissions' });
  }
});

/**
 * INSTITUTION, DEPARTMENTS & LEADERSHIP
 */
router.get('/departments', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT d.id, d.name, d.code,
              COUNT(DISTINCT sp.user_id)::int AS students_count,
              COUNT(DISTINCT tp.user_id)::int AS faculty_count,
              COUNT(DISTINCT c.id)::int AS courses_count
       FROM departments d
       LEFT JOIN student_profiles sp ON sp.department_id = d.id
       LEFT JOIN teacher_profiles tp ON tp.department_id = d.id
       LEFT JOIN courses c ON c.department_id = d.id
       GROUP BY d.id, d.name, d.code
       ORDER BY d.name ASC`
    );
    res.json({ departments: r.rows });
  } catch (err) {
    console.error('GET /api/super-admin/departments error:', err);
    res.status(500).json({ message: 'Failed to load departments' });
  }
});

router.post('/departments', async (req, res) => {
  const { name, code } = req.body || {};
  if (!name || !code || String(code).trim().length > 15) {
    return res.status(400).json({ message: 'Valid department name and short code are required' });
  }
  try {
    const ins = await pool.query(
      `INSERT INTO departments (name, code) VALUES ($1, $2) RETURNING *`,
      [String(name).trim(), String(code).trim().toUpperCase()]
    );
    await logSuperAdminAudit(req.user.id, 'department_created', 'departments', ins.rows[0].id, ins.rows[0]);
    res.status(201).json({ department: ins.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'Department code or name already exists' });
    console.error('POST /api/super-admin/departments error:', err);
    res.status(500).json({ message: 'Failed to create department' });
  }
});

router.get('/leadership', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, u.is_active,
              COALESCE(tp.employee_id, dp.employee_id, dirp.employee_id) AS employee_id,
              COALESCE(tp.designation, dp.designation, dirp.designation) AS designation,
              d.id AS department_id, d.name AS department_name, d.code AS dept_code
       FROM users u
       LEFT JOIN teacher_profiles tp ON tp.user_id = u.id
       LEFT JOIN dean_profiles dp ON dp.user_id = u.id
       LEFT JOIN director_profiles dirp ON dirp.user_id = u.id
       LEFT JOIN departments d ON d.id = tp.department_id
       WHERE u.role IN ('director', 'dean', 'hod', 'teacher', 'college_admin')
       ORDER BY CASE u.role WHEN 'director' THEN 1 WHEN 'dean' THEN 2 WHEN 'hod' THEN 3 WHEN 'college_admin' THEN 4 ELSE 5 END, u.name ASC`
    );
    res.json({ leadership: r.rows });
  } catch (err) {
    console.error('GET /api/super-admin/leadership error:', err);
    res.status(500).json({ message: 'Failed to load leadership & staff' });
  }
});

/**
 * ACADEMICS, FINANCE (READ-ONLY), APPROVALS, SETTINGS & AUDIT LOGS
 */
router.get('/academics', async (req, res) => {
  try {
    const [coursesRes, examsRes, syllabusRes] = await Promise.all([
      pool.query(`SELECT d.code AS dept_code, c.code, c.name, c.semester, c.credits, c.course_type FROM courses c JOIN departments d ON d.id = c.department_id ORDER BY d.code, c.semester, c.name`),
      pool.query(`SELECT d.code AS dept_code, e.title, e.subject, e.semester, e.exam_date, e.results_published FROM examinations e JOIN departments d ON d.id = e.department_id ORDER BY e.exam_date DESC LIMIT 50`),
      pool.query(`SELECT d.code AS dept_code, COUNT(su.id)::int AS total_units, COUNT(su.id) FILTER (WHERE su.status='completed')::int AS completed_units FROM departments d LEFT JOIN syllabus_units su ON su.department_id = d.id GROUP BY d.code ORDER BY d.code`),
    ]);
    res.json({ courses: coursesRes.rows, exams: examsRes.rows, syllabus_by_dept: syllabusRes.rows });
  } catch (err) {
    console.error('GET /api/super-admin/academics error:', err);
    res.status(500).json({ message: 'Failed to load academics' });
  }
});

router.get('/finance', async (req, res) => {
  try {
    const [deptFeeRes, paymentsRes] = await Promise.all([
      pool.query(
        `SELECT d.id, d.code AS dept_code, d.name AS department_name,
                COALESCE(dem.total_demand, 0)::float AS total_demand,
                COALESCE(col.total_collected, 0)::float AS total_collected
         FROM departments d
         LEFT JOIN (
           SELECT sp.department_id, COALESCE(SUM(fs.amount), 0) AS total_demand
           FROM student_profiles sp JOIN fee_structures fs ON fs.department_id = sp.department_id AND fs.semester = sp.semester
           GROUP BY sp.department_id
         ) dem ON dem.department_id = d.id
         LEFT JOIN (
           SELECT sp.department_id, COALESCE(SUM(fp.amount_paid), 0) AS total_collected
           FROM fee_payments fp JOIN student_profiles sp ON sp.user_id = fp.student_id
           GROUP BY sp.department_id
         ) col ON col.department_id = d.id
         ORDER BY d.code`
      ),
      pool.query(
        `SELECT fp.id, fp.receipt_no AS receipt_number, fp.amount_paid, fp.payment_mode, fp.payment_date, u.name AS student_name, sp.roll_number
         FROM fee_payments fp
         JOIN users u ON u.id = fp.student_id
         LEFT JOIN student_profiles sp ON sp.user_id = u.id
         ORDER BY fp.payment_date DESC LIMIT 25`
      ),
    ]);
    const depts = deptFeeRes.rows.map((d) => ({ ...d, pending: Math.max(0, d.total_demand - d.total_collected) }));
    const totalDemand = depts.reduce((s, d) => s + d.total_demand, 0);
    const totalCollected = depts.reduce((s, d) => s + d.total_collected, 0);
    res.json({
      summary: { total_demand: totalDemand, total_collected: totalCollected, total_pending: Math.max(0, totalDemand - totalCollected) },
      by_department: depts,
      recent_payments: paymentsRes.rows,
    });
  } catch (err) {
    console.error('GET /api/super-admin/finance error:', err);
    res.status(500).json({ message: 'Failed to load finance oversight' });
  }
});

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
        `SELECT sa.id, sa.action, sa.target_type, sa.target_id, sa.details, sa.created_at, u.name AS actor_name
         FROM super_admin_audit_logs sa JOIN users u ON u.id = sa.admin_id
         ORDER BY sa.created_at DESC LIMIT 30`
      ),
    ]);
    res.json({ leaves: leavesRes.rows, audit_logs: auditRes.rows });
  } catch (err) {
    console.error('GET /api/super-admin/approvals error:', err);
    res.status(500).json({ message: 'Failed to load approvals' });
  }
});

router.get('/settings', async (req, res) => {
  try {
    const r = await pool.query(`SELECT setting_key, setting_value, category, updated_at FROM system_settings ORDER BY id ASC`);
    res.json({ settings: r.rows });
  } catch (err) {
    console.error('GET /api/super-admin/settings error:', err);
    res.status(500).json({ message: 'Failed to load settings' });
  }
});

router.patch('/settings/:key', async (req, res) => {
  const { key } = req.params;
  const { setting_value } = req.body || {};
  if (!setting_value || typeof setting_value !== 'object' || Array.isArray(setting_value)) {
    return res.status(400).json({ message: 'setting_value object is required' });
  }
  try {
    const up = await pool.query(
      `UPDATE system_settings SET setting_value = $1, updated_by = $2, updated_at = NOW() WHERE setting_key = $3 RETURNING *`,
      [JSON.stringify(setting_value), req.user.id, key]
    );
    if (up.rows.length === 0) return res.status(404).json({ message: 'Setting key not found' });
    await logSuperAdminAudit(req.user.id, 'setting_updated', 'system_settings', up.rows[0].id, { key });
    res.json({ setting: up.rows[0] });
  } catch (err) {
    console.error('PATCH /api/super-admin/settings/:key error:', err);
    res.status(500).json({ message: 'Failed to update setting' });
  }
});

/**
 * REPORTS (12 types)
 */
router.get('/reports/:type', async (req, res) => {
  const t = req.params.type;
  const allowed = ['overview', 'users', 'comparison', 'students', 'staff', 'attendance', 'performance', 'exams', 'fees', 'approvals', 'leadership', 'activity'];
  if (!allowed.includes(t)) return res.status(400).json({ message: 'Invalid report type' });

  try {
    let rows = [];
    if (t === 'overview' || t === 'comparison') {
      rows = (await pool.query(
        `SELECT d.code, d.name, COUNT(DISTINCT sp.user_id)::int AS students, COUNT(DISTINCT tp.user_id)::int AS faculty,
                ROUND(COUNT(a.id) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(a.id), 0), 1)::float AS attendance_pct
         FROM departments d LEFT JOIN student_profiles sp ON sp.department_id = d.id LEFT JOIN teacher_profiles tp ON tp.department_id = d.id LEFT JOIN attendance a ON a.department_id = d.id
         GROUP BY d.id, d.code, d.name ORDER BY d.code`
      )).rows;
    } else if (t === 'users') {
      rows = (await pool.query(`SELECT role, COUNT(*)::int AS total, COUNT(*) FILTER (WHERE is_active=true)::int AS active, COUNT(*) FILTER (WHERE is_active=false)::int AS inactive FROM users GROUP BY role ORDER BY role`)).rows;
    } else if (t === 'students' || t === 'attendance' || t === 'performance') {
      rows = (await pool.query(
        `SELECT d.code AS dept, sp.roll_number, u.name, sp.semester,
                ROUND(COUNT(a.id) FILTER (WHERE a.status IN ('present', 'late')) * 100.0 / NULLIF(COUNT(a.id), 0), 1)::float AS attendance_pct,
                ex.avg_pct::float AS published_exam_avg_pct
         FROM student_profiles sp JOIN users u ON u.id = sp.user_id JOIN departments d ON d.id = sp.department_id
         LEFT JOIN attendance a ON a.student_id = sp.user_id
         LEFT JOIN (
           SELECT er.student_id, ROUND(AVG(CASE WHEN e.max_marks > 0 THEN (er.marks_obtained::numeric / e.max_marks) * 100 ELSE NULL END), 1) AS avg_pct
           FROM exam_results er JOIN examinations e ON e.id = er.exam_id WHERE e.results_published = true AND er.marks_obtained IS NOT NULL GROUP BY er.student_id
         ) ex ON ex.student_id = sp.user_id
         GROUP BY d.code, sp.roll_number, u.name, sp.semester, ex.avg_pct ORDER BY d.code, sp.semester, sp.roll_number`
      )).rows;
    } else if (t === 'staff' || t === 'leadership') {
      rows = (await pool.query(
        `SELECT u.role, u.name, u.email, u.is_active, COALESCE(tp.employee_id, dp.employee_id, dirp.employee_id) AS emp_id, d.code AS dept
         FROM users u LEFT JOIN teacher_profiles tp ON tp.user_id = u.id LEFT JOIN dean_profiles dp ON dp.user_id = u.id LEFT JOIN director_profiles dirp ON dirp.user_id = u.id LEFT JOIN departments d ON d.id = tp.department_id
         WHERE u.role IN ('director', 'dean', 'hod', 'teacher', 'college_admin') ORDER BY u.role, u.name`
      )).rows;
    } else if (t === 'exams') {
      rows = (await pool.query(`SELECT d.code AS dept, e.title, e.subject, e.semester, e.exam_date, e.results_published FROM examinations e JOIN departments d ON d.id = e.department_id ORDER BY e.exam_date DESC`)).rows;
    } else if (t === 'fees') {
      rows = (await pool.query(`SELECT d.code AS dept, d.name, COALESCE(SUM(fp.amount_paid), 0)::float AS collected FROM departments d LEFT JOIN student_profiles sp ON sp.department_id = d.id LEFT JOIN fee_payments fp ON fp.student_id = sp.user_id GROUP BY d.id, d.code, d.name ORDER BY d.code`)).rows;
    } else if (t === 'approvals') {
      rows = (await pool.query(`SELECT d.code AS dept, u.name AS teacher, fl.leave_type, fl.from_date, fl.to_date, fl.status FROM faculty_leave_requests fl JOIN users u ON u.id = fl.teacher_id JOIN departments d ON d.id = fl.department_id ORDER BY fl.created_at DESC`)).rows;
    } else if (t === 'activity') {
      rows = (await pool.query(`SELECT sa.action, sa.target_type, sa.target_id, u.name AS actor, sa.created_at FROM super_admin_audit_logs sa JOIN users u ON u.id = sa.admin_id ORDER BY sa.created_at DESC LIMIT 50`)).rows;
    }
    res.json({ report_type: t, generated_at: new Date().toISOString(), rows });
  } catch (err) {
    console.error('GET /api/super-admin/reports error:', err);
    res.status(500).json({ message: 'Failed to generate report' });
  }
});

/**
 * SUPER ADMIN PROFILE
 */
router.get('/profile', async (req, res) => {
  try {
    const userRes = await pool.query(`SELECT id, name, email, role FROM users WHERE id = $1`, [req.user.id]);
    if (userRes.rows.length === 0) return res.status(404).json({ message: 'User not found' });
    const profRes = await pool.query(`SELECT employee_id, designation, phone, office_location FROM super_admin_profiles WHERE user_id = $1`, [req.user.id]);
    res.json({
      profile: {
        ...userRes.rows[0],
        employee_id: profRes.rows[0]?.employee_id || 'SADM-001',
        designation: profRes.rows[0]?.designation || 'Super Administrator',
        phone: profRes.rows[0]?.phone || '',
        office_location: profRes.rows[0]?.office_location || '',
      },
    });
  } catch (err) {
    console.error('GET /api/super-admin/profile error:', err);
    res.status(500).json({ message: 'Failed to load profile' });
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
      `INSERT INTO super_admin_profiles (user_id, phone, office_location)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id) DO UPDATE
       SET phone = COALESCE($2, super_admin_profiles.phone),
           office_location = COALESCE($3, super_admin_profiles.office_location),
           updated_at = NOW()
       RETURNING user_id, employee_id, designation, phone, office_location`,
      [req.user.id, cleanPhone, cleanOffice]
    );
    res.json({ message: 'Profile updated', profile: up.rows[0] });
  } catch (err) {
    console.error('PATCH /api/super-admin/profile error:', err);
    res.status(500).json({ message: 'Failed to update profile' });
  }
});

module.exports = router;
