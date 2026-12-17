// Timezone-safe date helpers and pure attendance simulation helpers.

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const WEEKDAY_NAMES = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
]

export function getTodayISO() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function getCurrentMonthISO() {
  return getTodayISO().slice(0, 7)
}

export function parseISODateParts(dateStr) {
  if (typeof dateStr !== 'string') return null
  const m = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return null
  const year = Number(m[1])
  const month = Number(m[2])
  const day = Number(m[3])
  const dt = new Date(Date.UTC(year, month - 1, day))
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() + 1 !== month ||
    dt.getUTCDate() !== day
  ) {
    return null
  }
  return { year, month, day }
}

export function formatShortDate(dateStr) {
  const parts = parseISODateParts(dateStr)
  if (!parts) return dateStr || '—'
  const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day))
  return dt.toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatMonthLabel(monthStr) {
  if (typeof monthStr !== 'string') return '—'
  const m = monthStr.match(/^(\d{4})-(0[1-9]|1[0-2])$/)
  if (!m) return monthStr
  const year = Number(m[1])
  const monthIdx = Number(m[2]) - 1
  return `${MONTH_NAMES[monthIdx]} ${year}`
}

export function shiftYearMonth(monthStr, delta) {
  const m = typeof monthStr === 'string' && monthStr.match(/^(\d{4})-(0[1-9]|1[0-2])$/)
  if (!m) return getCurrentMonthISO()
  const year = Number(m[1])
  const month = Number(m[2])
  const dt = new Date(Date.UTC(year, month - 1 + delta, 1))
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`
}

export function getWeekdayName(dateStr) {
  const parts = parseISODateParts(dateStr)
  if (!parts) return ''
  const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day))
  return WEEKDAY_NAMES[dt.getUTCDay()]
}

export function buildMonthGrid(monthStr) {
  const m = typeof monthStr === 'string' && monthStr.match(/^(\d{4})-(0[1-9]|1[0-2])$/)
  if (!m) return []
  const year = Number(m[1])
  const month = Number(m[2])
  const firstDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()

  const cells = []
  for (let i = 0; i < firstDow; i++) {
    cells.push(null)
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const dow = (firstDow + d - 1) % 7
    cells.push({
      dateStr,
      dayNum: d,
      weekdayName: WEEKDAY_NAMES[dow],
    })
  }
  while (cells.length % 7 !== 0) {
    cells.push(null)
  }
  return cells
}

export function formatDateTime(value) {
  if (!value) return '—'
  const dt = new Date(value)
  if (Number.isNaN(dt.getTime())) return '—'
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function isSafeHttpUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false
  try {
    const u = new URL(url.trim())
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

/**
 * Pure integer what-if projection layered onto backend present & total counts.
 * Real current eligibility always comes directly from backend is_eligible / status.
 */
export function simulateAttendance(basePresent, baseTotal, attendNext = 0, missNext = 0) {
  const p0 = Math.max(0, Number.isInteger(basePresent) ? basePresent : 0)
  const t0 = Math.max(0, Number.isInteger(baseTotal) ? baseTotal : 0)
  const addP = Math.max(0, parseInt(attendNext, 10) || 0)
  const addM = Math.max(0, parseInt(missNext, 10) || 0)

  const present = p0 + addP
  const total = t0 + addP + addM

  if (total === 0) {
    return {
      present: 0,
      total: 0,
      percentage: null,
      is_eligible: null,
      status: 'No classes',
      required_classes: 0,
      missable_classes: 0,
    }
  }

  const isEligible = 4 * present >= 3 * total
  const rounded1 = Math.round((present * 1000) / total) / 10
  const percentage = !isEligible && rounded1 >= 75 ? 74.9 : rounded1

  return {
    present,
    total,
    percentage,
    is_eligible: isEligible,
    status: isEligible ? 'Eligible' : 'Shortage',
    required_classes: isEligible ? 0 : 3 * total - 4 * present,
    missable_classes: isEligible ? Math.floor((4 * present - 3 * total) / 3) : 0,
  }
}
