const pool = require('../config/db');

class ForbiddenError extends Error {
  constructor(message) {
    super(message);
    this.statusCode = 403;
  }
}

function calcClassesNeededFor75(present, total) {
  if (!total || total <= 0) return 0;
  return Math.max(0, Math.ceil(3 * total - 4 * present));
}

async function getStudentScopedData(studentId) {
    const [profRes, attRes, subAttRes, examRes, upExamRes, assignRes, placeRes, helpRes, eventRes] = await Promise.all([
    pool.query(
      `SELECT sp.roll_number, sp.semester, sp.section, sp.department_id, d.code AS dept_code, d.name AS dept_name
       FROM student_profiles sp LEFT JOIN departments d ON d.id = sp.department_id WHERE sp.user_id = $1`,
      [studentId]
    ),
    pool.query(
      `SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status IN ('present', 'late'))::int AS present
       FROM attendance WHERE student_id = $1`,
      [studentId]
    ),
    pool.query(
      `SELECT subject, COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status IN ('present', 'late'))::int AS present
       FROM attendance WHERE student_id = $1 GROUP BY subject ORDER BY subject`,
      [studentId]
    ),
    pool.query(
      `SELECT e.subject, e.title, er.marks_obtained, e.max_marks, e.exam_date
       FROM exam_results er JOIN examinations e ON e.id = er.exam_id
       WHERE er.student_id = $1 AND e.results_published = true AND er.marks_obtained IS NOT NULL
       ORDER BY e.exam_date DESC LIMIT 15`,
      [studentId]
    ),
    pool.query(
      `SELECT e.id, e.title, e.subject, e.exam_date
       FROM examinations e JOIN student_profiles sp ON sp.department_id = e.department_id AND sp.semester = e.semester
       WHERE sp.user_id = $1 AND e.exam_date >= CURRENT_DATE ORDER BY e.exam_date ASC LIMIT 10`,
      [studentId]
    ),
    pool.query(
      `SELECT a.id, a.title, a.subject, a.due_at AS due_date, s.id AS submission_id
       FROM assignments a
       JOIN student_profiles sp ON sp.department_id = a.department_id AND sp.semester = a.semester
       LEFT JOIN assignment_submissions s ON s.assignment_id = a.id AND s.student_id = $1
       WHERE sp.user_id = $1 AND a.status = 'published' AND s.id IS NULL ORDER BY a.due_at ASC NULLS LAST LIMIT 10`,
      [studentId]
    ),
    pool.query(`SELECT COUNT(*)::int AS active_drives FROM placement_drives WHERE is_active = true`),
    pool.query(`SELECT COUNT(*)::int AS open_tickets FROM helpdesk_tickets WHERE requester_id = $1 AND status IN ('open','in_progress','escalated')`, [studentId]),
    pool.query(`SELECT COUNT(*)::int AS registered_events FROM event_registrations WHERE student_id = $1`, [studentId]),
  ]);

  const prof = profRes.rows[0] || {};
  const totalAtt = attRes.rows[0]?.total || 0;
  const presentAtt = attRes.rows[0]?.present || 0;
  const overallPct = totalAtt > 0 ? Number(((presentAtt / totalAtt) * 100).toFixed(1)) : null;

  const belowThresholdSubjects = subAttRes.rows
    .filter((s) => s.total > 0 && (s.present / s.total) * 100 < 75)
    .map((s) => s.subject);

  const publishedPcts = examRes.rows
    .filter((e) => Number(e.max_marks) > 0)
    .map((e) => (Number(e.marks_obtained) / Number(e.max_marks)) * 100);
  const examAvgPct = publishedPcts.length
    ? Number((publishedPcts.reduce((a, b) => a + b, 0) / publishedPcts.length).toFixed(1))
    : null;

  return {
    profile: prof,
    attendanceSummary: {
      totalClasses: totalAtt,
      presentClasses: presentAtt,
      overallPct,
      classesNeededFor75: calcClassesNeededFor75(presentAtt, totalAtt),
      belowThresholdSubjects,
    },
    publishedExams: examRes.rows,
    examAvgPct,
    upcomingExams: upExamRes.rows,
    pendingAssignments: assignRes.rows,
    placementDrivesActive: placeRes.rows[0]?.active_drives || 0,
    openHelpdeskTickets: helpRes.rows[0]?.open_tickets || 0,
    registeredEvents: eventRes.rows[0]?.registered_events || 0,
    summaryText: `Department: ${prof.dept_code || 'N/A'} Sem ${prof.semester || '-'}; Attendance: ${
      overallPct != null ? `${overallPct}% (${presentAtt}/${totalAtt})` : 'No records yet'
    }; Published Exam Avg: ${examAvgPct != null ? `${examAvgPct}%` : 'No published results'}; Pending Assignments: ${
      assignRes.rows.length
    }; Upcoming Exams: ${upExamRes.rows.length}; Active Placement Drives: ${placeRes.rows[0]?.active_drives || 0}; Open Helpdesk Tickets: ${helpRes.rows[0]?.open_tickets || 0}; Registered Events: ${eventRes.rows[0]?.registered_events || 0}.`,
  };
}

