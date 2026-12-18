const express = require('express')
const router = express.Router()
const { z } = require('zod')
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')
const { authorize } = require('../middleware/auth.middleware')

const EXAM_TYPES = ['internal', 'external', 'practical', 'viva']
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/

const createExamSchema = z.object({
  title: z.string().trim().min(1).max(200),
  department_id: z.coerce.number().int().positive(),
  semester: z.coerce.number().int().min(1).max(8),
  subject: z.string().trim().min(1).max(150),
  exam_date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'exam_date must be YYYY-MM-DD'),
  start_time: z.string().trim().regex(timeRegex).optional().nullable().or(z.literal('')),
  end_time: z.string().trim().regex(timeRegex).optional().nullable().or(z.literal('')),
  room: z.string().trim().max(60).optional().nullable(),
  max_marks: z.coerce.number().int().positive().max(1000).default(100),
  exam_type: z.enum(EXAM_TYPES).default('internal'),
})

const updateExamSchema = createExamSchema.partial().refine(
  (obj) => Object.keys(obj).length > 0,
  { message: 'At least one field must be provided' }
)

const saveResultsSchema = z.object({
  results: z.array(
    z.object({
      student_id: z.coerce.number().int().positive(),
      marks_obtained: z.preprocess(
        (v) => (v === '' || v === null || v === undefined ? null : v),
        z.coerce.number().min(0).nullable()
      ).optional(),
      remarks: z.string().trim().max(500).optional().nullable(),
    })
  ).min(1),
})

function parsePositiveInt(val) {
  if (typeof val === 'number') return Number.isInteger(val) && val > 0 ? val : null
  if (typeof val === 'string' && /^\d+$/.test(val.trim())) {
    const n = parseInt(val.trim(), 10)
    return Number.isInteger(n) && n > 0 ? n : null
  }
  return null
}

