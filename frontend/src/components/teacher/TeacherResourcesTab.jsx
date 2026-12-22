import { useState, useEffect, useCallback } from 'react'
import API from '../../services/api'
import {
  BookOpen, FileText, HelpCircle, FileSpreadsheet,
  Plus, Trash2, Download, CheckCircle, Clock, AlertCircle, Pencil
} from 'lucide-react'

const SUB_TABS = [
  { key: 'syllabus', label: 'Syllabus', icon: BookOpen },
  { key: 'materials', label: 'Study Materials', icon: FileText },
  { key: 'questions', label: 'Important Questions', icon: HelpCircle },
  { key: 'papers', label: 'Previous Year Papers', icon: FileSpreadsheet },
]

export default function TeacherResourcesTab() {
  const [subjects, setSubjects] = useState([])
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [subTab, setSubTab] = useState('syllabus')
  const [resources, setResources] = useState({
    syllabus_units: [],
    study_materials: [],
    important_questions: [],
    previous_year_papers: [],
  })
  const [loadingSubjects, setLoadingSubjects] = useState(true)
  const [loadingRes, setLoadingRes] = useState(false)
  const [error, setError] = useState('')
  const [banner, setBanner] = useState('')

  // Syllabus form
  const [sylForm, setSylForm] = useState({ unit_number: '', title: '', topics: '', status: 'pending' })
  // Material form
  const [matForm, setMatForm] = useState({ title: '', unit_number: '', material_type: 'notes', description: '', external_url: '', file: null })
  // Question form
  const [qForm, setQForm] = useState({ unit_number: '', question_text: '', answer_hint: '', marks: '', priority: 'medium' })
  const [editingQId, setEditingQId] = useState(null)
  // Paper form
  const [paperForm, setPaperForm] = useState({ title: '', exam_year: new Date().getFullYear(), exam_type: 'end_sem', file: null })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    setLoadingSubjects(true)
    API.get('/academics/staff/subjects')
      .then((res) => setSubjects(res.data || []))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load assigned subjects'))
      .finally(() => setLoadingSubjects(false))
  }, [])

  const activeSubject = subjects[selectedIdx] || null

  const fetchResources = useCallback(async () => {
    if (!activeSubject) return
    setLoadingRes(true)
    setError('')
    try {
      const res = await API.get('/academics/staff/resources', {
        params: {
          department_id: activeSubject.department_id,
          semester: activeSubject.semester,
          subject: activeSubject.subject,
        },
      })
      setResources(res.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load resources')
    } finally {
      setLoadingRes(false)
    }
  }, [activeSubject])

  useEffect(() => {
    fetchResources()
  }, [fetchResources])

  const notify = (msg) => {
    setBanner(msg)
    setError('')
    setTimeout(() => setBanner(''), 4000)
  }

  // ── Syllabus Handlers ──
  const handleAddUnit = async (e) => {
    e.preventDefault()
    if (!activeSubject) return
    setSubmitting(true)
    setError('')
    try {
      await API.post('/academics/staff/syllabus', {
        department_id: activeSubject.department_id,
        semester: activeSubject.semester,
        subject: activeSubject.subject,
        unit_number: Number(sylForm.unit_number),
        title: sylForm.title,
        topics: sylForm.topics || null,
        status: sylForm.status,
      })
      setSylForm({ unit_number: '', title: '', topics: '', status: 'pending' })
      notify('Syllabus unit saved.')
      await fetchResources()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save syllabus unit')
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleUnitStatus = async (unit) => {
    const nextStatus = unit.status === 'completed' ? 'pending' : unit.status === 'pending' ? 'in_progress' : 'completed'
    try {
      await API.patch(`/academics/staff/syllabus/${unit.id}`, { status: nextStatus })
      notify(`Unit ${unit.unit_number} marked as ${nextStatus.replace('_', ' ')}.`)
      await fetchResources()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update unit status')
    }
  }

  const handleDeleteUnit = async (id) => {
    try {
      await API.delete(`/academics/staff/syllabus/${id}`)
      notify('Syllabus unit deleted.')
      await fetchResources()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete unit')
    }
  }

  // ── Study Materials Handlers ──
  const handleUploadMaterial = async (e) => {
    e.preventDefault()
    if (!activeSubject) return
    setSubmitting(true)
    setError('')
    try {
      const fd = new FormData()
      fd.append('department_id', activeSubject.department_id)
      fd.append('semester', activeSubject.semester)
      fd.append('subject', activeSubject.subject)
      fd.append('title', matForm.title)
      fd.append('material_type', matForm.material_type)
      if (matForm.unit_number) fd.append('unit_number', matForm.unit_number)
      if (matForm.description) fd.append('description', matForm.description)
      if (matForm.external_url) fd.append('external_url', matForm.external_url)
      if (matForm.file) fd.append('file', matForm.file)

      await API.post('/academics/staff/materials', fd)
      setMatForm({ title: '', unit_number: '', material_type: 'notes', description: '', external_url: '', file: null })
      notify('Study material uploaded.')
      await fetchResources()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload study material')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDownload = async (url, fallbackName) => {
    try {
      const res = await API.get(url, { responseType: 'blob' })
      const blobUrl = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = blobUrl
      a.download = fallbackName || 'resource'
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(blobUrl)
    } catch {
      setError('Failed to download file')
    }
  }

  const handleDeleteMaterial = async (id) => {
    try {
      await API.delete(`/academics/staff/materials/${id}`)
      notify('Study material deleted.')
      await fetchResources()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete material')
    }
  }

  // ── Important Questions Handlers ──
  const handleSaveQuestion = async (e) => {
    e.preventDefault()
    if (!activeSubject) return
    setSubmitting(true)
    setError('')
    try {
      const payload = {
        department_id: activeSubject.department_id,
        semester: activeSubject.semester,
        subject: activeSubject.subject,
        unit_number: qForm.unit_number ? Number(qForm.unit_number) : null,
        question_text: qForm.question_text,
        answer_hint: qForm.answer_hint || null,
        marks: qForm.marks ? Number(qForm.marks) : null,
        priority: qForm.priority,
      }
      if (editingQId) {
        await API.patch(`/academics/staff/questions/${editingQId}`, {
          unit_number: payload.unit_number,
          question_text: payload.question_text,
          answer_hint: payload.answer_hint,
          marks: payload.marks,
          priority: payload.priority,
        })
        notify('Question updated.')
      } else {
        await API.post('/academics/staff/questions', payload)
        notify('Important question added.')
      }
      setQForm({ unit_number: '', question_text: '', answer_hint: '', marks: '', priority: 'medium' })
      setEditingQId(null)
      await fetchResources()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save question')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteQuestion = async (id) => {
    try {
      await API.delete(`/academics/staff/questions/${id}`)
      notify('Question deleted.')
      await fetchResources()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete question')
    }
  }

  // ── Previous Year Papers Handlers ──
  const handleUploadPaper = async (e) => {
    e.preventDefault()
    if (!activeSubject) return
    if (!paperForm.file) {
      setError('Please select a file for the question paper')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const fd = new FormData()
      fd.append('department_id', activeSubject.department_id)
      fd.append('semester', activeSubject.semester)
      fd.append('subject', activeSubject.subject)
      fd.append('title', paperForm.title)
      fd.append('exam_year', paperForm.exam_year)
      fd.append('exam_type', paperForm.exam_type)
      fd.append('file', paperForm.file)

      await API.post('/academics/staff/papers', fd)
      setPaperForm({ title: '', exam_year: new Date().getFullYear(), exam_type: 'end_sem', file: null })
      notify('Previous year paper uploaded.')
      await fetchResources()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload paper')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeletePaper = async (id) => {
    try {
      await API.delete(`/academics/staff/papers/${id}`)
      notify('Paper deleted.')
      await fetchResources()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete paper')
    }
  }

  if (loadingSubjects) {
    return <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading assigned subjects...</div>
  }

  if (subjects.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-400">
        <BookOpen size={32} className="mx-auto mb-2 opacity-40" />
        <p className="font-medium">No assigned subjects found</p>
        <p className="text-xs mt-1">Academic resources can be managed once subjects are assigned in your timetable.</p>
      </div>
    )
  }

  const completedUnits = resources.syllabus_units.filter((u) => u.status === 'completed').length
  const totalUnits = resources.syllabus_units.length

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#7B1113]">Academic Resources</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Manage syllabus progress, study materials, important questions, and previous year papers for your assigned subjects.
          </p>
        </div>
        <div className="w-full sm:w-72">
          <select
            aria-label="Select assigned subject"
            value={selectedIdx}
            onChange={(e) => setSelectedIdx(Number(e.target.value))}
            className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-[#7B1113]"
          >
            {subjects.map((s, idx) => (
              <option key={`${s.department_id}-${s.semester}-${s.subject}`} value={idx}>
                {s.subject} ({s.dept_code} · Sem {s.semester})
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3.5 flex items-center gap-2 text-sm">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {banner && (
        <div className="bg-green-50 border border-green-200 text-green-700 rounded-xl p-3.5 flex items-center gap-2 text-sm">
          <CheckCircle size={16} />
          <span>{banner}</span>
        </div>
      )}

      {/* Sub-tabs */}
      <div className="flex gap-1 bg-white rounded-xl shadow-sm p-1.5 overflow-x-auto">
        {SUB_TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setSubTab(key)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap flex-shrink-0 transition-colors ${
              subTab === key ? 'bg-[#7B1113] text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {loadingRes ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Loading resources...</div>
      ) : (
        <>
          {/* 1. SYLLABUS */}
          {subTab === 'syllabus' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl shadow-sm p-4">
                  <p className="text-xs text-gray-500">Total Units</p>
                  <p className="text-2xl font-bold text-[#7B1113] mt-1">{totalUnits}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-4">
                  <p className="text-xs text-gray-500">Completed Units</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">{completedUnits}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-4">
                  <p className="text-xs text-gray-500">Pending / In Progress</p>
                  <p className="text-2xl font-bold text-[#B5541A] mt-1">{totalUnits - completedUnits}</p>
                </div>
              </div>

              <form onSubmit={handleAddUnit} className="bg-white rounded-xl shadow-sm p-5 space-y-3">
                <h3 className="font-semibold text-[#7B1113] text-sm">Add Syllabus Unit</h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="number"
                    min="1"
                    max="20"
                    placeholder="Unit #"
                    value={sylForm.unit_number}
                    onChange={(e) => setSylForm({ ...sylForm, unit_number: e.target.value })}
                    className="px-3 py-2 text-sm border border-gray-200 rounded-lg"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Unit Title"
                    value={sylForm.title}
                    onChange={(e) => setSylForm({ ...sylForm, title: e.target.value })}
                    className="px-3 py-2 text-sm border border-gray-200 rounded-lg sm:col-span-2"
                    required
                  />
                  <select
                    value={sylForm.status}
                    onChange={(e) => setSylForm({ ...sylForm, status: e.target.value })}
                    className="px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <textarea
                  placeholder="Topics covered (optional)"
                  value={sylForm.topics}
                  onChange={(e) => setSylForm({ ...sylForm, topics: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#7B1113] text-white text-xs font-medium rounded-lg hover:bg-[#5e0d0e] disabled:opacity-50"
                >
                  <Plus size={14} /> {submitting ? 'Saving...' : 'Add Unit'}
                </button>
              </form>

              <div className="space-y-3">
                {resources.syllabus_units.length === 0 ? (
                  <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-400 text-sm">
                    No syllabus units added yet for {activeSubject.subject}.
                  </div>
                ) : (
                  resources.syllabus_units.map((u) => (
                    <div key={u.id} className="bg-white rounded-xl shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#7B1113]/10 text-[#7B1113]">
                            Unit {u.unit_number}
                          </span>
                          <h4 className="font-semibold text-gray-900 text-sm">{u.title}</h4>
                        </div>
                        {u.topics && <p className="text-xs text-gray-600 mt-1">{u.topics}</p>}
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleUnitStatus(u)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                            u.status === 'completed'
                              ? 'bg-green-100 text-green-700'
                              : u.status === 'in_progress'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {u.status === 'completed' ? <CheckCircle size={12} /> : <Clock size={12} />}
                          {u.status.replace('_', ' ')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteUnit(u.id)}
                          aria-label={`Delete unit ${u.unit_number}`}
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 2. STUDY MATERIALS */}
          {subTab === 'materials' && (
            <div className="space-y-5">
              <form onSubmit={handleUploadMaterial} className="bg-white rounded-xl shadow-sm p-5 space-y-3">
                <h3 className="font-semibold text-[#7B1113] text-sm">Upload Study Material</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Material Title"
                    value={matForm.title}
                    onChange={(e) => setMatForm({ ...matForm, title: e.target.value })}
                    className="px-3 py-2 text-sm border border-gray-200 rounded-lg"
                    required
                  />
                  <input
                    type="number"
                    min="1"
                    max="20"
                    placeholder="Unit # (optional)"
                    value={matForm.unit_number}
                    onChange={(e) => setMatForm({ ...matForm, unit_number: e.target.value })}
                    className="px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  />
                  <select
                    value={matForm.material_type}
                    onChange={(e) => setMatForm({ ...matForm, material_type: e.target.value })}
                    className="px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  >
                    <option value="notes">Notes</option>
                    <option value="pdf">PDF</option>
                    <option value="slides">Slides</option>
                    <option value="reference">Reference</option>
                    <option value="link">External Link</option>
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="url"
                    placeholder="External URL (optional if uploading file)"
                    value={matForm.external_url}
                    onChange={(e) => setMatForm({ ...matForm, external_url: e.target.value })}
                    className="px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  />
                  <input
                    type="file"
                    onChange={(e) => setMatForm({ ...matForm, file: e.target.files?.[0] || null })}
                    className="text-xs text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-gray-100 file:text-gray-700"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#7B1113] text-white text-xs font-medium rounded-lg hover:bg-[#5e0d0e] disabled:opacity-50"
                >
                  <Plus size={14} /> {submitting ? 'Uploading...' : 'Upload Material'}
                </button>
              </form>

              <div className="space-y-3">
                {resources.study_materials.length === 0 ? (
                  <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-400 text-sm">
                    No study materials uploaded yet.
                  </div>
                ) : (
                  resources.study_materials.map((m) => (
                    <div key={m.id} className="bg-white rounded-xl shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          {m.unit_number && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                              Unit {m.unit_number}
                            </span>
                          )}
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#B5541A]/10 text-[#B5541A] uppercase">
                            {m.material_type}
                          </span>
                          <h4 className="font-semibold text-gray-900 text-sm">{m.title}</h4>
                        </div>
                        {m.file_name && <p className="text-xs text-gray-500 mt-1">{m.file_name}</p>}
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {m.has_file && (
                          <button
                            type="button"
                            onClick={() => handleDownload(`/academics/staff/materials/${m.id}/download`, m.file_name)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs"
                          >
                            <Download size={13} /> Download
                          </button>
                        )}
                        {m.external_url && (
                          <a
                            href={m.external_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 rounded-lg text-xs"
                          >
                            Open Link
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteMaterial(m.id)}
                          aria-label={`Delete material ${m.title}`}
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 3. IMPORTANT QUESTIONS */}
          {subTab === 'questions' && (
            <div className="space-y-5">
              <form onSubmit={handleSaveQuestion} className="bg-white rounded-xl shadow-sm p-5 space-y-3">
                <h3 className="font-semibold text-[#7B1113] text-sm">
                  {editingQId ? 'Edit Important Question' : 'Add Important Question'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="number"
                    min="1"
                    max="20"
                    placeholder="Unit # (optional)"
                    value={qForm.unit_number}
                    onChange={(e) => setQForm({ ...qForm, unit_number: e.target.value })}
                    className="px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  />
                  <input
                    type="number"
                    min="1"
                    max="100"
                    placeholder="Marks (optional)"
                    value={qForm.marks}
                    onChange={(e) => setQForm({ ...qForm, marks: e.target.value })}
                    className="px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  />
                  <select
                    value={qForm.priority}
                    onChange={(e) => setQForm({ ...qForm, priority: e.target.value })}
                    className="px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  >
                    <option value="high">High Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="low">Low Priority</option>
                  </select>
                </div>
                <textarea
                  placeholder="Question text"
                  value={qForm.question_text}
                  onChange={(e) => setQForm({ ...qForm, question_text: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  required
                />
                <input
                  type="text"
                  placeholder="Answer hint / topic (optional)"
                  value={qForm.answer_hint}
                  onChange={(e) => setQForm({ ...qForm, answer_hint: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#7B1113] text-white text-xs font-medium rounded-lg hover:bg-[#5e0d0e] disabled:opacity-50"
                  >
                    <Plus size={14} /> {submitting ? 'Saving...' : editingQId ? 'Update Question' : 'Add Question'}
                  </button>
                  {editingQId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingQId(null)
                        setQForm({ unit_number: '', question_text: '', answer_hint: '', marks: '', priority: 'medium' })
                      }}
                      className="px-3 py-2 text-xs text-gray-600 hover:bg-gray-100 rounded-lg"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="space-y-3">
                {resources.important_questions.length === 0 ? (
                  <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-400 text-sm">
                    No important questions added yet.
                  </div>
                ) : (
                  resources.important_questions.map((q) => (
                    <div key={q.id} className="bg-white rounded-xl shadow-sm p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          {q.unit_number && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                              Unit {q.unit_number}
                            </span>
                          )}
                          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded uppercase ${
                            q.priority === 'high' ? 'bg-red-100 text-red-700' : q.priority === 'medium' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                          }`}>
                            {q.priority}
                          </span>
                          {q.marks && <span className="text-[11px] text-gray-500">{q.marks} marks</span>}
                        </div>
                        <p className="text-sm font-medium text-gray-900">{q.question_text}</p>
                        {q.answer_hint && <p className="text-xs text-gray-500 mt-1">Hint: {q.answer_hint}</p>}
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingQId(q.id)
                            setQForm({
                              unit_number: q.unit_number || '',
                              question_text: q.question_text,
                              answer_hint: q.answer_hint || '',
                              marks: q.marks || '',
                              priority: q.priority,
                            })
                          }}
                          aria-label="Edit question"
                          className="p-1.5 text-gray-400 hover:text-[#7B1113] rounded-lg"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteQuestion(q.id)}
                          aria-label="Delete question"
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 4. PREVIOUS YEAR PAPERS */}
          {subTab === 'papers' && (
            <div className="space-y-5">
              <form onSubmit={handleUploadPaper} className="bg-white rounded-xl shadow-sm p-5 space-y-3">
                <h3 className="font-semibold text-[#7B1113] text-sm">Upload Previous Year Question Paper</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Paper Title"
                    value={paperForm.title}
                    onChange={(e) => setPaperForm({ ...paperForm, title: e.target.value })}
                    className="px-3 py-2 text-sm border border-gray-200 rounded-lg"
                    required
                  />
                  <input
                    type="number"
                    min="2000"
                    max="2100"
                    placeholder="Exam Year"
                    value={paperForm.exam_year}
                    onChange={(e) => setPaperForm({ ...paperForm, exam_year: e.target.value })}
                    className="px-3 py-2 text-sm border border-gray-200 rounded-lg"
                    required
                  />
                  <select
                    value={paperForm.exam_type}
                    onChange={(e) => setPaperForm({ ...paperForm, exam_type: e.target.value })}
                    className="px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  >
                    <option value="end_sem">End Sem</option>
                    <option value="mid_sem">Mid Sem</option>
                    <option value="internal">Internal</option>
                    <option value="practical">Practical</option>
                    <option value="supplementary">Supplementary</option>
                  </select>
                </div>
                <input
                  type="file"
                  onChange={(e) => setPaperForm({ ...paperForm, file: e.target.files?.[0] || null })}
                  className="text-xs text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-gray-100 file:text-gray-700"
                  required
                />
                <div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#7B1113] text-white text-xs font-medium rounded-lg hover:bg-[#5e0d0e] disabled:opacity-50"
                  >
                    <Plus size={14} /> {submitting ? 'Uploading...' : 'Upload Paper'}
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                {resources.previous_year_papers.length === 0 ? (
                  <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-400 text-sm">
                    No previous year papers uploaded yet.
                  </div>
                ) : (
                  resources.previous_year_papers.map((p) => (
                    <div key={p.id} className="bg-white rounded-xl shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#7B1113]/10 text-[#7B1113]">
                            {p.exam_year}
                          </span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-gray-100 text-gray-700 uppercase">
                            {p.exam_type.replace('_', ' ')}
                          </span>
                          <h4 className="font-semibold text-gray-900 text-sm">{p.title}</h4>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          Sem {p.semester} · {p.subject} · {p.file_name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => handleDownload(`/academics/staff/papers/${p.id}/download`, p.file_name)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs"
                        >
                          <Download size={13} /> Download
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePaper(p.id)}
                          aria-label={`Delete paper ${p.title}`}
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
