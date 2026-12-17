import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  BookOpen,
  BookMarked,
  FileText,
  HelpCircle,
  FileQuestion,
  Download,
  ExternalLink,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Circle,
  User,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Layers,
} from 'lucide-react'
import API from '../../services/api'
import { downloadProtectedFile, formatFileSize, formatDateTime } from '../../utils/assignmentFiles'

const COURSE_TYPE_BADGE = {
  theory: 'bg-blue-100 text-blue-700',
  practical: 'bg-purple-100 text-purple-700',
  elective: 'bg-amber-100 text-amber-800',
}

const SYLLABUS_STATUS = {
  completed: { label: 'Completed', pill: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  in_progress: { label: 'In Progress', pill: 'bg-yellow-100 text-yellow-700', icon: Clock },
  pending: { label: 'Pending', pill: 'bg-gray-100 text-gray-600', icon: Circle },
}

const PRIORITY_BADGE = {
  high: 'bg-red-100 text-red-600',
  medium: 'bg-yellow-100 text-yellow-700',
  low: 'bg-green-100 text-green-700',
}

const EXAM_TYPE_LABEL = {
  end_sem: 'End Sem',
  mid_sem: 'Mid Sem',
  internal: 'Internal',
  practical: 'Practical',
  supplementary: 'Supplementary',
}

function isSafeHttpUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false
  try {
    const u = new URL(url.trim())
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

export default function StudentAcademicsTab({ profile }) {
  const currentSem = profile?.semester || 1
  const semesterOptions = useMemo(() => {
    const list = []
    for (let s = currentSem; s >= 1; s -= 1) list.push(s)
    return list
  }, [currentSem])

  const [semester, setSemester] = useState(currentSem)
  const [subjectsData, setSubjectsData] = useState(null)
  const [loadingSubjects, setLoadingSubjects] = useState(true)
  const [subjectsErr, setSubjectsErr] = useState('')

  const [selectedSubject, setSelectedSubject] = useState(null)
  const [workspaceTab, setWorkspaceTab] = useState('syllabus')
  const [details, setDetails] = useState(null)
  const [loadingDetails, setLoadingDetails] = useState(false)
  const [detailsErr, setDetailsErr] = useState('')

  // Workspace sub-view states
  const [unitFilter, setUnitFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [yearFilter, setYearFilter] = useState('')
  const [page, setPage] = useState(1)
  const [listData, setListData] = useState(null)
  const [loadingList, setLoadingList] = useState(false)
  const [listErr, setListErr] = useState('')
  const [downloadingKey, setDownloadingKey] = useState('')
  const [downloadErr, setDownloadErr] = useState('')

  const fetchSubjects = useCallback(async () => {
    setLoadingSubjects(true)
    setSubjectsErr('')
    try {
      const res = await API.get('/academics/student/subjects', { params: { semester } })
      setSubjectsData(res.data)
    } catch (err) {
      setSubjectsErr(err.response?.data?.message || 'Could not load semester subjects')
    } finally {
      setLoadingSubjects(false)
    }
  }, [semester])

  useEffect(() => {
    fetchSubjects()
  }, [fetchSubjects])

  const openSubject = async subjObj => {
    setSelectedSubject(subjObj)
    setWorkspaceTab('syllabus')
    setUnitFilter('')
    setPriorityFilter('')
    setYearFilter('')
    setPage(1)
    setDownloadErr('')
    setLoadingDetails(true)
    setDetailsErr('')
    try {
      const res = await API.get('/academics/student/subjects/details', {
        params: { subject: subjObj.subject, semester },
      })
      setDetails(res.data)
    } catch (err) {
      setDetailsErr(err.response?.data?.message || 'Could not load subject details')
    } finally {
      setLoadingDetails(false)
    }
  }

  const fetchWorkspaceList = useCallback(async () => {
    if (!selectedSubject || workspaceTab === 'syllabus') return
    setLoadingList(true)
    setListErr('')
    try {
      const params = { subject: selectedSubject.subject, semester, page, limit: 10 }
      if (workspaceTab === 'materials') {
        if (unitFilter) params.unit_number = unitFilter
        const res = await API.get('/academics/student/materials', { params })
        setListData(res.data)
      } else if (workspaceTab === 'questions') {
        if (unitFilter) params.unit_number = unitFilter
        if (priorityFilter) params.priority = priorityFilter
        const res = await API.get('/academics/student/questions', { params })
        setListData(res.data)
      } else if (workspaceTab === 'papers') {
        if (yearFilter) params.exam_year = yearFilter
        const res = await API.get('/academics/student/papers', { params })
        setListData(res.data)
      }
    } catch (err) {
      setListErr(err.response?.data?.message || 'Could not load academic resources')
    } finally {
      setLoadingList(false)
    }
  }, [selectedSubject, semester, workspaceTab, unitFilter, priorityFilter, yearFilter, page])

  useEffect(() => {
    fetchWorkspaceList()
  }, [fetchWorkspaceList])

  const handleDownload = async (kind, id, fallbackName) => {
    const key = `${kind}-${id}`
    if (downloadingKey) return
    setDownloadingKey(key)
    setDownloadErr('')
    try {
      const url = kind === 'material'
        ? `/academics/student/materials/${id}/download`
        : `/academics/student/papers/${id}/download`
      await downloadProtectedFile(url, fallbackName)
    } catch (err) {
      setDownloadErr(err.response?.data?.message || 'Download failed')
    } finally {
      setDownloadingKey('')
    }
  }

  // ── SUBJECT WORKSPACE VIEW ────────────────────────────────────────────
  if (selectedSubject) {
    const units = details?.syllabus?.units || []
    const progress = details?.syllabus?.progress || {
      total_units: 0,
      completed_units: 0,
      in_progress_units: 0,
      pending_units: 0,
      percentage: 0,
    }
    const course = details?.course
    const faculty = details?.faculty || selectedSubject.faculty || []
    const pagination = listData?.pagination || { page: 1, total_pages: 1, total_records: 0 }

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => { setSelectedSubject(null); setDetails(null); setListData(null) }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7B1113] hover:text-[#B5541A]"
          >
            <ArrowLeft size={16} /> Back to Semester {semester} Subjects
          </button>
        </div>

        {/* Subject Header Card */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                { (course?.code || selectedSubject.code) && (
                  <span className="bg-[#7B1113] text-white px-2.5 py-0.5 rounded text-xs font-mono font-semibold">
                    {course?.code || selectedSubject.code}
                  </span>
                )}
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                  COURSE_TYPE_BADGE[course?.course_type || selectedSubject.course_type] || 'bg-gray-100 text-gray-600'
                }`}>
                  {course?.course_type || selectedSubject.course_type}
                </span>
                {(course?.credits || selectedSubject.credits) && (
                  <span className="bg-[#F5F7FA] text-[#142B4A] px-2.5 py-0.5 rounded-full text-xs font-medium">
                    {course?.credits || selectedSubject.credits} Credits
                  </span>
                )}
                <span className="text-xs text-gray-400">Semester {semester}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#7B1113]">{selectedSubject.subject}</h1>
              {course?.description && (
                <p className="text-sm text-gray-600 mt-1">{course.description}</p>
              )}
              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-gray-500">
                <span className="inline-flex items-center gap-1">
                  <User size={13} className="text-[#B5541A]" />
                  Faculty: {faculty.length > 0 ? faculty.map(f => f.name).join(', ') : 'Not assigned yet'}
                </span>
              </div>
            </div>

            <div className="w-full sm:w-56 bg-[#F5F7FA] rounded-lg p-3.5">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-gray-500 font-medium">Syllabus Progress</span>
                <span className="font-bold text-[#7B1113]">{progress.percentage}%</span>
              </div>
              <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full bg-[#B5541A] transition-all" style={{ width: `${progress.percentage}%` }} />
              </div>
              <p className="text-[11px] text-gray-500 mt-1.5">
                {progress.completed_units} of {progress.total_units} units completed
              </p>
            </div>
          </div>
        </div>

        {/* Workspace 4 Sub-tabs */}
        <div className="flex gap-1 bg-white rounded-xl shadow-sm p-1.5 overflow-x-auto">
          {[
            { key: 'syllabus', label: 'Syllabus & Progress', icon: Layers, count: progress.total_units },
            { key: 'materials', label: 'Study Materials', icon: FileText, count: details?.counts?.materials ?? selectedSubject.materials_count },
            { key: 'questions', label: 'Important Questions', icon: HelpCircle, count: details?.counts?.questions ?? selectedSubject.questions_count },
            { key: 'papers', label: 'Previous Year Papers', icon: FileQuestion, count: details?.counts?.papers ?? selectedSubject.papers_count },
          ].map(({ key, label, icon: Icon, count }) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setWorkspaceTab(key)
                setUnitFilter('')
                setPriorityFilter('')
                setYearFilter('')
                setPage(1)
                setDownloadErr('')
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap flex-shrink-0 transition ${
                workspaceTab === key ? 'bg-[#7B1113] text-white' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <Icon size={14} />
              <span>{label}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                workspaceTab === key ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
              }`}>
                {count ?? 0}
              </span>
            </button>
          ))}
        </div>

        {downloadErr && (
          <p className="text-xs text-red-600 bg-red-50 px-4 py-2.5 rounded-lg">{downloadErr}</p>
        )}

        {/* 1. Syllabus & Progress */}
        {workspaceTab === 'syllabus' && (
          <div className="bg-white rounded-xl shadow-sm p-5">
            {loadingDetails ? (
              <p className="text-center text-gray-400 text-sm py-10">Loading syllabus...</p>
            ) : detailsErr ? (
              <p className="text-center text-red-600 text-sm py-8">{detailsErr}</p>
            ) : units.length === 0 ? (
              <div className="text-center py-10">
                <Layers size={28} className="text-gray-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-gray-500">No syllabus units published yet</p>
                <p className="text-xs text-gray-400 mt-0.5">Faculty-managed units and topics will appear here once added.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {units.map(u => {
                  const st = SYLLABUS_STATUS[u.status] || SYLLABUS_STATUS.pending
                  const Icon = st.icon
                  return (
                    <div key={u.id} className="border border-gray-100 rounded-xl p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="text-xs font-semibold text-[#B5541A]">Unit {u.unit_number}</span>
                          <h3 className="font-semibold text-[#142B4A] text-sm mt-0.5">{u.title}</h3>
                        </div>
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${st.pill}`}>
                          <Icon size={12} /> {st.label}
                        </span>
                      </div>
                      {u.topics && <p className="text-xs text-gray-600 mt-2 whitespace-pre-line">{u.topics}</p>}
                      {u.completed_at && (
                        <p className="text-[11px] text-gray-400 mt-2">
                          Marked completed on {formatDateTime(u.completed_at)}
                          {u.updated_by_name ? ` by ${u.updated_by_name}` : ''}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* 2. Study Materials */}
        {workspaceTab === 'materials' && (
          <div className="bg-white rounded-xl shadow-sm p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-[#7B1113] text-sm">Study Materials &amp; Notes</h2>
              <select
                aria-label="Filter materials by unit"
                value={unitFilter}
                onChange={e => { setUnitFilter(e.target.value); setPage(1) }}
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
              >
                <option value="">All Units</option>
                {Array.from({ length: 10 }, (_, i) => i + 1).map(n => (
                  <option key={n} value={n}>Unit {n}</option>
                ))}
              </select>
            </div>

            {loadingList ? (
              <p className="text-center text-gray-400 text-sm py-10">Loading study materials...</p>
            ) : listErr ? (
              <p className="text-center text-red-600 text-sm py-8">{listErr}</p>
            ) : !(listData?.materials?.length) ? (
              <div className="text-center py-10">
                <FileText size={28} className="text-gray-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-gray-500">No study materials uploaded yet</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {listData.materials.map(m => (
                  <div key={m.id} className="border border-gray-100 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-[11px] font-medium uppercase">
                          {m.material_type}
                        </span>
                        {m.unit_number && (
                          <span className="bg-[#B5541A]/10 text-[#B5541A] px-2 py-0.5 rounded text-[11px] font-semibold">
                            Unit {m.unit_number}
                          </span>
                        )}
                        <h3 className="font-semibold text-[#142B4A] text-sm">{m.title}</h3>
                      </div>
                      {m.description && <p className="text-xs text-gray-500 mt-1">{m.description}</p>}
                      <p className="text-[11px] text-gray-400 mt-1">
                        {m.has_file ? `${m.file_name} (${formatFileSize(m.file_size)})` : 'External Resource'}
                        {m.uploaded_by_name ? ` · By ${m.uploaded_by_name}` : ''} · {formatDateTime(m.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {m.has_file && (
                        <button
                          type="button"
                          disabled={downloadingKey === `material-${m.id}`}
                          onClick={() => handleDownload('material', m.id, m.file_name)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#7B1113] hover:bg-[#5a0d0f] text-white text-xs font-medium disabled:opacity-50"
                        >
                          <Download size={13} />
                          {downloadingKey === `material-${m.id}` ? 'Downloading...' : 'Download'}
                        </button>
                      )}
                      {m.external_url && isSafeHttpUrl(m.external_url) && (
                        <a
                          href={m.external_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#B5541A] text-[#B5541A] hover:bg-[#B5541A]/5 text-xs font-medium"
                        >
                          Open <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3. Important Questions */}
        {workspaceTab === 'questions' && (
          <div className="bg-white rounded-xl shadow-sm p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-[#7B1113] text-sm">Important Questions</h2>
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="Filter questions by unit"
                  value={unitFilter}
                  onChange={e => { setUnitFilter(e.target.value); setPage(1) }}
                  className="border border-gray-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
                >
                  <option value="">All Units</option>
                  {Array.from({ length: 10 }, (_, i) => i + 1).map(n => (
                    <option key={n} value={n}>Unit {n}</option>
                  ))}
                </select>
                <select
                  aria-label="Filter questions by priority"
                  value={priorityFilter}
                  onChange={e => { setPriorityFilter(e.target.value); setPage(1) }}
                  className="border border-gray-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
                >
                  <option value="">All Priorities</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>

            {loadingList ? (
              <p className="text-center text-gray-400 text-sm py-10">Loading important questions...</p>
            ) : listErr ? (
              <p className="text-center text-red-600 text-sm py-8">{listErr}</p>
            ) : !(listData?.questions?.length) ? (
              <div className="text-center py-10">
                <HelpCircle size={28} className="text-gray-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-gray-500">No important questions added yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {listData.questions.map((q, idx) => (
                  <div key={q.id} className="border border-gray-100 rounded-xl p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-gray-400">Q{(page - 1) * 10 + idx + 1}</span>
                        {q.unit_number && (
                          <span className="bg-[#B5541A]/10 text-[#B5541A] px-2 py-0.5 rounded text-[11px] font-semibold">
                            Unit {q.unit_number}
                          </span>
                        )}
                        {q.marks && (
                          <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-[11px] font-medium">
                            {q.marks} Marks
                          </span>
                        )}
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${PRIORITY_BADGE[q.priority] || PRIORITY_BADGE.medium}`}>
                        {q.priority} Priority
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#142B4A] whitespace-pre-line">{q.question_text}</p>
                    {q.answer_hint && (
                      <p className="text-xs text-gray-600 bg-[#F5F7FA] rounded-lg px-3 py-2 mt-2">
                        <strong className="text-[#7B1113]">Hint:</strong> {q.answer_hint}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 4. Previous Year Papers */}
        {workspaceTab === 'papers' && (
          <div className="bg-white rounded-xl shadow-sm p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-[#7B1113] text-sm">Previous Year Question Papers</h2>
              <input
                type="number"
                min="2000"
                max="2100"
                placeholder="Filter year (e.g. 2025)"
                value={yearFilter}
                onChange={e => { setYearFilter(e.target.value); setPage(1) }}
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-xs w-44 focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
              />
            </div>

            {loadingList ? (
              <p className="text-center text-gray-400 text-sm py-10">Loading previous year papers...</p>
            ) : listErr ? (
              <p className="text-center text-red-600 text-sm py-8">{listErr}</p>
            ) : !(listData?.papers?.length) ? (
              <div className="text-center py-10">
                <FileQuestion size={28} className="text-gray-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-gray-500">No previous year papers uploaded yet</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {listData.papers.map(p => (
                  <div key={p.id} className="border border-gray-100 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="bg-[#7B1113] text-white px-2 py-0.5 rounded text-xs font-semibold">
                          {p.exam_year}
                        </span>
                        <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-[11px] font-medium">
                          {EXAM_TYPE_LABEL[p.exam_type] || p.exam_type}
                        </span>
                        <h3 className="font-semibold text-[#142B4A] text-sm">{p.title}</h3>
                      </div>
                      <p className="text-[11px] text-gray-400 mt-1">
                        {p.file_name} ({formatFileSize(p.file_size)})
                        {p.uploaded_by_name ? ` · By ${p.uploaded_by_name}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={downloadingKey === `paper-${p.id}`}
                      onClick={() => handleDownload('paper', p.id, p.file_name)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#7B1113] hover:bg-[#5a0d0f] text-white text-xs font-medium disabled:opacity-50"
                    >
                      <Download size={13} />
                      {downloadingKey === `paper-${p.id}` ? 'Downloading...' : 'Download Paper'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Pagination for materials/questions/papers */}
        {workspaceTab !== 'syllabus' && pagination.total_pages > 1 && (
          <div className="flex items-center justify-between bg-white rounded-xl shadow-sm px-5 py-3 text-xs">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronLeft size={14} /> Previous
            </button>
            <span className="text-gray-500">
              Page {pagination.page} of {pagination.total_pages} ({pagination.total_records} items)
            </span>
            <button
              type="button"
              disabled={pagination.page >= pagination.total_pages}
              onClick={() => setPage(p => Math.min(pagination.total_pages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>
    )
  }

  // ── SUBJECTS GRID VIEW ────────────────────────────────────────────────
  const subjects = subjectsData?.subjects || []

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#7B1113]">Academics &amp; Subjects</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {subjectsData?.department ? `${subjectsData.department} (${subjectsData.dept_code})` : 'Department Curriculum'} · Syllabus, notes, important questions &amp; previous papers
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Select semester"
            value={semester}
            onChange={e => setSemester(Number(e.target.value))}
            className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm font-medium text-[#142B4A] shadow-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
          >
            {semesterOptions.map(s => (
              <option key={s} value={s}>
                Semester {s}{s === currentSem ? ' (Current)' : ' (Previous)'}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={fetchSubjects}
            disabled={loadingSubjects}
            className="p-2 rounded-lg bg-white border border-gray-200 text-[#7B1113] hover:bg-gray-50 shadow-sm disabled:opacity-50"
            title="Refresh"
          >
            <RefreshCw size={15} className={loadingSubjects ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {loadingSubjects ? (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center text-sm text-gray-400">
          Loading Semester {semester} subjects...
        </div>
      ) : subjectsErr ? (
        <div className="bg-white rounded-xl shadow-sm p-8 text-center">
          <AlertCircle size={28} className="text-red-500 mx-auto mb-2" />
          <p className="text-sm text-red-600 font-medium">{subjectsErr}</p>
          <button
            type="button"
            onClick={fetchSubjects}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#7B1113] text-white text-xs font-semibold hover:bg-[#5a0d0f]"
          >
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      ) : subjects.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center">
          <BookMarked size={32} className="text-gray-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-gray-600">
            No subjects registered for Semester {semester}
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Only verified semester courses and timetable subjects are shown here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {subjects.map(s => {
            const pct = s.syllabus_total_units > 0
              ? Math.round((s.syllabus_completed_units * 100) / s.syllabus_total_units)
              : 0
            return (
              <div key={s.subject} className="bg-white rounded-xl shadow-sm p-5 flex flex-col justify-between border border-gray-100 hover:border-[#7B1113]/30 transition">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-xs font-semibold text-[#7B1113] bg-[#7B1113]/10 px-2 py-0.5 rounded">
                      {s.code || 'SUBJECT'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {s.credits && (
                        <span
                          title="Catalog credit value (default 3 unless updated by admin)"
                          className="text-[11px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full"
                        >
                          {s.credits} Cr*
                        </span>
                      )}
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium capitalize ${
                        COURSE_TYPE_BADGE[s.course_type] || 'bg-gray-100 text-gray-600'
                      }`}>
                        {s.course_type}
                      </span>
                    </div>
                  </div>

                  <h2 className="font-bold text-[#142B4A] text-base leading-snug">{s.subject}</h2>

                  <p className="text-xs text-gray-500 mt-2 flex items-center gap-1.5">
                    <User size={12} className="text-[#B5541A] flex-shrink-0" />
                    <span className="truncate">
                      {s.faculty?.length > 0 ? s.faculty.map(f => f.name).join(', ') : 'Faculty unassigned'}
                    </span>
                  </p>

                  {/* Syllabus Mini Progress */}
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <div className="flex items-center justify-between text-[11px] text-gray-500 mb-1">
                      <span>Syllabus ({s.syllabus_completed_units}/{s.syllabus_total_units} units)</span>
                      <span className="font-semibold text-[#7B1113]">{pct}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#B5541A]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  {/* Resource Counts */}
                  <div className="flex flex-wrap gap-2 mt-3 text-[11px] text-gray-500">
                    <span className="bg-[#F5F7FA] px-2 py-0.5 rounded">Notes: {s.materials_count}</span>
                    <span className="bg-[#F5F7FA] px-2 py-0.5 rounded">Questions: {s.questions_count}</span>
                    <span className="bg-[#F5F7FA] px-2 py-0.5 rounded">PYQs: {s.papers_count}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openSubject(s)}
                  className="mt-4 w-full inline-flex items-center justify-center gap-1.5 bg-[#7B1113] hover:bg-[#5a0d0f] text-white py-2 rounded-lg text-xs font-semibold transition"
                >
                  <BookOpen size={13} /> Open Subject Workspace
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
