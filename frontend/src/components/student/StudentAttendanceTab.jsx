import { useState, useEffect, useCallback, useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import {
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Award,
  MinusCircle,
} from 'lucide-react'
import API from '../../services/api'
import AttendanceOverviewCards from './AttendanceOverviewCards'
import AttendanceCalculatorCard from './AttendanceCalculatorCard'
import AttendanceCalendar from './AttendanceCalendar'
import AttendanceHistoryPanel from './AttendanceHistoryPanel'

export default function StudentAttendanceTab({ profile, refreshTrigger = 0 }) {
  const defaultSem = profile?.semester || 1
  const [semester, setSemester] = useState(defaultSem)
  const [subjectFilter, setSubjectFilter] = useState('')
  const [classTypeFilter, setClassTypeFilter] = useState('all')
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchSummary = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await API.get('/portal/student/attendance/summary', {
        params: { semester },
      })
      setSummary(res.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load attendance summary')
    } finally {
      setLoading(false)
    }
  }, [semester])

  useEffect(() => {
    fetchSummary()
  }, [fetchSummary, refreshTrigger])

  // Available subjects for active semester
  const subjectOptions = useMemo(() => {
    const names = new Set((summary?.subjects || []).map(s => s.subject))
    return Array.from(names).sort((a, b) => a.localeCompare(b))
  }, [summary])

  const filteredSubjects = useMemo(() => {
    return (summary?.subjects || []).filter(s => {
      if (subjectFilter && s.subject !== subjectFilter) return false
      if (classTypeFilter !== 'all' && s.class_type !== classTypeFilter) return false
      return true
    })
  }, [summary, subjectFilter, classTypeFilter])

  const theoryRows = useMemo(
    () => filteredSubjects.filter(s => s.class_type !== 'practical'),
    [filteredSubjects]
  )
  const practicalRows = useMemo(
    () => filteredSubjects.filter(s => s.class_type === 'practical'),
    [filteredSubjects]
  )

  const chartData = useMemo(() => {
    return filteredSubjects
      .filter(a => a.percentage !== null)
      .map(a => ({
        subject:
          (a.subject.length > 8 ? `${a.subject.slice(0, 8)}..` : a.subject) +
          (a.class_type === 'practical' ? ' (P)' : ' (T)'),
        percentage: parseFloat(a.percentage) || 0,
        is_eligible: a.is_eligible,
      }))
  }, [filteredSubjects])

  const overall = summary?.overall
  const availableSemesters = summary?.available_semesters?.length
    ? summary.available_semesters
    : [defaultSem]

  return (
    <div className="space-y-5">
      {/* Page Title & Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#7B1113]">My Attendance</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Subject-wise breakdown, 75% shortage calculator, calendar &amp; complete history
          </p>
        </div>

        <button
          type="button"
          onClick={fetchSummary}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-[#7B1113] hover:bg-gray-50 shadow-sm disabled:opacity-50"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Semester, Subject & Class Type Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Semester</label>
            <select
              aria-label="Filter by semester"
              value={semester}
              onChange={e => {
                setSemester(Number(e.target.value))
                setSubjectFilter('')
              }}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
            >
              {availableSemesters.map(sem => (
                <option key={sem} value={sem}>
                  Semester {sem}{sem === (summary?.current_semester ?? defaultSem) ? ' (Current)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Subject</label>
            <select
              aria-label="Filter by subject"
              value={subjectFilter}
              onChange={e => setSubjectFilter(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
            >
              <option value="">All Subjects</option>
              {subjectOptions.map(subj => (
                <option key={subj} value={subj}>{subj}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Class Type</label>
            <select
              aria-label="Filter by class type"
              value={classTypeFilter}
              onChange={e => setClassTypeFilter(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
            >
              <option value="all">All (Theory &amp; Practical)</option>
              <option value="theory">Theory Only</option>
              <option value="practical">Practical Only</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            {(subjectFilter || classTypeFilter !== 'all' || semester !== (summary?.current_semester ?? defaultSem)) && (
              <button
                type="button"
                onClick={() => {
                  setSemester(summary?.current_semester ?? defaultSem)
                  setSubjectFilter('')
                  setClassTypeFilter('all')
                }}
                className="w-full sm:w-auto px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {loading && !summary ? (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center text-sm text-gray-400">
          Loading attendance summary...
        </div>
      ) : error ? (
        <div className="bg-white rounded-xl shadow-sm p-8 text-center">
          <AlertCircle size={28} className="text-red-500 mx-auto mb-2" />
          <p className="text-sm text-red-600 font-medium">{error}</p>
          <button
            type="button"
            onClick={fetchSummary}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#7B1113] text-white text-xs font-semibold hover:bg-[#5a0d0f]"
          >
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      ) : summary && (
        <>
          {/* Overall / Theory / Practical Cards */}
          <AttendanceOverviewCards attendance={summary.subjects} summary={summary} />

          {/* Detailed Counts & Eligibility Strip */}
          {overall && (
            <div className="bg-white rounded-xl shadow-sm p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <h2 className="text-sm font-semibold text-[#7B1113]">
                  Semester {summary.semester} Detailed Summary
                </h2>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                  overall.is_eligible === true
                    ? 'bg-green-100 text-green-700'
                    : overall.is_eligible === false
                      ? 'bg-red-100 text-red-600'
                      : 'bg-gray-100 text-gray-500'
                }`}>
                  {overall.is_eligible === true ? <CheckCircle2 size={13} /> : overall.is_eligible === false ? <AlertTriangle size={13} /> : <MinusCircle size={13} />}
                  {overall.status}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
                <div className="bg-[#F5F7FA] rounded-lg p-3">
                  <p className="text-xs text-gray-500">Present</p>
                  <p className="text-xl font-bold text-green-600 mt-0.5">{overall.present}</p>
                </div>
                <div className="bg-[#F5F7FA] rounded-lg p-3">
                  <p className="text-xs text-gray-500">Absent</p>
                  <p className="text-xl font-bold text-red-500 mt-0.5">{overall.absent}</p>
                </div>
                <div className="bg-[#F5F7FA] rounded-lg p-3">
                  <p className="text-xs text-gray-500">Leave</p>
                  <p className="text-xl font-bold text-yellow-600 mt-0.5">{overall.leave}</p>
                </div>
                <div className="bg-[#F5F7FA] rounded-lg p-3">
                  <p className="text-xs text-gray-500">Total Classes</p>
                  <p className="text-xl font-bold text-[#142B4A] mt-0.5">{overall.total}</p>
                </div>
                <div className="bg-[#B5541A]/5 rounded-lg p-3 col-span-2 sm:col-span-1">
                  <p className="text-xs text-gray-500 flex items-center justify-center gap-1">
                    <Award size={12} className="text-[#B5541A]" /> Approved Adj.
                  </p>
                  <p className="text-xl font-bold text-[#B5541A] mt-0.5">
                    +{summary.adjustments?.total_approved_classes ?? overall.approved_adjustments ?? 0}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Shortage Calculator */}
          <AttendanceCalculatorCard
            summary={summary}
            selectedSubject={subjectFilter}
            selectedClassType={classTypeFilter}
          />

          {/* Subject-wise Percentage Chart */}
          {chartData.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h2 className="font-semibold text-[#7B1113] mb-4 text-sm">Subject-wise Attendance Chart</h2>
              <ResponsiveContainer width="100%" height={210}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="subject" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
                  <Tooltip formatter={v => `${v}%`} />
                  <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
                    {chartData.map((e, i) => (
                      <Cell key={i} fill={e.is_eligible ? '#16A34A' : '#EF4444'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Theory & Practical Subject Tables */}
          {[
            { key: 'theory', label: 'Theory Attendance', rows: theoryRows },
            { key: 'practical', label: 'Practical Attendance', rows: practicalRows },
          ]
            .filter(sec => classTypeFilter === 'all' || classTypeFilter === sec.key)
            .map(sec => (
              <div key={sec.key} className="bg-white rounded-xl shadow-sm overflow-hidden">
                <div className="px-5 py-3 bg-[#7B1113] text-white text-sm font-medium flex items-center justify-between">
                  <span>{sec.label}</span>
                  <span className="bg-white/15 px-2 py-0.5 rounded text-xs">{sec.rows.length} subjects</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F5F7FA] border-b border-gray-200">
                      <tr>
                        <th className="text-left px-3 py-3 text-gray-500 font-medium">Subject</th>
                        <th className="text-left px-2.5 py-3 text-gray-500 font-medium">Present</th>
                        <th className="text-left px-2.5 py-3 text-gray-500 font-medium">Absent</th>
                        <th className="text-left px-2.5 py-3 text-gray-500 font-medium">Leave</th>
                        <th className="text-left px-2.5 py-3 text-gray-500 font-medium">Adj.</th>
                        <th className="text-left px-2.5 py-3 text-gray-500 font-medium">Total</th>
                        <th className="text-left px-2.5 py-3 text-gray-500 font-medium">%</th>
                        <th className="text-left px-2.5 py-3 text-gray-500 font-medium">75% Rule</th>
                        <th className="text-left px-3 py-3 text-gray-500 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {sec.rows.map(a => (
                        <tr key={`${a.subject}-${a.class_type}`} className="hover:bg-[#F5F7FA]">
                          <td className="px-3 py-3 font-medium text-[#7B1113]">{a.subject}</td>
                          <td className="px-2.5 py-3 text-green-600 font-medium">{a.present}</td>
                          <td className="px-2.5 py-3 text-red-500">{a.absent}</td>
                          <td className="px-2.5 py-3 text-yellow-600">{a.leave}</td>
                          <td className="px-2.5 py-3 text-[#B5541A] font-medium">
                            {a.approved_adjustments > 0 ? `+${a.approved_adjustments}` : '0'}
                          </td>
                          <td className="px-2.5 py-3 text-gray-600">{a.total}</td>
                          <td className="px-2.5 py-3 font-semibold">
                            {a.percentage !== null ? `${a.percentage}%` : '—'}
                          </td>
                          <td className="px-2.5 py-3 text-xs whitespace-nowrap">
                            {a.is_eligible === null && <span className="text-gray-400">No classes</span>}
                            {a.is_eligible === false && (
                              <span className="text-red-500 font-medium">Need +{a.required_classes}</span>
                            )}
                            {a.is_eligible === true && (
                              <span className="text-green-700 font-medium">Can miss {a.missable_classes}</span>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                              a.is_eligible === true
                                ? 'bg-green-100 text-green-700'
                                : a.is_eligible === false
                                  ? 'bg-red-100 text-red-600'
                                  : 'bg-gray-100 text-gray-500'
                            }`}>
                              {a.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {sec.rows.length === 0 && <p className="text-center text-gray-400 py-8 text-sm">No {sec.key} records</p>}
              </div>
            ))}

          {/* Monthly Attendance Calendar */}
          <AttendanceCalendar
            semester={semester}
            subjectFilter={subjectFilter}
            classTypeFilter={classTypeFilter}
          />

          {/* Paginated History + Monthly Breakdown + Adjustments Ledger */}
          <AttendanceHistoryPanel
            semester={semester}
            subjectFilter={subjectFilter}
            classTypeFilter={classTypeFilter}
            summary={summary}
          />
        </>
      )}
    </div>
  )
}
