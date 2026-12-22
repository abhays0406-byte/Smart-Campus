const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { protect, authorize } = require('../middleware/auth.middleware');

/**
 * GET /api/teacher/classes
 * Returns assigned classes from timetable for the authenticated teacher,
 * along with student roster, attendance summary, and published exam marks summary.
 */
router.get('/classes', protect, authorize('teacher', 'hod'), async (req, res) => {
  try {
    const teacherId = req.user.id;

    // 1. Fetch assigned timetable slots for this teacher
    const slotsRes = await pool.query(
      `SELECT t.id, t.department_id, d.name AS department_name, t.semester, t.section,
              t.day, t.start_time, t.end_time, t.subject, t.room
       FROM timetable t
       LEFT JOIN departments d ON d.id = t.department_id
       WHERE t.teacher_id = $1
       ORDER BY t.semester, t.section, t.subject, t.day, t.start_time`,
      [teacherId]
    );

    const slots = slotsRes.rows;

    // Group into distinct class cohorts (department_id, semester, section, subject)
    const cohortMap = new Map();
    for (const s of slots) {
      const key = `${s.department_id}|${s.semester}|${s.section || ''}|${s.subject}`;
      if (!cohortMap.has(key)) {
        const isLab = /\b(lab|practical|b1|b2)\b/i.test(s.section || '') || /\b(lab|practical)\b/i.test(s.subject || '');
        const batchMatch = (s.section || '').match(/\b(B1|B2)\b/i);
        cohortMap.set(key, {
          key,
          department_id: s.department_id,
          department_name: s.department_name,
          semester: s.semester,
          section: s.section,
          subject: s.subject,
          class_type: isLab ? 'Practical' : 'Theory',
          batch: batchMatch ? batchMatch[1].toUpperCase() : null,
          schedules: [],
          students: [],
        });
      }
      cohortMap.get(key).schedules.push({
        id: s.id,
        day: s.day,
        start_time: s.start_time,
        end_time: s.end_time,
        room: s.room,
      });
    }

    const classes = Array.from(cohortMap.values());

    // 2. For each cohort, fetch student roster + attendance summary + published exam marks summary
    for (const cls of classes) {
      // Base section without B1/B2 suffix if needed, or exact match / batch match
      const baseSection = (cls.section || '').replace(/\s*\(?(B1|B2)\)?/i, '').trim();

      const studentParams = [cls.department_id, cls.semester];
      let sectionFilter = '';
      if (baseSection) {
        studentParams.push(baseSection);
        sectionFilter = `AND (sp.section = $${studentParams.length} OR sp.section = $${studentParams.length} || ' (' || COALESCE(sp.batch, '') || ')')`;
      }
      let batchFilter = '';
      if (cls.batch) {
        studentParams.push(cls.batch);
        batchFilter = `AND sp.batch = $${studentParams.length}`;
      }

      const studentsRes = await pool.query(
        `SELECT u.id AS student_id, u.name, u.email, sp.roll_number, sp.section, sp.batch,
                COALESCE(att.total_classes, 0)::int AS total_classes,
                COALESCE(att.present_classes, 0)::int AS present_classes,
                CASE WHEN COALESCE(att.total_classes, 0) > 0
                  THEN ROUND((att.present_classes::numeric / att.total_classes) * 100, 1)
                  ELSE 0 END AS attendance_percentage,
                COALESCE(ex.exams_count, 0)::int AS published_exams_count,
                ex.avg_percentage AS published_avg_percentage
         FROM student_profiles sp
         JOIN users u ON u.id = sp.user_id
         LEFT JOIN (
           SELECT a.student_id,
                  COUNT(*) AS total_classes,
                  COUNT(*) FILTER (WHERE a.status IN ('present', 'late')) AS present_classes
           FROM attendance a
           WHERE LOWER(a.subject) = LOWER($3)
           GROUP BY a.student_id
         ) att ON att.student_id = u.id
         LEFT JOIN (
           SELECT er.student_id,
                  COUNT(*) AS exams_count,
                  ROUND(AVG(CASE WHEN e.max_marks > 0 THEN (er.marks_obtained::numeric / e.max_marks) * 100 ELSE NULL END), 1) AS avg_percentage
           FROM exam_results er
           JOIN examinations e ON e.id = er.exam_id
           WHERE e.results_published = true
             AND LOWER(e.subject) = LOWER($3)
             AND er.marks_obtained IS NOT NULL
           GROUP BY er.student_id
         ) ex ON ex.student_id = u.id
         WHERE sp.department_id = $1
           AND sp.semester = $2
           ${sectionFilter.replace(/\$(\d+)/g, (_, n) => `$${Number(n) + 1}`)}
           ${batchFilter.replace(/\$(\d+)/g, (_, n) => `$${Number(n) + 1}`)}
         ORDER BY sp.roll_number ASC, u.name ASC`,
        [cls.department_id, cls.semester, cls.subject, ...studentParams.slice(2)]
      );

      cls.students = studentsRes.rows;
    }

    res.json({ classes });
  } catch (err) {
    console.error('GET /api/teacher/classes error:', err);
    res.status(500).json({ message: 'Failed to load assigned classes' });
  }
});

/**
 * GET /api/teacher/profile
 * Returns authenticated teacher's profile (read-only employee_id, designation, department).
 */
router.get('/profile', protect, authorize('teacher', 'hod'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.role,
              tp.employee_id, tp.designation, tp.phone, tp.joining_date,
              tp.department_id, d.name AS department_name
       FROM users u
       LEFT JOIN teacher_profiles tp ON tp.user_id = u.id
       LEFT JOIN departments d ON d.id = tp.department_id
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher profile not found' });
    }

    res.json({ profile: result.rows[0] });
  } catch (err) {
    console.error('GET /api/teacher/profile error:', err);
    res.status(500).json({ message: 'Failed to load teacher profile' });
  }
});

/**
 * PATCH /api/teacher/profile
 * Allows teacher/hod to update only their own phone number.
 * Rejects protected fields (employee_id, designation, department_id, role) with 403.
 */
router.patch('/profile', protect, authorize('teacher', 'hod'), async (req, res) => {
  try {
    const protectedFields = ['employee_id', 'designation', 'department_id', 'role', 'joining_date', 'email', 'name'];
    const attemptedProtected = protectedFields.filter((f) => req.body[f] !== undefined);
    if (attemptedProtected.length > 0) {
      return res.status(403).json({
        message: `Cannot modify protected profile field(s): ${attemptedProtected.join(', ')}`,
      });
    }

    const { phone } = req.body;
    if (phone === undefined || phone === null || String(phone).trim() === '') {
      return res.status(400).json({ message: 'Phone number is required' });
    }

    const cleanPhone = String(phone).trim();
    if (!/^[0-9+\-\s()]{7,20}$/.test(cleanPhone)) {
      return res.status(400).json({ message: 'Invalid phone number format' });
    }

    const updateRes = await pool.query(
      `UPDATE teacher_profiles
       SET phone = $1
       WHERE user_id = $2
       RETURNING id, user_id, employee_id, department_id, designation, phone, joining_date`,
      [cleanPhone, req.user.id]
    );

    if (updateRes.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher profile record not found' });
    }

    res.json({ message: 'Profile updated', profile: updateRes.rows[0] });
  } catch (err) {
    console.error('PATCH /api/teacher/profile error:', err);
    res.status(500).json({ message: 'Failed to update teacher profile' });
  }
});

module.exports = router;
