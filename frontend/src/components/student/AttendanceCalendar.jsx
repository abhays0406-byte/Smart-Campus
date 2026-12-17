import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  RefreshCw,
  AlertCircle,
  BookOpen,
  FlaskConical,
  Award,
} from 'lucide-react'
import API from '../../services/api'
import {
  buildMonthGrid,
  formatMonthLabel,
  formatShortDate,
  formatDateTime,
  getCurrentMonthISO,
  getTodayISO,
  getWeekdayName,
  shiftYearMonth,
} from './attendanceUtils'

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const STATUS_BADGE = {
  present: 'bg-green-100 text-green-700',
  absent: 'bg-red-100 text-red-600',
  leave: 'bg-yellow-100 text-yellow-700',
}

export default function AttendanceCalendar({
  semester,
  subjectFilter = '',
  classTypeFilter = 'all',
}) {
  const [month, setMonth] = useState(getCurrentMonthISO)
  const [calData, setCalData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedDate, setSelectedDate] = useState('')

  const fetchCalendar = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = { month }
      if (semester) params.semester = semester
      const res = await API.get('/portal/student/attendance/calendar', { params })
      setCalData(res.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load attendance calendar')
    } finally {
      setLoading(false)
    }
  }, [month, semester])

  useEffect(() => {
    fetchCalendar()
  }, [fetchCalendar])

  // Apply active subject & class_type filters cleanly in memory without extra API calls.
  const filteredDays = useMemo(() => {
    const rawDays = calData?.days || {}
    const out = {}
    for (const [dateStr, dayObj] of Object.entries(rawDays)) {
      const records = (dayObj.records || []).filter(rec => {
        if (subjectFilter && rec.subject !== subjectFilter) return false
        if (classTypeFilter !== 'all' && rec.class_type !== classTypeFilter) return false
        return true
      })
      if (records.length > 0) {
        let present = 0
        let absent = 0
        let leave = 0
        for (const r of records) {
          if (r.status === 'present') present += 1
          else if (r.status === 'absent') absent += 1
          else if (r.status === 'leave') leave += 1
        }
        out[dateStr] = {
          date: dateStr,
          present,
          absent,
          leave,
          total: records.length,
          records,
        }
      }
    }
    return out
  }, [calData, subjectFilter, classTypeFilter])

  const filteredTotals = useMemo(() => {
    return Object.values(filteredDays).reduce(
      (acc, d) => {
        acc.present += d.present
        acc.absent += d.absent
        acc.leave += d.leave
        acc.total += d.total
        return acc
      },
      { present: 0, absent: 0, leave: 0, total: 0 }
    )
  }, [filteredDays])

  const filteredAdjustments = useMemo(() => {
    return (calData?.approved_adjustments || []).filter(adj => {
      if (subjectFilter && adj.subject !== subjectFilter) return false
      if (classTypeFilter !== 'all' && adj.class_type !== classTypeFilter) return false
      return true
    })
  }, [calData, subjectFilter, classTypeFilter])

  // Pick sensible default date inside viewed month when calData arrives or month switches.
  const activeDate = useMemo(() => {
    if (selectedDate && selectedDate.startsWith(`${month}-`)) return selectedDate
    const recordedDates = Object.keys(filteredDays).sort()
    if (recordedDates.length > 0) return recordedDates[recordedDates.length - 1]
    const today = getTodayISO()
    if (today.startsWith(`${month}-`)) return today
    return `${month}-01`
  }, [selectedDate, month, filteredDays])

  const cells = useMemo(() => buildMonthGrid(month), [month])
  const dayInfo = filteredDays[activeDate] || null
  const activeWeekday = getWeekdayName(activeDate)
  const scheduledSlots = useMemo(() => {
    const slots = calData?.timetable_by_day?.[activeWeekday] || []
    return slots.filter(s => !subjectFilter || s.subject === subjectFilter)
  }, [calData, activeWeekday, subjectFilter])

  const getCellStyle = (dObj, isSelected) => {
    const ring = isSelected ? 'ring-2 ring-[#7B1113] border-[#7B1113]' : 'border-gray-100'
    if (!dObj) return `bg-gray-50/70 text-gray-500 ${ring}`
    if (dObj.absent === 0 && dObj.leave === 0) return `bg-green-50 text-green-900 ${ring}`
    if (dObj.present === 0 && dObj.leave === 0) return `bg-red-50 text-red-900 ${ring}`
    return `bg-amber-50 text-amber-900 ${ring}`
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-5">
      {/* Header & Month Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="font-semibold text-[#7B1113] flex items-center gap-2">
            <CalendarDays size={16} className="text-[#B5541A]" />
            Monthly Attendance Calendar
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Click any date to inspect subject-wise Theory &amp; Practical records. Unmarked dates mean No Record (not inferred as holidays).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 max-w-full">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => { setSelectedDate(''); setMonth(m => shiftYearMonth(m, -1)) }}
            className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"
          >
            <ChevronLeft size={15} />
          </button>
          <span className="px-2 sm:px-3 py-1.5 text-sm font-semibold text-[#142B4A] min-w-[116px] sm:min-w-[136px] text-center">
            {formatMonthLabel(month)}
          </span>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => { setSelectedDate(''); setMonth(m => shiftYearMonth(m, 1)) }}
            className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"
          >
            <ChevronRight size={15} />
          </button>
          <button
            type="button"
            onClick={() => { setSelectedDate(getTodayISO()); setMonth(getCurrentMonthISO()) }}
            className="sm:ml-1 px-2.5 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-[#7B1113] hover:bg-[#7B1113]/5"
          >
            Today
          </button>
        </div>
      </div>

      {/* Legend & Month Totals */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-gray-100 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-gray-600">
            <span className="w-2.5 h-2.5 rounded-full bg-green-500" /> All Present
          </span>
          <span className="inline-flex items-center gap-1.5 text-gray-600">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Mixed / Leave
          </span>
          <span className="inline-flex items-center gap-1.5 text-gray-600">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> All Absent
          </span>
          <span className="inline-flex items-center gap-1.5 text-gray-500">
            <span className="w-2.5 h-2.5 rounded-full bg-gray-300" /> No Record
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="bg-green-50 text-green-700 px-2.5 py-1 rounded-full font-medium">
            Present: {filteredTotals.present}
          </span>
          <span className="bg-red-50 text-red-600 px-2.5 py-1 rounded-full font-medium">
            Absent: {filteredTotals.absent}
          </span>
          <span className="bg-yellow-50 text-yellow-700 px-2.5 py-1 rounded-full font-medium">
            Leave: {filteredTotals.leave}
          </span>
          <span className="bg-gray-100 text-gray-700 px-2.5 py-1 rounded-full font-medium">
            Total: {filteredTotals.total}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-gray-400">Loading calendar...</div>
      ) : error ? (
        <div className="py-8 text-center">
          <AlertCircle size={26} className="text-red-500 mx-auto mb-2" />
          <p className="text-sm text-red-600">{error}</p>
          <button
            type="button"
            onClick={fetchCalendar}
            className="mt-3 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#7B1113] text-white text-xs font-medium hover:bg-[#5a0d0f]"
          >
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          {/* Calendar Grid */}
          <div className="xl:col-span-2">
            <div className="grid grid-cols-7 gap-1.5 mb-1.5">
              {WEEKDAYS_SHORT.map(wd => (
                <div key={wd} className="text-center text-[11px] font-semibold text-gray-400 py-1">
                  {wd}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {cells.map((cell, idx) => {
                if (!cell) {
                  return <div key={`empty-${idx}`} className="min-h-[54px] sm:min-h-[68px] rounded-lg bg-gray-50/40" />
                }
                const dObj = filteredDays[cell.dateStr]
                const isSelected = cell.dateStr === activeDate
                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() => setSelectedDate(cell.dateStr)}
                    aria-label={`${cell.dateStr}${dObj ? ` (${dObj.present} present, ${dObj.absent} absent, ${dObj.leave} leave)` : ' (No Record)'}`}
                    className={`min-h-[54px] sm:min-h-[68px] rounded-lg border p-1.5 text-left flex flex-col justify-between transition hover:border-[#7B1113]/60 ${getCellStyle(dObj, isSelected)}`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className={`text-xs font-semibold ${cell.dateStr === getTodayISO() ? 'underline decoration-[#B5541A]' : ''}`}>
                        {cell.dayNum}
                      </span>
                      {dObj && (
                        <span className="text-[10px] font-semibold px-1 rounded bg-white/70">
                          {dObj.total}
                        </span>
                      )}
                    </div>
                    {dObj ? (
                      <div className="flex flex-wrap gap-0.5 mt-1">
                        {dObj.present > 0 && (
                          <span className="text-[10px] font-medium px-1 rounded bg-green-200/80 text-green-800">
                            {dObj.present}P
                          </span>
                        )}
                        {dObj.absent > 0 && (
                          <span className="text-[10px] font-medium px-1 rounded bg-red-200/80 text-red-800">
                            {dObj.absent}A
                          </span>
                        )}
                        {dObj.leave > 0 && (
                          <span className="text-[10px] font-medium px-1 rounded bg-yellow-200/80 text-yellow-800">
                            {dObj.leave}L
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-[10px] text-gray-300 hidden sm:inline">No Record</span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Selected Day Detail Panel */}
          <div className="border border-gray-100 rounded-xl p-4 bg-[#F5F7FA]/50 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-gray-200/70">
                <div>
                  <p className="text-sm font-bold text-[#7B1113]">{formatShortDate(activeDate)}</p>
                  <p className="text-xs text-gray-500">{activeWeekday}</p>
                </div>
                {dayInfo ? (
                  <span className="text-xs font-medium bg-white px-2.5 py-1 rounded-full border border-gray-200 text-[#142B4A]">
                    {dayInfo.present}/{dayInfo.total} Present
                  </span>
                ) : (
                  <span className="text-xs font-medium bg-gray-100 px-2.5 py-1 rounded-full text-gray-500">
                    No Record
                  </span>
                )}
              </div>

              {!dayInfo ? (
                <div className="py-5 text-center text-xs text-gray-400">
                  No attendance marked on this date.
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
                  {dayInfo.records.map(rec => (
                    <div key={rec.id} className="bg-white rounded-lg border border-gray-100 p-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#142B4A] truncate" title={rec.subject}>
                          {rec.subject}
                        </p>
                        <span className={`inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded text-[11px] font-medium ${
                          rec.class_type === 'practical' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                        }`}>
                          {rec.class_type === 'practical' ? <FlaskConical size={10} /> : <BookOpen size={10} />}
                          {rec.class_type === 'practical' ? 'Practical' : 'Theory'}
                        </span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize flex-shrink-0 ${STATUS_BADGE[rec.status] || 'bg-gray-100 text-gray-600'}`}>
                        {rec.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Scheduled Timetable Context for Weekday */}
              {scheduledSlots.length > 0 && (
                <div className="mt-4 pt-3 border-t border-gray-200/70">
                  <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1">
                    <Clock size={11} className="text-[#B5541A]" /> {activeWeekday} Schedule
                  </p>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {scheduledSlots.map(slot => (
                      <div key={slot.id} className="text-[11px] bg-white rounded px-2.5 py-1.5 border border-gray-100 flex items-center justify-between gap-2">
                        <span className="font-medium text-[#142B4A] truncate">{slot.subject}</span>
                        <span className="text-gray-400 whitespace-nowrap">{slot.start_time}–{slot.end_time}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Approved Adjustments overlapping this month (kept explicitly separate from daily records) */}
      {!loading && !error && (
        <div className="mt-5 pt-4 border-t border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-[#7B1113] flex items-center gap-1.5">
              <Award size={14} className="text-[#B5541A]" />
              Approved Extra Attendance Adjustments ({formatMonthLabel(month)} Range)
            </h3>
            <span className="text-[11px] text-gray-400">
              Counted in totals; not assigned to specific calendar days
            </span>
          </div>
          {filteredAdjustments.length === 0 ? (
            <p className="text-xs text-gray-400">No approved adjustments overlapping this month.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {filteredAdjustments.map(adj => (
                <div key={adj.id} className="border border-[#B5541A]/20 bg-[#B5541A]/5 rounded-lg px-3 py-2 text-xs flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#142B4A] truncate">{adj.subject}</p>
                    <p className="text-gray-500 mt-0.5">
                      {formatShortDate(adj.from_date)} → {formatShortDate(adj.to_date)} ·{' '}
                      <span className="capitalize">{adj.class_type}</span>
                    </p>
                    {adj.approved_by_name && (
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        Approved by {adj.approved_by_name} on {formatDateTime(adj.approved_at)}
                      </p>
                    )}
                  </div>
                  <span className="bg-green-100 text-green-700 px-2.5 py-1 rounded-full font-semibold whitespace-nowrap">
                    +{adj.classes_added} classes
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
