import { useState, useEffect } from 'react'
import MainLayout from '../layouts/MainLayout'
import API from '../services/api'
import {
  BarChart2, Building2, UserCheck, Users, GraduationCap,
  BookOpen, FileText, Calendar, FileCheck, Bell,
  FileSpreadsheet, BellRing, UserCircle, Sparkles, Layers
} from 'lucide-react'
import SmartCampusAIHub from '../components/ai/SmartCampusAIHub'
import SmartCampusHubTab from '../components/campus/SmartCampusHubTab'
import DeanDashboardTab from '../components/dean/DeanDashboardTab'
import DeanDepartmentsTab from '../components/dean/DeanDepartmentsTab'
import DeanHODsTab from '../components/dean/DeanHODsTab'
import DeanFacultyTab from '../components/dean/DeanFacultyTab'
import DeanStudentsTab from '../components/dean/DeanStudentsTab'
import DeanAcademicsTab from '../components/dean/DeanAcademicsTab'
import DeanExamsTab from '../components/dean/DeanExamsTab'
import DeanTimetableTab from '../components/dean/DeanTimetableTab'
import DeanLeavesTab from '../components/dean/DeanLeavesTab'
import DeanReportsTab from '../components/dean/DeanReportsTab'
import DeanProfileTab from '../components/dean/DeanProfileTab'
import Notices from './Notices'
import StudentNotificationsCard from '../components/student/StudentNotificationsCard'

const tabs = [
  { key: 'dashboard', label: 'Dashboard', icon: BarChart2 },
  { key: 'departments', label: 'Departments', icon: Building2 },
  { key: 'hods', label: 'HODs', icon: UserCheck },
  { key: 'faculty', label: 'Faculty', icon: Users },
  { key: 'students', label: 'Students', icon: GraduationCap },
  { key: 'academics', label: 'Academics', icon: BookOpen },
  { key: 'exams', label: 'Examinations', icon: FileText },
  { key: 'timetable', label: 'Timetable', icon: Calendar },
  { key: 'leaves', label: 'Leaves & Approvals', icon: FileCheck },
  { key: 'notices', label: 'Notices', icon: Bell },
  { key: 'reports', label: 'Reports', icon: FileSpreadsheet },
  { key: 'notifications', label: 'Notifications', icon: BellRing },
  { key: 'profile', label: 'Profile', icon: UserCircle },
  { key: 'ai', label: 'AI Assistant', icon: Sparkles },
  { key: 'campus_hub', label: 'Campus Hub', icon: Layers },
]

export default function DeanDashboard() {
  const [dashData, setDashData] = useState(null)
  const [tab, setTab] = useState('dashboard')
  const [error, setError] = useState('')

  useEffect(() => {
    API.get('/dean/dashboard')
      .then((res) => setDashData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load Dean Portal'))
  }, [])

  if (error) {
    return (
      <MainLayout>
        <div className="p-6 text-center text-red-600 font-medium">{error}</div>
      </MainLayout>
    )
  }

  if (!dashData) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#F5F7FA]">
        <div className="text-[#7B1113] font-medium">Loading...</div>
      </div>
    )
  }

  const departments = dashData.departments || []

  return (
    <MainLayout>
      <main className="p-4 sm:p-6">
        <div className="flex gap-1 mb-6 bg-white rounded-xl shadow-sm p-1.5 overflow-x-auto">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors flex-shrink-0 ${
                tab === key ? 'bg-[#7B1113] text-white' : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              <Icon size={14} />
              {label}
              {key === 'leaves' && (dashData?.stats?.pending_approvals_count || 0) > 0 && (
                <span className="ml-1 bg-[#B5541A] text-white text-[10px] px-1.5 py-0.5 rounded-full">
                  {dashData.stats.pending_approvals_count}
                </span>
              )}
            </button>
          ))}
        </div>

        {tab === 'dashboard' && <DeanDashboardTab dashData={dashData} />}
        {tab === 'departments' && <DeanDepartmentsTab />}
        {tab === 'hods' && <DeanHODsTab />}
        {tab === 'faculty' && <DeanFacultyTab departments={departments} />}
        {tab === 'students' && <DeanStudentsTab departments={departments} />}
        {tab === 'academics' && <DeanAcademicsTab />}
        {tab === 'exams' && <DeanExamsTab departments={departments} />}
        {tab === 'timetable' && <DeanTimetableTab departments={departments} />}
        {tab === 'leaves' && <DeanLeavesTab departments={departments} />}
        {tab === 'notices' && <Notices />}
        {tab === 'reports' && <DeanReportsTab departments={departments} />}
        {tab === 'notifications' && (
          <>
            <h1 className="text-2xl font-bold text-[#7B1113] mb-6">Notifications</h1>
            <StudentNotificationsCard />
          </>
        )}
        {tab === 'profile' && <DeanProfileTab />}
        {tab === 'ai' && <SmartCampusAIHub role="dean" />}
        {tab === 'campus_hub' && <SmartCampusHubTab role="dean" />}
      </main>
    </MainLayout>
  )
}