async function getRoleScopedContext(user, options = {}) {
  const { role, id: userId } = user;

  if (role === 'student') {
    if (options.studentId && Number(options.studentId) !== userId) {
      throw new ForbiddenError('Students cannot access another student’s records');
    }
    return getStudentScopedData(userId);
  }

  if (role === 'parent') {
    const linksRes = await pool.query(
      `SELECT gs.student_id, u.name AS student_name FROM guardian_student gs JOIN users u ON u.id = gs.student_id WHERE gs.guardian_id = $1 ORDER BY gs.student_id ASC`,
      [userId]
    );
    if (linksRes.rows.length === 0) {
      return { linkedChildren: [], summaryText: 'No linked children found for this parent account.' };
    }
    const targetId = options.studentId ? Number(options.studentId) : linksRes.rows[0].student_id;
    const matched = linksRes.rows.find((l) => l.student_id === targetId);
    if (!matched) {
      throw new ForbiddenError('Access denied: child is not linked to this parent account');
    }
    const childData = await getStudentScopedData(targetId);
    return {
      linkedChildren: linksRes.rows,
      selectedChild: matched.student_name,
      ...childData,
      summaryText: `Child: ${matched.student_name}. ${childData.summaryText}`,
    };
  }

  if (role === 'teacher') {
    const [profRes, ttRes, assignRes] = await Promise.all([
      pool.query(`SELECT tp.employee_id, tp.department_id, d.code AS dept_code FROM teacher_profiles tp LEFT JOIN departments d ON d.id = tp.department_id WHERE tp.user_id = $1`, [userId]),
      pool.query(`SELECT DISTINCT subject, semester, section FROM timetable WHERE teacher_id = $1 ORDER BY semester, subject`, [userId]),
      pool.query(`SELECT COUNT(*)::int AS cnt FROM assignments WHERE teacher_id = $1`, [userId]),
    ]);
    const prof = profRes.rows[0] || {};
    return {
      departmentId: prof.department_id || null,
      assignedSubjects: ttRes.rows,
      assignmentsCreated: assignRes.rows[0]?.cnt || 0,
      summaryText: `Teacher (${prof.dept_code || 'N/A'}): ${ttRes.rows.length} assigned timetable subject-sections; ${assignRes.rows[0]?.cnt || 0} assignments created.`,
    };
  }

  if (role === 'hod') {
    const profRes = await pool.query(`SELECT tp.department_id, d.code AS dept_code, d.name AS dept_name FROM teacher_profiles tp JOIN departments d ON d.id = tp.department_id WHERE tp.user_id = $1`, [userId]);
    const dept = profRes.rows[0];
    if (!dept) return { summaryText: 'No department assigned to this HOD account.' };
    if (options.departmentId && Number(options.departmentId) !== dept.department_id) {
      throw new ForbiddenError('HOD cannot access another department’s records');
    }
    const [cntRes, attRes, leaveRes] = await Promise.all([
      pool.query(`SELECT (SELECT COUNT(*)::int FROM student_profiles WHERE department_id=$1) AS students, (SELECT COUNT(*)::int FROM teacher_profiles WHERE department_id=$1) AS faculty`, [dept.department_id]),
      pool.query(`SELECT ROUND(COUNT(*) FILTER (WHERE status IN ('present','late'))*100.0/NULLIF(COUNT(*),0),1)::float AS pct FROM attendance WHERE department_id=$1`, [dept.department_id]),
      pool.query(`SELECT COUNT(*)::int AS pending FROM faculty_leave_requests WHERE department_id=$1 AND status='pending'`, [dept.department_id]),
    ]);
    return {
      departmentId: dept.department_id,
      deptCode: dept.dept_code,
      students: cntRes.rows[0]?.students || 0,
      faculty: cntRes.rows[0]?.faculty || 0,
      attendancePct: attRes.rows[0]?.pct ?? null,
      pendingLeaves: leaveRes.rows[0]?.pending || 0,
      summaryText: `HOD Department ${dept.dept_code}: ${cntRes.rows[0]?.students || 0} students, ${cntRes.rows[0]?.faculty || 0} faculty, Attendance ${attRes.rows[0]?.pct ?? 'N/A'}%, Pending Leaves ${leaveRes.rows[0]?.pending || 0}.`,
    };
  }

  if (role === 'dean') {
    const ddRes = await pool.query(
      `SELECT d.id, d.code, d.name FROM dean_departments dd JOIN departments d ON d.id = dd.department_id WHERE dd.dean_id = $1 ORDER BY d.code`,
      [userId]
    );
    const deptIds = ddRes.rows.map((d) => d.id);
    if (options.departmentId && !deptIds.includes(Number(options.departmentId))) {
      throw new ForbiddenError('Dean cannot access unassigned departments');
    }
    if (deptIds.length === 0) return { assignedDepartments: [], summaryText: 'No departments assigned to this Dean.' };
    const statsRes = await pool.query(
      `SELECT d.code, COUNT(DISTINCT sp.user_id)::int AS students,
              ROUND(COUNT(a.id) FILTER (WHERE a.status IN ('present','late'))*100.0/NULLIF(COUNT(a.id),0),1)::float AS attendance_pct
       FROM departments d LEFT JOIN student_profiles sp ON sp.department_id=d.id LEFT JOIN attendance a ON a.department_id=d.id
       WHERE d.id = ANY($1) GROUP BY d.id, d.code ORDER BY d.code`,
      [deptIds]
    );
    return {
      assignedDepartments: statsRes.rows,
      summaryText: `Dean Scope (${statsRes.rows.map((r) => `${r.code}: ${r.students} students, Att ${r.attendance_pct ?? 'N/A'}%`).join('; ')}).`,
    };
  }

  if (role === 'director') {
    const [deptRes, feeRes] = await Promise.all([
      pool.query(
        `SELECT d.code, COUNT(DISTINCT sp.user_id)::int AS students,
                ROUND(COUNT(a.id) FILTER (WHERE a.status IN ('present','late'))*100.0/NULLIF(COUNT(a.id),0),1)::float AS attendance_pct
         FROM departments d LEFT JOIN student_profiles sp ON sp.department_id=d.id LEFT JOIN attendance a ON a.department_id=d.id
         GROUP BY d.id, d.code ORDER BY d.code`
      ),
      pool.query(`SELECT COALESCE(SUM(amount_paid),0)::float AS collected FROM fee_payments`),
    ]);
    return {
      departments: deptRes.rows,
      feesCollected: feeRes.rows[0]?.collected || 0,
      summaryText: `Director Institution Overview: ${deptRes.rows.length} departments; Total Fees Collected ₹${Number(feeRes.rows[0]?.collected || 0).toLocaleString('en-IN')}.`,
    };
  }

  // super_admin
  const [uRes, aiRes] = await Promise.all([
    pool.query(`SELECT COUNT(*)::int AS total_users, COUNT(*) FILTER (WHERE is_active=true)::int AS active_users FROM users`),
    pool.query(`SELECT COUNT(*)::int AS total_ai_requests, COUNT(*) FILTER (WHERE status='error')::int AS ai_errors FROM ai_usage_logs`),
  ]);
  return {
    totalUsers: uRes.rows[0]?.total_users || 0,
    activeUsers: uRes.rows[0]?.active_users || 0,
    totalAiRequests: aiRes.rows[0]?.total_ai_requests || 0,
    aiErrors: aiRes.rows[0]?.ai_errors || 0,
    summaryText: `Super Admin Command: ${uRes.rows[0]?.active_users || 0}/${uRes.rows[0]?.total_users || 0} active users; ${aiRes.rows[0]?.total_ai_requests || 0} AI requests logged.`,
  };
}

