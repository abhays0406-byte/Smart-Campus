// Shared helpers for Upcoming Exams / Recent Results cards.
// Exam rows come from GET /api/portal/student (exams[]):
//   title, subject, exam_date ('YYYY-MM-DD'), start_time/end_time (nullable 'HH:MM:SS'),
//   room, max_marks (nullable), exam_type ('internal'|'external'|'practical'|'viva'),
//   marks_obtained (own row only, null when not declared).

// Safe date parse; returns Date at local midnight or null.
export function parseExamDate(d) {
  if (d === null || d === undefined) return null
  const dt = new Date(d)
  return isNaN(dt.getTime()) ? null : new Date(dt.getFullYear(), dt.getMonth(), dt.getDate())
}

// '14:30:00' -> 870 minutes, or null when missing/invalid.
export function examTimeMinutes(t) {
  if (typeof t !== 'string') return null
  const m = t.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/)
  if (!m) return null
  const h = parseInt(m[1], 10), min = parseInt(m[2], 10)
  if (h > 23 || min > 59) return null
  return h * 60 + min
}

export function fmtExamDate(d) {
  const dt = parseExamDate(d)
  return dt ? dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
}

// Upcoming (future + today) exams, chronological, capped at `limit`.
// status: 'today' (same calendar day) or 'upcoming'. Past exams excluded.
export function upcomingExams(exams, now = new Date(), limit = 5) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  return (exams || [])
    .map(e => {
      const day = parseExamDate(e.exam_date)
      if (!day || day.getTime() < today) return null
      return {
        id: e.id,
        title: e.title,
        subject: e.subject,
        examType: e.exam_type || 'internal',
        room: e.room || null,
        dateLabel: fmtExamDate(e.exam_date),
        dayTs: day.getTime(),
        startMin: examTimeMinutes(e.start_time),
        endMin: examTimeMinutes(e.end_time),
        startLabel: examTimeMinutes(e.start_time) !== null ? e.start_time.slice(0, 5) : null,
        endLabel: examTimeMinutes(e.end_time) !== null ? e.end_time.slice(0, 5) : null,
        status: day.getTime() === today ? 'today' : 'upcoming',
      }
    })
    .filter(Boolean)
    .sort((a, b) => (a.dayTs - b.dayTs) || ((a.startMin ?? 1e9) - (b.startMin ?? 1e9)))
    .slice(0, limit)
}

// Declared results only: marks_obtained must be a real number.
// pct is computed ONLY when max_marks is a valid positive number.
// Sorted by exam date (exam_results has no timestamp column).
export function declaredResults(exams, limit = 5) {
  return (exams || [])
    .filter(e => e.marks_obtained !== null && e.marks_obtained !== undefined)
    .map(e => {
      const marks = parseFloat(e.marks_obtained)
      if (isNaN(marks)) return null
      const max = parseInt(e.max_marks, 10)
      const maxOk = !isNaN(max) && max > 0
      return {
        id: e.id,
        title: e.title,
        subject: e.subject,
        examType: e.exam_type || 'internal',
        marks,
        max: maxOk ? max : null,
        pct: maxOk ? Math.round(marks * 1000 / max) / 10 : null,
        passed: maxOk ? marks * 100 / max >= 40 : null,
        dateLabel: fmtExamDate(e.exam_date),
        dayTs: parseExamDate(e.exam_date)?.getTime() ?? 0,
      }
    })
    .filter(Boolean)
    .sort((a, b) => b.dayTs - a.dayTs)
    .slice(0, limit)
}
