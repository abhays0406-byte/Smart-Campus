const express = require('express')
const router = express.Router()
const { z } = require('zod')
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')
const { authorize } = require('../middleware/auth.middleware')

const VALID_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const DAY_ORDER_SQL = `CASE t.day
  WHEN 'Monday' THEN 1
  WHEN 'Tuesday' THEN 2
  WHEN 'Wednesday' THEN 3
  WHEN 'Thursday' THEN 4
  WHEN 'Friday' THEN 5
  WHEN 'Saturday' THEN 6
  ELSE 7
END`

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/

const createTimetableSchema = z.object({
  department_id: z.coerce.number().int().positive(),
  semester: z.coerce.number().int().min(1).max(8),
  section: z.string().trim().min(1).max(20),
  day: z.enum(VALID_DAYS),
  start_time: z.string().trim().regex(timeRegex, 'Invalid start_time (HH:MM or HH:MM:SS)'),
  end_time: z.string().trim().regex(timeRegex, 'Invalid end_time (HH:MM or HH:MM:SS)'),
  subject: z.string().trim().min(1).max(150),
  teacher_id: z.coerce.number().int().positive(),
  room: z.string().trim().min(1).max(60),
})

const updateTimetableSchema = createTimetableSchema.partial().refine(
  (obj) => Object.keys(obj).length > 0,
  { message: 'At least one field must be provided for update' }
)

const reminderPrefsSchema = z.object({
  enabled: z.boolean(),
  lead_minutes: z.coerce.number().int().min(5).max(120),
})

function parsePositiveInt(val) {
  if (typeof val === 'number') return Number.isInteger(val) && val > 0 ? val : null
  if (typeof val === 'string' && /^\d+$/.test(val.trim())) {
    const n = parseInt(val.trim(), 10)
    return Number.isInteger(n) && n > 0 ? n : null
  }
  return null
}

function normalizeTime(t) {
  const s = String(t || '').trim()
  return s.length === 5 ? `${s}:00` : s
}

function toMinutes(t) {
  if (!t) return 0
  const [h, m] = String(t).split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

function classifySection(section, subject) {
  const sec = String(section || '').trim().toUpperCase()
  const subj = String(subject || '').trim().toLowerCase()
  const batchMatch = sec.match(/-(B1|B2)$/)
  const batch = batchMatch ? batchMatch[1] : null
  const isPractical = Boolean(batch) || subj.includes('lab') || subj.includes('practical')
  return {
    class_type: isPractical ? 'practical' : 'theory',
    batch,
  }
}

function decorateRow(row) {
  const meta = classifySection(row.section, row.subject)
  return {
    ...row,
    class_type: meta.class_type,
    batch: meta.batch,
  }
}

function getISTClock() {
  const now = new Date()
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now)

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]))
  const hour = parseInt(map.hour, 10) % 24
  const minute = parseInt(map.minute, 10)
  return {
    weekday: map.weekday,
    minutes: hour * 60 + minute,
  }
}

async function getStaffDepartmentId(userId) {
  const res = await pool.query('SELECT department_id FROM teacher_profiles WHERE user_id = $1', [userId])
  return res.rows[0]?.department_id || null
}

async function getStudentCohort(userId) {
  const res = await pool.query(
    `SELECT sp.user_id, sp.department_id, sp.semester, sp.section, sp.batch,
            d.name AS department_name, d.code AS dept_code
     FROM student_profiles sp
     JOIN departments d ON d.id = sp.department_id
     WHERE sp.user_id = $1`,
    [userId]
  )
  return res.rows[0] || null
}

function isCombinedPracticalPair(existing, candidate) {
  const s1 = String(existing.section || '').trim().toUpperCase()
  const s2 = String(candidate.section || '').trim().toUpperCase()
  const pair = new Set([s1, s2])
  if (pair.size !== 2 || !pair.has('A-B1') || !pair.has('A-B2')) return false

  return (
    Number(existing.department_id) === Number(candidate.department_id) &&
    Number(existing.semester) === Number(candidate.semester) &&
    String(existing.subject || '').trim().toLowerCase() === String(candidate.subject || '').trim().toLowerCase() &&
    Number(existing.teacher_id) === Number(candidate.teacher_id) &&
    String(existing.room || '').trim().toLowerCase() === String(candidate.room || '').trim().toLowerCase() &&
    existing.day === candidate.day &&
    normalizeTime(existing.start_time) === normalizeTime(candidate.start_time) &&
    normalizeTime(existing.end_time) === normalizeTime(candidate.end_time)
  )
}

