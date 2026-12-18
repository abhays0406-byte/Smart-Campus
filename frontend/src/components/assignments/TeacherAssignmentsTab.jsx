import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  FileText,
  Plus,
  Search,
  Edit3,
  Users,
  CheckCircle2,
  Clock,
  AlertCircle,
  Download,
  Trash2,
  Upload,
  ArrowLeft,
  X,
  Paperclip,
  Send,
  Lock,
} from 'lucide-react'
import API from '../../services/api'
import {
  downloadProtectedFile,
  formatDateTime,
  formatFileSize,
  MAX_FILES,
  toDatetimeLocalValue,
  validateSelectedFiles,
} from '../../utils/assignmentFiles'

const STATUS_BADGE = {
  draft: 'bg-gray-100 text-gray-700',
  published: 'bg-green-100 text-green-700',
  closed: 'bg-red-100 text-red-700',
}

const EMPTY_FORM = {
  cohortKey: '',
  title: '',
  description: '',
  subject_code: '',
  due_at: '',
  max_marks: '20',
  allow_late: false,
  allow_resubmission: false,
  status: 'draft',
}

function makeCohortKey(c) {
  return `${c.department_id}::${c.semester}::${c.section}::${c.subject}`
}

export default function TeacherAssignmentsTab() {
  const [subjects, setSubjects] = useState([])
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // List filters
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [existingAttachments, setExistingAttachments] = useState([])
  const [pendingFiles, setPendingFiles] = useState([])
  const [saving, setSaving] = useState(false)
  const [formErr, setFormErr] = useState('')
  const [bannerMsg, setBannerMsg] = useState('')
  const [bannerErr, setBannerErr] = useState('')

  // Roster & Evaluation view state
  const [activeAssignmentId, setActiveAssignmentId] = useState(null)
  const [rosterData, setRosterData] = useState(null)
  const [rosterLoading, setRosterLoading] = useState(false)
  const [rosterErr, setRosterErr] = useState('')
  const [rosterFilter, setRosterFilter] = useState('all')
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [evalAttemptId, setEvalAttemptId] = useState(null)
  const [evalMarks, setEvalMarks] = useState('')
  const [evalFeedback, setEvalFeedback] = useState('')
  const [evaluating, setEvaluating] = useState(false)
  const [evalErr, setEvalErr] = useState('')
  const [evalMsg, setEvalMsg] = useState('')

  const loadAll = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [subRes, listRes] = await Promise.all([
        API.get('/assignments/teacher/subjects'),
        API.get('/assignments/teacher'),
      ])
      setSubjects(Array.isArray(subRes.data) ? subRes.data : [])
      setAssignments(Array.isArray(listRes.data) ? listRes.data : [])
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load assignment data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([
      API.get('/assignments/teacher/subjects'),
      API.get('/assignments/teacher'),
    ])
      .then(([subRes, listRes]) => {
        if (!active) return
        setSubjects(Array.isArray(subRes.data) ? subRes.data : [])
        setAssignments(Array.isArray(listRes.data) ? listRes.data : [])
        setError('')
      })
      .catch(err => {
        if (!active) return
        setError(err.response?.data?.message || 'Could not load assignment data')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const loadRoster = useCallback(async (assignmentId, keepStudentId = null) => {
    setRosterLoading(true)
    setRosterErr('')
    try {
      const res = await API.get(`/assignments/${assignmentId}/submissions`)
      setRosterData(res.data)
      if (keepStudentId) {
        const refreshed = res.data.roster.find(r => r.student_id === keepStudentId) || null
        setSelectedStudent(refreshed)
      }
    } catch (err) {
      setRosterErr(err.response?.data?.message || 'Could not load submission roster')
    } finally {
      setRosterLoading(false)
    }
  }, [])

  const stats = useMemo(() => {
    const total = assignments.length
    const published = assignments.filter(a => a.status === 'published').length
    const draft = assignments.filter(a => a.status === 'draft').length
    const closed = assignments.filter(a => a.status === 'closed').length
    const totalSubmissions = assignments.reduce((acc, a) => acc + (Number(a.submission_count) || 0), 0)
    const pendingEval = assignments.reduce(
      (acc, a) => acc + Math.max(0, (Number(a.submission_count) || 0) - (Number(a.evaluated_count) || 0)),
      0
    )
    return { total, published, draft, closed, totalSubmissions, pendingEval }
  }, [assignments])

  const filteredAssignments = useMemo(() => {
    const q = search.trim().toLowerCase()
    return assignments.filter(a => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false
      if (!q) return true
      return (
        String(a.title || '').toLowerCase().includes(q) ||
        String(a.subject || '').toLowerCase().includes(q) ||
        String(a.subject_code || '').toLowerCase().includes(q)
      )
    })
  }, [assignments, search, statusFilter])

  const selectedCohort = useMemo(
    () => subjects.find(s => makeCohortKey(s) === form.cohortKey) || null,
    [subjects, form.cohortKey]
  )

  const openCreateModal = () => {
    const first = subjects[0] ? makeCohortKey(subjects[0]) : ''
    setEditing(null)
    setForm({ ...EMPTY_FORM, cohortKey: first })
    setExistingAttachments([])
    setPendingFiles([])
    setFormErr('')
    setFormOpen(true)
  }

  const openEditModal = async (assignment) => {
    setEditing(assignment)
    setForm({
      cohortKey: makeCohortKey(assignment),
      title: assignment.title || '',
      description: assignment.description || '',
      subject_code: assignment.subject_code || '',
      due_at: toDatetimeLocalValue(assignment.due_at),
      max_marks: String(assignment.max_marks ?? ''),
      allow_late: Boolean(assignment.allow_late),
      allow_resubmission: Boolean(assignment.allow_resubmission),
      status: assignment.status || 'draft',
    })
    setPendingFiles([])
    setExistingAttachments([])
    setFormErr('')
    setFormOpen(true)
    try {
      const res = await API.get(`/assignments/${assignment.id}/submissions`)
      setExistingAttachments(res.data?.assignment?.attachments || [])
    } catch {
      setExistingAttachments([])
    }
  }

  const handleFilePick = (e) => {
    setFormErr('')
    const existingCount = existingAttachments.length + pendingFiles.length
    const check = validateSelectedFiles(e.target.files, existingCount, MAX_FILES)
    e.target.value = ''
    if (!check.ok) {
      setFormErr(check.message)
      return
    }
    setPendingFiles(prev => [...prev, ...check.files])
  }

  const removePendingFile = (idx) => {
    setPendingFiles(prev => prev.filter((_, i) => i !== idx))
  }

  const deleteExistingAttachment = async (attachmentId) => {
    if (!editing) return
    setFormErr('')
    try {
      await API.delete(`/assignments/${editing.id}/attachments/${attachmentId}`)
      setExistingAttachments(prev => prev.filter(a => a.id !== attachmentId))
    } catch (err) {
      setFormErr(err.response?.data?.message || 'Failed to delete attachment')
    }
  }

  const handleSubmitForm = async (e) => {
    e.preventDefault()
    if (saving) return
    setFormErr('')
    setBannerMsg('')
    setBannerErr('')

    if (!editing && !selectedCohort) {
      setFormErr('Select an authorized subject and class')
      return
    }
    if (!form.title.trim()) {
      setFormErr('Assignment title is required')
      return
    }
    if (!form.due_at || Number.isNaN(Date.parse(form.due_at))) {
      setFormErr('Valid due date and time are required')
      return
    }
    const maxMarksNum = Number(form.max_marks)
    if (!Number.isFinite(maxMarksNum) || maxMarksNum <= 0) {
      setFormErr('Maximum marks must be greater than 0')
      return
    }

    setSaving(true)
    try {
      let targetId = editing?.id
      if (editing) {
        await API.patch(`/assignments/${editing.id}`, {
          title: form.title.trim(),
          description: form.description.trim() || null,
          subject_code: form.subject_code.trim() || null,
          due_at: new Date(form.due_at).toISOString(),
          max_marks: maxMarksNum,
          allow_late: Boolean(form.allow_late),
          allow_resubmission: Boolean(form.allow_resubmission),
          status: form.status,
        })
      } else {
        const res = await API.post('/assignments', {
          department_id: selectedCohort.department_id,
          semester: selectedCohort.semester,
          section: selectedCohort.section,
          subject: selectedCohort.subject,
          subject_code: form.subject_code.trim() || null,
          title: form.title.trim(),
          description: form.description.trim() || null,
          due_at: new Date(form.due_at).toISOString(),
          max_marks: maxMarksNum,
          allow_late: Boolean(form.allow_late),
          allow_resubmission: Boolean(form.allow_resubmission),
          status: form.status,
        })
        targetId = res.data.id
      }

      if (pendingFiles.length > 0 && targetId) {
        const fd = new FormData()
        pendingFiles.forEach(f => fd.append('files', f))
        await API.post(`/assignments/${targetId}/attachments`, fd)
      }

      setFormOpen(false)
      setBannerMsg(editing ? 'Assignment updated successfully' : 'Assignment created successfully')
      await loadAll()
      if (activeAssignmentId && activeAssignmentId === targetId) {
        await loadRoster(targetId, selectedStudent?.student_id || null)
      }
    } catch (err) {
      setFormErr(err.response?.data?.message || 'Failed to save assignment')
    } finally {
      setSaving(false)
    }
  }

  const quickStatusChange = async (assignment, nextStatus) => {
    setBannerMsg('')
    setBannerErr('')
    try {
      await API.patch(`/assignments/${assignment.id}`, { status: nextStatus })
      setBannerMsg(`Assignment marked as ${nextStatus}`)
      await loadAll()
    } catch (err) {
      setBannerErr(err.response?.data?.message || 'Could not update assignment status')
    }
  }

  const openSubmissionsView = async (assignmentId) => {
    setActiveAssignmentId(assignmentId)
    setSelectedStudent(null)
    setEvalAttemptId(null)
    setEvalErr('')
    setEvalMsg('')
    await loadRoster(assignmentId)
  }

  const openStudentEvaluation = (studentRow) => {
    setSelectedStudent(studentRow)
    const latest = studentRow.attempts?.[0] || null
    setEvalAttemptId(latest?.id || null)
    setEvalMarks(latest?.marks_obtained != null ? String(latest.marks_obtained) : '')
    setEvalFeedback(latest?.feedback || '')
    setEvalErr('')
    setEvalMsg('')
  }

  const selectAttemptToEvaluate = (attempt) => {
    setEvalAttemptId(attempt.id)
    setEvalMarks(attempt.marks_obtained != null ? String(attempt.marks_obtained) : '')
    setEvalFeedback(attempt.feedback || '')
    setEvalErr('')
    setEvalMsg('')
  }

  const handleSaveEvaluation = async (e) => {
    e.preventDefault()
    if (!evalAttemptId || evaluating) return
    setEvalErr('')
    setEvalMsg('')

    const maxMarks = Number(rosterData?.assignment?.max_marks || 0)
    const num = Number(evalMarks)
    if (evalMarks === '' || !Number.isFinite(num) || num < 0 || num > maxMarks) {
      setEvalErr(`Marks must be between 0 and ${maxMarks}`)
      return
    }

    setEvaluating(true)
    try {
      await API.patch(`/assignments/submissions/${evalAttemptId}/evaluate`, {
        marks_obtained: num,
        feedback: evalFeedback.trim() || null,
      })
      setEvalMsg('Evaluation saved successfully')
      await Promise.all([
        loadRoster(activeAssignmentId, selectedStudent?.student_id || null),
        loadAll(),
      ])
    } catch (err) {
      setEvalErr(err.response?.data?.message || 'Failed to save evaluation')
    } finally {
      setEvaluating(false)
    }
  }

  const handleDeleteAssignment = async (assignment) => {
    if (!window.confirm(`Delete assignment "${assignment.title}"? This cannot be undone.`)) return
    setBannerErr('')
    setBannerMsg('')
    try {
      await API.delete(`/assignments/${assignment.id}`)
      setBannerMsg(`Deleted "${assignment.title}".`)
      await loadAll()
    } catch (err) {
      setBannerErr(err.response?.data?.message || 'Could not delete assignment')
    }
  }

  const handleDownload = async (url, filename) => {
    setBannerErr('')
    try {
      await downloadProtectedFile(url, filename)
    } catch {
      setBannerErr('Failed to download file')
    }
  }

  const filteredRoster = useMemo(() => {
    const rows = rosterData?.roster || []
    if (rosterFilter === 'all') return rows
    if (rosterFilter === 'not_submitted') return rows.filter(r => r.submission_status === 'not_submitted')
    if (rosterFilter === 'submitted') return rows.filter(r => r.submission_status === 'submitted')
    if (rosterFilter === 'evaluated') return rows.filter(r => r.submission_status === 'evaluated')
    if (rosterFilter === 'late') return rows.filter(r => r.is_late === true)
    return rows
  }, [rosterData, rosterFilter])

  // Submissions Roster + Evaluation Subview
  if (activeAssignmentId) {
    const assignment = rosterData?.assignment
    const selectedAttempt = selectedStudent?.attempts?.find(a => a.id === evalAttemptId) || null

    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setActiveAssignmentId(null)
              setRosterData(null)
              setSelectedStudent(null)
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#7B1113] hover:underline"
          >
            <ArrowLeft size={16} /> Back to Assignments
          </button>
          {assignment && (
            <button
              type="button"
              onClick={() => openEditModal(assignment)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-[#7B1113] hover:bg-gray-50 bg-white"
            >
              <Edit3 size={13} /> Edit Assignment
            </button>
          )}
        </div>

        {bannerErr && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{bannerErr}</div>
        )}

        {rosterLoading && !rosterData ? (
          <div className="bg-white rounded-xl shadow-sm p-10 text-center text-[#7B1113] text-sm">Loading submissions...</div>
        ) : rosterErr ? (
          <div className="bg-white rounded-xl shadow-sm p-8 text-center">
            <AlertCircle size={28} className="text-red-400 mx-auto" />
            <p className="text-red-600 text-sm mt-2">{rosterErr}</p>
          </div>
        ) : assignment && (
          <>
            <div className="bg-white rounded-xl shadow-sm p-5">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="bg-[#7B1113]/10 text-[#7B1113] px-2.5 py-0.5 rounded-full text-xs font-semibold">
                      {assignment.subject}{assignment.subject_code ? ` (${assignment.subject_code})` : ''}
                    </span>
                    <span className="bg-[#B5541A]/10 text-[#B5541A] px-2.5 py-0.5 rounded-full text-xs font-semibold">
                      {assignment.dept_code} Sem {assignment.semester} · Sec {assignment.section}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_BADGE[assignment.status]}`}>
                      {assignment.status}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-[#7B1113] mt-2">{assignment.title}</h2>
                  <p className="text-xs text-gray-500 mt-1">
                    Due: {formatDateTime(assignment.due_at)} · Max Marks: {assignment.max_marks} ·{' '}
                    Late: {assignment.allow_late ? 'Allowed' : 'No'} · Resubmit: {assignment.allow_resubmission ? 'Allowed' : 'No'}
                  </p>
                </div>
              </div>

              {assignment.attachments?.length > 0 && (
                <div className="mt-4 pt-3 border-t border-gray-100">
                  <p className="text-xs font-semibold text-gray-500 mb-2">Reference Materials</p>
                  <div className="flex flex-wrap gap-2">
                    {assignment.attachments.map(att => (
                      <button
                        key={att.id}
                        type="button"
                        onClick={() => handleDownload(`/assignments/attachments/${att.id}/download`, att.filename)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5F7FA] hover:bg-gray-200 text-xs text-[#7B1113] font-medium"
                      >
                        <Download size={12} />
                        <span className="truncate max-w-[180px]">{att.filename}</span>
                        <span className="text-gray-400">({formatFileSize(att.file_size)})</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Student Roster */}
              <div className={`${selectedStudent ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white rounded-xl shadow-sm overflow-hidden`}>
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3 flex-wrap">
                  <h3 className="font-semibold text-[#7B1113] text-sm flex items-center gap-2">
                    <Users size={16} className="text-[#B5541A]" />
                    Student Roster ({filteredRoster.length})
                  </h3>
                  <div className="flex gap-1.5 flex-wrap">
                    {[
                      { k: 'all', l: 'All' },
                      { k: 'submitted', l: 'Pending Eval' },
                      { k: 'evaluated', l: 'Evaluated' },
                      { k: 'not_submitted', l: 'Not Submitted' },
                      { k: 'late', l: 'Late' },
                    ].map(f => (
                      <button
                        key={f.k}
                        type="button"
                        onClick={() => setRosterFilter(f.k)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                          rosterFilter === f.k ? 'bg-[#7B1113] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {f.l}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F5F7FA] border-b border-gray-200">
                      <tr>
                        <th className="text-left px-4 py-3 text-gray-500 font-medium">Student</th>
                        <th className="text-left px-4 py-3 text-gray-500 font-medium">Status</th>
                        <th className="text-left px-4 py-3 text-gray-500 font-medium">Attempt</th>
                        <th className="text-left px-4 py-3 text-gray-500 font-medium">Submitted</th>
                        <th className="text-left px-4 py-3 text-gray-500 font-medium">Marks</th>
                        <th className="text-right px-4 py-3 text-gray-500 font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredRoster.map(row => (
                        <tr
                          key={row.student_id}
                          className={`hover:bg-[#F5F7FA] ${selectedStudent?.student_id === row.student_id ? 'bg-[#B5541A]/5' : ''}`}
                        >
                          <td className="px-4 py-3">
                            <p className="font-medium text-[#7B1113]">{row.student_name}</p>
                            <p className="text-xs font-mono text-[#B5541A]">{row.roll_number}</p>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                                  row.submission_status === 'evaluated'
                                    ? 'bg-green-100 text-green-700'
                                    : row.submission_status === 'submitted'
                                    ? 'bg-blue-100 text-blue-700'
                                    : 'bg-gray-100 text-gray-500'
                                }`}
                              >
                                {row.submission_status === 'not_submitted' ? 'Not submitted' : row.submission_status}
                              </span>
                              {row.is_late && (
                                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-700">
                                  Late
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-600">
                            {row.latest_attempt_number ? `#${row.latest_attempt_number} (${row.attempts_count} total)` : '—'}
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                            {row.submitted_at ? formatDateTime(row.submitted_at) : '—'}
                          </td>
                          <td className="px-4 py-3 text-xs font-semibold text-[#7B1113]">
                            {row.marks_obtained != null ? `${row.marks_obtained} / ${assignment.max_marks}` : '—'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {row.attempts_count > 0 ? (
                              <button
                                type="button"
                                onClick={() => openStudentEvaluation(row)}
                                className="px-3 py-1 rounded-lg bg-[#7B1113] hover:bg-[#5a0d0f] text-white text-xs font-medium"
                              >
                                {row.submission_status === 'evaluated' ? 'Review' : 'Evaluate'}
                              </button>
                            ) : (
                              <span className="text-xs text-gray-400">Pending</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredRoster.length === 0 && (
                    <p className="text-center text-gray-400 text-sm py-10">No students match this filter</p>
                  )}
                </div>
              </div>

              {/* Selected Student Attempts & Evaluation Panel */}
              {selectedStudent && (
                <div className="bg-white rounded-xl shadow-sm p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-[#7B1113]">{selectedStudent.student_name}</h3>
                      <p className="text-xs font-mono text-[#B5541A]">{selectedStudent.roll_number}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedStudent(null)}
                      className="text-gray-400 hover:text-gray-600"
                      aria-label="Close evaluation panel"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {/* Attempt Selector */}
                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-2">
                      Submission Attempts ({selectedStudent.attempts.length})
                    </p>
                    <div className="space-y-1.5">
                      {selectedStudent.attempts.map((att, idx) => (
                        <button
                          key={att.id}
                          type="button"
                          onClick={() => selectAttemptToEvaluate(att)}
                          className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                            evalAttemptId === att.id
                              ? 'border-[#7B1113] bg-[#7B1113]/5'
                              : 'border-gray-100 hover:bg-gray-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#7B1113]">
                              Attempt #{att.attempt_number}{idx === 0 ? ' (Latest)' : ''}
                            </span>
                            <div className="flex items-center gap-1">
                              {att.is_late && (
                                <span className="px-1.5 py-0.5 rounded bg-yellow-100 text-yellow-700 font-medium">Late</span>
                              )}
                              <span
                                className={`px-1.5 py-0.5 rounded font-medium capitalize ${
                                  att.status === 'evaluated'
                                    ? 'bg-green-100 text-green-700'
                                    : 'bg-blue-100 text-blue-700'
                                }`}
                              >
                                {att.status === 'evaluated' ? `${att.marks_obtained} / ${assignment.max_marks}` : 'Unevaluated'}
                              </span>
                            </div>
                          </div>
                          <p className="text-gray-400 mt-0.5">{formatDateTime(att.submitted_at)}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {selectedAttempt && (
                    <>
                      <div className="border-t border-gray-100 pt-3 space-y-2">
                        <p className="text-xs font-semibold text-gray-500">
                          Attempt #{selectedAttempt.attempt_number} Submission
                        </p>
                        <div className="bg-[#F5F7FA] rounded-lg p-3 text-xs text-gray-700 whitespace-pre-wrap break-words max-h-40 overflow-y-auto">
                          {selectedAttempt.submission_text || <span className="text-gray-400 italic">No text submitted</span>}
                        </div>

                        {selectedAttempt.attachments?.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="text-xs font-semibold text-gray-500">Submitted Files</p>
                            {selectedAttempt.attachments.map(sa => (
                              <button
                                key={sa.id}
                                type="button"
                                onClick={() => handleDownload(`/assignments/submissions/attachments/${sa.id}/download`, sa.file_name)}
                                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs text-[#7B1113]"
                              >
                                <span className="flex items-center gap-1.5 min-w-0">
                                  <Download size={12} className="flex-shrink-0" />
                                  <span className="truncate">{sa.file_name}</span>
                                </span>
                                <span className="text-gray-400 flex-shrink-0">{formatFileSize(sa.file_size)}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <form onSubmit={handleSaveEvaluation} className="border-t border-gray-100 pt-3 space-y-3">
                        <p className="text-xs font-semibold text-[#7B1113]">
                          Evaluate Attempt #{selectedAttempt.attempt_number}
                        </p>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Marks (0 – {assignment.max_marks})
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            max={assignment.max_marks}
                            required
                            value={evalMarks}
                            onChange={e => setEvalMarks(e.target.value)}
                            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Feedback</label>
                          <textarea
                            rows={3}
                            value={evalFeedback}
                            onChange={e => setEvalFeedback(e.target.value)}
                            placeholder="Write evaluation feedback..."
                            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30 resize-none"
                          />
                        </div>
                        {evalErr && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{evalErr}</p>}
                        {evalMsg && <p className="text-xs text-green-700 bg-green-50 px-3 py-2 rounded-lg">{evalMsg}</p>}
                        <button
                          type="submit"
                          disabled={evaluating}
                          className="w-full bg-[#7B1113] hover:bg-[#5a0d0f] text-white py-2 rounded-lg text-sm font-medium disabled:opacity-50"
                        >
                          {evaluating ? 'Saving...' : 'Save Evaluation'}
                        </button>
                      </form>
                    </>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-[#7B1113]">Assignments</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Create, publish, and evaluate assignments for your authorized subjects
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          disabled={subjects.length === 0}
          className="inline-flex items-center gap-2 bg-[#7B1113] hover:bg-[#5a0d0f] text-white px-4 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus size={16} /> Create Assignment
        </button>
      </div>

      {bannerMsg && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-2.5 rounded-xl text-sm flex items-center justify-between">
          <span>{bannerMsg}</span>
          <button type="button" onClick={() => setBannerMsg('')}><X size={14} /></button>
        </div>
      )}
      {bannerErr && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm flex items-center justify-between">
          <span>{bannerErr}</span>
          <button type="button" onClick={() => setBannerErr('')}><X size={14} /></button>
        </div>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Assignments', value: stats.total, color: 'text-[#7B1113]' },
          { label: 'Published', value: stats.published, color: 'text-green-600' },
          { label: 'Drafts', value: stats.draft, color: 'text-gray-600' },
          { label: 'Closed', value: stats.closed, color: 'text-red-600' },
          { label: 'Submissions', value: stats.totalSubmissions, color: 'text-[#B5541A]' },
          { label: 'Pending Eval', value: stats.pendingEval, color: 'text-yellow-600' },
        ].map(c => (
          <div key={c.label} className="bg-white rounded-xl shadow-sm p-4">
            <p className="text-xs text-gray-500">{c.label}</p>
            <p className={`text-2xl font-bold mt-1 ${c.color}`}>{c.value}</p>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center text-[#7B1113] text-sm">Loading assignments...</div>
      ) : error ? (
        <div className="bg-white rounded-xl shadow-sm p-8 text-center">
          <AlertCircle size={28} className="text-red-400 mx-auto" />
          <p className="text-red-600 text-sm mt-2">{error}</p>
          <button type="button" onClick={loadAll} className="mt-3 bg-[#7B1113] text-white px-4 py-1.5 rounded-lg text-xs font-medium">Retry</button>
        </div>
      ) : subjects.length === 0 && assignments.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center">
          <FileText size={32} className="text-gray-300 mx-auto" />
          <p className="text-gray-600 font-medium text-sm mt-2">No authorized timetable subjects found</p>
          <p className="text-gray-400 text-xs mt-1">Once classes are assigned to you in the timetable, you can create assignments here.</p>
        </div>
      ) : (
        <>
          {/* Search & Status Filters */}
          <div className="bg-white rounded-xl shadow-sm p-4 flex items-center justify-between gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by title, subject, or code..."
                className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
              />
            </div>
            <div className="flex gap-1.5 flex-wrap">
              {['all', 'published', 'draft', 'closed'].map(st => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize ${
                    statusFilter === st ? 'bg-[#7B1113] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Assignments List */}
          {filteredAssignments.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm p-10 text-center">
              <FileText size={30} className="text-gray-300 mx-auto" />
              <p className="text-gray-500 font-medium text-sm mt-2">No assignments found</p>
              <p className="text-gray-400 text-xs mt-0.5">Create a new assignment or adjust your filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredAssignments.map(a => {
                const subCount = Number(a.submission_count) || 0
                const totalStudents = Number(a.total_students) || 0
                const evalCount = Number(a.evaluated_count) || 0
                const evalPct = subCount > 0 ? Math.round((evalCount * 100) / subCount) : 0

                return (
                  <div key={a.id} className="bg-white rounded-xl shadow-sm p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="bg-[#7B1113]/10 text-[#7B1113] px-2.5 py-0.5 rounded-full text-xs font-semibold">
                            {a.subject}{a.subject_code ? ` · ${a.subject_code}` : ''}
                          </span>
                          <span className="bg-[#B5541A]/10 text-[#B5541A] px-2 py-0.5 rounded-full text-xs font-medium">
                            {a.dept_code} Sem {a.semester} · Sec {a.section}
                          </span>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_BADGE[a.status]}`}>
                          {a.status}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-[#7B1113] mt-2.5">{a.title}</h3>
                      {a.description && (
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">{a.description}</p>
                      )}

                      <div className="mt-3 flex items-center gap-4 flex-wrap text-xs text-gray-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock size={12} className="text-[#B5541A]" /> Due: {formatDateTime(a.due_at)}
                        </span>
                        <span>Max: {a.max_marks}</span>
                        {Number(a.attachment_count) > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Paperclip size={12} /> {a.attachment_count} file{Number(a.attachment_count) > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>

                      <div className="mt-3 pt-3 border-t border-gray-100 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-500">
                            Submissions: <strong className="text-[#7B1113]">{subCount} / {totalStudents}</strong>
                          </span>
                          <span className="text-gray-500">
                            Evaluated: <strong className="text-green-700">{evalCount} / {subCount}</strong> ({evalPct}%)
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full bg-[#7B1113] rounded-full transition-all" style={{ width: `${evalPct}%` }} />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-gray-100">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(a)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50"
                        >
                          <Edit3 size={12} /> Edit
                        </button>
                        {a.status === 'draft' && (
                          <button
                            type="button"
                            onClick={() => quickStatusChange(a, 'published')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-green-50 text-green-700 hover:bg-green-100 text-xs font-medium"
                          >
                            <Send size={12} /> Publish
                          </button>
                        )}
                        {a.status === 'published' && (
                          <button
                            type="button"
                            onClick={() => quickStatusChange(a, 'closed')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 text-xs font-medium"
                          >
                            <Lock size={12} /> Close
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteAssignment(a)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-medium"
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => openSubmissionsView(a.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#7B1113] hover:bg-[#5a0d0f] text-white text-xs font-medium"
                      >
                        <CheckCircle2 size={13} /> View Submissions
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {/* Create / Edit Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl p-6 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-[#7B1113]">
                {editing ? 'Edit Assignment' : 'Create Assignment'}
              </h2>
              <button type="button" onClick={() => setFormOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-4">
              {!editing ? (
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Authorized Subject & Class</label>
                  <select
                    required
                    value={form.cohortKey}
                    onChange={e => setForm({ ...form, cohortKey: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
                  >
                    {subjects.map(s => (
                      <option key={makeCohortKey(s)} value={makeCohortKey(s)}>
                        {s.subject} — {s.dept_code} · Sem {s.semester} · Sec {s.section}
                      </option>
                    ))}
                  </select>
                  {selectedCohort && (
                    <div className="grid grid-cols-2 gap-3 mt-2">
                      <div className="bg-[#F5F7FA] px-3 py-2 rounded-lg text-xs text-gray-600">
                        Semester: <strong className="text-[#7B1113]">Sem {selectedCohort.semester}</strong>
                      </div>
                      <div className="bg-[#F5F7FA] px-3 py-2 rounded-lg text-xs text-gray-600">
                        Section: <strong className="text-[#7B1113]">Sec {selectedCohort.section}</strong>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-[#F5F7FA] rounded-lg px-3 py-2.5 text-xs text-gray-600">
                  <strong className="text-[#7B1113]">{editing.subject}</strong> · {editing.dept_code} Sem {editing.semester} · Sec {editing.section}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Assignment Title *</label>
                  <input
                    type="text"
                    required
                    maxLength={200}
                    value={form.title}
                    onChange={e => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Unit 2 DFA Minimization Problems"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Subject Code (optional)</label>
                  <input
                    type="text"
                    maxLength={30}
                    value={form.subject_code}
                    onChange={e => setForm({ ...form, subject_code: e.target.value })}
                    placeholder="e.g. CS501"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Description</label>
                <textarea
                  rows={3}
                  maxLength={5000}
                  value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  placeholder="Instructions, submission expectations, and references..."
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Due Date & Time *</label>
                  <input
                    type="datetime-local"
                    required
                    value={form.due_at}
                    onChange={e => setForm({ ...form, due_at: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Maximum Marks *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max="9999.99"
                    required
                    value={form.max_marks}
                    onChange={e => setForm({ ...form, max_marks: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={e => setForm({ ...form, status: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    {editing && <option value="closed">Closed</option>}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-6 flex-wrap">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.allow_late}
                    onChange={e => setForm({ ...form, allow_late: e.target.checked })}
                    className="rounded border-gray-300 text-[#7B1113]"
                  />
                  Allow late submissions
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.allow_resubmission}
                    onChange={e => setForm({ ...form, allow_resubmission: e.target.checked })}
                    className="rounded border-gray-300 text-[#7B1113]"
                  />
                  Allow student resubmission
                </label>
              </div>

              {/* Attachments */}
              <div className="border-t border-gray-100 pt-3 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-gray-600">
                    Attachments ({existingAttachments.length + pendingFiles.length} / {MAX_FILES})
                  </label>
                  <span className="text-[11px] text-gray-400">PDF, DOC, DOCX, TXT, PNG, JPG · Max 5 MB</span>
                </div>

                {existingAttachments.length > 0 && (
                  <div className="space-y-1.5">
                    {existingAttachments.map(att => (
                      <div key={att.id} className="flex items-center justify-between px-3 py-1.5 bg-[#F5F7FA] rounded-lg text-xs">
                        <span className="truncate text-[#7B1113] font-medium">{att.filename} ({formatFileSize(att.file_size)})</span>
                        <button
                          type="button"
                          onClick={() => deleteExistingAttachment(att.id)}
                          className="text-red-500 hover:text-red-700 ml-2"
                          title="Remove attachment"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {pendingFiles.length > 0 && (
                  <div className="space-y-1.5">
                    {pendingFiles.map((f, idx) => (
                      <div key={`${f.name}-${idx}`} className="flex items-center justify-between px-3 py-1.5 bg-blue-50 rounded-lg text-xs">
                        <span className="truncate text-blue-800 font-medium">{f.name} ({formatFileSize(f.size)})</span>
                        <button type="button" onClick={() => removePendingFile(idx)} className="text-red-500 hover:text-red-700 ml-2">
                          <X size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {existingAttachments.length + pendingFiles.length < MAX_FILES && (
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-gray-300 text-xs font-medium text-[#7B1113] hover:bg-gray-50 cursor-pointer">
                    <Upload size={13} /> Attach Files
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg"
                      onChange={handleFilePick}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {formErr && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{formErr}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-[#7B1113] hover:bg-[#5a0d0f] text-white text-sm font-medium disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editing ? 'Save Changes' : form.status === 'published' ? 'Publish Assignment' : 'Save as Draft'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
