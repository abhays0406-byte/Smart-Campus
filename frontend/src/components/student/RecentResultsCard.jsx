import { Award, Trophy, Percent } from 'lucide-react'
import { declaredResults } from './examUtils'

export default function RecentResultsCard({ exams }) {
  const rows = declaredResults(exams)

  return (
    <div className="bg-white rounded-xl shadow-sm p-5 h-full min-w-0">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-[#7B1113] flex items-center gap-2">
          <Award size={16} className="text-[#B5541A]" /> Recent Results
        </h2>
        {rows.length > 0 && (
          <span className="bg-[#7B1113]/10 text-[#7B1113] px-2.5 py-1 rounded-full text-xs font-medium">
            latest {rows.length}
          </span>
        )}
      </div>
      {rows.length === 0 ? (
        <div className="py-8 text-center">
          <Award size={28} className="text-gray-300 mx-auto" />
          <p className="text-gray-500 text-sm font-medium mt-2">No results declared yet</p>
          <p className="text-gray-400 text-xs mt-0.5">Declared marks will appear here</p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-80 overflow-y-auto">
          {rows.map(r => (
            <div key={r.id} className="border border-gray-100 rounded-lg px-3.5 py-2.5 min-w-0">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-gray-400 whitespace-nowrap">{r.dateLabel}</span>
                {r.pct !== null && (
                  <span className={`px-2 py-0.5 rounded text-xs font-semibold flex-shrink-0 flex items-center gap-1 ${r.passed ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                    {r.passed && <Trophy size={11} />}
                    <Percent size={11} />
                    {r.pct}% · {r.passed ? 'Pass' : 'Fail'}
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                <p className="font-medium text-[#142B4A] text-sm truncate" title={r.subject}>{r.subject}</p>
                <span className="bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded text-xs font-medium capitalize">{r.examType}</span>
              </div>
              <p className="text-gray-500 text-xs mt-0.5 truncate" title={r.title}>{r.title}</p>
              <p className="text-sm mt-1">
                <span className="font-semibold text-[#7B1113]">{r.marks}</span>
                <span className="text-gray-400"> / {r.max ?? '—'} marks</span>
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