function toMinutes(t) {
  if (!t) return null
  const [h, m] = String(t).split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

async function getStaffDepartmentId(userId) {
  const res = await pool.query('SELECT department_id FROM teacher_profiles WHERE user_id = $1', [userId])
  return res.rows[0]?.department_id || null
}

async function teacherOwnsExamSubject(teacherId, exam) {
  const res = await pool.query(
    `SELECT 1 FROM timetable
     WHERE teacher_id = $1 AND department_id = $2 AND semester = $3 AND LOWER(TRIM(subject)) = LOWER(TRIM($4))
     LIMIT 1`,
    [teacherId, exam.department_id, exam.semester, exam.subject]
  )
  return res.rows.length > 0
}

async function notifyExamCohort(exam, titlePrefix) {
  try {
    const title = `${titlePrefix}: ${exam.title}`.slice(0, 200)
    const dateLabel = String(exam.exam_date).slice(0, 10)
    const message = `${exam.subject} (${exam.exam_type}) on ${dateLabel}${exam.room ? ` in ${exam.room}` : ''} [Exam #${exam.id}].`
    await pool.query(
      `INSERT INTO notifications (user_id, title, message, type)
       SELECT sp.user_id, $3::varchar(200), $4::text, 'info'::varchar(20)
       FROM student_profiles sp
       JOIN users u ON u.id = sp.user_id
       WHERE sp.department_id = $1
         AND sp.semester = $2
         AND COALESCE(u.is_active, true) = true
         AND NOT EXISTS (
           SELECT 1 FROM notifications n
           WHERE n.user_id = sp.user_id AND n.title = $3::varchar(200) AND n.message = $4::text
         )`,
      [exam.department_id, exam.semester, title, message]
    )
  } catch (err) {
    console.error('Exam notification error:', err.message)
  }
}

// 1. Student Examination Hub endpoint (own cohort & own marks only)
router.get('/student', protect, authorize('student'), async (req, res) => {
  try {
    const spRes = await pool.query(
      `SELECT sp.user_id, sp.department_id, sp.semester, sp.section, d.name AS department_name, d.code AS dept_code
       FROM student_profiles sp
       JOIN departments d ON d.id = sp.department_id
       WHERE sp.user_id = $1`,
      [req.user.id]
    )
    const sp = spRes.rows[0]
    if (!sp) return res.status(404).json({ message: 'Student profile not found' })

    const reqSem = req.query.semester ? parsePositiveInt(req.query.semester) : sp.semester
    if (!reqSem || reqSem > 8) {
      return res.status(400).json({ message: 'Semester must be between 1 and 8' })
    }

    const conditions = ['e.department_id = $2', 'e.semester = $3']
    const params = [req.user.id, sp.department_id, reqSem]

    if (req.query.exam_type && req.query.exam_type !== 'all') {
      if (!EXAM_TYPES.includes(req.query.exam_type)) {
        return res.status(400).json({ message: 'Invalid exam_type' })
      }
      params.push(req.query.exam_type)
      conditions.push(`e.exam_type = $${params.length}`)
    }

    const result = await pool.query(
      `SELECT e.id, e.title, e.department_id, e.semester, e.subject, e.exam_date,
              e.start_time, e.end_time, e.room, e.max_marks, e.exam_type, e.results_published,
              CASE WHEN e.results_published THEN er.marks_obtained ELSE NULL END AS marks_obtained,
              CASE WHEN e.results_published THEN er.remarks ELSE NULL END AS remarks
       FROM examinations e
       LEFT JOIN exam_results er ON er.exam_id = e.id AND er.student_id = $1
       WHERE ${conditions.join(' AND ')}
       ORDER BY e.exam_date ASC, e.start_time ASC NULLS LAST, e.id ASC`,
      params
    )

    const todayStr = new Date().toISOString().slice(0, 10)
    const schedule = result.rows.map((r) => {
      const hasMarks = r.marks_obtained !== null && r.marks_obtained !== undefined
      const pct = hasMarks && r.max_marks > 0
        ? Math.round((parseFloat(r.marks_obtained) * 1000) / r.max_marks) / 10
        : null
      return {
        ...r,
        result_available: hasMarks,
        percentage: pct,
      }
    })

    const resultsByType = { internal: [], external: [], practical: [], viva: [] }
    for (const item of schedule) {
      if (resultsByType[item.exam_type]) {
        resultsByType[item.exam_type].push(item)
      }
    }

    const upcomingCount = schedule.filter((r) => {
      const dStr = r.exam_date instanceof Date ? r.exam_date.toISOString().slice(0, 10) : String(r.exam_date).slice(0, 10)
      return dStr >= todayStr
    }).length
    const resultsAvailable = schedule.filter((r) => r.result_available).length

    res.json({
      cohort: {
        department_id: sp.department_id,
        department_name: sp.department_name,
        dept_code: sp.dept_code,
        semester: reqSem,
        current_semester: sp.semester,
        section: sp.section,
      },
      overview: {
        total_exams: schedule.length,
        upcoming_count: upcomingCount,
        results_available: resultsAvailable,
      },
      schedule,
      results_by_type: resultsByType,
    })
  } catch (err) {
    console.error('GET /exams/student error:', err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

// 2. List examinations (Admin, HOD own dept, Teacher assigned subjects)
router.get(
  '/',
  protect,
  authorize('super_admin', 'college_admin', 'hod', 'teacher'),
  async (req, res) => {
    try {
      const conditions = []
      const params = []

      if (req.user.role === 'hod') {
        const hodDept = await getStaffDepartmentId(req.user.id)
        if (!hodDept) return res.status(403).json({ message: 'HOD department profile not found' })
        if (req.query.department_id && parsePositiveInt(req.query.department_id) !== Number(hodDept)) {
          return res.status(403).json({ message: 'HOD can only view examinations in their own department' })
        }
        params.push(hodDept)
        conditions.push(`e.department_id = $${params.length}`)
      } else if (req.user.role === 'teacher') {
        params.push(req.user.id)
        conditions.push(`EXISTS (
          SELECT 1 FROM timetable t
          WHERE t.teacher_id = $${params.length}
            AND t.department_id = e.department_id
            AND t.semester = e.semester
            AND LOWER(TRIM(t.subject)) = LOWER(TRIM(e.subject))
        )`)
      } else if (req.query.department_id) {
        const dId = parsePositiveInt(req.query.department_id)
        if (!dId) return res.status(400).json({ message: 'Invalid department_id' })
        params.push(dId)
        conditions.push(`e.department_id = $${params.length}`)
      }

      if (req.query.semester) {
        const sem = parsePositiveInt(req.query.semester)
        if (!sem || sem > 8) return res.status(400).json({ message: 'Invalid semester' })
        params.push(sem)
        conditions.push(`e.semester = $${params.length}`)
      }

      const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
      const result = await pool.query(
        `SELECT e.*, d.code AS dept_code, COUNT(er.id)::int AS results_count
         FROM examinations e
         JOIN departments d ON d.id = e.department_id
         LEFT JOIN exam_results er ON er.exam_id = e.id
         ${whereSql}
         GROUP BY e.id, d.code
         ORDER BY e.exam_date DESC, e.id DESC`,
        params
      )
      res.json(result.rows)
    } catch (err) {
      console.error('GET /exams error:', err.message)
      res.status(500).json({ message: 'Server error' })
    }
  }
)

// 3. Create examination (Super Admin, College Admin, HOD own dept)
router.post('/', protect, authorize('super_admin', 'college_admin', 'hod'), async (req, res) => {
  const parsed = createExamSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid examination data' })
  }
  const d = parsed.data
  const startTime = d.start_time || null
  const endTime = d.end_time || null
  if (startTime && endTime && toMinutes(endTime) <= toMinutes(startTime)) {
    return res.status(400).json({ message: 'end_time must be after start_time' })
  }

  try {
    if (req.user.role === 'hod') {
      const hodDept = await getStaffDepartmentId(req.user.id)
      if (!hodDept || Number(d.department_id) !== Number(hodDept)) {
        return res.status(403).json({ message: 'HOD can only create examinations in their own department' })
      }
    }

    const result = await pool.query(
      `INSERT INTO examinations (title, department_id, semester, subject, exam_date, start_time, end_time, room, max_marks, exam_type)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [d.title, d.department_id, d.semester, d.subject, d.exam_date, startTime, endTime, d.room || null, d.max_marks, d.exam_type]
    )
    const created = result.rows[0]
    await notifyExamCohort(created, 'New Examination Scheduled')
    res.status(201).json(created)
  } catch (err) {
    console.error('POST /exams error:', err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

// 4. Update examination (Super Admin, College Admin, HOD own dept)
router.patch('/:id', protect, authorize('super_admin', 'college_admin', 'hod'), async (req, res) => {
  const id = parsePositiveInt(req.params.id)
  if (!id) return res.status(400).json({ message: 'Invalid examination id' })

  const parsed = updateExamSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid update data' })
  }

  try {
    const existingRes = await pool.query('SELECT * FROM examinations WHERE id = $1', [id])
    if (existingRes.rows.length === 0) return res.status(404).json({ message: 'Examination not found' })
    const existing = existingRes.rows[0]

    if (req.user.role === 'hod') {
      const hodDept = await getStaffDepartmentId(req.user.id)
      if (!hodDept || Number(existing.department_id) !== Number(hodDept)) {
        return res.status(403).json({ message: 'HOD can only update examinations in their own department' })
      }
      if (parsed.data.department_id && Number(parsed.data.department_id) !== Number(hodDept)) {
        return res.status(403).json({ message: 'HOD cannot move examinations to another department' })
      }
    }

    const merged = {
      title: parsed.data.title ?? existing.title,
      department_id: parsed.data.department_id ?? existing.department_id,
      semester: parsed.data.semester ?? existing.semester,
      subject: parsed.data.subject ?? existing.subject,
      exam_date: parsed.data.exam_date ?? (existing.exam_date instanceof Date ? existing.exam_date.toISOString().slice(0, 10) : String(existing.exam_date).slice(0, 10)),
      start_time: parsed.data.start_time !== undefined ? (parsed.data.start_time || null) : existing.start_time,
      end_time: parsed.data.end_time !== undefined ? (parsed.data.end_time || null) : existing.end_time,
      room: parsed.data.room !== undefined ? (parsed.data.room || null) : existing.room,
      max_marks: parsed.data.max_marks ?? existing.max_marks,
      exam_type: parsed.data.exam_type ?? existing.exam_type,
    }

    if (merged.start_time && merged.end_time && toMinutes(merged.end_time) <= toMinutes(merged.start_time)) {
      return res.status(400).json({ message: 'end_time must be after start_time' })
    }

    const updated = await pool.query(
      `UPDATE examinations
       SET title=$1, department_id=$2, semester=$3, subject=$4, exam_date=$5,
           start_time=$6, end_time=$7, room=$8, max_marks=$9, exam_type=$10
       WHERE id=$11
       RETURNING *`,
      [
        merged.title, merged.department_id, merged.semester, merged.subject, merged.exam_date,
        merged.start_time, merged.end_time, merged.room, merged.max_marks, merged.exam_type, id,
      ]
    )
    await notifyExamCohort(updated.rows[0], 'Examination Schedule Updated')
    res.json(updated.rows[0])
  } catch (err) {
    console.error('PATCH /exams/:id error:', err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

// 5. Get exam results roster (with fixed student_id = sp.user_id)
router.get(
  '/:id/results',
  protect,
  authorize('super_admin', 'college_admin', 'hod', 'teacher'),
  async (req, res) => {
    const id = parsePositiveInt(req.params.id)
    if (!id) return res.status(400).json({ message: 'Invalid examination id' })

    try {
      const examRes = await pool.query('SELECT * FROM examinations WHERE id = $1', [id])
      if (examRes.rows.length === 0) return res.status(404).json({ message: 'Examination not found' })
      const exam = examRes.rows[0]

      if (req.user.role === 'hod') {
        const hodDept = await getStaffDepartmentId(req.user.id)
        if (!hodDept || Number(exam.department_id) !== Number(hodDept)) {
          return res.status(403).json({ message: 'HOD can only view results in their own department' })
        }
      } else if (req.user.role === 'teacher') {
        const owns = await teacherOwnsExamSubject(req.user.id, exam)
        if (!owns) {
          return res.status(403).json({ message: 'Teacher can only view results for assigned subjects' })
        }
      }

      const result = await pool.query(
        `SELECT sp.user_id AS student_id, u.name, sp.roll_number, sp.section,
                er.marks_obtained, er.remarks, e.max_marks
         FROM student_profiles sp
         JOIN users u ON u.id = sp.user_id
         JOIN examinations e ON e.id = $1
         LEFT JOIN exam_results er ON er.student_id = sp.user_id AND er.exam_id = $1
         WHERE sp.department_id = e.department_id
           AND sp.semester = e.semester
         ORDER BY sp.roll_number`,
        [id]
      )
      res.json(result.rows)
    } catch (err) {
      console.error('GET /exams/:id/results error:', err.message)
      res.status(500).json({ message: 'Server error' })
    }
  }
)

// 6. Save/upsert exam results (transactional, bounds-checked, cohort-validated, with notifications)
router.post(
  '/:id/results',
  protect,
  authorize('super_admin', 'college_admin', 'hod', 'teacher'),
  async (req, res) => {
    const id = parsePositiveInt(req.params.id)
    if (!id) return res.status(400).json({ message: 'Invalid examination id' })

    const parsed = saveResultsSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid results payload' })
    }

    const client = await pool.connect()
    try {
      const examRes = await client.query('SELECT * FROM examinations WHERE id = $1', [id])
      if (examRes.rows.length === 0) return res.status(404).json({ message: 'Examination not found' })
      const exam = examRes.rows[0]

      if (req.user.role === 'hod') {
        const hodDept = await getStaffDepartmentId(req.user.id)
        if (!hodDept || Number(exam.department_id) !== Number(hodDept)) {
          return res.status(403).json({ message: 'HOD can only enter marks in their own department' })
        }
      } else if (req.user.role === 'teacher') {
        const owns = await teacherOwnsExamSubject(req.user.id, exam)
        if (!owns) {
          return res.status(403).json({ message: 'Teacher can only enter marks for assigned subjects' })
        }
      }

      for (const r of parsed.data.results) {
        if (r.marks_obtained !== undefined && r.marks_obtained !== null) {
          if (r.marks_obtained < 0 || r.marks_obtained > exam.max_marks) {
            return res.status(400).json({
              message: `marks_obtained must be between 0 and ${exam.max_marks}`,
            })
          }
        }
      }

      const studentIds = [...new Set(parsed.data.results.map((r) => r.student_id))]
      const validStuRes = await client.query(
        `SELECT user_id FROM student_profiles
         WHERE user_id = ANY($1::int[]) AND department_id = $2 AND semester = $3`,
        [studentIds, exam.department_id, exam.semester]
      )
      const validSet = new Set(validStuRes.rows.map((r) => r.user_id))
      if (validSet.size !== studentIds.length) {
        return res.status(400).json({ message: 'One or more student_id values do not belong to this examination cohort' })
      }

      await client.query('BEGIN')
      for (const r of parsed.data.results) {
        const marks = r.marks_obtained !== undefined ? r.marks_obtained : null
        await client.query(
          `INSERT INTO exam_results (exam_id, student_id, marks_obtained, remarks)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (exam_id, student_id) DO UPDATE SET marks_obtained = $3, remarks = $4`,
          [id, r.student_id, marks, r.remarks || null]
        )
      }

      await client.query('COMMIT')
      res.json({ message: 'Results saved', saved_count: parsed.data.results.length })
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {})
      console.error('POST /exams/:id/results error:', err.message)
      res.status(500).json({ message: 'Server error' })
    } finally {
      client.release()
    }
  }
)

// 6b. Explicit result publication action (notifies students with saved non-null marks)
router.post(
  '/:id/publish-results',
  protect,
  authorize('super_admin', 'college_admin', 'hod', 'teacher'),
  async (req, res) => {
    const id = parsePositiveInt(req.params.id)
    if (!id) return res.status(400).json({ message: 'Invalid examination id' })

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`exam_pub:${id}`])

      const examRes = await client.query('SELECT * FROM examinations WHERE id = $1', [id])
      if (examRes.rows.length === 0) {
        await client.query('ROLLBACK')
        return res.status(404).json({ message: 'Examination not found' })
      }
      const exam = examRes.rows[0]

      if (req.user.role === 'hod') {
        const hodDept = await getStaffDepartmentId(req.user.id)
        if (!hodDept || Number(exam.department_id) !== Number(hodDept)) {
          await client.query('ROLLBACK')
          return res.status(403).json({ message: 'HOD can only publish results in their own department' })
        }
      } else if (req.user.role === 'teacher') {
        const owns = await teacherOwnsExamSubject(req.user.id, exam)
        if (!owns) {
          await client.query('ROLLBACK')
          return res.status(403).json({ message: 'Teacher can only publish results for assigned subjects' })
        }
      }

      const savedRes = await client.query(
        'SELECT student_id, marks_obtained FROM exam_results WHERE exam_id = $1 AND marks_obtained IS NOT NULL',
        [id]
      )
      if (savedRes.rows.length === 0) {
        await client.query('ROLLBACK')
        return res.status(400).json({ message: 'No saved marks available to publish' })
      }

      await client.query('UPDATE examinations SET results_published = true WHERE id = $1', [id])

      let notifiedCount = 0
      for (const row of savedRes.rows) {
        const title = `Examination Result Published: ${exam.title}`.slice(0, 200)
        const message = `${exam.subject} (${exam.exam_type}): ${row.marks_obtained} / ${exam.max_marks} [Exam #${exam.id}].`
        const ins = await client.query(
          `INSERT INTO notifications (user_id, title, message, type)
           SELECT $1::int, $2::varchar(200), $3::text, 'success'::varchar(20)
           WHERE NOT EXISTS (
             SELECT 1 FROM notifications n
             WHERE n.user_id = $1::int AND n.title = $2::varchar(200) AND n.message = $3::text
           )
           RETURNING id`,
          [row.student_id, title, message]
        )
        if (ins.rows.length > 0) notifiedCount += 1
      }

      await client.query('COMMIT')
      res.json({ message: 'Results published', notified_count: notifiedCount })
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {})
      console.error('POST /exams/:id/publish-results error:', err.message)
      res.status(500).json({ message: 'Server error' })
    } finally {
      client.release()
    }
  }
)

// 7. Delete examination (Super Admin, College Admin, HOD own dept)
router.delete('/:id', protect, authorize('super_admin', 'college_admin', 'hod'), async (req, res) => {
  const id = parsePositiveInt(req.params.id)
  if (!id) return res.status(400).json({ message: 'Invalid examination id' })

  try {
    const existingRes = await pool.query('SELECT id, department_id FROM examinations WHERE id = $1', [id])
    if (existingRes.rows.length === 0) return res.status(404).json({ message: 'Examination not found' })

    if (req.user.role === 'hod') {
      const hodDept = await getStaffDepartmentId(req.user.id)
      if (!hodDept || Number(existingRes.rows[0].department_id) !== Number(hodDept)) {
        return res.status(403).json({ message: 'HOD can only delete examinations in their own department' })
      }
    }

    await pool.query('DELETE FROM examinations WHERE id = $1', [id])
    res.json({ message: 'Deleted' })
  } catch (err) {
    console.error('DELETE /exams/:id error:', err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
