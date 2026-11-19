import { useState, useEffect } from 'react'
import Sidebar from '../layouts/Sidebar'
import Navbar from '../layouts/Navbar'
import API from '../services/api'
import { Plus, Trash2, X } from 'lucide-react'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export default function Timetable() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const [departments, setDepartments] = useState([])
  const [teachers, setTeachers] = useState([])
  const [entries, setEntries] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState({ department_id: '', semester: 1, section: 'A' })
  const [form, setForm] = useState({ day: 'Monday', start_time: '09:00', end_time: '10:00', subject: '', teacher_id: '', room: '' })

  useEffect(() => {
    Promise.all([API.get('/students/departments'), API.get('/teachers')]).then(([d, t]) => {
      setDepartments(d.data)
      setTeachers(t.data)
      if (d.data.length > 0) setFilter(f => ({ ...f, department_id: d.data[0].id }))
    })
  }, [])

  const fetchTimetable = async () => {
    const res = await API.get('/timetable', { params: filter })
    setEntries(res.data)
  }

  const handleAdd = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await API.post('/timetable', { ...form, ...filter })
      setShowModal(false)
      fetchTimetable()
    } catch (err) {
      setError(err.response?.data?.message || 'Error')
    }
  }

  const handleDelete = async (id) => {
    await API.delete(`/timetable/${id}`)
    fetchTimetable()
  }

  const grouped = DAYS.reduce((acc, day) => {
    acc[day] = entries.filter(e => e.day === day)
    return acc
  }, {})

  return (
    <div className="flex h-screen bg-[#F5F7FA] overflow-hidden">
      <Sidebar open={sidebarOpen} />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar onToggle={() => setSidebarOpen(!sidebarOpen)} user={user} />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-[#142B4A]">Timetable</h1>
              <p className="text-gray-500 text-sm mt-0.5">Manage class schedules</p>
            </div>
            <button onClick={() => setShowModal(true)}
              className="flex items-center gap-2 bg-[#142B4A] hover:bg-[#1a3a63] text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors">
              <Plus size={16} /> Add Entry
            </button>
          </div>

          {/* Filters */}
          <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Department</label>
                <select value={filter.department_id} onChange={e => setFilter({ ...filter, department_id: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                  {departments.map(d => <option key={d.id} value={d.id}>{d.code}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Semester</label>
                <select value={filter.semester} onChange={e => setFilter({ ...filter, semester: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                  {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Section</label>
                <select value={filter.section} onChange={e => setFilter({ ...filter, section: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                  {['A','B','C','D'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="flex items-end">
                <button onClick={fetchTimetable}
                  className="w-full bg-[#14B8A6] hover:bg-teal-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                  Load
                </button>
              </div>
            </div>
          </div>

          {/* Timetable Grid */}
          <div className="space-y-3">
            {DAYS.map(day => (
              <div key={day} className="bg-white rounded-xl shadow-sm overflow-hidden">
                <div className="px-5 py-3 bg-[#142B4A] text-white text-sm font-medium">{day}</div>
                {grouped[day].length === 0 ? (
                  <p className="px-5 py-3 text-gray-400 text-sm">No classes</p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {grouped[day].map(e => (
                      <div key={e.id} className="px-5 py-3 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <span className="text-[#14B8A6] font-medium text-sm w-32">
                            {e.start_time?.slice(0,5)} – {e.end_time?.slice(0,5)}
                          </span>
                          <span className="font-medium text-[#142B4A]">{e.subject}</span>
                          {e.teacher_name && <span className="text-gray-500 text-sm">{e.teacher_name}</span>}
                          {e.room && <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs">{e.room}</span>}
                        </div>
                        <button onClick={() => handleDelete(e.id)} className="text-gray-400 hover:text-red-500 transition-colors">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </main>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-[#142B4A]">Add Timetable Entry</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Day</label>
                <select value={form.day} onChange={e => setForm({ ...form, day: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                  {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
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
                <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                <input required value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="e.g. DBMS" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Teacher</label>
                  <select value={form.teacher_id} onChange={e => setForm({ ...form, teacher_id: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                    <option value="">Select</option>
                    {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Room</label>
                  <input value={form.room} onChange={e => setForm({ ...form, room: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="e.g. Lab 1" />
                </div>
              </div>
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <button type="submit"
                className="w-full bg-[#142B4A] hover:bg-[#1a3a63] text-white font-medium py-2.5 rounded-lg transition-colors">
                Add Entry
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