function sectionsConflict(secA, secB) {
  const a = String(secA || '').trim().toUpperCase()
  const b = String(secB || '').trim().toUpperCase()
  if (a === b) return true
  const baseA = a.split('-')[0]
  const baseB = b.split('-')[0]
  if (baseA !== baseB) return false
  // Base section (e.g. 'A') conflicts with batch sub-sections ('A-B1', 'A-B2')
  return a === baseA || b === baseB
}

async function detectTimetableConflict(candidate, excludeId = null, db = pool) {
  const startNorm = normalizeTime(candidate.start_time)
  const endNorm = normalizeTime(candidate.end_time)

  const params = [candidate.day, endNorm, startNorm]
  let excludeSql = ''
  if (excludeId) {
    params.push(excludeId)
    excludeSql = ` AND t.id <> $${params.length}`
  }

  const overlapRes = await db.query(
    `SELECT t.*, u.name AS teacher_name
     FROM timetable t
     LEFT JOIN users u ON u.id = t.teacher_id
     WHERE t.day = $1
       AND t.start_time < $2::time
       AND $3::time < t.end_time${excludeSql}`,
    params
  )

  for (const existing of overlapRes.rows) {
    const sameDeptSem =
      Number(existing.department_id) === Number(candidate.department_id) &&
      Number(existing.semester) === Number(candidate.semester)

    // Exact duplicate check
    if (
      sameDeptSem &&
      String(existing.section || '').trim().toUpperCase() === String(candidate.section || '').trim().toUpperCase() &&
      normalizeTime(existing.start_time) === startNorm &&
      normalizeTime(existing.end_time) === endNorm &&
      String(existing.subject || '').trim().toLowerCase() === String(candidate.subject || '').trim().toLowerCase()
    ) {
      return {
        type: 'duplicate_entry',
        message: 'Duplicate timetable entry already exists for this section and time slot.',
        conflict_with: existing,
      }
    }

    // Intentional combined A-B1 / A-B2 practical exception
    if (isCombinedPracticalPair(existing, candidate)) {
      continue
    }

    if (Number(existing.teacher_id) === Number(candidate.teacher_id)) {
      return {
        type: 'teacher_conflict',
        message: `Teacher ${existing.teacher_name || '#' + existing.teacher_id} is already scheduled for ${existing.subject} (${existing.section}) from ${String(existing.start_time).slice(0, 5)} to ${String(existing.end_time).slice(0, 5)}.`,
        conflict_with: existing,
      }
    }

    if (String(existing.room || '').trim().toLowerCase() === String(candidate.room || '').trim().toLowerCase()) {
      return {
        type: 'room_conflict',
        message: `Room ${existing.room} is already occupied by ${existing.subject} (${existing.section}) from ${String(existing.start_time).slice(0, 5)} to ${String(existing.end_time).slice(0, 5)}.`,
        conflict_with: existing,
      }
    }

    if (sameDeptSem && sectionsConflict(existing.section, candidate.section)) {
      return {
        type: 'section_conflict',
        message: `Section ${existing.section} already has ${existing.subject} scheduled from ${String(existing.start_time).slice(0, 5)} to ${String(existing.end_time).slice(0, 5)}.`,
        conflict_with: existing,
      }
    }
  }

  return null
}

function applyClassFilters(rows, { class_type, batch, search }) {
  let out = rows.map(decorateRow)
  if (class_type && ['theory', 'practical'].includes(String(class_type).toLowerCase())) {
    const ct = String(class_type).toLowerCase()
    out = out.filter((r) => r.class_type === ct)
  }
  if (batch && ['B1', 'B2'].includes(String(batch).toUpperCase())) {
    const b = String(batch).toUpperCase()
    out = out.filter((r) => r.batch === null || r.batch === b)
  }
  if (search && String(search).trim()) {
    const q = String(search).trim().toLowerCase()
    out = out.filter(
      (r) =>
        String(r.subject || '').toLowerCase().includes(q) ||
        String(r.teacher_name || '').toLowerCase().includes(q) ||
        String(r.room || '').toLowerCase().includes(q)
    )
  }
  return out
}

