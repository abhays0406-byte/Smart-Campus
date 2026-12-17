import { CalendarClock, FileText, Clock, MapPin } from 'lucide-react'
import { upcomingExams } from './examUtils'

const typeTint = {
  internal: 'bg-blue-100 text-blue-700',
  external: 'bg-teal-100 text-teal-700',
  practical: 'bg-purple-100 text-purple-700',
  viva: 'bg-yellow-100 text-yellow-700',
}

export default function UpcomingExamsCard({ exams }) {
  const rows = upcomingExams(exams)

  return (
    <div className="bg-white rounded-xl shadow-sm p-5 h-full min-w-0">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-[#7B1113] flex items-center gap-2">
          <FileText size={16} className="text-[#B5541A]" /> Upcoming Exams
        </h2>
        {rows.length > 0 && (
          <span className="bg-[#7B1113]/10 text-[#7B1113] px-2.5 py-1 rounded-full text-xs font-medium">
            next {rows.length}
          </span>
        )}
      </div>
      {rows.length === 0 ? (
        <div className="py-8 text-center">
          <CalendarClock size={28} className="text-gray-300 mx-auto" />
          <p className="text-gray-500 text-sm font-medium mt-2">No upcoming examinations</p>
          <p className="text-gray-400 text-xs mt-0.5">You're all caught up</p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-80 overflow-y-auto">
          {rows.map(e => (
            <div key={e.id} className={`border rounded-lg px-3.5 py-2.5 min-w-0 ${e.status === 'today' ? 'border-[#B5541A]/40 bg-[#B5541A]/5' : 'border-gray-100'}`}>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#7B1113] whitespace-nowrap">{e.dateLabel}</span>
                <span className={`px-2 py-0.5 rounded text-xs font-semibold flex-shrink-0 ${e.status === 'today' ? 'bg-[#B5541A] text-white' : 'bg-blue-100 text-blue-700'}`}>
                  {e.status === 'today' ? 'Today' : 'Upcoming'}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                <p className="font-medium text-[#142B4A] text-sm truncate" title={e.subject}>{e.subject}</p>
                <span className={`px-1.5 py-0.5 rounded text-xs font-medium capitalize ${typeTint[e.examType] || typeTint.internal}`}>
                  {e.examType}
                </span>
              </div>
              <p className="text-gray-500 text-xs mt-0.5 truncate" title={e.title}>{e.title}</p>
              <div className="mt-1 flex items-center gap-4 flex-wrap">
                {(e.startLabel || e.endLabel) && (
                  <span className="flex items-center gap-1 text-gray-400 text-xs">
                    <Clock size={11} />
                    {e.startLabel || '—'} – {e.endLabel || '—'}
                  </span>
                )}
                {e.room && (
                  <span className="flex items-center gap-1 text-gray-400 text-xs min-w-0">
                    <MapPin size={11} className="flex-shrink-0" />
                    <span className="truncate" title={e.room}>{e.room}</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
