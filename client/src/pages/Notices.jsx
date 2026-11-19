import { useState, useEffect } from 'react'
import Sidebar from '../layouts/Sidebar'
import Navbar from '../layouts/Navbar'
import API from '../services/api'
import { Plus, Trash2, X, Bell } from 'lucide-react'

const ROLES = ['all', 'student', 'teacher', 'parent', 'hod', 'dean', 'director']

export default function Notices() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const [notices, setNotices] = useState([])
  const [departments, setDepartments] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ title: '', content: '', target_role: 'all', department_id: '' })
  const [error, setError] = useState('')

  useEffect(() => {
    API.get('/students/departments').then(r => setDepartments(r.data))
    fetchNotices()
  }, [])

  const fetchNotices = async () => {
    const res = await API.get('/notices')
    setNotices(res.data)
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await API.post('/notices', form)
      setShowModal(false)
      setForm({ title: '', content: '', target_role: 'all', department_id: '' })
      fetchNotices()
    } catch (err) {
      setError(err.response?.data?.message || 'Error')
    }
  }

  const handleDelete = async (id) => {
    await API.delete(`/notices/${id}`)
    fetchNotices()
  }

  const roleBadge = { all: 'bg-gray-100 text-gray-600', student: 'bg-orange-100 text-orange-700', teacher: 'bg-green-100 text-green-700', parent: 'bg-pink-100 text-pink-700', hod: 'bg-cyan-100 text-cyan-700', dean: 'bg-teal-100 text-teal-700', director: 'bg-purple-100 text-purple-700' }

  return (
    <div className="flex h-screen bg-[#F5F7FA] overflow-hidden">
      <Sidebar open={sidebarOpen} />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar onToggle={() => setSidebarOpen(!sidebarOpen)} user={user} />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-[#142B4A]">Notices</h1>
              <p className="text-gray-500 text-sm mt-0.5">Publish announcements and notices</p>
            </div>
            <button onClick={() => setShowModal(true)}
              className="flex items-center gap-2 bg-[#142B4A] hover:bg-[#1a3a63] text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors">
              <Plus size={16} /> New Notice
            </button>
          </div>

          <div className="space-y-4">
            {notices.map(n => (
              <div key={n.id} className="bg-white rounded-xl shadow-sm p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    <div className="w-9 h-9 rounded-lg bg-[#142B4A]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Bell size={16} className="text-[#142B4A]" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-[#142B4A]">{n.title}</h3>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${roleBadge[n.target_role]}`}>{n.target_role}</span>
                        {n.dept_code && <span className="bg-[#142B4A]/10 text-[#142B4A] px-2 py-0.5 rounded-full text-xs font-medium">{n.dept_code}</span>}
                      </div>
                      <p className="text-gray-600 text-sm">{n.content}</p>
                      <p className="text-gray-400 text-xs mt-2">By {n.created_by_name} · {new Date(n.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <button onClick={() => handleDelete(n.id)} className="text-gray-400 hover:text-red-500 transition-colors ml-4">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
            {notices.length === 0 && (
              <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-400">No notices published</div>
            )}
          </div>
        </main>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-lg">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-[#142B4A]">New Notice</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="Notice title" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
                <textarea required rows={4} value={form.content} onChange={e => setForm({ ...form, content: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6] resize-none" placeholder="Notice content..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Target</label>
                  <select value={form.target_role} onChange={e => setForm({ ...form, target_role: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                    {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                  <select value={form.department_id} onChange={e => setForm({ ...form, department_id: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                    <option value="">All Departments</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.code}</option>)}
                  </select>
                </div>
              </div>
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <button type="submit"
                className="w-full bg-[#142B4A] hover:bg-[#1a3a63] text-white font-medium py-2.5 rounded-lg transition-colors">
                Publish Notice
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