// 1. Student-specific timetable endpoint
router.get('/student', protect, authorize('student'), async (req, res) => {
  try {
    const cohort = await getStudentCohort(req.user.id)
    if (!cohort) return res.status(404).json({ message: 'Student profile not found' })

    const reqSem = req.query.semester ? parsePositiveInt(req.query.semester) : cohort.semester
    if (!reqSem || reqSem < 1 || reqSem > 8) {
      return res.status(400).json({ message: 'Semester must be between 1 and 8' })
    }

    const dayFilter = req.query.day ? String(req.query.day).trim() : null
    if (dayFilter && !VALID_DAYS.includes(dayFilter)) {
      return res.status(400).json({ message: 'Invalid day filter' })
    }

    const baseSection = String(cohort.section || '').trim()
    let allowedSections = [baseSection, `${baseSection}-B1`, `${baseSection}-B2`]
    if (cohort.batch === 'B1' || cohort.batch === 'B2') {
      allowedSections = [baseSection, `${baseSection}-${cohort.batch}`]
    }

    const params = [cohort.department_id, reqSem, allowedSections]
    let daySql = ''
    if (dayFilter) {
      params.push(dayFilter)
      daySql = ` AND t.day = $${params.length}`
    }

    const result = await pool.query(
      `SELECT t.*, u.name AS teacher_name, d.code AS dept_code, d.name AS department_name
       FROM timetable t
       LEFT JOIN users u ON u.id = t.teacher_id
       JOIN departments d ON d.id = t.department_id
       WHERE t.department_id = $1
         AND t.semester = $2
         AND t.section = ANY($3::text[])${daySql}
       ORDER BY ${DAY_ORDER_SQL}, t.start_time`,
      params
    )

    const entries = applyClassFilters(result.rows, {
      class_type: req.query.class_type,
      batch: cohort.batch || req.query.batch,
      search: req.query.search,
    })

    res.json({
      cohort: {
        department_id: cohort.department_id,
        department_name: cohort.department_name,
        dept_code: cohort.dept_code,
        semester: reqSem,
        current_semester: cohort.semester,
        section: cohort.section,
        batch: cohort.batch,
      },
      entries,
    })
  } catch (err) {
    console.error('GET /timetable/student error:', err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

// 2. HOD department-level timetable endpoint
router.get('/hod', protect, authorize('hod'), async (req, res) => {
  try {
    const deptId = await getStaffDepartmentId(req.user.id)
    if (!deptId) return res.status(404).json({ message: 'HOD department profile not found' })

    const conditions = ['t.department_id = $1']
    const params = [deptId]

    if (req.query.semester) {
      const sem = parsePositiveInt(req.query.semester)
      if (!sem || sem < 1 || sem > 8) return res.status(400).json({ message: 'Invalid semester' })
      params.push(sem)
      conditions.push(`t.semester = $${params.length}`)
    }
    if (req.query.section && String(req.query.section).trim()) {
      params.push(String(req.query.section).trim())
      conditions.push(`t.section = $${params.length}`)
    }
    if (req.query.day && String(req.query.day).trim()) {
      const d = String(req.query.day).trim()
      if (!VALID_DAYS.includes(d)) return res.status(400).json({ message: 'Invalid day' })
      params.push(d)
      conditions.push(`t.day = $${params.length}`)
    }
    if (req.query.teacher_id) {
      const tid = parsePositiveInt(req.query.teacher_id)
      if (!tid) return res.status(400).json({ message: 'Invalid teacher_id' })
      params.push(tid)
      conditions.push(`t.teacher_id = $${params.length}`)
    }

    const result = await pool.query(
      `SELECT t.*, u.name AS teacher_name, d.code AS dept_code, d.name AS department_name
       FROM timetable t
       LEFT JOIN users u ON u.id = t.teacher_id
       JOIN departments d ON d.id = t.department_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY t.semester, t.section, ${DAY_ORDER_SQL}, t.start_time`,
      params
    )

    const entries = applyClassFilters(result.rows, {
      class_type: req.query.class_type,
      batch: req.query.batch,
      search: req.query.search,
    })

    res.json({ department_id: deptId, entries })
  } catch (err) {
    console.error('GET /timetable/hod error:', err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

// 3. Smart Class Reminder APIs
async function fetchTodayScheduleForUser(user) {
  const { weekday, minutes } = getISTClock()
  if (!VALID_DAYS.includes(weekday)) {
    return { weekday, minutes, todayEntries: [], currentClass: null, nextClass: null }
  }

  let rows = []
  if (user.role === 'student') {
    const cohort = await getStudentCohort(user.id)
    if (!cohort) return { weekday, minutes, todayEntries: [], currentClass: null, nextClass: null }
    const base = String(cohort.section || '').trim()
    const sections =
      cohort.batch === 'B1' || cohort.batch === 'B2'
        ? [base, `${base}-${cohort.batch}`]
        : [base, `${base}-B1`, `${base}-B2`]
    const res = await pool.query(
      `SELECT t.*, u.name AS teacher_name, d.code AS dept_code
       FROM timetable t
       LEFT JOIN users u ON u.id = t.teacher_id
       JOIN departments d ON d.id = t.department_id
       WHERE t.department_id = $1 AND t.semester = $2 AND t.section = ANY($3::text[]) AND t.day = $4
       ORDER BY t.start_time`,
      [cohort.department_id, cohort.semester, sections, weekday]
    )
    rows = res.rows.map(decorateRow)
  } else {
    const res = await pool.query(
      `SELECT t.*, u.name AS teacher_name, d.code AS dept_code
       FROM timetable t
       LEFT JOIN users u ON u.id = t.teacher_id
       JOIN departments d ON d.id = t.department_id
       WHERE t.teacher_id = $1 AND t.day = $2
       ORDER BY t.start_time`,
      [user.id, weekday]
    )
    rows = res.rows.map(decorateRow)
  }

  const currentClass =
    rows.find((r) => minutes >= toMinutes(r.start_time) && minutes < toMinutes(r.end_time)) || null
  const upcoming = rows
    .filter((r) => toMinutes(r.start_time) > minutes)
    .map((r) => ({ ...r, minutes_until: toMinutes(r.start_time) - minutes }))
  const nextClass = upcoming[0] || null

  return { weekday, minutes, todayEntries: rows, currentClass, nextClass }
}

router.get('/reminders', protect, authorize('student', 'teacher', 'hod'), async (req, res) => {
  try {
    const prefRes = await pool.query(
      'SELECT enabled, lead_minutes, updated_at FROM timetable_reminder_prefs WHERE user_id = $1',
      [req.user.id]
    )
    const preferences = prefRes.rows[0] || { enabled: true, lead_minutes: 15, updated_at: null }
    const schedule = await fetchTodayScheduleForUser(req.user)

    const dueSoon =
      preferences.enabled &&
      schedule.nextClass &&
      schedule.nextClass.minutes_until <= preferences.lead_minutes

    res.json({
      preferences,
      weekday: schedule.weekday,
      current_class: schedule.currentClass,
      next_class: schedule.nextClass,
      due_soon: Boolean(dueSoon),
      today_count: schedule.todayEntries.length,
    })
  } catch (err) {
    console.error('GET /timetable/reminders error:', err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

router.put('/reminders/preferences', protect, authorize('student', 'teacher', 'hod'), async (req, res) => {
  const parsed = reminderPrefsSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid reminder preferences' })
  }
  const { enabled, lead_minutes } = parsed.data
  try {
    const result = await pool.query(
      `INSERT INTO timetable_reminder_prefs (user_id, enabled, lead_minutes, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (user_id)
       DO UPDATE SET enabled = EXCLUDED.enabled, lead_minutes = EXCLUDED.lead_minutes, updated_at = NOW()
       RETURNING enabled, lead_minutes, updated_at`,
      [req.user.id, enabled, lead_minutes]
    )
    res.json({ preferences: result.rows[0] })
  } catch (err) {
    console.error('PUT /timetable/reminders/preferences error:', err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

router.post('/reminders/notify', protect, authorize('student', 'teacher', 'hod'), async (req, res) => {
  try {
    const prefRes = await pool.query(
      'SELECT enabled, lead_minutes FROM timetable_reminder_prefs WHERE user_id = $1',
      [req.user.id]
    )
    const prefs = prefRes.rows[0] || { enabled: true, lead_minutes: 15 }
    if (!prefs.enabled) {
      return res.json({ notified: false, reason: 'Reminders are disabled' })
    }

    const schedule = await fetchTodayScheduleForUser(req.user)
    if (!schedule.nextClass) {
      return res.json({ notified: false, reason: 'No upcoming classes remaining today' })
    }
    if (schedule.nextClass.minutes_until > prefs.lead_minutes) {
      return res.json({
        notified: false,
        reason: `Next class starts in ${schedule.nextClass.minutes_until} minutes (lead window is ${prefs.lead_minutes} minutes)`,
      })
    }

    const c = schedule.nextClass
    const startHHMM = String(c.start_time).slice(0, 5)
    const title = `Upcoming Class: ${c.subject}`
    const message = `${c.subject} (${c.section}) starts at ${startHHMM} in ${c.room || 'TBA'}${c.teacher_name ? ` with ${c.teacher_name}` : ''}.`

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`tt_reminder:${req.user.id}`])

      const existing = await client.query(
        `SELECT id FROM notifications
         WHERE user_id = $1
           AND title = $2
           AND message = $3
           AND (created_at AT TIME ZONE 'Asia/Kolkata')::date = (NOW() AT TIME ZONE 'Asia/Kolkata')::date
         LIMIT 1`,
        [req.user.id, title, message]
      )

      if (existing.rows.length > 0) {
        await client.query('ROLLBACK')
        return res.json({ notified: false, duplicate: true, reason: 'Reminder already sent for this class today' })
      }

      const ins = await client.query(
        `INSERT INTO notifications (user_id, title, message, type)
         VALUES ($1, $2, $3, 'info')
         RETURNING *`,
        [req.user.id, title, message]
      )
      await client.query('COMMIT')
      res.status(201).json({ notified: true, notification: ins.rows[0] })
    } catch (txErr) {
      await client.query('ROLLBACK').catch(() => {})
      throw txErr
    } finally {
      client.release()
    }
  } catch (err) {
    console.error('POST /timetable/reminders/notify error:', err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

// 4. Role-scoped GET /api/timetable
router.get(
  '/',
  protect,
  authorize('super_admin', 'college_admin', 'hod', 'teacher', 'student'),
  async (req, res) => {
    try {
      const { role, id: userId } = req.user
      const conditions = []
      const params = []

      let reqDept = req.query.department_id ? parsePositiveInt(req.query.department_id) : null
      if (req.query.department_id && !reqDept) {
        return res.status(400).json({ message: 'Invalid department_id' })
      }
      let reqSem = req.query.semester ? parsePositiveInt(req.query.semester) : null
      if (req.query.semester && (!reqSem || reqSem < 1 || reqSem > 8)) {
        return res.status(400).json({ message: 'Semester must be between 1 and 8' })
      }
      let reqSection = req.query.section ? String(req.query.section).trim() : null
      const reqDay = req.query.day ? String(req.query.day).trim() : null
      if (reqDay && !VALID_DAYS.includes(reqDay)) {
        return res.status(400).json({ message: 'Invalid day' })
      }

      if (role === 'student') {
        const cohort = await getStudentCohort(userId)
        if (!cohort) return res.status(404).json({ message: 'Student profile not found' })

        if (reqDept && reqDept !== Number(cohort.department_id)) {
          return res.status(403).json({ message: 'Forbidden: cannot access another department timetable' })
        }
        if (reqSem && reqSem !== Number(cohort.semester)) {
          return res.status(403).json({ message: 'Forbidden: cannot access another semester via this endpoint' })
        }
        if (reqSection && reqSection.split('-')[0].toUpperCase() !== String(cohort.section).toUpperCase()) {
          return res.status(403).json({ message: 'Forbidden: cannot access another section timetable' })
        }

        const base = String(cohort.section).trim()
        const allowed =
          cohort.batch === 'B1' || cohort.batch === 'B2'
            ? [base, `${base}-${cohort.batch}`]
            : [base, `${base}-B1`, `${base}-B2`]

        params.push(cohort.department_id, cohort.semester, allowed)
        conditions.push('t.department_id = $1', 't.semester = $2', 't.section = ANY($3::text[])')
      } else if (role === 'hod' || role === 'teacher') {
        const staffDept = await getStaffDepartmentId(userId)
        if (!staffDept) return res.status(404).json({ message: 'Staff profile not found' })
        if (reqDept && reqDept !== Number(staffDept)) {
          return res.status(403).json({ message: 'Forbidden: cannot access another department timetable' })
        }
        params.push(staffDept)
        conditions.push(`t.department_id = $${params.length}`)

        if (reqSem) {
          params.push(reqSem)
          conditions.push(`t.semester = $${params.length}`)
        }
        if (reqSection) {
          params.push(reqSection)
          conditions.push(`t.section = $${params.length}`)
        }
        if (role === 'teacher' && req.query.mine === 'true') {
          params.push(userId)
          conditions.push(`t.teacher_id = $${params.length}`)
        }
      } else {
        // super_admin / college_admin
        if (reqDept) {
          params.push(reqDept)
          conditions.push(`t.department_id = $${params.length}`)
        }
        if (reqSem) {
          params.push(reqSem)
          conditions.push(`t.semester = $${params.length}`)
        }
        if (reqSection) {
          params.push(reqSection)
          conditions.push(`t.section = $${params.length}`)
        }
      }

      if (reqDay) {
        params.push(reqDay)
        conditions.push(`t.day = $${params.length}`)
      }

      const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
      const result = await pool.query(
        `SELECT t.*, u.name AS teacher_name, d.code AS dept_code
         FROM timetable t
         LEFT JOIN users u ON u.id = t.teacher_id
         JOIN departments d ON d.id = t.department_id
         ${whereSql}
         ORDER BY ${DAY_ORDER_SQL}, t.start_time`,
        params
      )

      const filtered = applyClassFilters(result.rows, {
        class_type: req.query.class_type,
        batch: req.query.batch,
        search: req.query.search,
      })
      res.json(filtered)
    } catch (err) {
      console.error('GET /timetable error:', err.message)
      res.status(500).json({ message: 'Server error' })
    }
  }
)

// 5. Create timetable slot (super_admin, college_admin, hod own dept)
router.post('/', protect, authorize('super_admin', 'college_admin', 'hod'), async (req, res) => {
  const parsed = createTimetableSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid timetable data' })
  }

  const data = {
    ...parsed.data,
    start_time: normalizeTime(parsed.data.start_time),
    end_time: normalizeTime(parsed.data.end_time),
  }

  if (toMinutes(data.end_time) <= toMinutes(data.start_time)) {
    return res.status(400).json({ message: 'end_time must be after start_time' })
  }

  try {
    if (req.user.role === 'hod') {
      const hodDept = await getStaffDepartmentId(req.user.id)
      if (!hodDept) return res.status(404).json({ message: 'HOD department not found' })
      if (Number(data.department_id) !== Number(hodDept)) {
        return res.status(403).json({ message: 'HOD can only manage timetable for their own department' })
      }
    }

    const teacherCheck = await pool.query(
      "SELECT id FROM users WHERE id = $1 AND role IN ('teacher', 'hod', 'dean', 'director')",
      [data.teacher_id]
    )
    if (teacherCheck.rows.length === 0) {
      return res.status(400).json({ message: 'Selected teacher_id is not a valid faculty member' })
    }

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`timetable:${data.day}`])

      const conflict = await detectTimetableConflict(data, null, client)
      if (conflict) {
        await client.query('ROLLBACK')
        return res.status(409).json({
          message: conflict.message,
          conflict_type: conflict.type,
        })
      }

      const result = await client.query(
        `INSERT INTO timetable (department_id, semester, section, day, start_time, end_time, subject, teacher_id, room)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [
          data.department_id,
          data.semester,
          data.section,
          data.day,
          data.start_time,
          data.end_time,
          data.subject,
          data.teacher_id,
          data.room,
        ]
      )
      await client.query('COMMIT')
      res.status(201).json(decorateRow(result.rows[0]))
    } catch (txErr) {
      await client.query('ROLLBACK').catch(() => {})
      throw txErr
    } finally {
      client.release()
    }
  } catch (err) {
    console.error('POST /timetable error:', err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

// 6. Edit timetable slot (super_admin, college_admin, hod own dept)
router.patch('/:id', protect, authorize('super_admin', 'college_admin', 'hod'), async (req, res) => {
  const id = parsePositiveInt(req.params.id)
  if (!id) return res.status(400).json({ message: 'Invalid timetable id' })

  const parsed = updateTimetableSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid timetable update data' })
  }

  try {
    const existingRes = await pool.query('SELECT * FROM timetable WHERE id = $1', [id])
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ message: 'Timetable entry not found' })
    }
    const existing = existingRes.rows[0]

    if (req.user.role === 'hod') {
      const hodDept = await getStaffDepartmentId(req.user.id)
      if (!hodDept) return res.status(404).json({ message: 'HOD department not found' })
      if (Number(existing.department_id) !== Number(hodDept)) {
        return res.status(403).json({ message: 'HOD can only edit timetable entries in their own department' })
      }
      if (parsed.data.department_id && Number(parsed.data.department_id) !== Number(hodDept)) {
        return res.status(403).json({ message: 'HOD cannot move entries to another department' })
      }
    }

    const merged = {
      department_id: parsed.data.department_id ?? existing.department_id,
      semester: parsed.data.semester ?? existing.semester,
      section: parsed.data.section ?? existing.section,
      day: parsed.data.day ?? existing.day,
      start_time: normalizeTime(parsed.data.start_time ?? existing.start_time),
      end_time: normalizeTime(parsed.data.end_time ?? existing.end_time),
      subject: parsed.data.subject ?? existing.subject,
      teacher_id: parsed.data.teacher_id ?? existing.teacher_id,
      room: parsed.data.room ?? existing.room,
    }

    if (toMinutes(merged.end_time) <= toMinutes(merged.start_time)) {
      return res.status(400).json({ message: 'end_time must be after start_time' })
    }

    if (parsed.data.teacher_id) {
      const teacherCheck = await pool.query(
        "SELECT id FROM users WHERE id = $1 AND role IN ('teacher', 'hod', 'dean', 'director')",
        [merged.teacher_id]
      )
      if (teacherCheck.rows.length === 0) {
        return res.status(400).json({ message: 'Selected teacher_id is not a valid faculty member' })
      }
    }

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const lockDays = [...new Set([existing.day, merged.day])].sort()
      for (const d of lockDays) {
        await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`timetable:${d}`])
      }

      const conflict = await detectTimetableConflict(merged, id, client)
      if (conflict) {
        await client.query('ROLLBACK')
        return res.status(409).json({
          message: conflict.message,
          conflict_type: conflict.type,
        })
      }

      const updated = await client.query(
        `UPDATE timetable
         SET department_id = $1,
             semester = $2,
             section = $3,
             day = $4,
             start_time = $5,
             end_time = $6,
             subject = $7,
             teacher_id = $8,
             room = $9
         WHERE id = $10
         RETURNING *`,
        [
          merged.department_id,
          merged.semester,
          merged.section,
          merged.day,
          merged.start_time,
          merged.end_time,
          merged.subject,
          merged.teacher_id,
          merged.room,
          id,
        ]
      )
      await client.query('COMMIT')
      res.json(decorateRow(updated.rows[0]))
    } catch (txErr) {
      await client.query('ROLLBACK').catch(() => {})
      throw txErr
    } finally {
      client.release()
    }
  } catch (err) {
    console.error('PATCH /timetable/:id error:', err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

// 7. Delete timetable slot (super_admin, college_admin, hod own dept)
router.delete('/:id', protect, authorize('super_admin', 'college_admin', 'hod'), async (req, res) => {
  const id = parsePositiveInt(req.params.id)
  if (!id) return res.status(400).json({ message: 'Invalid timetable id' })

  try {
    const existingRes = await pool.query('SELECT id, department_id FROM timetable WHERE id = $1', [id])
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ message: 'Timetable entry not found' })
    }

    if (req.user.role === 'hod') {
      const hodDept = await getStaffDepartmentId(req.user.id)
      if (!hodDept || Number(existingRes.rows[0].department_id) !== Number(hodDept)) {
        return res.status(403).json({ message: 'HOD can only delete timetable entries in their own department' })
      }
    }

    await pool.query('DELETE FROM timetable WHERE id = $1', [id])
    res.json({ message: 'Deleted' })
  } catch (err) {
    console.error('DELETE /timetable/:id error:', err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
