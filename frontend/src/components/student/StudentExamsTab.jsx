import { useEffect, useMemo, useState } from 'react'
import { Calendar, Clock, Download, FileText, MapPin, Award, CheckCircle2 } from 'lucide-react'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import API from '../../services/api'

const EXAM_TYPE_BADGE = {
  internal: 'bg-blue-100 text-blue-800',
  external: 'bg-[#7B1113]/10 text-[#7B1113]',
  practical: 'bg-purple-100 text-purple-800',
  viva: 'bg-amber-100 text-amber-800',
}

export default function StudentExamsTab({ student }) {
  const [subTab, setSubTab] = useState('datesheet') // 'datesheet' | 'results'
  const [semester, setSemester] = useState('')
  const [examType, setExamType] = useState('all')
  const [timeFilter, setTimeFilter] = useState('all') // 'all' | 'upcoming' | 'past'

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const params = {}
    if (semester) params.semester = semester
    if (examType !== 'all') params.exam_type = examType
    API.get('/exams/student', { params })
      .then((res) => {
        if (!active) return
        setData(res.data)
        setError('')
        if (!semester && res.data?.cohort?.current_semester) {
          setSemester(String(res.data.cohort.current_semester))
        }
      })
      .catch((err) => {
        if (!active) return
        setError(err.response?.data?.message || 'Failed to load examination data')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [semester, examType])

  const todayStr = new Date().toISOString().slice(0, 10)
  const filteredSchedule = useMemo(() => {
    const list = data?.schedule || []
    if (timeFilter === 'upcoming') return list.filter((e) => String(e.exam_date).slice(0, 10) >= todayStr)
    if (timeFilter === 'past') return list.filter((e) => String(e.exam_date).slice(0, 10) < todayStr)
    return list
  }, [data, timeFilter, todayStr])

  const resultsByType = data?.results_by_type || { internal: [], external: [], practical: [], viva: [] }
  const nonEmptyCategories = ['internal', 'external', 'practical', 'viva'].filter(
    (k) => (resultsByType[k] || []).length > 0
  )

  const handleDownloadPdf = () => {
    const doc = new jsPDF()
    const cohort = data?.cohort || {}
    doc.setFontSize(15)
    doc.setTextColor(123, 17, 19)
    doc.text('SMART CAMPUS — EXAMINATION MARKS STATEMENT', 14, 18)

    doc.setFontSize(9)
    doc.setTextColor(100)
    doc.text('Note: Unofficial examination marks statement (raw marks & percentages only; not an official university marksheet).', 14, 24)

    doc.setFontSize(10)
    doc.setTextColor(40)
    doc.text(`Student: ${student?.name || 'Student'}   |   Roll No: ${student?.roll_number || '—'}`, 14, 33)
    doc.text(`Department: ${cohort.department_name || '—'} (${cohort.dept_code || ''})   |   Semester: ${cohort.semester || '—'}   |   Section: ${cohort.section || '—'}`, 14, 39)

    const rows = (data?.schedule || []).map((e) => [
      e.subject,
      e.title,
      String(e.exam_type || '').toUpperCase(),
      String(e.exam_date).slice(0, 10),
      String(e.max_marks),
      e.result_available ? String(e.marks_obtained) : 'Pending',
      e.result_available && e.percentage !== null ? `${e.percentage}%` : '—',
    ])

    autoTable(doc, {
      startY: 46,
      head: [['Subject', 'Exam', 'Type', 'Date', 'Max Marks', 'Obtained', 'Percentage']],
      body: rows.length > 0 ? rows : [['No examination records found for this semester', '', '', '', '', '', '']],
      headStyles: { fillColor: [123, 17, 19] },
      styles: { fontSize: 9 },
    })

    doc.save(`marks-statement-sem-${cohort.semester || 'all'}.pdf`)
  }

  const overview = data?.overview || { total_exams: 0, upcoming_count: 0, results_available: 0 }

  return (
    <div className="space-y-6 w-full min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#7B1113]">Examinations & Results</h1>
          {data?.cohort && (
            <p className="text-sm text-gray-500 mt-0.5">
              {data.cohort.department_name} ({data.cohort.dept_code}) • Semester {data.cohort.semester} • Section {data.cohort.section}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-white rounded-xl p-1 shadow-sm border border-gray-200">
            {[
              { k: 'datesheet', l: 'Date Sheet' },
              { k: 'results', l: 'Results & Breakdown' },
            ].map((t) => (
              <button
                key={t.k}
                type="button"
                onClick={() => setSubTab(t.k)}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                  subTab === t.k ? 'bg-[#7B1113] text-white' : 'text-gray-600 hover:text-[#7B1113]'
                }`}
              >
                {t.l}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={!data?.schedule?.length}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#B5541A] hover:bg-[#994414] text-white text-xs sm:text-sm font-medium disabled:opacity-40"
          >
            <Download size={15} /> Marks Statement PDF
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">Total Scheduled Exams</p>
            <p className="text-2xl font-bold text-[#7B1113] mt-1">{overview.total_exams}</p>
          </div>
          <FileText size={22} className="text-[#7B1113]/60" />
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">Upcoming Examinations</p>
            <p className="text-2xl font-bold text-[#B5541A] mt-1">{overview.upcoming_count}</p>
          </div>
          <Calendar size={22} className="text-[#B5541A]/70" />
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">Results Available</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">{overview.results_available}</p>
          </div>
          <CheckCircle2 size={22} className="text-emerald-600/70" />
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <select
          aria-label="Semester"
          value={semester}
          onChange={(e) => setSemester(e.target.value)}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
        >
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
            <option key={s} value={s}>Semester {s}</option>
          ))}
        </select>

        <select
          aria-label="Exam Type"
          value={examType}
          onChange={(e) => setExamType(e.target.value)}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
        >
          <option value="all">All Exam Types</option>
          <option value="internal">Internal</option>
          <option value="external">External</option>
          <option value="practical">Practical</option>
          <option value="viva">Viva</option>
        </select>

        {subTab === 'datesheet' && (
          <select
            aria-label="Schedule Filter"
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
          >
            <option value="all">All Dates</option>
            <option value="upcoming">Upcoming Only</option>
            <option value="past">Past Only</option>
          </select>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">{error}</div>
      )}

      {loading ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500 text-sm">
          Loading examination records...
        </div>
      ) : subTab === 'datesheet' ? (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 bg-[#7B1113] text-white text-sm font-semibold flex items-center justify-between">
            <span>Examination Date Sheet</span>
            <span className="text-xs font-normal opacity-90">{filteredSchedule.length} exam(s)</span>
          </div>
          {filteredSchedule.length === 0 ? (
            <p className="text-center text-gray-400 py-10 text-sm">No examinations scheduled for the selected filters.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredSchedule.map((e) => (
                <div key={e.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 hover:bg-[#F5F7FA]">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#7B1113]">{e.subject}</span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${EXAM_TYPE_BADGE[e.exam_type] || 'bg-gray-100 text-gray-700'}`}>
                        {e.exam_type}
                      </span>
                      <span className="text-xs text-gray-500">({e.title})</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600">
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={12} className="text-[#B5541A]" /> {new Date(e.exam_date).toLocaleDateString()}
                      </span>
                      {(e.start_time || e.end_time) && (
                        <span className="inline-flex items-center gap-1">
                          <Clock size={12} className="text-[#B5541A]" /> {String(e.start_time || '').slice(0, 5)} – {String(e.end_time || '').slice(0, 5)}
                        </span>
                      )}
                      {e.room && (
                        <span className="inline-flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded">
                          <MapPin size={12} className="text-[#B5541A]" /> {e.room}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-xs font-medium text-gray-600 shrink-0">
                    Max Marks: <span className="text-[#7B1113] font-semibold">{e.max_marks}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : nonEmptyCategories.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-400 text-sm">
          No examination results available for this semester.
        </div>
      ) : (
        <div className="space-y-5">
          {nonEmptyCategories.map((cat) => (
            <div key={cat} className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="px-5 py-3 bg-[#7B1113] text-white text-sm font-semibold capitalize flex items-center gap-2">
                <Award size={16} />
                <span>{cat} Examinations</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Subject</th>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Exam Title</th>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Max Marks</th>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Obtained</th>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Percentage</th>
                      <th className="text-left px-4 py-3 text-gray-500 font-medium">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {resultsByType[cat].map((r) => (
                      <tr key={r.id} className="hover:bg-[#F5F7FA]">
                        <td className="px-4 py-3 font-medium text-[#7B1113]">{r.subject}</td>
                        <td className="px-4 py-3 text-gray-600">{r.title}</td>
                        <td className="px-4 py-3 text-gray-600">{r.max_marks}</td>
                        <td className="px-4 py-3">
                          {r.result_available ? (
                            <span className="font-semibold text-[#7B1113]">{r.marks_obtained}</span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-800 font-medium">Pending</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-700 font-medium">
                          {r.result_available && r.percentage !== null ? `${r.percentage}%` : '—'}
                        </td>
                        <td className="px-4 py-3 text-gray-500">{r.remarks || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
