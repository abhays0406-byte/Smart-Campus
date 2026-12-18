import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  BookOpen,
  Clock,
  Paperclip,
  ArrowLeft,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  User,
  Award,
  X,
  Send,
  RefreshCw,
  Search,
  Bell,
} from 'lucide-react'
import API from '../../services/api'
import {
  downloadProtectedFile,
  formatDateTime,
  formatFileSize,
  MAX_FILES,
  validateSelectedFiles,
} from '../../utils/assignmentFiles'

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'submitted', label: 'Submitted' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'completed', label: 'Completed' },
]

const STATUS_BADGE = {
  pending: 'bg-blue-100 text-blue-700',
  submitted: 'bg-indigo-100 text-indigo-700',
  overdue: 'bg-red-100 text-red-700',
  completed: 'bg-green-100 text-green-700',
}

export default function StudentAssignmentsTab({
  assignments,
  loading,
  error,
  onRefresh,
  initialSelectedId = null,
}) {
  const [filter, setFilter] = useState('all')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [reminders, setReminders] = useState([])
  const [reminderMsg, setReminderMsg] = useState('')
  const [notifying, setNotifying] = useState(false)
  const [selectedId, setSelectedId] = useState(initialSelectedId)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(Boolean(initialSelectedId))
  const [detailErr, setDetailErr] = useState('')

  // Submission form state
  const [submissionText, setSubmissionText] = useState('')
  const [files, setFiles] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [submitErr, setSubmitErr] = useState('')
  const [submitMsg, setSubmitMsg] = useState('')
  const [downloadErr, setDownloadErr] = useState('')

  const loadDetail = useCallback(async (id) => {
    if (!id) return
    setDetailLoading(true)
    setDetailErr('')
    try {
      const res = await API.get(`/assignments/student/${id}`)
      setDetail(res.data)
    } catch (err) {
      setDetailErr(err.response?.data?.message || 'Could not load assignment details')
    } finally {
      setDetailLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!selectedId) return
    let active = true
    API.get(`/assignments/student/${selectedId}`)
      .then(res => {
        if (!active) return
        setDetail(res.data)
        setDetailErr('')
      })
      .catch(err => {
        if (!active) return
        setDetailErr(err.response?.data?.message || 'Could not load assignment details')
      })
      .finally(() => {
        if (active) setDetailLoading(false)
      })
    return () => { active = false }
  }, [selectedId])

  const openAssignment = (id) => {
    setDetailLoading(true)
    setSelectedId(id)
    setDetail(null)
    setSubmissionText('')
    setFiles([])
    setSubmitErr('')
    setSubmitMsg('')
    setDownloadErr('')
    setUploadProgress(0)
  }

  const counts = useMemo(() => {
    const list = assignments || []
    return {
      all: list.length,
      pending: list.filter(a => a.submission_status === 'pending').length,
      submitted: list.filter(a => a.submission_status === 'submitted').length,
      overdue: list.filter(a => a.submission_status === 'overdue').length,
      completed: list.filter(a => a.submission_status === 'completed').length,
    }
  }, [assignments])

  useEffect(() => {
    let active = true
    API.get('/assignments/reminders')
      .then(res => {
        if (active) setReminders(res.data?.upcoming || [])
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  const handleSendReminders = async () => {
    setNotifying(true)
    setReminderMsg('')
    try {
      const res = await API.post('/assignments/reminders/notify', { window_hours: 24 })
      setReminderMsg(
        res.data?.notified_count > 0
          ? `${res.data.notified_count} deadline reminder(s) added to notifications.`
          : 'Deadline reminders already sent for today.'
      )
    } catch (err) {
      setReminderMsg(err.response?.data?.message || 'Could not send reminders')
    } finally {
      setNotifying(false)
    }
  }

  const subjects = useMemo(() => {
    return [...new Set((assignments || []).map(a => a.subject).filter(Boolean))].sort()
  }, [assignments])

  const filteredAssignments = useMemo(() => {
    let subset = assignments || []
    if (filter !== 'all') {
      subset = subset.filter(a => a.submission_status === filter)
    }
    if (subjectFilter !== 'all') {
      subset = subset.filter(a => a.subject === subjectFilter)
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      subset = subset.filter(
        a =>
          String(a.title || '').toLowerCase().includes(q) ||
          String(a.subject || '').toLowerCase().includes(q) ||
          String(a.teacher_name || '').toLowerCase().includes(q)
      )
    }
    return [...subset].sort((a, b) => new Date(a.due_at).getTime() - new Date(b.due_at).getTime())
  }, [assignments, filter, subjectFilter, search])

  const handleFilePick = (e) => {
    setSubmitErr('')
    const check = validateSelectedFiles(e.target.files, files.length, MAX_FILES)
    e.target.value = ''
    if (!check.ok) {
      setSubmitErr(check.message)
      return
    }
    setFiles(prev => [...prev, ...check.files])
  }

  const removeFile = (idx) => {
    setFiles(prev => prev.filter((_, i) => i !== idx))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || !selectedId) return
    setSubmitErr('')
    setSubmitMsg('')

    const trimmed = submissionText.trim()
    if (!trimmed && files.length === 0) {
      setSubmitErr('Please enter your answer text or attach at least one file')
      return
    }

    setSubmitting(true)
    setUploadProgress(0)
    try {
      const fd = new FormData()
      if (trimmed) fd.append('submission_text', trimmed)
      files.forEach(f => fd.append('files', f))

      const res = await API.post(`/assignments/${selectedId}/submit`, fd, {
        onUploadProgress: evt => {
          if (evt.total) {
            setUploadProgress(Math.round((evt.loaded * 100) / evt.total))
          }
        },
      })

      setSubmitMsg(`Attempt #${res.data.attempt_number} submitted successfully!`)
      setSubmissionText('')
      setFiles([])
      await Promise.all([loadDetail(selectedId), onRefresh ? onRefresh() : Promise.resolve()])
    } catch (err) {
      setSubmitErr(err.response?.data?.message || 'Submission failed')
    } finally {
      setSubmitting(false)
      setUploadProgress(0)
    }
  }

  const handleDownload = async (url, filename) => {
    setDownloadErr('')
    try {
      await downloadProtectedFile(url, filename)
    } catch {
      setDownloadErr('Could not download file')
    }
  }

  // Detail & Submission View
  if (selectedId) {
    const a = detail?.assignment
    const attempts = detail?.attempts || []
    const hasSubmitted = attempts.length > 0
    const blockedByDeadline = Boolean(a?.is_overdue && !a?.allow_late)
    const blockedByResubmission = Boolean(hasSubmitted && !a?.allow_resubmission)
    const canSubmit = Boolean(a && !blockedByDeadline && !blockedByResubmission)

    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => {
            setSelectedId(null)
            setDetail(null)
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#7B1113] hover:underline"
        >
          <ArrowLeft size={16} /> Back to Assignments
        </button>

        {downloadErr && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{downloadErr}</div>
        )}

        {detailLoading && !detail ? (
          <div className="bg-white rounded-xl shadow-sm p-10 text-center text-[#7B1113] text-sm">Loading assignment details...</div>
        ) : detailErr ? (
          <div className="bg-white rounded-xl shadow-sm p-8 text-center">
            <AlertCircle size={28} className="text-red-400 mx-auto" />
            <p className="text-red-600 text-sm mt-2">{detailErr}</p>
            <button
              type="button"
              onClick={() => loadDetail(selectedId)}
              className="mt-3 px-4 py-1.5 rounded-lg bg-[#7B1113] text-white text-xs font-medium"
            >
              Retry
            </button>
          </div>
        ) : a && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Assignment Info + Submission History */}
            <div className="lg:col-span-2 space-y-5">
              <div className="bg-white rounded-xl shadow-sm p-5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="bg-[#7B1113]/10 text-[#7B1113] px-2.5 py-0.5 rounded-full text-xs font-semibold">
                      {a.subject}{a.subject_code ? ` (${a.subject_code})` : ''}
                    </span>
                    <span className="bg-[#B5541A]/10 text-[#B5541A] px-2.5 py-0.5 rounded-full text-xs font-medium">
                      {a.dept_code} Sem {a.semester} · Sec {a.section}
                    </span>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_BADGE[detail.submission_status] || STATUS_BADGE.pending}`}>
                    {detail.submission_status}
                  </span>
                </div>

                <h1 className="text-xl font-bold text-[#7B1113] mt-3">{a.title}</h1>

                <div className="mt-2 flex items-center gap-4 flex-wrap text-xs text-gray-500">
                  {a.teacher_name && (
                    <span className="inline-flex items-center gap-1">
                      <User size={12} className="text-[#B5541A]" /> {a.teacher_name}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Clock size={12} className="text-[#B5541A]" /> Due: {formatDateTime(a.due_at)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Award size={12} className="text-[#B5541A]" /> Max Marks: {a.max_marks}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-3 flex-wrap text-xs">
                  <span className={`px-2.5 py-1 rounded-lg ${a.allow_late ? 'bg-yellow-50 text-yellow-700' : 'bg-gray-100 text-gray-600'}`}>
                    Late Submission: {a.allow_late ? 'Allowed (marked Late)' : 'Not allowed'}
                  </span>
                  <span className={`px-2.5 py-1 rounded-lg ${a.allow_resubmission ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                    Resubmission: {a.allow_resubmission ? 'Allowed' : 'Single attempt only'}
                  </span>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100">
                  <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Instructions</h2>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap break-words leading-relaxed">
                    {a.description || 'No additional description provided.'}
                  </p>
                </div>

                {detail.attachments?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Assignment Attachments</h2>
                    <div className="flex flex-wrap gap-2">
                      {detail.attachments.map(att => (
                        <button
                          key={att.id}
                          type="button"
                          onClick={() => handleDownload(`/assignments/attachments/${att.id}/download`, att.filename)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5F7FA] hover:bg-gray-200 text-xs font-medium text-[#7B1113]"
                        >
                          <Download size={12} />
                          <span className="truncate max-w-[200px]">{att.filename}</span>
                          <span className="text-gray-400">({formatFileSize(att.file_size)})</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Submission History */}
              <div className="bg-white rounded-xl shadow-sm p-5">
                <h2 className="font-semibold text-[#7B1113] mb-3 flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-[#B5541A]" />
                  Submission History ({attempts.length})
                </h2>

                {attempts.length === 0 ? (
                  <p className="text-gray-400 text-sm text-center py-6">You have not submitted this assignment yet.</p>
                ) : (
                  <div className="space-y-3">
                    {attempts.map(att => (
                      <div
                        key={att.id}
                        className={`border rounded-xl p-4 ${att.is_latest ? 'border-[#7B1113]/30 bg-[#7B1113]/[0.02]' : 'border-gray-100'}`}
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-[#7B1113]">Attempt #{att.attempt_number}</span>
                            {att.is_latest && (
                              <span className="px-2 py-0.5 rounded-full bg-[#7B1113] text-white text-[11px] font-semibold">
                                Latest
                              </span>
                            )}
                            {att.is_late ? (
                              <span className="px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700 text-xs font-semibold">
                                Late
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 text-xs font-medium">
                                On time
                              </span>
                            )}
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                              att.status === 'evaluated' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                            }`}
                          >
                            {att.status === 'evaluated' ? 'Evaluated' : 'Submitted'}
                          </span>
                        </div>

                        <p className="text-xs text-gray-400 mt-1">Submitted: {formatDateTime(att.submitted_at)}</p>

                        {att.submission_text && (
                          <div className="mt-2.5 bg-[#F5F7FA] rounded-lg p-3 text-xs text-gray-700 whitespace-pre-wrap break-words">
                            {att.submission_text}
                          </div>
                        )}

                        {att.attachments?.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            {att.attachments.map(sa => (
                              <button
                                key={sa.id}
                                type="button"
                                onClick={() => handleDownload(`/assignments/submissions/attachments/${sa.id}/download`, sa.file_name)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs text-[#7B1113]"
                              >
                                <Download size={11} />
                                <span className="truncate max-w-[180px]">{sa.file_name}</span>
                                <span className="text-gray-400">({formatFileSize(sa.file_size)})</span>
                              </button>
                            ))}
                          </div>
                        )}

                        {att.status === 'evaluated' && (
                          <div className="mt-3 pt-3 border-t border-gray-100 bg-green-50/60 rounded-lg p-3">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="text-xs font-semibold text-green-800">Evaluation Result</span>
                              <span className="text-sm font-bold text-[#7B1113]">
                                {att.marks_obtained} / {a.max_marks} marks
                              </span>
                            </div>
                            {att.feedback && (
                              <p className="text-xs text-gray-700 mt-1">
                                <strong>Feedback:</strong> {att.feedback}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Submission Form Panel */}
            <div className="bg-white rounded-xl shadow-sm p-5 h-fit">
              <h2 className="font-semibold text-[#7B1113] mb-3 flex items-center gap-2">
                <Send size={15} className="text-[#B5541A]" />
                {hasSubmitted ? 'Resubmit Assignment' : 'Submit Assignment'}
              </h2>

              {!canSubmit ? (
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-xs text-gray-600 space-y-1">
                  {blockedByDeadline && (
                    <p className="font-medium text-red-700">
                      Submission deadline has passed and late submissions are not permitted for this assignment.
                    </p>
                  )}
                  {!blockedByDeadline && blockedByResubmission && (
                    <p className="font-medium text-gray-700">
                      Your submission has been recorded. Resubmission is not enabled for this assignment.
                    </p>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {a.is_overdue && a.allow_late && (
                    <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-3 py-2 rounded-lg text-xs">
                      Past due date — this attempt will be flagged as <strong>Late</strong>.
                    </div>
                  )}

                  {hasSubmitted && a.allow_resubmission && (
                    <div className="bg-blue-50 border border-blue-200 text-blue-800 px-3 py-2 rounded-lg text-xs">
                      Submitting <strong>Attempt #{attempts.length + 1}</strong>. Previous attempts remain preserved.
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Submission Text <span className="text-gray-400 font-normal">(optional if attaching files)</span>
                    </label>
                    <textarea
                      rows={5}
                      maxLength={10000}
                      value={submissionText}
                      onChange={e => setSubmissionText(e.target.value)}
                      placeholder="Write your solution notes or summary..."
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30 resize-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-gray-600">
                        Attachments ({files.length} / {MAX_FILES})
                      </label>
                      <span className="text-[11px] text-gray-400">Max 5 MB each</span>
                    </div>
                    <p className="text-[11px] text-gray-400 mb-2">PDF, DOC, DOCX, TXT, PNG, JPG</p>

                    {files.length > 0 && (
                      <div className="space-y-1.5 mb-2">
                        {files.map((f, idx) => (
                          <div key={`${f.name}-${idx}`} className="flex items-center justify-between px-3 py-1.5 bg-[#F5F7FA] rounded-lg text-xs">
                            <span className="truncate text-[#7B1113] font-medium">
                              {f.name} ({formatFileSize(f.size)})
                            </span>
                            <button
                              type="button"
                              onClick={() => removeFile(idx)}
                              className="text-red-500 hover:text-red-700 ml-2"
                              title="Remove file"
                            >
                              <X size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {files.length < MAX_FILES && (
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-gray-300 text-xs font-medium text-[#7B1113] hover:bg-gray-50 cursor-pointer">
                        <Upload size={13} /> Choose Files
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

                  {submitting && uploadProgress > 0 && (
                    <div className="space-y-1">
                      <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#7B1113] transition-all" style={{ width: `${uploadProgress}%` }} />
                      </div>
                      <p className="text-[11px] text-gray-500 text-right">Uploading {uploadProgress}%</p>
                    </div>
                  )}

                  {submitErr && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{submitErr}</p>}
                  {submitMsg && <p className="text-xs text-green-700 bg-green-50 px-3 py-2 rounded-lg">{submitMsg}</p>}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-[#7B1113] hover:bg-[#5a0d0f] text-white py-2.5 rounded-lg text-sm font-semibold disabled:opacity-50"
                  >
                    {submitting ? 'Submitting...' : hasSubmitted ? 'Submit New Attempt' : 'Submit Assignment'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-[#7B1113]">Assignments</h1>
          <p className="text-gray-500 text-sm mt-0.5">Track coursework, submit work, and review grades</p>
        </div>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-medium text-[#7B1113] hover:bg-gray-50"
          >
            <RefreshCw size={13} /> Refresh
          </button>
        )}
      </div>

      {/* Deadline Reminders Banner */}
      {reminders.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <Bell size={18} className="text-[#B5541A] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#7B1113]">
                {reminders.length} upcoming assignment deadline{reminders.length > 1 ? 's' : ''} within 24 hours
              </p>
              <p className="text-xs text-gray-700 mt-0.5">
                Next: <span className="font-medium">{reminders[0].title}</span> ({reminders[0].subject}) — {reminders[0].hours_remaining}h remaining
              </p>
              {reminderMsg && <p className="text-xs text-[#B5541A] font-medium mt-1">{reminderMsg}</p>}
            </div>
          </div>
          <button
            type="button"
            disabled={notifying}
            onClick={handleSendReminders}
            className="px-3 py-1.5 rounded-lg bg-[#B5541A] hover:bg-[#994414] text-white text-xs font-medium shrink-0 disabled:opacity-50"
          >
            {notifying ? 'Sending...' : 'Notify Me'}
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-2 flex gap-1.5 overflow-x-auto">
        {FILTERS.map(f => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              filter === f.key ? 'bg-[#7B1113] text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <span>{f.label}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[11px] ${
                filter === f.key ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'
              }`}
            >
              {counts[f.key]}
            </span>
          </button>
        ))}
      </div>

      {/* Subject & Search Filters */}
      <div className="bg-white rounded-xl shadow-sm p-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <select
          aria-label="Filter by Subject"
          value={subjectFilter}
          onChange={e => setSubjectFilter(e.target.value)}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
        >
          <option value="all">All Subjects</option>
          {subjects.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <div className="relative w-full min-w-0">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search title, subject, or faculty..."
            className="w-full border border-gray-200 rounded-lg pl-8 pr-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
          />
        </div>

        {(filter !== 'all' || subjectFilter !== 'all' || search.trim() !== '') && (
          <button
            type="button"
            onClick={() => { setFilter('all'); setSubjectFilter('all'); setSearch('') }}
            className="px-3 py-2 rounded-lg border border-gray-200 text-xs sm:text-sm font-medium text-[#7B1113] hover:bg-gray-50"
          >
            Clear Filters
          </button>
        )}
      </div>

      {loading && !assignments?.length ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center text-[#7B1113] text-sm">Loading assignments...</div>
      ) : error && !assignments?.length ? (
        <div className="bg-white rounded-xl shadow-sm p-8 text-center">
          <AlertCircle size={28} className="text-red-400 mx-auto" />
          <p className="text-red-600 text-sm mt-2">{error}</p>
          {onRefresh && (
            <button type="button" onClick={onRefresh} className="mt-3 px-4 py-1.5 rounded-lg bg-[#7B1113] text-white text-xs font-medium">
              Retry
            </button>
          )}
        </div>
      ) : filteredAssignments.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center">
          <BookOpen size={30} className="text-gray-300 mx-auto" />
          <p className="text-gray-500 text-sm font-medium mt-2">No assignments found</p>
          <p className="text-gray-400 text-xs mt-0.5">
            {filter === 'all' ? 'Published assignments for your class will appear here.' : `No ${filter} assignments right now.`}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredAssignments.map(a => (
            <div
              key={a.id}
              className="bg-white rounded-xl shadow-sm p-5 flex flex-col justify-between gap-4 hover:shadow-md transition-shadow"
            >
              <div>
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <span className="bg-[#7B1113]/10 text-[#7B1113] px-2.5 py-0.5 rounded-full text-xs font-semibold">
                    {a.subject}{a.subject_code ? ` · ${a.subject_code}` : ''}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {a.latest_is_late && (
                      <span className="px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700 text-xs font-semibold">
                        Late
                      </span>
                    )}
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_BADGE[a.submission_status] || STATUS_BADGE.pending}`}>
                      {a.submission_status}
                    </span>
                  </div>
                </div>

                <h3 className="text-base font-bold text-[#7B1113] mt-2.5">{a.title}</h3>
                {a.description && (
                  <p className="text-xs text-gray-500 mt-1 line-clamp-2">{a.description}</p>
                )}

                <div className="mt-3 flex items-center gap-4 flex-wrap text-xs text-gray-500">
                  {a.teacher_name && (
                    <span className="inline-flex items-center gap-1">
                      <User size={12} className="text-[#B5541A]" /> {a.teacher_name}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Clock size={12} className="text-[#B5541A]" /> Due: {formatDateTime(a.due_at)}
                  </span>
                  <span>Max: {a.max_marks}</span>
                  {Number(a.attachment_count) > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Paperclip size={12} /> {a.attachment_count}
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2 flex-wrap">
                <div className="text-xs text-gray-500">
                  {a.latest_marks_obtained != null ? (
                    <span className="font-semibold text-green-700">
                      Score: {a.latest_marks_obtained} / {a.max_marks}
                    </span>
                  ) : a.latest_attempt_number ? (
                    <span>Attempt #{a.latest_attempt_number} submitted</span>
                  ) : (
                    <span>Not submitted yet</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => openAssignment(a.id)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#7B1113] hover:bg-[#5a0d0f] text-white text-xs font-medium"
                >
                  {a.submission_status === 'pending' || a.submission_status === 'overdue'
                    ? 'Open & Submit'
                    : 'View Details'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
