import { CalendarDays, Clock, MapPin, User } from 'lucide-react'
import { todayClasses, todayWeekday } from './timetableUtils'

const statusStyle = {
  completed: 'bg-gray-100 text-gray-500',
  ongoing: 'bg-green-100 text-green-700',
  upcoming: 'bg-blue-100 text-blue-700',
}

export default function TodayTimetableCard({ timetable }) {
  const classes = todayClasses(timetable)
  const weekday = todayWeekday()

  return (
    <div className="bg-white rounded-xl shadow-sm p-5 h-full min-w-0">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-[#7B1113] flex items-center gap-2">
          <CalendarDays size={16} className="text-[#B5541A]" /> Today's Timetable
        </h2>
        {classes.length > 0 && (
          <span className="bg-[#7B1113]/10 text-[#7B1113] px-2.5 py-1 rounded-full text-xs font-medium">
            {weekday} · {classes.length} class{classes.length > 1 ? 'es' : ''}
          </span>
        )}
      </div>
      {classes.length === 0 ? (
        <div className="py-8 text-center">
          <CalendarDays size={28} className="text-gray-300 mx-auto" />
          <p className="text-gray-500 text-sm font-medium mt-2">No classes scheduled today</p>
          <p className="text-gray-400 text-xs mt-0.5">It's {weekday} — enjoy the free day</p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-96 overflow-y-auto">
          {classes.map(c => (
            <div key={c.id} className={`border rounded-lg px-3.5 py-2.5 min-w-0 ${c.status === 'ongoing' ? 'border-green-300 bg-green-50/50' : c.status === 'completed' ? 'border-gray-100 opacity-70' : 'border-gray-100'}`}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Clock size={14} className="text-[#B5541A] flex-shrink-0" />
                  <span className="text-xs font-medium text-[#7B1113] whitespace-nowrap">{c.startLabel} – {c.endLabel}</span>
                </div>
                {c.status && (
                  <span className={`px-2 py-0.5 rounded text-xs font-semibold flex-shrink-0 capitalize ${statusStyle[c.status]}`}>
                    {c.status}
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                <p className="font-medium text-[#142B4A] text-sm truncate" title={c.subject}>{c.subject}</p>
                <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${c.classType === 'practical' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                  {c.classType === 'practical' ? 'Practical' : 'Theory'}
                </span>
                {c.batch && (
                  <span className="bg-[#B5541A]/10 text-[#B5541A] px-1.5 py-0.5 rounded text-xs font-semibold">Batch {c.batch}</span>
                )}
              </div>
              <div className="mt-1 flex items-center gap-4 flex-wrap">
                {c.teacher && (
                  <span className="flex items-center gap-1 text-gray-400 text-xs min-w-0">
                    <User size={11} className="flex-shrink-0" />
                    <span className="truncate" title={c.teacher}>{c.teacher}</span>
                  </span>
                )}
                {c.room && (
                  <span className="flex items-center gap-1 text-gray-400 text-xs min-w-0">
                    <MapPin size={11} className="flex-shrink-0" />
                    <span className="truncate" title={c.room}>{c.room}</span>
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
