import { BookOpen, Clock, AlertTriangle, ArrowRight } from 'lucide-react'
import { formatDateTime } from '../../utils/assignmentFiles'

const STATUS_STYLE = {
  pending: 'bg-blue-100 text-blue-700',
  submitted: 'bg-indigo-100 text-indigo-700',
  overdue: 'bg-red-100 text-red-700',
  completed: 'bg-green-100 text-green-700',
}

function getRemainingLabel(dueAt, submissionStatus) {
  if (!dueAt) return null
  const dueMs = new Date(dueAt).getTime()
  if (Number.isNaN(dueMs)) return null
  const diffMs = dueMs - Date.now()
  if (submissionStatus === 'submitted' || submissionStatus === 'completed') {
    return null
  }
  const absHours = Math.floor(Math.abs(diffMs) / 3600000)
  const days = Math.floor(absHours / 24)
  const hours = absHours % 24
  if (diffMs < 0) {
    return {
      text: days > 0 ? `Overdue by ${days}d ${hours}h` : `Overdue by ${Math.max(1, absHours)}h`,
      tone: 'overdue',
    }
  }
  const text = days > 0 ? `${days}d ${hours}h left` : `${Math.max(1, absHours)}h left`
  return {
    text,
    tone: diffMs <= 48 * 3600000 ? 'soon' : 'normal',
  }
}

export default function UpcomingAssignmentsCard({
  assignments,
  loading,
  error,
  onRetry,
  onOpenAll,
  onSelectAssignment,
}) {
  const rows = (assignments || []).filter(a => a.submission_status !== 'completed')
  // Prioritize overdue & upcoming pending first, then submitted, up to 5 items.
  const sorted = [...rows]
    .sort((a, b) => {
      const rank = s => (s === 'overdue' ? 0 : s === 'pending' ? 1 : 2)
      const rDiff = rank(a.submission_status) - rank(b.submission_status)
      if (rDiff !== 0) return rDiff
      return new Date(a.due_at).getTime() - new Date(b.due_at).getTime()
    })
    .slice(0, 5)

  return (
    <div className="bg-white rounded-xl shadow-sm p-5 min-w-0">
      <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
        <h2 className="font-semibold text-[#7B1113] flex items-center gap-2">
          <BookOpen size={16} className="text-[#B5541A]" /> Upcoming Assignments
        </h2>
        <button
          type="button"
          onClick={onOpenAll}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#B5541A] hover:underline"
        >
          View all <ArrowRight size={13} />
        </button>
      </div>

      {loading && !assignments?.length ? (
        <div className="space-y-2.5 animate-pulse">
          {[1, 2].map(i => (
            <div key={i} className="border border-gray-100 rounded-lg p-3">
              <div className="h-4 w-1/3 bg-gray-200 rounded" />
              <div className="h-3 w-2/3 bg-gray-100 rounded mt-2" />
            </div>
          ))}
        </div>
      ) : error && !assignments?.length ? (
        <div className="py-6 text-center">
          <p className="text-xs text-red-600">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 px-3 py-1 rounded-lg bg-[#7B1113] text-white text-xs font-medium"
          >
            Retry
          </button>
        </div>
      ) : sorted.length === 0 ? (
        <div className="py-6 text-center">
          <BookOpen size={26} className="text-gray-300 mx-auto" />
          <p className="text-gray-500 text-sm font-medium mt-2">No pending assignments</p>
          <p className="text-gray-400 text-xs mt-0.5">You are all caught up on coursework</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sorted.map(a => {
            const rem = getRemainingLabel(a.due_at, a.submission_status)
            const isOverdue = a.submission_status === 'overdue'
            const isSoon = rem?.tone === 'soon'

            return (
              <button
                key={a.id}
                type="button"
                onClick={() => onSelectAssignment(a.id)}
                className={`text-left border rounded-lg p-3.5 transition-colors hover:shadow-sm min-w-0 ${
                  isOverdue
                    ? 'border-red-200 bg-red-50/40'
                    : isSoon
                    ? 'border-[#B5541A]/40 bg-[#B5541A]/[0.04]'
                    : 'border-gray-100 hover:bg-[#F5F7FA]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="bg-[#7B1113]/10 text-[#7B1113] px-2 py-0.5 rounded-full text-xs font-medium truncate max-w-[200px]">
                    {a.subject}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_STYLE[a.submission_status] || STATUS_STYLE.pending}`}>
                    {a.submission_status}
                  </span>
                </div>
                <p className="font-semibold text-[#142B4A] text-sm mt-2 truncate" title={a.title}>
                  {a.title}
                </p>
                <div className="mt-1.5 flex items-center justify-between gap-2 flex-wrap text-xs">
                  <span className="inline-flex items-center gap-1 text-gray-500">
                    <Clock size={11} className="text-[#B5541A]" />
                    Due: {formatDateTime(a.due_at)}
                  </span>
                  {rem && (
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        rem.tone === 'overdue'
                          ? 'text-red-600'
                          : rem.tone === 'soon'
                          ? 'text-[#B5541A]'
                          : 'text-gray-500'
                      }`}
                    >
                      {(rem.tone === 'overdue' || rem.tone === 'soon') && <AlertTriangle size={11} />}
                      {rem.text}
                    </span>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
