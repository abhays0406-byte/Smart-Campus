import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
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

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token')
  return token ? children : <Navigate to="/login" />
}

const RoleRoute = ({ children, roles }) => {
  const token = localStorage.getItem('token')
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  if (!token) return <Navigate to="/login" />
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" />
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
        <Route path="/timetable" element={<PrivateRoute><Timetable /></PrivateRoute>} />
        <Route path="/courses" element={<PrivateRoute><Courses /></PrivateRoute>} />
        <Route path="/exams" element={<PrivateRoute><Examinations /></PrivateRoute>} />
        <Route path="/fees" element={<PrivateRoute><Fees /></PrivateRoute>} />
        <Route path="/notices" element={<PrivateRoute><Notices /></PrivateRoute>} />
        <Route path="/reports" element={<PrivateRoute><Reports /></PrivateRoute>} />
        <Route path="/settings" element={<PrivateRoute><Settings /></PrivateRoute>} />
        <Route path="/student-portal" element={<RoleRoute roles={['student']}><StudentPortal /></RoleRoute>} />
        <Route path="/teacher-portal" element={<RoleRoute roles={['teacher']}><TeacherPortal /></RoleRoute>} />
        <Route path="/hod-portal" element={<RoleRoute roles={['hod']}><HODPortal /></RoleRoute>} />
        <Route path="/parent-portal" element={<RoleRoute roles={['parent']}><ParentPortal /></RoleRoute>} />
        <Route path="/director" element={<RoleRoute roles={['director']}><DirectorDashboard /></RoleRoute>} />
        <Route path="/dean" element={<RoleRoute roles={['dean']}><DeanDashboard /></RoleRoute>} />
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  )
}
