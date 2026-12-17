import Sidebar from './Sidebar'
import Navbar from './Navbar'
import NotificationsProvider from '../context/NotificationsContext'

export default function MainLayout({ children }) {
  const user = JSON.parse(localStorage.getItem('user') || '{}')

  return (
    <NotificationsProvider>
      <div className="flex flex-col h-screen bg-[#F5F7FA] overflow-hidden">
        <Sidebar />
        <Navbar user={user} />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {children}
        </main>
      </div>
    </NotificationsProvider>
  )
}
