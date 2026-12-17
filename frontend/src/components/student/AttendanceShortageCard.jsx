import { AlertTriangle, CheckCircle2, ArrowRight } from 'lucide-react'

export default function AttendanceShortageCard({ attendance, onOpenAttendance = null }) {
  const rows = (attendance || [])
    .map(a => {
      const present = parseInt(a.present, 10) || 0
      const total = parseInt(a.total, 10) || 0
      const isEligible = typeof a.is_eligible === 'boolean'
        ? a.is_eligible
        : (total > 0 ? 4 * present >= 3 * total : null)
      const requiredClasses = typeof a.required_classes === 'number'
        ? a.required_classes
        : (isEligible === false ? 3 * total - 4 * present : 0)
      return {
        subject: a.subject,
        class_type: a.class_type === 'practical' ? 'practical' : 'theory',
        percentage: a.percentage != null ? parseFloat(a.percentage) : null,
        present,
        total,
        is_eligible: isEligible,
        required_classes: requiredClasses,
      }
    })
    .filter(a => a.is_eligible === false)
    .sort((a, b) => (a.percentage ?? 0) - (b.percentage ?? 0))

  return (
    <div className="bg-white rounded-xl shadow-sm p-5 h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="font-semibold text-[#7B1113] flex items-center gap-2">
            <AlertTriangle size={16} className="text-red-500" /> Attendance Shortage
          </h2>
          {rows.length > 0 && (
            <span className="bg-red-100 text-red-600 px-2.5 py-1 rounded-full text-xs font-medium">
              {rows.length} subject{rows.length > 1 ? 's' : ''} below 75%
            </span>
          )}
        </div>
        {rows.length === 0 ? (
          <div className="py-8 text-center">
            <CheckCircle2 size={28} className="text-green-500 mx-auto" />
            <p className="text-green-600 text-sm font-medium mt-2">All subjects are at or above 75%</p>
            <p className="text-gray-400 text-xs mt-0.5">No attendance shortage detected</p>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-72 overflow-y-auto">
            {rows.map((a, i) => (
              <div key={i} className="flex items-center justify-between gap-3 border border-gray-100 rounded-lg px-3.5 py-2.5 min-w-0">
                <div className="min-w-0">
                  <p className="font-medium text-[#142B4A] text-sm truncate" title={a.subject}>{a.subject}</p>
                  <div className="flex items-center flex-wrap gap-2 mt-1">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${a.class_type === 'practical' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                      {a.class_type === 'practical' ? 'Practical' : 'Theory'}
                    </span>
                    <span className="text-gray-400 text-xs">{a.present} / {a.total} classes</span>
                    {a.required_classes > 0 && (
                      <span className="text-red-500 text-xs font-medium">
                        · Need +{a.required_classes}
                      </span>
                    )}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-600 flex-shrink-0">
                  {a.percentage}%
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {onOpenAttendance && (
        <div className="pt-3 mt-3 border-t border-gray-100 flex justify-end">
          <button
            type="button"
            onClick={onOpenAttendance}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#7B1113] hover:text-[#B5541A] transition"
          >
            Open Shortage Calculator &amp; History <ArrowRight size={13} />
          </button>
        </div>
      )}
    </div>
  )
}
