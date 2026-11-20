import { useState, useEffect } from 'react'
import Sidebar from '../layouts/Sidebar'
import Navbar from '../layouts/Navbar'
import API from '../services/api'
import { LogOut, BarChart2, Users, GraduationCap, TrendingUp, IndianRupee } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'

export default function DirectorDashboard() {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  useEffect(() => {
    API.get('/portal/director').then(r => setData(r.data)).catch(() => {})
  }, [])

  if (!data) return <div className="flex h-screen items-center justify-center bg-[#F5F7FA]"><div className="text-[#142B4A] font-medium">Loading...</div></div>

  const deptChartData = data.departments.map(d => ({
    name: d.code,
    students: parseInt(d.students),
    teachers: parseInt(d.teachers),
    attendance: parseFloat(d.attendance) || 0
  }))

  return (
    <div className="flex h-screen bg-[#F5F7FA] overflow-hidden">
      <Sidebar open={sidebarOpen} />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar onToggle={() => setSidebarOpen(!sidebarOpen)} user={user} />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">

          <div className="mb-6">
            <h1 className="text-xl md:text-2xl font-bold text-[#142B4A]">Director Dashboard</h1>
            <p className="text-gray-500 text-sm mt-0.5">College-wide overview</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-xl shadow-sm p-5 flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#142B4A] flex items-center justify-center flex-shrink-0">
                <GraduationCap size={20} className="text-white" />
              </div>
              <div>
                <p className="text-gray-500 text-xs">Students</p>
                <p className="text-2xl font-bold text-[#142B4A]">{data.stats.total_students}</p>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-5 flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#14B8A6] flex items-center justify-center flex-shrink-0">
                <Users size={20} className="text-white" />
              </div>
              <div>
                <p className="text-gray-500 text-xs">Teachers</p>
                <p className="text-2xl font-bold text-[#142B4A]">{data.stats.total_teachers}</p>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-5 flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#F59E0B] flex items-center justify-center flex-shrink-0">
                <TrendingUp size={20} className="text-white" />
              </div>
              <div>
                <p className="text-gray-500 text-xs">Attendance</p>
                <p className="text-2xl font-bold text-[#142B4A]">{data.stats.attendance}%</p>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-5 flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#16A34A] flex items-center justify-center flex-shrink-0">
                <IndianRupee size={20} className="text-white" />
              </div>
              <div>
                <p className="text-gray-500 text-xs">Fees Collected</p>
                <p className="text-2xl font-bold text-[#142B4A]">₹{Number(data.stats.fees_collected).toLocaleString()}</p>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h2 className="font-semibold text-[#142B4A] mb-4">Department-wise Students</h2>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={deptChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="students" fill="#142B4A" radius={[6,6,0,0]} name="Students" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h2 className="font-semibold text-[#142B4A] mb-4">Department-wise Attendance</h2>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={deptChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0,100]} unit="%" tick={{ fontSize: 12 }} />
                  <Tooltip formatter={v => `${v}%`} />
                  <Bar dataKey="attendance" radius={[6,6,0,0]} name="Attendance">
                    {deptChartData.map((e, i) => <Cell key={i} fill={e.attendance >= 75 ? '#16A34A' : '#EF4444'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Department Table */}
          <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-6">
            <div className="px-5 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-[#142B4A]">Department Overview</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F5F7FA] border-b border-gray-200">
                  <tr>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Department</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Students</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Teachers</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Attendance (30d)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.departments.map((d, i) => (
                    <tr key={i} className="hover:bg-[#F5F7FA]">
                      <td className="px-5 py-3">
                        <div>
                          <p className="font-medium text-[#142B4A]">{d.name}</p>
                          <p className="text-xs text-gray-400">{d.code}</p>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-gray-600">{d.students}</td>
                      <td className="px-5 py-3 text-gray-600">{d.teachers}</td>
                      <td className="px-5 py-3">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${parseFloat(d.attendance) >= 75 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                          {d.attendance || 0}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Exams */}
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-[#142B4A]">Recent Examinations</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F5F7FA] border-b border-gray-200">
                  <tr>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Title</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Subject</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Dept</th>
                    <th className="text-left px-5 py-3 text-gray-500 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.recentExams.map((e, i) => (
                    <tr key={i} className="hover:bg-[#F5F7FA]">
                      <td className="px-5 py-3 font-medium text-[#142B4A]">{e.title}</td>
                      <td className="px-5 py-3 text-gray-600">{e.subject}</td>
                      <td className="px-5 py-3"><span className="bg-[#142B4A]/10 text-[#142B4A] px-2.5 py-1 rounded-full text-xs font-medium">{e.dept_code}</span></td>
                      <td className="px-5 py-3 text-gray-600">{new Date(e.exam_date).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {data.recentExams.length === 0 && <p className="text-center text-gray-400 py-6">No exams</p>}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
