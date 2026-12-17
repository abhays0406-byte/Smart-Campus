import { ClipboardList, BookOpen, FlaskConical } from 'lucide-react'

// Fallback computation when caller only passes raw attendance rows (uses exact integer eligibility).
function summarize(rows) {
  let present = 0
  let total = 0
  let approvedAdjustments = 0
  rows.forEach(a => {
    present += parseInt(a.present, 10) || 0
    total += parseInt(a.total, 10) || 0
    approvedAdjustments += parseInt(a.approved_adjustments, 10) || 0
  })
  if (total === 0) {
    return { present: 0, total: 0, percentage: null, is_eligible: null, approved_adjustments: 0 }
  }
  const isEligible = 4 * present >= 3 * total
  const rounded1 = Math.round((present * 1000) / total) / 10
  const percentage = !isEligible && rounded1 >= 75 ? 74.9 : rounded1
  return {
    present,
    total,
    percentage,
    is_eligible: isEligible,
    approved_adjustments: approvedAdjustments,
  }
}

function normalizeSummaryCard(metricObj, fallbackRows) {
  if (metricObj && typeof metricObj === 'object' && 'total' in metricObj) {
    return {
      present: parseInt(metricObj.present, 10) || 0,
      total: parseInt(metricObj.total, 10) || 0,
      percentage: metricObj.percentage ?? null,
      is_eligible: metricObj.is_eligible ?? null,
      approved_adjustments: parseInt(metricObj.approved_adjustments, 10) || 0,
    }
  }
  return summarize(fallbackRows)
}

export default function AttendanceOverviewCards({ attendance, summary = null }) {
  const rows = attendance || []
  const overall = normalizeSummaryCard(summary?.overall, rows)
  const theory = normalizeSummaryCard(summary?.theory, rows.filter(a => a.class_type !== 'practical'))
  const practical = normalizeSummaryCard(summary?.practical, rows.filter(a => a.class_type === 'practical'))

  const cards = [
    { label: 'Overall Attendance', icon: ClipboardList, s: overall, tint: 'text-[#7B1113]' },
    { label: 'Theory Attendance', icon: BookOpen, s: theory, tint: 'text-[#B5541A]' },
    { label: 'Practical Attendance', icon: FlaskConical, s: practical, tint: 'text-[#16A34A]' },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
      {cards.map(({ label, icon: Icon, s, tint }) => (
        <div key={label} className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Icon size={16} className="text-[#B5541A]" />
              <p className="text-gray-500 text-sm">{label}</p>
            </div>
            {s.approved_adjustments > 0 && (
              <span className="bg-[#B5541A]/10 text-[#B5541A] px-2 py-0.5 rounded-full text-[11px] font-semibold">
                +{s.approved_adjustments} adj
              </span>
            )}
          </div>
          {s.percentage === null ? (
            <p className="text-2xl font-bold text-gray-300 mt-1">—</p>
          ) : (
            <>
              <p className={`text-3xl font-bold mt-1 ${s.is_eligible ? tint : 'text-red-500'}`}>
                {s.percentage}%
              </p>
              <p className="text-gray-400 text-xs mt-1">{s.present} / {s.total} classes</p>
              {s.is_eligible === false && <p className="text-red-400 text-xs mt-0.5">⚠ Below 75%</p>}
            </>
          )}
        </div>
      ))}
    </div>
  )
}
