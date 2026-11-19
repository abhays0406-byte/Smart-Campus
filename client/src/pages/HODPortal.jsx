import { useState, useEffect } from 'react'
import Navbar from '../layouts/Navbar'
import API from '../services/api'
import { Users, BarChart2, FileText, Bell, LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export default function HODPortal() {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)

  useEffect(() => {
    API.get('/portal/hod').then(r => setData(r.data)).catch(() => {})
  }, [])

  const logout = () => { localStorage.clear(); navigate('/login') }

  const tabs = [
    { key: 'dashboard', label: 'Dashboard', icon: BarChart2 },
    { key: 'exams', label: 'Examinations', icon: FileText },
  ]

  if (!data) return <div className="flex h-screen items-center justify-center bg-[#F5F7FA]"><div className="text-[#142B4A] font-medium">Loading...</div></div>

  return (
    <div className="flex h-screen bg-[#F5F7FA] overflow-hidden">
      <aside className={`${sidebarOpen ? 'w-64' : 'w-0 overflow-hidden'} transition-all duration-300 bg-[#142B4A] flex flex-col flex-shrink-0`}>
        <div className="px-6 py-5 border-b border-white/10">
          <h1 className="text-white font-bold text-lg">SMART CAMPUS</h1>
          <p className="text-white/40 text-xs mt-0.5">HOD Portal</p>
        </div>
        <div className="px-4 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#14B8A6] flex items-center justify-center text-white font-bold">{user.name?.[0]}</div>
            <div>
              <p className="text-white text-sm font-medium">{user.name}</p>
              <p className="text-white/40 text-xs">{data.profile.dept_code} · HOD</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setTab(key)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm w-full transition-colors ${tab === key ? 'bg-[#14B8A6] text-white font-medium' : 'text-white/60 hover:bg-white/10 hover:text-white'}`}>
              <Icon size={18} />{label}
            </button>
          ))}
        </nav>
        <div className="px-3 py-4 border-t border-white/10">
          <button onClick={logout} className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-white/60 hover:bg-white/10 hover:text-white w-full transition-colors">
            <LogOut size={18} />Logout
          </button>
        </div>
      </aside>

      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar onToggle={() => setSidebarOpen(!sidebarOpen)} user={user} />
        <main className="flex-1 overflow-y-auto p-6">

          {tab === 'dashboard' && (
            <>
              <div className="mb-6">
                <h1 className="text-2xl font-bold text-[#142B4A]">{data.profile.department} Department</h1>
                <p className="text-gray-500 text-sm mt-0.5">HOD Dashboard</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-6">
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <p className="text-gray-500 text-sm">Total Students</p>
                  <p className="text-3xl font-bold text-[#142B4A] mt-1">{data.stats.students}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <p className="text-gray-500 text-sm">Total Teachers</p>
                  <p className="text-3xl font-bold text-[#14B8A6] mt-1">{data.stats.teachers}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-5">
                  <p className="text-gray-500 text-sm">Avg Attendance (30d)</p>
                  <p className={`text-3xl font-bold mt-1 ${data.stats.attendance >= 75 ? 'text-green-600' : 'text-red-500'}`}>{data.stats.attendance}%</p>
                </div>
              </div>
            </>
          )}

          {tab === 'exams' && (
            <>
              <h1 className="text-2xl font-bold text-[#142B4A] mb-6">Department Examinations</h1>
              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F7FA] border-b border-gray-200">
                    <tr>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Title</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Subject</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Semester</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Date</th>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Type</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.exams.map((e, i) => (
                      <tr key={i} className="hover:bg-[#F5F7FA]">
                        <td className="px-5 py-3 font-medium text-[#142B4A]">{e.title}</td>
                        <td className="px-5 py-3 text-gray-600">{e.subject}</td>
                        <td className="px-5 py-3 text-gray-600">Sem {e.semester}</td>
                        <td className="px-5 py-3 text-gray-600">{new Date(e.exam_date).toLocaleDateString()}</td>
                        <td className="px-5 py-3 capitalize text-gray-600">{e.exam_type}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {data.exams.length === 0 && <p className="text-center text-gray-400 py-10">No exams found</p>}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}
