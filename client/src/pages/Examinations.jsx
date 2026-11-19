import { useState, useEffect } from 'react'
import Sidebar from '../layouts/Sidebar'
import Navbar from '../layouts/Navbar'
import API from '../services/api'
import { Plus, Trash2, X, ClipboardList } from 'lucide-react'

const EXAM_TYPES = ['internal', 'external', 'practical', 'viva']

export default function Examinations() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const [departments, setDepartments] = useState([])
  const [exams, setExams] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [selectedExam, setSelectedExam] = useState(null)
  const [results, setResults] = useState([])
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    title: '', department_id: '', semester: 1, subject: '',
    exam_date: '', start_time: '', end_time: '', room: '',
    max_marks: 100, exam_type: 'internal'
  })

  useEffect(() => {
    API.get('/students/departments').then(r => {
      setDepartments(r.data)
      if (r.data.length > 0) setForm(f => ({ ...f, department_id: r.data[0].id }))
    })
    fetchExams()
  }, [])

  const fetchExams = async () => {
    const res = await API.get('/exams')
    setExams(res.data)
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await API.post('/exams', form)
      setShowModal(false)
      fetchExams()
    } catch (err) {
      setError(err.response?.data?.message || 'Error')
    }
  }

  const openResults = async (exam) => {
    setSelectedExam(exam)
    const res = await API.get(`/exams/${exam.id}/results`)
    setResults(res.data.map(r => ({ ...r, student_id: r.student_id || r.id })))
    setShowResults(true)
  }

  const saveResults = async () => {
    await API.post(`/exams/${selectedExam.id}/results`, { results })
    setShowResults(false)
    fetchExams()
  }

  const typeBadge = { internal: 'bg-blue-100 text-blue-700', external: 'bg-purple-100 text-purple-700', practical: 'bg-teal-100 text-teal-700', viva: 'bg-orange-100 text-orange-700' }

  return (
    <div className="flex h-screen bg-[#F5F7FA] overflow-hidden">
      <Sidebar open={sidebarOpen} />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar onToggle={() => setSidebarOpen(!sidebarOpen)} user={user} />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-[#142B4A]">Examinations</h1>
              <p className="text-gray-500 text-sm mt-0.5">Manage exams and results</p>
            </div>
            <button onClick={() => setShowModal(true)}
              className="flex items-center gap-2 bg-[#142B4A] hover:bg-[#1a3a63] text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors">
              <Plus size={16} /> Schedule Exam
            </button>
          </div>

          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-[#F5F7FA] border-b border-gray-200">
                <tr>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">#</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Title</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Subject</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Dept</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Sem</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Date</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Type</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Marks</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {exams.map((e, i) => (
                  <tr key={e.id} className="hover:bg-[#F5F7FA]">
                    <td className="px-5 py-3 text-gray-400">{i + 1}</td>
                    <td className="px-5 py-3 font-medium text-[#142B4A]">{e.title}</td>
                    <td className="px-5 py-3 text-gray-600">{e.subject}</td>
                    <td className="px-5 py-3"><span className="bg-[#142B4A]/10 text-[#142B4A] px-2.5 py-1 rounded-full text-xs font-medium">{e.dept_code}</span></td>
                    <td className="px-5 py-3 text-gray-600">Sem {e.semester}</td>
                    <td className="px-5 py-3 text-gray-600">{new Date(e.exam_date).toLocaleDateString()}</td>
                    <td className="px-5 py-3"><span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${typeBadge[e.exam_type]}`}>{e.exam_type}</span></td>
                    <td className="px-5 py-3 text-gray-600">{e.max_marks}</td>
                    <td className="px-5 py-3">
                      <div className="flex gap-2">
                        <button onClick={() => openResults(e)} className="text-gray-400 hover:text-[#14B8A6] transition-colors" title="Enter Results">
                          <ClipboardList size={16} />
                        </button>
                        <button onClick={() => API.delete(`/exams/${e.id}`).then(fetchExams)} className="text-gray-400 hover:text-red-500 transition-colors">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {exams.length === 0 && <p className="text-center text-gray-400 py-10">No exams scheduled</p>}
          </div>
        </main>
      </div>

      {/* Schedule Exam Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-[#142B4A]">Schedule Exam</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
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
                  <input type="number" value={form.max_marks} onChange={e => setForm({ ...form, max_marks: e.target.value })}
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">Room</label>
                  <input value={form.room} onChange={e => setForm({ ...form, room: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="Hall A" />
                </div>
              </div>
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <button type="submit"
                className="w-full bg-[#142B4A] hover:bg-[#1a3a63] text-white font-medium py-2.5 rounded-lg transition-colors">
                Schedule
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Results Modal */}
      {showResults && selectedExam && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-[#142B4A]">{selectedExam.title} — Results</h2>
              <button onClick={() => setShowResults(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <table className="w-full text-sm mb-4">
              <thead className="bg-[#F5F7FA]">
                <tr>
                  <th className="text-left px-4 py-2 text-gray-500">Roll No</th>
                  <th className="text-left px-4 py-2 text-gray-500">Name</th>
                  <th className="text-left px-4 py-2 text-gray-500">Marks / {selectedExam.max_marks}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {results.map((r, i) => (
                  <tr key={i}>
                    <td className="px-4 py-2 font-mono text-[#14B8A6]">{r.roll_number}</td>
                    <td className="px-4 py-2 text-[#142B4A]">{r.name}</td>
                    <td className="px-4 py-2">
                      <input type="number" value={r.marks_obtained || ''} max={selectedExam.max_marks} min={0}
                        onChange={e => setResults(results.map((res, j) => j === i ? { ...res, marks_obtained: e.target.value } : res))}
                        className="w-24 border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button onClick={saveResults}
              className="w-full bg-[#142B4A] hover:bg-[#1a3a63] text-white font-medium py-2.5 rounded-lg transition-colors">
              Save Results
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