async function searchAuthorizedKnowledge(user, queryText) {
  const tokens = String(queryText || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3)
    .slice(0, 5);
  const pattern = tokens.length > 0 ? `%${tokens[0]}%` : '%';

  const sources = [];
  const noticeRes = await pool.query(
    `SELECT id, title, target_role FROM notices
     WHERE is_active = true AND (target_role = 'all' OR target_role = $1) AND (title ILIKE $2 OR content ILIKE $2)
     ORDER BY created_at DESC LIMIT 3`,
    [user.role, pattern]
  );
  for (const n of noticeRes.rows) {
    sources.push({ type: 'notice', id: n.id, title: n.title, ref: `/notices#${n.id}` });
  }

  if (['student', 'teacher', 'hod', 'dean', 'director', 'super_admin'].includes(user.role)) {
    const sylRes = await pool.query(
      `SELECT id, subject, title, status FROM syllabus_units
       WHERE subject ILIKE $1 OR title ILIKE $1 ORDER BY id DESC LIMIT 3`,
      [pattern]
    );
    for (const s of sylRes.rows) {
      sources.push({ type: 'syllabus', id: s.id, title: `${s.subject}: ${s.title} (${s.status})`, ref: `syllabus:${s.id}` });
    }
  }
  return sources;
}

