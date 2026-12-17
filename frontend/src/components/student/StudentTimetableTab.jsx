import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Bell, Calendar, ChevronLeft, ChevronRight, Clock,
  MapPin, Search, User, CheckCircle2, Sparkles, SlidersHorizontal,
} from 'lucide-react'
import API from '../../services/api'
import { decorateClass, nowMinutes, todayWeekday, toMinutes } from './timetableUtils'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const ALL_WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function formatTime12(hhmm) {
  if (!hhmm) return ''
  const [hStr, mStr] = String(hhmm).split(':')
  const h = parseInt(hStr, 10)
  const m = parseInt(mStr, 10)
  const period = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${String(m).padStart(2, '0')} ${period}`
}

function toYMD(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export default function StudentTimetableTab() {
  const [view, setView] = useState('weekly') // 'weekly' | 'daily' | 'calendar'
  const [calMode, setCalMode] = useState('month') // 'month' | 'week'
  const [semester, setSemester] = useState('')
  const [classType, setClassType] = useState('all')
  const [batchFilter, setBatchFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedDay, setSelectedDay] = useState(() => {
    const t = todayWeekday()
    return DAYS.includes(t) ? t : 'Monday'
  })

  const [cohort, setCohort] = useState(null)
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Smart Reminder state
  const [reminderData, setReminderData] = useState(null)
  const [prefsOpen, setPrefsOpen] = useState(false)
  const [prefEnabled, setPrefEnabled] = useState(true)
  const [prefLead, setPrefLead] = useState(15)
  const [prefSaving, setPrefSaving] = useState(false)
  const [notifyMsg, setNotifyMsg] = useState('')
  const autoNotifiedRef = useRef(false)

  // Calendar state
  const [calCursor, setCalCursor] = useState(() => new Date())
  const [selectedDate, setSelectedDate] = useState(() => toYMD(new Date()))

  const fetchTimetable = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = {}
      if (semester) params.semester = semester
      if (classType !== 'all') params.class_type = classType
      if (batchFilter !== 'all') params.batch = batchFilter
      if (search.trim()) params.search = search.trim()

      const res = await API.get('/timetable/student', { params })
      setCohort(res.data.cohort || null)
      setEntries((res.data.entries || []).map((r) => ({ ...r, ...decorateClass(r) })))
      if (!semester && res.data.cohort?.current_semester) {
        setSemester(String(res.data.cohort.current_semester))
      }
      if (res.data.cohort?.batch) {
        setBatchFilter(res.data.cohort.batch)
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load timetable')
    } finally {
      setLoading(false)
    }
  }, [semester, classType, batchFilter, search])

  const fetchReminders = useCallback(async () => {
    try {
      const res = await API.get('/timetable/reminders')
      setReminderData(res.data)
      if (res.data?.preferences) {
        setPrefEnabled(Boolean(res.data.preferences.enabled))
        setPrefLead(Number(res.data.preferences.lead_minutes || 15))
      }
      if (res.data?.due_soon && !autoNotifiedRef.current) {
        autoNotifiedRef.current = true
        try {
          const nRes = await API.post('/timetable/reminders/notify')
          if (nRes.data?.notified) {
            setNotifyMsg('In-app class reminder added to your notifications.')
          }
        } catch {
          // non-blocking
        }
      }
    } catch {
      // non-blocking
    }
  }, [])

  useEffect(() => {
    fetchTimetable()
  }, [fetchTimetable])

  useEffect(() => {
    fetchReminders()
  }, [fetchReminders])

  const handleSavePrefs = async () => {
    setPrefSaving(true)
    setNotifyMsg('')
    try {
      const res = await API.put('/timetable/reminders/preferences', {
        enabled: prefEnabled,
        lead_minutes: Number(prefLead),
      })
      setReminderData((prev) => (prev ? { ...prev, preferences: res.data.preferences } : prev))
      setNotifyMsg('Reminder preferences saved.')
      setPrefsOpen(false)
      fetchReminders()
    } catch (err) {
      setNotifyMsg(err.response?.data?.message || 'Failed to save preferences')
    } finally {
      setPrefSaving(false)
    }
  }

  const handleManualNotify = async () => {
    setNotifyMsg('')
    try {
      const res = await API.post('/timetable/reminders/notify')
      setNotifyMsg(
        res.data?.notified
          ? 'In-app reminder created in your notifications.'
          : res.data?.reason || 'No reminder needed right now.'
      )
    } catch (err) {
      setNotifyMsg(err.response?.data?.message || 'Could not trigger reminder')
    }
  }

  const todayName = todayWeekday()
  const currentMins = nowMinutes()

  const nextClassId = useMemo(() => {
    const todayUpcoming = entries
      .filter((e) => e.day === todayName && toMinutes(e.start_time) > currentMins)
      .sort((a, b) => toMinutes(a.start_time) - toMinutes(b.start_time))
    return todayUpcoming[0]?.id || null
  }, [entries, todayName, currentMins])

  const isOngoing = useCallback(
    (entry) =>
      entry.day === todayName &&
      currentMins >= toMinutes(entry.start_time) &&
      currentMins < toMinutes(entry.end_time),
    [todayName, currentMins]
  )

  const groupedByDay = useMemo(() => {
    const map = {}
    DAYS.forEach((d) => {
      map[d] = entries.filter((e) => e.day === d)
    })
    return map
  }, [entries])

  // Calendar grid dates
  const calendarDates = useMemo(() => {
    const year = calCursor.getFullYear()
    const month = calCursor.getMonth()
    if (calMode === 'week') {
      const start = new Date(calCursor)
      const diff = start.getDay() // 0 = Sun
      start.setDate(start.getDate() - diff)
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start)
        d.setDate(start.getDate() + i)
        return d
      })
    }
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const cells = []
    for (let i = 0; i < firstDay.getDay(); i++) cells.push(null)
    for (let day = 1; day <= lastDay.getDate(); day++) {
      cells.push(new Date(year, month, day))
    }
    return cells
  }, [calCursor, calMode])

  const selectedDateObj = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number)
    return new Date(y, (m || 1) - 1, d || 1)
  }, [selectedDate])

  const selectedDateWeekday = ALL_WEEKDAYS[selectedDateObj.getDay()]
  const selectedDateEntries = useMemo(() => {
    if (!DAYS.includes(selectedDateWeekday)) return []
    return entries.filter((e) => e.day === selectedDateWeekday)
  }, [entries, selectedDateWeekday])

  const renderSlotCard = (e) => {
    const ongoing = isOngoing(e)
    const upcoming = !ongoing && e.id === nextClassId
    return (
      <div
        key={e.id}
        className={`px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 transition-colors ${
          ongoing
            ? 'bg-emerald-50/70 border-l-4 border-emerald-600'
            : upcoming
              ? 'bg-amber-50/70 border-l-4 border-[#B5541A]'
              : 'hover:bg-[#F5F7FA]'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
          <span className="text-[#B5541A] font-semibold text-sm whitespace-nowrap">
            {formatTime12(e.start_time)} – {formatTime12(e.end_time)}
          </span>
          <span className="font-semibold text-[#7B1113] text-sm sm:text-base truncate">
            {e.subject}
          </span>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-medium ${
              e.class_type === 'practical'
                ? 'bg-purple-100 text-purple-800'
                : 'bg-[#7B1113]/10 text-[#7B1113]'
            }`}
          >
            {e.class_type === 'practical' ? 'Practical' : 'Theory'}
          </span>
          {e.batch && (
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
              {e.batch}
            </span>
          )}
          {ongoing && (
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-600 text-white">
              Current Class
            </span>
          )}
          {upcoming && (
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-[#B5541A] text-white">
              Upcoming
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-gray-600 shrink-0">
          {e.teacher_name && (
            <span className="inline-flex items-center gap-1">
              <User size={13} className="text-gray-400" />
              {e.teacher_name}
            </span>
          )}
          {e.room && (
            <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-700 px-2.5 py-0.5 rounded-md font-medium">
              <MapPin size={13} className="text-[#B5541A]" />
              {e.room}
            </span>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* Header & View Switcher */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#7B1113]">My Timetable</h1>
          {cohort && (
            <p className="text-sm text-gray-500 mt-0.5">
              {cohort.department_name} ({cohort.dept_code}) • Semester {cohort.semester} • Section {cohort.section}
              {cohort.batch ? ` • Assigned Batch: ${cohort.batch}` : ' • Batch: B1 & B2'}
            </p>
          )}
        </div>

        <div className="inline-flex bg-white rounded-xl p-1 shadow-sm border border-gray-200 self-start">
          {[
            { key: 'weekly', label: 'Weekly' },
            { key: 'daily', label: 'Daily' },
            { key: 'calendar', label: 'Calendar' },
          ].map((v) => (
            <button
              key={v.key}
              onClick={() => setView(v.key)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                view === v.key
                  ? 'bg-[#7B1113] text-white'
                  : 'text-gray-600 hover:text-[#7B1113]'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* Smart Class Reminder Banner */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#7B1113]/10 text-[#7B1113] flex items-center justify-center shrink-0">
              <Bell size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-[#7B1113]">Smart Class Reminder</h2>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    prefEnabled ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {prefEnabled ? `Active (${prefLead} min lead)` : 'Paused'}
                </span>
              </div>

              {reminderData?.current_class && (
                <p className="text-sm text-emerald-700 font-medium mt-1">
                  Ongoing now: {reminderData.current_class.subject} in {reminderData.current_class.room || 'TBA'} until{' '}
                  {formatTime12(reminderData.current_class.end_time)}
                </p>
              )}

              {reminderData?.next_class ? (
                <p className="text-sm text-gray-700 mt-1">
                  Next class: <span className="font-semibold text-[#7B1113]">{reminderData.next_class.subject}</span>{' '}
                  ({reminderData.next_class.section}) in{' '}
                  <span className="font-semibold text-[#B5541A]">{reminderData.next_class.minutes_until} min</span> at{' '}
                  {formatTime12(reminderData.next_class.start_time)} • {reminderData.next_class.room || 'TBA'}
                  {reminderData.next_class.teacher_name ? ` • ${reminderData.next_class.teacher_name}` : ''}
                </p>
              ) : (
                <p className="text-sm text-gray-500 mt-1">
                  {reminderData?.weekday === 'Sunday'
                    ? 'Sunday — no classes scheduled today.'
                    : 'No upcoming classes remaining today.'}
                </p>
              )}
              {notifyMsg && <p className="text-xs text-[#B5541A] mt-1 font-medium">{notifyMsg}</p>}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {reminderData?.next_class && (
              <button
                onClick={handleManualNotify}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#B5541A] hover:bg-[#994414] text-white transition-colors"
              >
                <Sparkles size={14} /> Notify Now
              </button>
            )}
            <button
              onClick={() => setPrefsOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <SlidersHorizontal size={14} /> Preferences
            </button>
          </div>
        </div>

        {prefsOpen && (
          <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={prefEnabled}
                onChange={(e) => setPrefEnabled(e.target.checked)}
                className="rounded border-gray-300 text-[#7B1113] focus:ring-[#7B1113]"
              />
              Enable in-app class reminders
            </label>
            <div className="flex items-center gap-2 text-sm text-gray-700">
              <span>Lead time:</span>
              <select
                value={prefLead}
                onChange={(e) => setPrefLead(Number(e.target.value))}
                className="border border-gray-200 rounded-lg px-2.5 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
              >
                {[5, 10, 15, 30, 60].map((m) => (
                  <option key={m} value={m}>
                    {m} minutes before
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={handleSavePrefs}
              disabled={prefSaving}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium bg-[#7B1113] hover:bg-[#5e0d0f] text-white disabled:opacity-50"
            >
              <CheckCircle2 size={14} /> {prefSaving ? 'Saving...' : 'Save'}
            </button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <select
          aria-label="Semester"
          value={semester}
          onChange={(e) => setSemester(e.target.value)}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
        >
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
            <option key={s} value={s}>
              Semester {s}
            </option>
          ))}
        </select>

        <select
          aria-label="Class Type"
          value={classType}
          onChange={(e) => setClassType(e.target.value)}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
        >
          <option value="all">All Classes</option>
          <option value="theory">Theory Only</option>
          <option value="practical">Practical / Lab</option>
        </select>

        <select
          aria-label="Batch"
          value={batchFilter}
          disabled={Boolean(cohort?.batch)}
          onChange={(e) => setBatchFilter(e.target.value)}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#7B1113] disabled:bg-gray-100 disabled:text-gray-500"
        >
          <option value="all">All Batches (B1 & B2)</option>
          <option value="B1">Batch B1</option>
          <option value="B2">Batch B2</option>
        </select>

        <div className="relative w-full min-w-0">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subject, faculty, or room..."
            className="w-full border border-gray-200 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
          />
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500 text-sm">
          Loading timetable...
        </div>
      ) : view === 'weekly' ? (
        <div className="space-y-4">
          {entries.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-400 text-sm">
              No timetable entries found for the selected filters.
            </div>
          ) : (
            DAYS.map((day) => {
              const dayList = groupedByDay[day] || []
              const isToday = day === todayName
              return (
                <div key={day} className="bg-white rounded-xl shadow-sm overflow-hidden">
                  <div
                    className={`px-5 py-3 text-white text-sm font-semibold flex items-center justify-between ${
                      isToday ? 'bg-[#B5541A]' : 'bg-[#7B1113]'
                    }`}
                  >
                    <span>
                      {day} {isToday ? '• Today' : ''}
                    </span>
                    <span className="text-xs font-normal opacity-90">{dayList.length} classes</span>
                  </div>
                  {dayList.length === 0 ? (
                    <p className="px-5 py-3 text-gray-400 text-sm">No classes scheduled</p>
                  ) : (
                    <div className="divide-y divide-gray-100">{dayList.map(renderSlotCard)}</div>
                  )}
                </div>
              )
            })
          )}
        </div>
      ) : view === 'daily' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {DAYS.map((d) => (
              <button
                key={d}
                onClick={() => setSelectedDay(d)}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedDay === d
                    ? 'bg-[#7B1113] text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                {d}
                {d === todayName ? ' (Today)' : ''}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3 bg-[#7B1113] text-white text-sm font-semibold flex items-center justify-between">
              <span>{selectedDay} Schedule</span>
              <span className="text-xs font-normal opacity-90">
                {(groupedByDay[selectedDay] || []).length} classes
              </span>
            </div>
            {(groupedByDay[selectedDay] || []).length === 0 ? (
              <p className="px-5 py-8 text-center text-gray-400 text-sm">No classes scheduled for {selectedDay}.</p>
            ) : (
              <div className="divide-y divide-gray-100">{groupedByDay[selectedDay].map(renderSlotCard)}</div>
            )}
          </div>
        </div>
      ) : (
        /* Calendar View */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Calendar size={18} className="text-[#7B1113]" />
                <h2 className="font-semibold text-[#7B1113]">
                  {calCursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex bg-gray-100 rounded-lg p-0.5 text-xs font-medium">
                  <button
                    onClick={() => setCalMode('month')}
                    className={`px-2.5 py-1 rounded-md ${calMode === 'month' ? 'bg-white text-[#7B1113] shadow-sm' : 'text-gray-600'}`}
                  >
                    Month
                  </button>
                  <button
                    onClick={() => setCalMode('week')}
                    className={`px-2.5 py-1 rounded-md ${calMode === 'week' ? 'bg-white text-[#7B1113] shadow-sm' : 'text-gray-600'}`}
                  >
                    Week
                  </button>
                </div>

                <button
                  aria-label="Previous"
                  onClick={() => {
                    const next = new Date(calCursor)
                    if (calMode === 'week') next.setDate(next.getDate() - 7)
                    else next.setMonth(next.getMonth() - 1)
                    setCalCursor(next)
                  }}
                  className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  aria-label="Next"
                  onClick={() => {
                    const next = new Date(calCursor)
                    if (calMode === 'week') next.setDate(next.getDate() + 7)
                    else next.setMonth(next.getMonth() + 1)
                    setCalCursor(next)
                  }}
                  className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-gray-500 mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarDates.map((d, idx) => {
                if (!d) return <div key={`empty-${idx}`} className="h-16 sm:h-20 rounded-lg bg-gray-50/50" />
                const ymd = toYMD(d)
                const weekday = ALL_WEEKDAYS[d.getDay()]
                const isSunday = weekday === 'Sunday'
                const count = isSunday ? 0 : (groupedByDay[weekday] || []).length
                const isSelected = ymd === selectedDate
                const isTodayCell = ymd === toYMD(new Date())

                return (
                  <button
                    key={ymd}
                    onClick={() => setSelectedDate(ymd)}
                    className={`h-16 sm:h-20 rounded-lg p-1.5 flex flex-col items-start justify-between border text-left transition-colors ${
                      isSelected
                        ? 'border-[#7B1113] bg-[#7B1113]/10'
                        : isTodayCell
                          ? 'border-[#B5541A] bg-amber-50/50'
                          : 'border-gray-100 hover:bg-gray-50'
                    }`}
                  >
                    <span
                      className={`text-xs font-semibold ${
                        isSelected ? 'text-[#7B1113]' : isSunday ? 'text-gray-400' : 'text-gray-700'
                      }`}
                    >
                      {d.getDate()}
                    </span>
                    {isSunday ? (
                      <span className="text-[10px] text-gray-400">Sun</span>
                    ) : count > 0 ? (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#7B1113]/10 text-[#7B1113] truncate max-w-full">
                        {count} {count === 1 ? 'class' : 'classes'}
                      </span>
                    ) : (
                      <span className="text-[10px] text-gray-400">Free</span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm overflow-hidden self-start">
            <div className="px-5 py-3 bg-[#7B1113] text-white text-sm font-semibold">
              {selectedDateObj.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
              })}
            </div>
            {selectedDateWeekday === 'Sunday' ? (
              <div className="p-6 text-center text-gray-500 text-sm">
                <Clock size={22} className="mx-auto mb-2 text-gray-300" />
                Sunday — No classes scheduled.
              </div>
            ) : selectedDateEntries.length === 0 ? (
              <div className="p-6 text-center text-gray-400 text-sm">
                No classes scheduled for this day.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {selectedDateEntries.map((e) => (
                  <div key={e.id} className="p-4 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#B5541A]">
                        {formatTime12(e.start_time)} – {formatTime12(e.end_time)}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#7B1113]/10 text-[#7B1113] font-medium">
                        {e.class_type === 'practical' ? `Practical${e.batch ? ` (${e.batch})` : ''}` : 'Theory'}
                      </span>
                    </div>
                    <p className="font-semibold text-[#7B1113] text-sm">{e.subject}</p>
                    <div className="text-xs text-gray-500 flex flex-wrap gap-2">
                      {e.teacher_name && <span>{e.teacher_name}</span>}
                      {e.room && <span>• {e.room}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
