import { useState, useEffect } from 'react'
import MainLayout from '../layouts/MainLayout'
import API from '../services/api'
import {
  BarChart2, Users, GraduationCap, ClipboardList, BookOpen,
  FileText, Calendar, FileCheck, Bell, FileSpreadsheet, BellRing, UserCircle, Sparkles, Layers
} from 'lucide-react'
import SmartCampusAIHub from '../components/ai/SmartCampusAIHub'
import SmartCampusHubTab from '../components/campus/SmartCampusHubTab'
import HODDashboardTab from '../components/hod/HODDashboardTab'
import HODFacultyTab from '../components/hod/HODFacultyTab'
import HODStudentsTab from '../components/hod/HODStudentsTab'
import HODAttendanceTab from '../components/hod/HODAttendanceTab'
import HODAcademicsTab from '../components/hod/HODAcademicsTab'
import HODExamsTab from '../components/hod/HODExamsTab'
import HODTimetableTab from '../components/hod/HODTimetableTab'
import HODLeavesTab from '../components/hod/HODLeavesTab'
import HODReportsTab from '../components/hod/HODReportsTab'
import HODProfileTab from '../components/hod/HODProfileTab'
import Notices from './Notices'
import StudentNotificationsCard from '../components/student/StudentNotificationsCard'

const tabs = [
  { key: 'dashboard', label: 'Dashboard', icon: BarChart2 },
  { key: 'faculty', label: 'Faculty', icon: Users },
  { key: 'students', label: 'Students', icon: GraduationCap },
  { key: 'attendance', label: 'Attendance', icon: ClipboardList },
  { key: 'academics', label: 'Academics', icon: BookOpen },
  { key: 'exams', label: 'Examinations', icon: FileText },
  { key: 'timetable', label: 'Timetable', icon: Calendar },
  { key: 'leaves', label: 'Leave Management', icon: FileCheck },
  { key: 'notices', label: 'Notices', icon: Bell },
  { key: 'reports', label: 'Reports', icon: FileSpreadsheet },
  { key: 'notifications', label: 'Notifications', icon: BellRing },
  { key: 'profile', label: 'Profile', icon: UserCircle },
  { key: 'ai', label: 'AI Assistant', icon: Sparkles },
  { key: 'campus_hub', label: 'Campus Hub', icon: Layers },
]

export default function HODPortal() {
  const [portalData, setPortalData] = useState(null)
  const [dashData, setDashData] = useState(null)
  const [tab, setTab] = useState('dashboard')
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([API.get('/portal/hod'), API.get('/hod/dashboard')])
      .then(([pRes, dRes]) => {
        setPortalData(pRes.data)
        setDashData(dRes.data)
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to load HOD Portal')
      })
  }, [])

  if (error) {
    return (
      <MainLayout>
        <div className="p-6 text-center text-red-600 font-medium">{error}</div>
      </MainLayout>
    )
  }

  if (!portalData) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#F5F7FA]">
        <div className="text-[#142B4A] font-medium">Loading...</div>
      </div>
    )
  }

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
              {key === 'leaves' && (dashData?.stats?.pending_leaves_count || 0) > 0 && (
                <span className="ml-1 bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                  {dashData.stats.pending_leaves_count}
                </span>
              )}
            </button>
          ))}
        </div>

        {tab === 'dashboard' && <HODDashboardTab portalData={portalData} dashData={dashData} />}
        {tab === 'faculty' && <HODFacultyTab />}
        {tab === 'students' && <HODStudentsTab />}
        {tab === 'attendance' && <HODAttendanceTab />}
        {tab === 'academics' && <HODAcademicsTab />}
        {tab === 'exams' && <HODExamsTab />}
        {tab === 'timetable' && <HODTimetableTab />}
        {tab === 'leaves' && <HODLeavesTab />}
        {tab === 'notices' && <Notices />}
        {tab === 'reports' && <HODReportsTab />}
        {tab === 'notifications' && (
          <>
            <h1 className="text-2xl font-bold text-[#142B4A] mb-6">Notifications</h1>
            <StudentNotificationsCard />
          </>
        )}
        {tab === 'profile' && <HODProfileTab />}
        {tab === 'ai' && <SmartCampusAIHub role="hod" />}
        {tab === 'campus_hub' && <SmartCampusHubTab role="hod" />}
      </main>
    </MainLayout>
  )
}
