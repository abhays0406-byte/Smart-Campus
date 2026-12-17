import { Hourglass, CalendarClock, Clock, MapPin, User } from 'lucide-react'
import { todayClasses } from './timetableUtils'

export default function UpcomingClassesCard({ timetable }) {
  const classes = todayClasses(timetable)
  const ongoing = classes.filter(c => c.status === 'ongoing')
  // sirf aaj ki bachi hui classes — kal ki kabhi nahi (filter day-level pe hi hota hai)
  const upcoming = classes.filter(c => c.status === 'upcoming').slice(0, 5)
  const noneLeft = classes.length > 0 && ongoing.length === 0 && upcoming.length === 0

  const Row = ({ c, highlight }) => (
    <div className={`border rounded-lg px-3.5 py-2.5 min-w-0 ${highlight ? 'border-green-300 bg-green-50/50' : 'border-gray-100'}`}>
      <div className="flex items-center gap-2">
        <Clock size={14} className="text-[#B5541A] flex-shrink-0" />
        <span className="text-xs font-medium text-[#7B1113] whitespace-nowrap">{c.startLabel} – {c.endLabel}</span>
        {c.batch && (
          <span className="bg-[#B5541A]/10 text-[#B5541A] px-1.5 py-0.5 rounded text-xs font-semibold flex-shrink-0">Batch {c.batch}</span>
        )}
      </div>
      <div className="mt-1.5 flex items-center gap-2 flex-wrap">
        <p className="font-medium text-[#142B4A] text-sm truncate" title={c.subject}>{c.subject}</p>
        <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${c.classType === 'practical' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
          {c.classType === 'practical' ? 'Practical' : 'Theory'}
        </span>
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
  )

  return (
    <div className="bg-white rounded-xl shadow-sm p-5 h-full min-w-0">
      <h2 className="font-semibold text-[#7B1113] mb-4 flex items-center gap-2">
        <CalendarClock size={16} className="text-[#B5541A]" /> Upcoming Classes
      </h2>
      {classes.length === 0 ? (
        <div className="py-8 text-center">
          <CalendarClock size={28} className="text-gray-300 mx-auto" />
          <p className="text-gray-500 text-sm font-medium mt-2">No classes scheduled today</p>
          <p className="text-gray-400 text-xs mt-0.5">Nothing upcoming for the rest of the day</p>
        </div>
      ) : noneLeft ? (
        <div className="py-8 text-center">
          <Hourglass size={28} className="text-gray-300 mx-auto" />
          <p className="text-gray-500 text-sm font-medium mt-2">No more classes today</p>
          <p className="text-gray-400 text-xs mt-0.5">All scheduled classes are over</p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-96 overflow-y-auto">
          {ongoing.map(c => (
            <div key={`ongoing-${c.id}`}>
              <p className="text-xs font-semibold text-green-600 mb-1.5">Happening now</p>
              <Row c={c} highlight />
            </div>
          ))}
          {upcoming.map(c => (
            <Row key={c.id} c={c} highlight={false} />
          ))}
        </div>
      )}
    </div>
  )
}
