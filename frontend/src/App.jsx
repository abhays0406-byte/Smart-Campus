import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import MainLayout from './layouts/MainLayout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Users from './pages/Users'
import Students from './pages/Students'
import Teachers from './pages/Teachers'
import Attendance from './pages/Attendance'
import Fees from './pages/Fees'
import Timetable from './pages/Timetable'
import Examinations from './pages/Examinations'
import Notices from './pages/Notices'
import Reports from './pages/Reports'
import Settings from './pages/Settings'
import Courses from './pages/Courses'
import ParentPortal from './pages/ParentPortal'
import DeanDashboard from './pages/DeanDashboard'
import DirectorDashboard from './pages/DirectorDashboard'
import StudentPortal from './pages/StudentPortal'
import TeacherPortal from './pages/TeacherPortal'
import HODPortal from './pages/HODPortal'
import SuperAdminPortal from './pages/SuperAdminPortal'

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token')
  return token ? <MainLayout>{children}</MainLayout> : <Navigate to="/login" />
}

const RoleRoute = ({ children, roles }) => {
  const token = localStorage.getItem('token')
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  if (!token) return <Navigate to="/login" />
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" />
  return <MainLayout>{children}</MainLayout>
}

const PortalRoute = ({ children, roles }) => {
  const token = localStorage.getItem('token')
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  if (!token) return <Navigate to="/login" />
  if (roles && !roles.includes(user.role)) return <Navigate to="/login" />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/users" element={<RoleRoute roles={['super_admin','college_admin']}><Users /></RoleRoute>} />
        <Route path="/students" element={<PrivateRoute><Students /></PrivateRoute>} />
        <Route path="/teachers" element={<PrivateRoute><Teachers /></PrivateRoute>} />
        <Route path="/attendance" element={<PrivateRoute><Attendance /></PrivateRoute>} />
        <Route path="/timetable" element={<RoleRoute roles={['super_admin','college_admin','hod']}><Timetable /></RoleRoute>} />
        <Route path="/courses" element={<RoleRoute roles={['super_admin','college_admin']}><Courses /></RoleRoute>} />
        <Route path="/exams" element={<RoleRoute roles={['super_admin','college_admin','hod','teacher']}><Examinations /></RoleRoute>} />
        <Route path="/fees" element={<RoleRoute roles={['super_admin','college_admin','hod']}><Fees /></RoleRoute>} />
        <Route path="/notices" element={<PrivateRoute><Notices /></PrivateRoute>} />
        <Route path="/reports" element={<PrivateRoute><Reports /></PrivateRoute>} />
        <Route path="/settings" element={<PrivateRoute><Settings /></PrivateRoute>} />
        <Route path="/student" element={<PortalRoute roles={['student']}><StudentPortal /></PortalRoute>} />
        <Route path="/teacher" element={<PortalRoute roles={['teacher']}><TeacherPortal /></PortalRoute>} />
        <Route path="/hod" element={<PortalRoute roles={['hod']}><HODPortal /></PortalRoute>} />
        <Route path="/parent" element={<PortalRoute roles={['parent']}><ParentPortal /></PortalRoute>} />
        <Route path="/director" element={<PortalRoute roles={['director']}><DirectorDashboard /></PortalRoute>} />
        <Route path="/dean" element={<PortalRoute roles={['dean']}><DeanDashboard /></PortalRoute>} />
        <Route path="/super-admin" element={<PortalRoute roles={['super_admin']}><SuperAdminPortal /></PortalRoute>} />
        <Route path="/" element={<LandingPage />} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  )
}
