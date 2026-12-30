import { useState, useEffect } from 'react'
import MainLayout from '../layouts/MainLayout'
import API from '../services/api'
import {
  BarChart2, Building2, ShieldCheck, Users, GraduationCap,
  BookOpen, ClipboardList, IndianRupee, Server, FileCheck,
  Bell, FileSpreadsheet, BellRing, UserCircle, Sparkles, Layers
} from 'lucide-react'
import SmartCampusAIHub from '../components/ai/SmartCampusAIHub'
import SmartCampusHubTab from '../components/campus/SmartCampusHubTab'
import DirectorOverviewTab from '../components/director/DirectorOverviewTab'
import DirectorDepartmentsTab from '../components/director/DirectorDepartmentsTab'
import DirectorLeadershipTab from '../components/director/DirectorLeadershipTab'
import DirectorPeopleTab from '../components/director/DirectorPeopleTab'
import DirectorAcademicsExamsTab from '../components/director/DirectorAcademicsExamsTab'
import DirectorAttendanceTab from '../components/director/DirectorAttendanceTab'
import DirectorFinanceTab from '../components/director/DirectorFinanceTab'
import DirectorInfraTab from '../components/director/DirectorInfraTab'
import DirectorApprovalsTab from '../components/director/DirectorApprovalsTab'
import DirectorReportsTab from '../components/director/DirectorReportsTab'
import DirectorProfileTab from '../components/director/DirectorProfileTab'
import Notices from './Notices'
import StudentNotificationsCard from '../components/student/StudentNotificationsCard'

const tabs = [
  { key: 'dashboard', label: 'Dashboard', icon: BarChart2 },
  { key: 'departments', label: 'Departments', icon: Building2 },
  { key: 'leadership', label: 'Deans & HODs', icon: ShieldCheck },
  { key: 'faculty', label: 'Faculty', icon: Users },
  { key: 'students', label: 'Students', icon: GraduationCap },
  { key: 'academics', label: 'Academics & Exams', icon: BookOpen },
  { key: 'attendance', label: 'Attendance', icon: ClipboardList },
  { key: 'finance', label: 'Finance & Fees', icon: IndianRupee },
  { key: 'infrastructure', label: 'Infrastructure', icon: Server },
  { key: 'approvals', label: 'Approvals', icon: FileCheck },
  { key: 'notices', label: 'Notices', icon: Bell },
  { key: 'reports', label: 'Reports', icon: FileSpreadsheet },
  { key: 'notifications', label: 'Notifications', icon: BellRing },
  { key: 'profile', label: 'Profile', icon: UserCircle },
  { key: 'ai', label: 'AI Assistant', icon: Sparkles },
  { key: 'campus_hub', label: 'Campus Hub', icon: Layers },
]

export default function DirectorDashboard() {
  const [dashData, setDashData] = useState(null)
  const [tab, setTab] = useState('dashboard')
  const [error, setError] = useState('')

  useEffect(() => {
    API.get('/director/dashboard')
      .then((res) => setDashData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load Director Portal'))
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
        <div className="text-[#142B4A] font-medium">Loading...</div>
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
                tab === key ? 'bg-[#142B4A] text-white' : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              <Icon size={14} />
              {label}
              {key === 'approvals' && (dashData?.stats?.pending_approvals_count || 0) > 0 && (
                <span className="ml-1 bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                  {dashData.stats.pending_approvals_count}
                </span>
              )}
            </button>
          ))}
        </div>

        {tab === 'dashboard' && <DirectorOverviewTab dashData={dashData} />}
        {tab === 'departments' && <DirectorDepartmentsTab />}
        {tab === 'leadership' && <DirectorLeadershipTab />}
        {tab === 'faculty' && <DirectorPeopleTab departments={departments} mode="faculty" />}
        {tab === 'students' && <DirectorPeopleTab departments={departments} mode="students" />}
        {tab === 'academics' && <DirectorAcademicsExamsTab />}
        {tab === 'attendance' && <DirectorAttendanceTab />}
        {tab === 'finance' && <DirectorFinanceTab />}
        {tab === 'infrastructure' && <DirectorInfraTab />}
        {tab === 'approvals' && <DirectorApprovalsTab />}
        {tab === 'notices' && <Notices />}
        {tab === 'reports' && <DirectorReportsTab />}
        {tab === 'notifications' && (
          <>
            <h1 className="text-2xl font-bold text-[#142B4A] mb-6">Notifications</h1>
            <StudentNotificationsCard />
          </>
        )}
        {tab === 'profile' && <DirectorProfileTab />}
        {tab === 'ai' && <SmartCampusAIHub role="director" />}
        {tab === 'campus_hub' && <SmartCampusHubTab role="director" />}
      </main>
    </MainLayout>
  )
}
