import { useState, useEffect } from 'react'
import Sidebar from '../layouts/Sidebar'
import Navbar from '../layouts/Navbar'
import API from '../services/api'
import { UserPlus, Trash2, X, Search } from 'lucide-react'

export default function Students() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const [students, setStudents] = useState([])
  const [departments, setDepartments] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: '', email: '', password: '', roll_number: '',
    department_id: '', semester: 1, section: 'A',
    admission_year: new Date().getFullYear(),
    phone: '', guardian_name: '', guardian_phone: '', address: ''
  })

  const fetchData = async () => {
    const [s, d] = await Promise.all([API.get('/students'), API.get('/students/departments')])
    setStudents(s.data)
    setDepartments(d.data)
    if (d.data.length > 0) setForm(f => ({ ...f, department_id: d.data[0].id }))
  }

  useEffect(() => { fetchData() }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await API.post('/students', form)
      setShowModal(false)
      setForm({ name: '', email: '', password: '', roll_number: '', department_id: departments[0]?.id || '', semester: 1, section: 'A', admission_year: new Date().getFullYear(), phone: '', guardian_name: '', guardian_phone: '', address: '' })
      fetchData()
    } catch (err) {
      setError(err.response?.data?.message || 'Error')
    } finally {
      setLoading(false)
    }
  }

  const deleteStudent = async (id) => {
    if (!confirm('Delete this student?')) return
    await API.delete(`/students/${id}`)
    fetchData()
  }

  const filtered = students.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.roll_number.toLowerCase().includes(search.toLowerCase()) ||
    s.department.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="flex h-screen bg-[#F5F7FA] overflow-hidden">
      <Sidebar open={sidebarOpen} />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar onToggle={() => setSidebarOpen(!sidebarOpen)} user={user} />
        <main className="flex-1 overflow-y-auto p-6">

          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-[#142B4A]">Students</h1>
              <p className="text-gray-500 text-sm mt-0.5">{students.length} students enrolled</p>
            </div>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 bg-[#142B4A] hover:bg-[#1a3a63] text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
            >
              <UserPlus size={16} /> Add Student
            </button>
          </div>

          {/* Search */}
          <div className="relative mb-4 w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, roll no..."
              className="pl-9 pr-4 py-2.5 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#14B8A6] w-full"
            />
          </div>

          {/* Table */}
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-[#F5F7FA] border-b border-gray-200">
                <tr>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">#</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Name</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Roll No</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Department</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Sem</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Section</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Year</th>
                  <th className="text-left px-5 py-3 text-gray-500 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((s, i) => (
                  <tr key={s.id} className="hover:bg-[#F5F7FA] transition-colors">
                    <td className="px-5 py-3 text-gray-400">{i + 1}</td>
                    <td className="px-5 py-3">
                      <div>
                        <p className="font-medium text-[#142B4A]">{s.name}</p>
                        <p className="text-xs text-gray-400">{s.email}</p>
                      </div>
                    </td>
                    <td className="px-5 py-3 font-mono text-[#14B8A6] font-medium">{s.roll_number}</td>
                    <td className="px-5 py-3">
                      <span className="bg-[#142B4A]/10 text-[#142B4A] px-2.5 py-1 rounded-full text-xs font-medium">{s.dept_code}</span>
                    </td>
                    <td className="px-5 py-3 text-gray-600">{s.semester}</td>
                    <td className="px-5 py-3 text-gray-600">{s.section}</td>
                    <td className="px-5 py-3 text-gray-600">{s.admission_year}</td>
                    <td className="px-5 py-3">
                      <button onClick={() => deleteStudent(s.id)} className="text-gray-400 hover:text-red-500 transition-colors">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <p className="text-center text-gray-400 py-10">No students found</p>
            )}
          </div>
        </main>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-[#142B4A]">Add New Student</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                  <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="Rahul Sharma" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Roll Number</label>
                  <input required value={form.roll_number} onChange={e => setForm({ ...form, roll_number: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="CSE2024001" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="student@smartcampus.com" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input type="password" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="••••••••" />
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">Section</label>
                  <select value={form.section} onChange={e => setForm({ ...form, section: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]">
                    {['A','B','C','D'].map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Admission Year</label>
                  <input type="number" required value={form.admission_year} onChange={e => setForm({ ...form, admission_year: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="9876543210" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Guardian Name</label>
                  <input value={form.guardian_name} onChange={e => setForm({ ...form, guardian_name: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="Parent Name" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Guardian Phone</label>
                  <input value={form.guardian_phone} onChange={e => setForm({ ...form, guardian_phone: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]" placeholder="9876543210" />
                </div>
              </div>
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <button type="submit" disabled={loading}
                className="w-full bg-[#142B4A] hover:bg-[#1a3a63] text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-60">
                {loading ? 'Adding...' : 'Add Student'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
