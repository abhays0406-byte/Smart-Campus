const MAX_INT32 = 2147483647

function parsePositiveInt(val) {
  if (typeof val === 'number') {
    return Number.isInteger(val) && val > 0 && val <= MAX_INT32 ? val : null
  }
  if (typeof val === 'string' && /^\d+$/.test(val.trim())) {
    const n = parseInt(val.trim(), 10)
    return Number.isInteger(n) && n > 0 && n <= MAX_INT32 ? n : null
  }
  return null
}

function parseNonNegativeInt(val) {
  if (typeof val === 'number') {
    return Number.isInteger(val) && val >= 0 && val <= MAX_INT32 ? val : null
  }
  if (typeof val === 'string' && /^\d+$/.test(val.trim())) {
    const n = parseInt(val.trim(), 10)
    return Number.isInteger(n) && n >= 0 && n <= MAX_INT32 ? n : null
  }
  return null
}

function parseSemester(val) {
  const n = parsePositiveInt(val)
  return n && n >= 1 && n <= 8 ? n : null
}

function parseClassType(val) {
  if (typeof val !== 'string') return null
  const normalized = val.trim().toLowerCase()
  return normalized === 'theory' || normalized === 'practical' ? normalized : null
}

function parseAttendanceStatus(val) {
  if (typeof val !== 'string') return null
  const normalized = val.trim().toLowerCase()
  return ['present', 'absent', 'leave'].includes(normalized) ? normalized : null
}

function parseISODate(val) {
  if (typeof val !== 'string') return null
  const s = val.trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
  const [y, m, d] = s.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() + 1 !== m ||
    dt.getUTCDate() !== d
  ) {
    return null
  }
  return s
}

function parseYearMonth(val) {
  if (typeof val !== 'string') return null
  const s = val.trim()
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(s)) return null
  const [year, month] = s.split('-').map(Number)
  return { monthStr: s, year, month }
}

function getTodayIST() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

function getCurrentMonthIST() {
  return getTodayIST().slice(0, 7)
}

