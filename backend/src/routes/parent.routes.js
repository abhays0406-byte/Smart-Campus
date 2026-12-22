const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')
const { authorize } = require('../middleware/auth.middleware')

const isPositiveInt = v => Number.isInteger(v) && v > 0
const parseId = raw => (/^\d+$/.test(String(raw)) ? parseInt(raw, 10) : NaN)

async function verifyGuardianLink(parentId, studentId) {
  const link = await pool.query(
    `SELECT sp.user_id, sp.department_id, sp.semester, sp.section, sp.batch, sp.roll_number
     FROM guardian_student gs
     JOIN student_profiles sp ON sp.user_id = gs.student_id
     WHERE gs.guardian_id = $1 AND gs.student_id = $2
     LIMIT 1`,
    [parentId, studentId]
  )
  return link.rows[0] || null
}

async function requireLinkedChild(req, res) {
  const studentId = parseId(req.params.studentId)
  if (!isPositiveInt(studentId)) {
    res.status(400).json({ message: 'Invalid student id' })
    return null
  }
  const child = await verifyGuardianLink(req.user.id, studentId)
  if (!child) {
    res.status(403).json({ message: 'Access denied: student is not linked to your account' })
    return null
  }
  return child
}

// GET /api/parent/children/:studentId/timetable
router.get('/children/:studentId/timetable', protect, authorize('parent'), async (req, res) => {
  try {
    const child = await requireLinkedChild(req, res)
    if (!child) return
    const secB1 = child.batch ? `${child.section}-${child.batch}` : null
    const r = await pool.query(
      `SELECT t.id, t.day, t.start_time, t.end_time, t.subject, t.room, t.section,
              CASE WHEN t.section LIKE '%-B%' THEN 'practical' ELSE 'theory' END AS class_type,
              u.name AS teacher_name
       FROM timetable t
       LEFT JOIN users u ON u.id = t.teacher_id
       WHERE t.department_id = $1 AND t.semester = $2
         AND (t.section = $3 OR ($4::varchar IS NOT NULL AND t.section = $4))
       ORDER BY CASE t.day
         WHEN 'Monday' THEN 1 WHEN 'Tuesday' THEN 2 WHEN 'Wednesday' THEN 3
         WHEN 'Thursday' THEN 4 WHEN 'Friday' THEN 5 WHEN 'Saturday' THEN 6 ELSE 7 END, t.start_time ASC`,
      [child.department_id, child.semester, child.section, secB1]
    )
    res.json(r.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// GET /api/parent/children/:studentId/assignments
router.get('/children/:studentId/assignments', protect, authorize('parent'), async (req, res) => {
  try {
    const child = await requireLinkedChild(req, res)
    if (!child) return
    const r = await pool.query(
      `SELECT a.id, a.title, a.description, a.subject, a.subject_code, a.due_at, a.max_marks,
              s.status AS submission_status, s.marks_obtained, s.feedback, s.submitted_at
       FROM assignments a
       LEFT JOIN LATERAL (
         SELECT status, marks_obtained, feedback, submitted_at
         FROM assignment_submissions
         WHERE assignment_id = a.id AND student_id = $1
         ORDER BY attempt_number DESC LIMIT 1
       ) s ON true
       WHERE a.department_id = $2 AND a.semester = $3 AND a.section = $4 AND a.status = 'published'
       ORDER BY a.due_at DESC`,
      [child.user_id, child.department_id, child.semester, child.section]
    )
    res.json(r.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// GET /api/parent/children/:studentId/exams (published results only)
router.get('/children/:studentId/exams', protect, authorize('parent'), async (req, res) => {
  try {
    const child = await requireLinkedChild(req, res)
    if (!child) return
    const r = await pool.query(
      `SELECT e.id, e.title, e.subject, e.exam_type, e.exam_date, e.max_marks, e.results_published,
              CASE WHEN e.results_published = true THEN er.marks_obtained ELSE NULL END AS marks_obtained,
              CASE WHEN e.results_published = true THEN er.remarks ELSE NULL END AS remarks
       FROM examinations e
       LEFT JOIN exam_results er ON er.exam_id = e.id AND er.student_id = $1
       WHERE e.department_id = $2 AND e.semester = $3
       ORDER BY e.exam_date DESC`,
      [child.user_id, child.department_id, child.semester]
    )
    res.json(r.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// GET /api/parent/children/:studentId/fees
router.get('/children/:studentId/fees', protect, authorize('parent'), async (req, res) => {
  try {
    const child = await requireLinkedChild(req, res)
    if (!child) return
    const payments = await pool.query(
      `SELECT fp.id, fp.receipt_no, fp.amount_paid, fp.payment_mode, fp.payment_date, fs.academic_year, fs.semester
       FROM fee_payments fp
       JOIN fee_structures fs ON fs.id = fp.fee_structure_id
       WHERE fp.student_id = $1
       ORDER BY fp.payment_date DESC`,
      [child.user_id]
    )
    res.json({ payments: payments.rows })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// GET /api/parent/children/:studentId/services (excludes sensitive complaint description)
router.get('/children/:studentId/services', protect, authorize('parent'), async (req, res) => {
  try {
    const child = await requireLinkedChild(req, res)
    if (!child) return
    const r = await pool.query(
      `SELECT id, service_type, title, status, review_remarks, created_at, reviewed_at
       FROM student_service_requests
       WHERE student_id = $1
       ORDER BY created_at DESC`,
      [child.user_id]
    )
    res.json(r.rows)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

// GET /api/parent/children/:studentId/overview (P5/P6 insights)
router.get('/children/:studentId/overview', protect, authorize('parent'), async (req, res) => {
  try {
    const child = await requireLinkedChild(req, res)
    if (!child) return
    const [pubExams, upExams, pendingAsg, recentSub, recentSvc, feePays] = await Promise.all([
      pool.query(
        `SELECT e.subject, e.title, e.exam_date, e.max_marks, e.semester, er.marks_obtained
         FROM examinations e
         JOIN exam_results er ON er.exam_id = e.id AND er.student_id = $1
         WHERE e.department_id = $2 AND e.results_published = true AND er.marks_obtained IS NOT NULL
         ORDER BY e.exam_date DESC LIMIT 10`,
        [child.user_id, child.department_id]
      ),
      pool.query(
        `SELECT id, title, subject, exam_type, exam_date, max_marks
         FROM examinations
         WHERE department_id = $1 AND semester = $2 AND exam_date >= CURRENT_DATE
         ORDER BY exam_date ASC LIMIT 5`,
        [child.department_id, child.semester]
      ),
      pool.query(
        `SELECT a.id, a.title, a.subject, a.due_at, a.max_marks
         FROM assignments a
         WHERE a.department_id = $1 AND a.semester = $2 AND a.section = $3 AND a.status = 'published'
           AND NOT EXISTS (SELECT 1 FROM assignment_submissions s WHERE s.assignment_id = a.id AND s.student_id = $4)
         ORDER BY a.due_at ASC LIMIT 5`,
        [child.department_id, child.semester, child.section, child.user_id]
      ),
      pool.query(
        `SELECT a.title, a.subject, s.status, s.marks_obtained, a.max_marks, s.submitted_at
         FROM assignment_submissions s
         JOIN assignments a ON a.id = s.assignment_id
         WHERE s.student_id = $1
         ORDER BY s.submitted_at DESC LIMIT 5`,
        [child.user_id]
      ),
      pool.query(
        `SELECT id, service_type, title, status, review_remarks, created_at
         FROM student_service_requests
         WHERE student_id = $1
         ORDER BY created_at DESC LIMIT 5`,
        [child.user_id]
      ),
      pool.query(
        `SELECT fp.id, fp.receipt_no, fp.amount_paid, fp.payment_mode, fp.payment_date
         FROM fee_payments fp
         WHERE fp.student_id = $1
         ORDER BY fp.payment_date DESC LIMIT 5`,
        [child.user_id]
      ),
    ])
    res.json({
      academic_performance: pubExams.rows,
      upcoming_exams: upExams.rows,
      pending_assignments: pendingAsg.rows,
      recent_submissions: recentSub.rows,
      recent_services: recentSvc.rows,
      fee_payments: feePays.rows,
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
module.exports.verifyGuardianLink = verifyGuardianLink