async function computeExplainableInsights(user, options = {}) {
  const ctx = await getRoleScopedContext(user, options);
  const indicators = [];
  const recommendations = [];

  if (user.role === 'student' || user.role === 'parent') {
    const att = ctx.attendanceSummary || {};
    let attLevel = 'insufficient_data';
    if (att.overallPct != null) {
      attLevel = att.overallPct < 65 ? 'high' : att.overallPct < 75 ? 'medium' : 'low';
    }
    indicators.push({
      key: 'attendance_risk',
      label: 'Attendance Risk',
      level: attLevel,
      metric: att.overallPct != null ? `${att.overallPct}% (${att.presentClasses}/${att.totalClasses})` : 'No records',
      formula: 'High < 65%, Medium 65%-74.9%, Low >= 75% (current semester records)',
    });
    if (attLevel === 'high' || attLevel === 'medium') {
      recommendations.push({
        category: 'attendance',
        priority: 'high',
        title: 'Attendance Recovery Required',
        summary: `Attend the next ${att.classesNeededFor75} consecutive classes to reach the 75% eligibility threshold.`,
      });
    }

    let examLevel = 'insufficient_data';
    if (ctx.examAvgPct != null) {
      examLevel = ctx.examAvgPct < 40 ? 'high' : ctx.examAvgPct < 60 ? 'medium' : 'low';
    }
    indicators.push({
      key: 'academic_performance_risk',
      label: 'Published Exam Performance Risk',
      level: examLevel,
      metric: ctx.examAvgPct != null ? `${ctx.examAvgPct}% avg` : 'No published exams',
      formula: 'High < 40%, Medium 40%-59.9%, Low >= 60% (published exams only)',
    });

    const pendingCount = ctx.pendingAssignments?.length || 0;
    const assignLevel = pendingCount >= 2 ? 'high' : pendingCount === 1 ? 'medium' : 'low';
    indicators.push({
      key: 'assignment_completion_risk',
      label: 'Assignment Completion Risk',
      level: assignLevel,
      metric: `${pendingCount} pending`,
      formula: 'High >= 2 pending, Medium = 1 pending, Low = 0 pending',
    });
    if (pendingCount > 0) {
      recommendations.push({
        category: 'assignments',
        priority: assignLevel === 'high' ? 'high' : 'medium',
        title: `${pendingCount} Pending Assignment(s)`,
        summary: `Prioritize pending work in: ${ctx.pendingAssignments.slice(0, 3).map((a) => a.subject).join(', ')}.`,
      });
    }
  } else {
    indicators.push({
      key: 'role_summary',
      label: `${user.role.toUpperCase()} Operational Summary`,
      level: 'info',
      metric: ctx.summaryText,
      formula: 'Aggregated strictly within authorized role/department scope',
    });
  }

  return { context: ctx, indicators, recommendations };
}

module.exports = {
  ForbiddenError,
  getRoleScopedContext,
  searchAuthorizedKnowledge,
  computeExplainableInsights,
};
