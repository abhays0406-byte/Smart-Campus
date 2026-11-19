import { useState, useEffect } from 'react'
import Sidebar from '../layouts/Sidebar'
import Navbar from '../layouts/Navbar'
import StatCard from '../components/StatCard'
import AttendanceChart from '../components/AttendanceChart'
import DepartmentChart from '../components/DepartmentChart'
import RecentActivity from '../components/RecentActivity'
import { Users, GraduationCap, TrendingUp, IndianRupee } from 'lucide-react'
import API from '../services/api'

export default function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const [stats, setStats] = useState({
    total_students: 0, total_teachers: 0, fees_collected: 0, attendance_percentage: 0
  })

  useEffect(() => {
    API.get('/stats').then(r => setStats(r.data)).catch(() => {})
  }, [])

  return (
    <div className="flex h-screen bg-[#F5F7FA] overflow-hidden">
      <Sidebar open={sidebarOpen} />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar onToggle={() => setSidebarOpen(!sidebarOpen)} user={user} />
        <main className="flex-1 overflow-y-auto p-6">

          <div className="mb-6">
            <h1 className="text-2xl font-bold text-[#142B4A]">Dashboard</h1>
            <p className="text-gray-500 text-sm mt-0.5">Welcome back, {user.name || 'Admin'}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
            <StatCard title="Total Students" value={stats.total_students} icon={GraduationCap} color="bg-[#142B4A]" />
            <StatCard title="Total Teachers" value={stats.total_teachers} icon={Users} color="bg-[#14B8A6]" />
            <StatCard title="Attendance (30d)" value={`${stats.attendance_percentage}%`} icon={TrendingUp} color="bg-[#F59E0B]" />
            <StatCard title="Fees Collected" value={`₹${Number(stats.fees_collected).toLocaleString()}`} icon={IndianRupee} color="bg-[#16A34A]" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
            <AttendanceChart />
            <DepartmentChart />
          </div>

          <RecentActivity />
        </main>
      </div>
    </div>
  )
}
