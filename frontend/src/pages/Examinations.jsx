import { useState, useEffect, useCallback } from 'react'
import API from '../services/api'
import { Plus, Trash2, Pencil, X, ClipboardList, Send } from 'lucide-react'

const EXAM_TYPES = ['internal', 'external', 'practical', 'viva']

export default function Examinations() {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const canManage = ['super_admin', 'college_admin', 'hod'].includes(user.role)

  const [departments, setDepartments] = useState([])
  const [exams, setExams] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [showResults, setShowResults] = useState(false)
  const [selectedExam, setSelectedExam] = useState(null)
  const [results, setResults] = useState([])
  const [error, setError] = useState('')
  const [bannerMsg, setBannerMsg] = useState('')
  const [bannerErr, setBannerErr] = useState('')
  const [form, setForm] = useState({
    title: '', department_id: '', semester: 1, subject: '',
    exam_date: '', start_time: '', end_time: '', room: '',
    max_marks: 100, exam_type: 'internal'
  })

  const fetchExams = useCallback(async () => {
    try {
      const res = await API.get('/exams')
      setExams(res.data)
    } catch (err) {
      setBannerErr(err.response?.data?.message || 'Failed to load examinations')
    }
  }, [])

  useEffect(() => {
    API.get('/students/departments').then(r => {
      setDepartments(r.data)
      if (r.data.length > 0) setForm(f => ({ ...f, department_id: r.data[0].id }))
    }).catch(() => {})
    fetchExams()
  }, [fetchExams])

  const openCreate = () => {
    setEditingId(null)
    setError('')
    setForm({
      title: '',
      department_id: departments[0]?.id || '',
      semester: 1,
      subject: '',
      exam_date: '',
      start_time: '',
      end_time: '',
      room: '',
      max_marks: 100,
      exam_type: 'internal',
    })
    setShowModal(true)
  }

  const openEdit = (exam) => {
    setEditingId(exam.id)
    setError('')
    setForm({
      title: exam.title || '',
      department_id: exam.department_id || departments[0]?.id || '',
      semester: exam.semester || 1,
      subject: exam.subject || '',
      exam_date: exam.exam_date ? String(exam.exam_date).slice(0, 10) : '',
      start_time: exam.start_time ? String(exam.start_time).slice(0, 5) : '',
      end_time: exam.end_time ? String(exam.end_time).slice(0, 5) : '',
      room: exam.room || '',
      max_marks: exam.max_marks || 100,
      exam_type: exam.exam_type || 'internal',
    })
    setShowModal(true)
  }

  const handleSubmitExam = async (e) => {
    e.preventDefault()
    setError('')
    if (form.start_time && form.end_time && form.end_time <= form.start_time) {
      setError('End time must be after start time.')
      return
    }
    try {
      const payload = {
        ...form,
        department_id: Number(form.department_id),
        semester: Number(form.semester),
        max_marks: Number(form.max_marks),
        start_time: form.start_time || null,
        end_time: form.end_time || null,
      }
      if (editingId) {
        await API.patch(`/exams/${editingId}`, payload)
        setBannerMsg('Examination updated.')
      } else {
        await API.post('/exams', payload)
        setBannerMsg('Examination scheduled.')
      }
      setShowModal(false)
      setEditingId(null)
      fetchExams()
    } catch (err) {
      setError(err.response?.data?.message || 'Error saving examination')
    }
  }

  const handleDelete = async (exam) => {
    setBannerErr('')
    setBannerMsg('')
    try {
      await API.delete(`/exams/${exam.id}`)
      setBannerMsg(`Deleted "${exam.title}".`)
      fetchExams()
    } catch (err) {
      setBannerErr(err.response?.data?.message || 'Could not delete examination')
    }
  }

  const openResults = async (exam) => {
    setBannerErr('')
    setBannerMsg('')
    try {
      const res = await API.get(`/exams/${exam.id}/results`)
      setSelectedExam(exam)
      setResults(res.data.map(r => ({ ...r, student_id: r.student_id || r.id })))
      setShowResults(true)
    } catch (err) {
      setBannerErr(err.response?.data?.message || 'Could not load student results roster')
    }
  }

  const saveResults = async () => {
    setBannerErr('')
    setBannerMsg('')
    try {
      const payload = results.map(r => ({
        student_id: r.student_id,
        marks_obtained: r.marks_obtained === '' || r.marks_obtained === null || r.marks_obtained === undefined
          ? null
          : Number(r.marks_obtained),
        remarks: r.remarks || null,
      }))
      await API.post(`/exams/${selectedExam.id}/results`, { results: payload })
      setShowResults(false)
      setBannerMsg('Marks saved (unpublished).')
      fetchExams()
    } catch (err) {
      setBannerErr(err.response?.data?.message || 'Failed to save marks')
    }
  }

  const publishResults = async (exam) => {
    setBannerErr('')
    setBannerMsg('')
    try {
      const res = await API.post(`/exams/${exam.id}/publish-results`)
      setBannerMsg(`Results published (${res.data?.notified_count ?? 0} student notification(s) sent).`)
      fetchExams()
    } catch (err) {
      setBannerErr(err.response?.data?.message || 'Failed to publish results')
    }
  }

  const typeBadge = { internal: 'bg-blue-100 text-blue-700', external: 'bg-purple-100 text-purple-700', practical: 'bg-teal-100 text-teal-700', viva: 'bg-orange-100 text-orange-700' }

  return (
    <main className="p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#142B4A]">Examinations</h1>
          <p className="text-gray-500 text-sm mt-0.5">Manage exams and results</p>
        </div>
        {canManage && (
          <button onClick={openCreate}
            className="flex items-center gap-2 bg-[#142B4A] hover:bg-[#1a3a63] text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors">
            <Plus size={16} /> Schedule Exam
          </button>
        )}
      </div>

      {bannerMsg && <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl px-4 py-3 text-sm">{bannerMsg}</div>}
      {bannerErr && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">{bannerErr}</div>}

      <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#F5F7FA] border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 text-gray-500 font-medium">#</th>
              <th className="text-left px-4 py-3 text-gray-500 font-medium">Title</th>
              <th className="text-left px-4 py-3 text-gray-500 font-medium">Subject</th>
              <th className="text-left px-4 py-3 text-gray-500 font-medium">Dept</th>
              <th className="text-left px-4 py-3 text-gray-500 font-medium">Sem</th>
              <th className="text-left px-4 py-3 text-gray-500 font-medium">Date</th>
              <th className="text-left px-4 py-3 text-gray-500 font-medium">Type</th>
              <th className="text-left px-4 py-3 text-gray-500 font-medium">Marks</th>
              <th className="text-left px-4 py-3 text-gray-500 font-medium">Status</th>
              <th className="text-left px-4 py-3 text-gray-500 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {exams.map((e, i) => (
              <tr key={e.id} className="hover:bg-[#F5F7FA]">
                <td className="px-4 py-3 text-gray-400">{i + 1}</td>
                <td className="px-4 py-3 font-medium text-[#142B4A]">{e.title}</td>
                <td className="px-4 py-3 text-gray-600">{e.subject}</td>
                <td className="px-4 py-3"><span className="bg-[#142B4A]/10 text-[#142B4A] px-2.5 py-1 rounded-full text-xs font-medium">{e.dept_code}</span></td>
                <td className="px-4 py-3 text-gray-600 whitespace-nowrap">Sem {e.semester}</td>
                <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{new Date(e.exam_date).toLocaleDateString()}</td>
                <td className="px-4 py-3"><span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${typeBadge[e.exam_type]}`}>{e.exam_type}</span></td>
                <td className="px-4 py-3 text-gray-600">{e.max_marks}</td>
                <td className="px-4 py-3">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${e.results_published ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                    {e.results_published ? 'Published' : 'Unpublished'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button onClick={() => openResults(e)} className="text-gray-400 hover:text-[#14B8A6] transition-colors" title="Enter Results" aria-label="Enter Results">
                      <ClipboardList size={16} />
                    </button>
                    {!e.results_published && (
                      <button onClick={() => publishResults(e)} className="text-gray-400 hover:text-emerald-600 transition-colors" title="Publish Results" aria-label="Publish Results">
                        <Send size={15} />
                      </button>
                    )}
                    {canManage && (
                      <>
                        <button onClick={() => openEdit(e)} className="text-gray-400 hover:text-[#142B4A] transition-colors" title="Edit Exam" aria-label="Edit Exam">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => handleDelete(e)} className="text-gray-400 hover:text-red-500 transition-colors" title="Delete Exam" aria-label="Delete Exam">
                          <Trash2 size={16} />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {exams.length === 0 && <p className="text-center text-gray-400 py-10">No exams scheduled</p>}
      </div>

      {/* Schedule / Edit Exam Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-[#142B4A]">{editingId ? 'Edit Exam' : 'Schedule Exam'}</h2>
              <button onClick={() => { setShowModal(false); setEditingId(null) }} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmitExam} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="Mid Semester Exam" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                  <select value={form.department_id} onChange={e => setForm({ ...form, department_id: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                    {departments.map(d => <option key={d.id} value={d.id}>{d.code}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
                  <select value={form.semester} onChange={e => setForm({ ...form, semester: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                    {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                  <input required value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="DBMS" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Exam Type</label>
                  <select value={form.exam_type} onChange={e => setForm({ ...form, exam_type: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                    {EXAM_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                  <input type="date" required value={form.exam_date} onChange={e => setForm({ ...form, exam_date: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Max Marks</label>
                  <input type="number" min={1} required value={form.max_marks} onChange={e => setForm({ ...form, max_marks: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
                  <input type="time" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
                  <input type="time" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Room</label>
                <input value={form.room} onChange={e => setForm({ ...form, room: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="Hall A" />
              </div>
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <button type="submit"
                className="w-full bg-[#142B4A] hover:bg-[#1a3a63] text-white font-medium py-2.5 rounded-lg transition-colors">
                {editingId ? 'Save Changes' : 'Schedule'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Results Modal */}
      {showResults && selectedExam && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-[#142B4A]">{selectedExam.title} — Results</h2>
              <button onClick={() => setShowResults(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="overflow-x-auto mb-4">
              <table className="w-full text-sm">
                <thead className="bg-[#F5F7FA]">
                  <tr>
                    <th className="text-left px-4 py-2 text-gray-500">Roll No</th>
                    <th className="text-left px-4 py-2 text-gray-500">Name</th>
                    <th className="text-left px-4 py-2 text-gray-500">Marks / {selectedExam.max_marks}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {results.map((r, i) => (
                    <tr key={r.student_id || i}>
                      <td className="px-4 py-2 font-mono text-[#14B8A6]">{r.roll_number}</td>
                      <td className="px-4 py-2 text-[#142B4A]">{r.name}</td>
                      <td className="px-4 py-2">
                        <input type="number" value={r.marks_obtained ?? ''} max={selectedExam.max_marks} min={0}
                          onChange={e => setResults(results.map((res, j) => j === i ? { ...res, marks_obtained: e.target.value } : res))}
                          className="w-24 border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button onClick={saveResults}
                className="flex-1 bg-[#142B4A] hover:bg-[#1a3a63] text-white font-medium py-2.5 rounded-lg transition-colors">
                Save Results
              </button>
              {!selectedExam.results_published && (
                <button onClick={() => { setShowResults(false); publishResults(selectedExam) }}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5 rounded-lg transition-colors">
                  Publish Results
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