function isValidHttpUrl(val) {
  if (typeof val !== 'string' || !val.trim() || val.trim().length > 1000) return false
  try {
    const parsed = new URL(val.trim())
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

function assertNonNegativeInteger(val, fieldName) {
  if (typeof val !== 'number' || !Number.isInteger(val) || val < 0) {
    throw new Error(`${fieldName} must be a non-negative integer`)
  }
}

/**
 * Compute attendance metrics & exact 75% shortage/missable counts from integer inputs.
 * Eligibility uses exact integer comparison: 4 * P >= 3 * T.
 * Displays 1-decimal percentage clamped below 75.0 whenever 4 * P < 3 * T (e.g., 74.95% -> 74.9).
 */
function calculateMetrics({
  rawPresent = 0,
  rawAbsent = 0,
  rawLeave = 0,
  rawTotal = 0,
  approvedAdjustments = 0,
}) {
  assertNonNegativeInteger(rawPresent, 'rawPresent')
  assertNonNegativeInteger(rawAbsent, 'rawAbsent')
  assertNonNegativeInteger(rawLeave, 'rawLeave')
  assertNonNegativeInteger(rawTotal, 'rawTotal')
  assertNonNegativeInteger(approvedAdjustments, 'approvedAdjustments')

  if (rawPresent + rawAbsent + rawLeave > rawTotal) {
    throw new Error('Sum of present, absent, and leave cannot exceed rawTotal')
  }

  const present = rawPresent + approvedAdjustments
  const absent = rawAbsent
  const leave = rawLeave
  const total = rawTotal + approvedAdjustments

  if (total === 0) {
    return {
      raw_present: 0,
      raw_absent: 0,
      raw_leave: 0,
      raw_total: 0,
      approved_adjustments: 0,
      present: 0,
      absent: 0,
      leave: 0,
      total: 0,
      percentage: null,
      exact_percentage: null,
      is_eligible: null,
      eligible: null,
      status: 'No classes',
      required_classes: 0,
      missable_classes: 0,
    }
  }

  const isEligible = 4 * present >= 3 * total
  const exactPercentage = Math.round((present * 10000) / total) / 100
  const rounded1 = Math.round((present * 1000) / total) / 10
  // Prevent 74.95%..74.99% from displaying as 75.0% when student is strictly below 75%.
  const percentage = !isEligible && rounded1 >= 75 ? 74.9 : rounded1

  const requiredClasses = isEligible ? 0 : (3 * total - 4 * present)
  const missableClasses = isEligible ? Math.floor((4 * present - 3 * total) / 3) : 0

  return {
    raw_present: rawPresent,
    raw_absent: rawAbsent,
    raw_leave: rawLeave,
    raw_total: rawTotal,
    approved_adjustments: approvedAdjustments,
    present,
    absent,
    leave,
    total,
    percentage,
    exact_percentage: exactPercentage,
    is_eligible: isEligible,
    eligible: isEligible,
    status: isEligible ? 'Eligible' : 'Shortage',
    required_classes: requiredClasses,
    missable_classes: missableClasses,
  }
}

/**
 * Direct shortage calculator for arbitrary P (present) and T (total) integers.
 */
function calculateShortage(present, total) {
  assertNonNegativeInteger(present, 'present')
  assertNonNegativeInteger(total, 'total')
  if (present > total) {
    throw new Error('present cannot exceed total')
  }
  return calculateMetrics({
    rawPresent: present,
    rawAbsent: total - present,
    rawLeave: 0,
    rawTotal: total,
    approvedAdjustments: 0,
  })
}

function summarizeGroup(items) {
  const agg = items.reduce(
    (acc, item) => {
      acc.rawPresent += item.raw_present
      acc.rawAbsent += item.raw_absent
      acc.rawLeave += item.raw_leave
      acc.rawTotal += item.raw_total
      acc.approvedAdjustments += item.approved_adjustments
      return acc
    },
    { rawPresent: 0, rawAbsent: 0, rawLeave: 0, rawTotal: 0, approvedAdjustments: 0 }
  )
  return calculateMetrics(agg)
}

function mergeSubjectAttendance(rawRows = [], adjustmentRows = []) {
  const map = new Map()

  for (const row of rawRows) {
    const classType = row.class_type === 'practical' ? 'practical' : 'theory'
    const key = `${row.subject}::${classType}`
    map.set(key, {
      subject: row.subject,
      class_type: classType,
      raw_present: parseInt(row.raw_present ?? row.present ?? 0, 10) || 0,
      raw_absent: parseInt(row.raw_absent ?? row.absent ?? 0, 10) || 0,
      raw_leave: parseInt(row.raw_leave ?? row.leave ?? 0, 10) || 0,
      raw_total: parseInt(row.raw_total ?? row.total ?? 0, 10) || 0,
      approved_adjustments: 0,
    })
  }

  for (const adj of adjustmentRows) {
    const classType = adj.class_type === 'practical' ? 'practical' : 'theory'
    const key = `${adj.subject}::${classType}`
    const added = parseInt(adj.approved_adjustments ?? adj.classes_added ?? 0, 10) || 0
    const existing = map.get(key) || {
      subject: adj.subject,
      class_type: classType,
      raw_present: 0,
      raw_absent: 0,
      raw_leave: 0,
      raw_total: 0,
      approved_adjustments: 0,
    }
    existing.approved_adjustments += added
    map.set(key, existing)
  }

  const subjects = Array.from(map.values())
    .map(entry => ({
      subject: entry.subject,
      class_type: entry.class_type,
      ...calculateMetrics({
        rawPresent: entry.raw_present,
        rawAbsent: entry.raw_absent,
        rawLeave: entry.raw_leave,
        rawTotal: entry.raw_total,
        approvedAdjustments: entry.approved_adjustments,
      }),
    }))
    .sort((a, b) => {
      if (a.class_type !== b.class_type) {
        return a.class_type === 'theory' ? -1 : 1
      }
      return a.subject.localeCompare(b.subject)
    })

  const overall = summarizeGroup(subjects)
  const theory = summarizeGroup(subjects.filter(s => s.class_type === 'theory'))
  const practical = summarizeGroup(subjects.filter(s => s.class_type === 'practical'))

  return { subjects, overall, theory, practical }
}

module.exports = {
  MAX_INT32,
  parsePositiveInt,
  parseNonNegativeInt,
  parseSemester,
  parseClassType,
  parseAttendanceStatus,
  parseISODate,
  parseYearMonth,
  getTodayIST,
  getCurrentMonthIST,
  isValidHttpUrl,
  calculateMetrics,
  calculateShortage,
  mergeSubjectAttendance,
}
