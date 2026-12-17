import { ClipboardList, BookOpen, FlaskConical } from 'lucide-react'

// Overall = present/total across ALL rows (each row is unique per subject+class_type,
// so theory and practical are never double-counted).
function summarize(rows) {
  let present = 0, total = 0
  rows.forEach(a => {
    present += parseInt(a.present, 10) || 0
    total += parseInt(a.total, 10) || 0
  })
  const pct = total > 0 ? Math.round((present * 100.0 / total) * 10) / 10 : null
  return { present, total, pct }
}

export default function AttendanceOverviewCards({ attendance }) {
  const rows = attendance || []
  const overall = summarize(rows)
  const theory = summarize(rows.filter(a => a.class_type !== 'practical'))
  const practical = summarize(rows.filter(a => a.class_type === 'practical'))

  const cards = [
    { label: 'Overall Attendance', icon: ClipboardList, s: overall, tint: 'text-[#7B1113]' },
    { label: 'Theory Attendance', icon: BookOpen, s: theory, tint: 'text-[#B5541A]' },
    { label: 'Practical Attendance', icon: FlaskConical, s: practical, tint: 'text-[#16A34A]' },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
      {cards.map(({ label, icon: Icon, s, tint }) => (
        <div key={label} className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex items-center gap-2 mb-3">
            <Icon size={16} className="text-[#B5541A]" />
            <p className="text-gray-500 text-sm">{label}</p>
          </div>
          {s.pct === null ? (
            <p className="text-2xl font-bold text-gray-300 mt-1">—</p>
          ) : (
            <>
              <p className={`text-3xl font-bold mt-1 ${s.pct >= 75 ? tint : 'text-red-500'}`}>{s.pct}%</p>
              <p className="text-gray-400 text-xs mt-1">{s.present} / {s.total} classes</p>
              {s.pct < 75 && <p className="text-red-400 text-xs mt-0.5">⚠ Below 75%</p>}
            </>
          )}
        </div>
      ))}
    </div>
  )
}
