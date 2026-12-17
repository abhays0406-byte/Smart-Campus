// Shared helpers for Today's Timetable / Upcoming Classes cards.
// Timetable rows come from GET /api/portal/student:
//   day: 'Monday'..'Saturday' (full capitalized weekday names)
//   start_time / end_time: 'HH:MM:SS' strings (Postgres TIME)
//   section: 'A' (whole-class theory) or 'A-B1' / 'A-B2' (batch practicals)
//   teacher_name: optional (only when a teacher is assigned)

// '11:50:00' -> 710 (minutes since midnight). Returns null on invalid input.
export function toMinutes(t) {
  if (typeof t !== 'string') return null
  const m = t.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/)
  if (!m) return null
  const h = parseInt(m[1], 10)
  const min = parseInt(m[2], 10)
  if (h > 23 || min > 59) return null
  return h * 60 + min
}

// Browser-local weekday in the DB's exact naming convention.
export function todayWeekday() {
  return new Date().toLocaleDateString('en-US', { weekday: 'long' })
}

// Minutes since midnight, browser-local.
export function nowMinutes() {
  const d = new Date()
  return d.getHours() * 60 + d.getMinutes()
}

// Batch lab detection: section like 'A-B1' / 'A-B2' -> { batch, classType }
export function classifySection(section) {
  const s = String(section || '')
  const m = s.match(/-B(\d)$/)
  if (m) return { batch: `B${m[1]}`, classType: 'practical' }
  return { batch: null, classType: 'theory' }
}

// Normalize one raw timetable row into a render-friendly shape.
// status is only computed when start/end minutes are valid and statusBase is given.
export function decorateClass(row, statusBase = null) {
  const { batch, classType } = classifySection(row.section)
  const start = toMinutes(row.start_time)
  const end = toMinutes(row.end_time)
  let status = null
  if (statusBase !== null && start !== null && end !== null) {
    if (end <= statusBase) status = 'completed'
    else if (start <= statusBase) status = 'ongoing'
    else status = 'upcoming'
  }
  return {
    id: row.id,
    subject: row.subject,
    room: row.room || null,
    teacher: row.teacher_name || null,
    day: row.day,
    startRaw: row.start_time,
    endRaw: row.end_time,
    startMin: start,
    endMin: end,
    startLabel: start !== null ? row.start_time.slice(0, 5) : '—',
    endLabel: end !== null ? row.end_time.slice(0, 5) : '—',
    batch,
    classType,
    status,
  }
}

// Today's classes sorted chronologically (invalid times pushed last).
export function todayClasses(timetable, weekday = todayWeekday()) {
  return (timetable || [])
    .filter(t => t.day === weekday)
    .map(t => decorateClass(t, nowMinutes()))
    .sort((a, b) => (a.startMin ?? 1e9) - (b.startMin ?? 1e9))
}
