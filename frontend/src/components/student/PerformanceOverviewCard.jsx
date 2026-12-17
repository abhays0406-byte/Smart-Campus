import { Award, BookOpenCheck, CalendarClock } from 'lucide-react'

export default function PerformanceOverviewCard({ exams }) {
  const all = exams || []
  const graded = all
    .filter(e => e.marks_obtained != null && parseFloat(e.marks_obtained) >= 0)
    .map(e => ({
      subject: e.subject,
      pct: Math.round(parseFloat(e.marks_obtained) * 100 / parseInt(e.max_marks) * 10) / 10,
    }))
  const pendingCount = all.filter(e => e.marks_obtained == null).length
  const upcoming = all.filter(e => new Date(e.exam_date) >= new Date()).length
  const avgPct = graded.length > 0
    ? Math.round(graded.reduce((a, g) => a + g.pct, 0) / graded.length * 10) / 10
    : null
  const best = graded.length > 0
    ? graded.reduce((a, g) => (g.pct > a.pct ? g : a), graded[0])
    : null

  const stats = [
    { label: 'Avg Marks', value: avgPct === null ? '—' : `${avgPct}%`, tint: avgPct !== null && avgPct >= 40 ? 'text-[#16A34A]' : 'text-red-500' },
    { label: 'Results Out', value: `${graded.length} / ${all.length}`, tint: 'text-[#7B1113]' },
    { label: 'Upcoming Exams', value: upcoming, tint: 'text-[#B5541A]' },
  ]

  return (
    <div className="bg-white rounded-xl shadow-sm p-5 h-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-[#7B1113] flex items-center gap-2">
          <Award size={16} className="text-[#B5541A]" /> Academic Performance
        </h2>
        {pendingCount > 0 && (
          <span className="bg-yellow-100 text-yellow-700 px-2.5 py-1 rounded-full text-xs font-medium">
            {pendingCount} result{pendingCount > 1 ? 's' : ''} awaited
          </span>
        )}
      </div>
      {all.length === 0 ? (
        <p className="text-gray-400 text-sm text-center py-8">No examinations scheduled</p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3 mb-4">
            {stats.map(s => (
              <div key={s.label} className="bg-[#F5F7FA] rounded-lg p-3 text-center">
                <p className={`text-xl font-bold ${s.tint}`}>{s.value}</p>
                <p className="text-gray-400 text-xs mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
          {graded.length === 0 ? (
            <p className="text-gray-400 text-xs text-center py-3">No results declared yet</p>
          ) : (
            <div className="space-y-2">
              {graded.sort((a, b) => b.pct - a.pct).slice(0, 5).map((g, i) => (
                <div key={i} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    {i === 0 ? <BookOpenCheck size={14} className="text-[#16A34A] flex-shrink-0" /> : <CalendarClock size={14} className="text-gray-300 flex-shrink-0" />}
                    <span className="text-sm text-[#142B4A] truncate" title={g.subject}>{g.subject}</span>
                    {best && g.subject === best.subject && (
                      <span className="bg-green-100 text-green-700 px-1.5 py-0.5 rounded text-xs flex-shrink-0">Best</span>
                    )}
                  </div>
                  <span className={`text-sm font-semibold flex-shrink-0 ${g.pct >= 40 ? 'text-[#7B1113]' : 'text-red-500'}`}>{g.pct}%</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
