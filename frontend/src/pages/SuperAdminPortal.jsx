import { useState, useEffect } from 'react'
import MainLayout from '../layouts/MainLayout'
import API from '../services/api'
import {
  BarChart2, Users, ShieldCheck, Landmark, Building2, UserCog,
  BookOpen, IndianRupee, FileCheck, Bell, FileSpreadsheet,
  Settings, BellRing, UserCircle, Sparkles, Layers
} from 'lucide-react'
import SmartCampusAIHub from '../components/ai/SmartCampusAIHub'
import SmartCampusHubTab from '../components/campus/SmartCampusHubTab'
import SuperAdminOverviewTab from '../components/superadmin/SuperAdminOverviewTab'
import SuperAdminUsersTab from '../components/superadmin/SuperAdminUsersTab'
import SuperAdminRolesTab from '../components/superadmin/SuperAdminRolesTab'
import SuperAdminInstitutionTab from '../components/superadmin/SuperAdminInstitutionTab'
import SuperAdminLeadershipTab from '../components/superadmin/SuperAdminLeadershipTab'
import SuperAdminAcademicsFinanceTab from '../components/superadmin/SuperAdminAcademicsFinanceTab'
import SuperAdminApprovalsTab from '../components/superadmin/SuperAdminApprovalsTab'
import SuperAdminReportsTab from '../components/superadmin/SuperAdminReportsTab'
import SuperAdminSettingsTab from '../components/superadmin/SuperAdminSettingsTab'
import SuperAdminProfileTab from '../components/superadmin/SuperAdminProfileTab'
import Notices from './Notices'
import StudentNotificationsCard from '../components/student/StudentNotificationsCard'

const tabs = [
  { key: 'dashboard', label: 'Dashboard', icon: BarChart2 },
  { key: 'users', label: 'User Management', icon: Users },
  { key: 'roles', label: 'Roles & Permissions', icon: ShieldCheck },
  { key: 'institution', label: 'Institution', icon: Landmark },
  { key: 'departments', label: 'Departments', icon: Building2 },
  { key: 'leadership', label: 'Leadership & Staff', icon: UserCog },
  { key: 'academics', label: 'Academics', icon: BookOpen },
  { key: 'finance', label: 'Finance', icon: IndianRupee },
  { key: 'approvals', label: 'Approvals', icon: FileCheck },
  { key: 'notices', label: 'Notices', icon: Bell },
  { key: 'reports', label: 'Reports', icon: FileSpreadsheet },
  { key: 'settings', label: 'System Settings', icon: Settings },
  { key: 'notifications', label: 'Notifications', icon: BellRing },
  { key: 'profile', label: 'Profile', icon: UserCircle },
  { key: 'ai', label: 'AI Assistant', icon: Sparkles },
  { key: 'campus_hub', label: 'Campus Hub', icon: Layers },
]

export default function SuperAdminPortal() {
  const [tab, setTab] = useState('dashboard')
  const [dashData, setDashData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadDash = async () => {
      setLoading(true)
      setError('')
      try {
        const res = await API.get('/super-admin/dashboard')
        setDashData(res.data)
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load Super Admin dashboard')
      } finally {
        setLoading(false)
      }
    }
    loadDash()
  }, [])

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
              {key === 'approvals' && (dashData?.stats?.pending_approvals || 0) > 0 && (
                <span className="ml-1 bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                  {dashData.stats.pending_approvals}
                </span>
              )}
              {key === 'notifications' && (dashData?.stats?.unread_notifications || 0) > 0 && (
                <span className="ml-1 bg-[#7B1113] text-white text-[10px] px-1.5 py-0.5 rounded-full">
                  {dashData.stats.unread_notifications}
                </span>
              )}
            </button>
          ))}
        </div>

        {tab === 'dashboard' && (
          <SuperAdminOverviewTab dashData={dashData} loading={loading} error={error} onNavigate={setTab} />
        )}
        {tab === 'users' && <SuperAdminUsersTab />}
        {tab === 'roles' && <SuperAdminRolesTab />}
        {tab === 'institution' && <SuperAdminInstitutionTab mode="institution" />}
        {tab === 'departments' && <SuperAdminInstitutionTab mode="departments" />}
        {tab === 'leadership' && <SuperAdminLeadershipTab />}
        {tab === 'academics' && <SuperAdminAcademicsFinanceTab mode="academics" />}
        {tab === 'finance' && <SuperAdminAcademicsFinanceTab mode="finance" />}
        {tab === 'approvals' && <SuperAdminApprovalsTab />}
        {tab === 'notices' && <Notices />}
        {tab === 'reports' && <SuperAdminReportsTab />}
        {tab === 'settings' && <SuperAdminSettingsTab />}
        {tab === 'notifications' && (
          <>
            <h1 className="text-2xl font-bold text-[#142B4A] mb-6">Notifications</h1>
            <StudentNotificationsCard />
          </>
        )}
        {tab === 'profile' && <SuperAdminProfileTab />}
        {tab === 'ai' && <SmartCampusAIHub role="super_admin" />}
        {tab === 'campus_hub' && <SmartCampusHubTab role="super_admin" />}
      </main>
    </MainLayout>
  )
}
