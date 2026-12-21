import { useState, useEffect, useCallback } from 'react'
import API from '../services/api'
import { useNotifications } from '../context/useNotifications'
import {
  Plus, Trash2, Pencil, X, Bell, Pin, Search, CheckCheck, Check,
  ChevronLeft, ChevronRight, AlertCircle, Info, CheckCircle2, AlertTriangle
} from 'lucide-react'

const ROLES = ['all', 'student', 'teacher', 'parent', 'hod', 'dean', 'director']
const CATEGORIES = ['general', 'academic', 'exam', 'event', 'urgent']
const PUBLISHERS = ['super_admin', 'college_admin', 'director', 'dean', 'hod', 'teacher']
const INSTITUTIONAL_MANAGERS = ['super_admin', 'college_admin', 'director', 'dean']

const CATEGORY_BADGE = {
  general: 'bg-gray-100 text-gray-700',
  academic: 'bg-blue-100 text-blue-700',
  exam: 'bg-purple-100 text-purple-700',
  event: 'bg-teal-100 text-teal-700',
  urgent: 'bg-red-100 text-red-700',
}

const ROLE_BADGE = {
  all: 'bg-gray-100 text-gray-600',
  student: 'bg-orange-100 text-orange-700',
  teacher: 'bg-green-100 text-green-700',
  parent: 'bg-pink-100 text-pink-700',
  hod: 'bg-cyan-100 text-cyan-700',
  dean: 'bg-teal-100 text-teal-700',
  director: 'bg-purple-100 text-purple-700',
}

const NOTIF_ICON = {
  info: Info,
  warning: AlertTriangle,
  success: CheckCircle2,
  error: AlertCircle,
}

const NOTIF_BADGE = {
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  error: 'bg-red-50 text-red-700 border-red-200',
}

const EMPTY_FORM = {
  title: '',
  content: '',
  category: 'general',
  target_role: 'all',
  department_id: '',
  semester: '',
  section: '',
  expires_at: '',
  is_pinned: false,
}

export default function Notices() {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const { markAsRead, markAllAsRead, unreadCount } = useNotifications()

  const [activeTab, setActiveTab] = useState('notices')

  // Notices state
  const [notices, setNotices] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [viewerDeptId, setViewerDeptId] = useState(user?.department_id ?? null)

  // Modal state
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [detailNotice, setDetailNotice] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  // Notification History state
  const [notifItems, setNotifItems] = useState([])
  const [notifLoading, setNotifLoading] = useState(false)
  const [notifError, setNotifError] = useState('')
  const [notifPage, setNotifPage] = useState(1)
  const [notifTotalPages, setNotifTotalPages] = useState(1)
  const [notifReadFilter, setNotifReadFilter] = useState('')
  const [notifTypeFilter, setNotifTypeFilter] = useState('')

  const canPublish = PUBLISHERS.includes(user?.role)
  const isDeptLocked = user?.role === 'hod' || user?.role === 'teacher'

  const canModifyNotice = (n) => {
    if (!canPublish) return false
    if (INSTITUTIONAL_MANAGERS.includes(user?.role)) return true
    if (user?.role === 'hod') return Boolean(viewerDeptId) && n.department_id === viewerDeptId
    if (user?.role === 'teacher') return n.created_by === user?.id && (!viewerDeptId || n.department_id === viewerDeptId)
    return false
  }

  useEffect(() => {
    API.get('/students/departments').then(r => setDepartments(r.data || [])).catch(() => {})
  }, [])

  const fetchNotices = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = { page, limit: 10 }
      if (search.trim()) params.search = search.trim()
      if (categoryFilter) params.category = categoryFilter
      if (roleFilter) params.target_role = roleFilter
      const res = await API.get('/notices', { params })
      const data = res.data
      if (Array.isArray(data)) {
        setNotices(data)
        setTotal(data.length)
        setTotalPages(1)
      } else {
        setNotices(data.notices || [])
        setTotal(data.total || 0)
        setTotalPages(data.totalPages || 1)
        if (data.viewer_department_id !== undefined) {
          setViewerDeptId(data.viewer_department_id)
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load notices')
    } finally {
      setLoading(false)
    }
  }, [page, search, categoryFilter, roleFilter])

  useEffect(() => {
    if (activeTab === 'notices') fetchNotices()
  }, [activeTab, fetchNotices])

  const fetchNotificationHistory = useCallback(async () => {
    setNotifLoading(true)
    setNotifError('')
    try {
      const params = { page: notifPage, limit: 10 }
      if (notifReadFilter !== '') params.is_read = notifReadFilter
      if (notifTypeFilter) params.type = notifTypeFilter
      const res = await API.get('/notifications', { params })
      const data = res.data
      if (Array.isArray(data)) {
        setNotifItems(data)
        setNotifTotalPages(1)
      } else {
        setNotifItems(data.notifications || [])
        setNotifTotalPages(data.totalPages || 1)
      }
    } catch (err) {
      setNotifError(err.response?.data?.message || 'Failed to load notification history')
    } finally {
      setNotifLoading(false)
    }
  }, [notifPage, notifReadFilter, notifTypeFilter])

  useEffect(() => {
    if (activeTab === 'notifications') fetchNotificationHistory()
  }, [activeTab, fetchNotificationHistory])

  const openCreateModal = () => {
    setEditingId(null)
    setForm({
      ...EMPTY_FORM,
      department_id: isDeptLocked && user?.department_id ? String(user.department_id) : '',
    })
    setFormError('')
    setShowModal(true)
  }

  const openEditModal = (n) => {
    setEditingId(n.id)
    setForm({
      title: n.title || '',
      content: n.content || '',
      category: n.category || 'general',
      target_role: n.target_role || 'all',
      department_id: n.department_id ? String(n.department_id) : '',
      semester: n.semester ? String(n.semester) : '',
      section: n.section || '',
      expires_at: n.expires_at ? new Date(n.expires_at).toISOString().slice(0, 16) : '',
      is_pinned: Boolean(n.is_pinned),
    })
    setFormError('')
    setShowModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setFormError('')
    setSubmitting(true)
    try {
      const payload = {
        title: form.title,
        content: form.content,
        category: form.category,
        target_role: form.target_role,
        department_id: form.department_id ? Number(form.department_id) : null,
        semester: form.semester ? Number(form.semester) : null,
        section: form.section.trim() || null,
        expires_at: form.expires_at || null,
        is_pinned: form.is_pinned,
      }
      if (editingId) {
        await API.patch(`/notices/${editingId}`, payload)
      } else {
        await API.post('/notices', payload)
      }
      setShowModal(false)
      setEditingId(null)
      setForm(EMPTY_FORM)
      fetchNotices()
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save notice')
    } finally {
      setSubmitting(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await API.delete(`/notices/${deleteTarget.id}`)
      setDeleteTarget(null)
      fetchNotices()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete notice')
      setDeleteTarget(null)
    }
  }

  const handleMarkOneRead = async (id) => {
    const ok = await markAsRead(id)
    if (ok) {
      setNotifItems(prev => prev.map(n => (n.id === id ? { ...n, is_read: true } : n)))
    }
  }

  const handleMarkAllRead = async () => {
    const ok = await markAllAsRead()
    if (ok) {
      setNotifItems(prev => prev.map(n => ({ ...n, is_read: true })))
    }
  }

  return (
    <main className="p-4 sm:p-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#7B1113]">Communication Centre</h1>
          <p className="text-gray-500 text-sm mt-0.5">Announcements, notices, and notification history</p>
        </div>
        {canPublish && activeTab === 'notices' && (
          <button
            onClick={openCreateModal}
            className="flex items-center justify-center gap-2 bg-[#7B1113] hover:bg-[#5f0d0f] text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus size={16} /> New Notice
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 mb-6">
        <button
          onClick={() => setActiveTab('notices')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'notices'
              ? 'border-[#7B1113] text-[#7B1113]'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Notices ({total})
        </button>
        <button
          onClick={() => setActiveTab('notifications')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'notifications'
              ? 'border-[#7B1113] text-[#7B1113]'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Notification History
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 text-xs rounded-full bg-[#B5541A] text-white">{unreadCount}</span>
          )}
        </button>
      </div>

      {activeTab === 'notices' ? (
        <>
          {/* Filters */}
          <div className="bg-white rounded-xl shadow-sm p-4 mb-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="relative sm:col-span-2">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1) }}
                placeholder="Search notices..."
                className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={e => { setCategoryFilter(e.target.value); setPage(1) }}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map(c => <option key={c} value={c} className="capitalize">{c}</option>)}
            </select>
            <select
              value={roleFilter}
              onChange={e => { setRoleFilter(e.target.value); setPage(1) }}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]"
            >
              <option value="">All Roles</option>
              {ROLES.map(r => <option key={r} value={r} className="capitalize">{r}</option>)}
            </select>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-4 text-sm">{error}</div>
          )}

          {loading ? (
            <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-400">Loading notices...</div>
          ) : notices.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-400">No notices found</div>
          ) : (
            <div className="space-y-4">
              {notices.map(n => {
                const isExpired = n.expires_at && new Date(n.expires_at) <= new Date()
                return (
                  <div key={n.id} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-[#7B1113]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                          {n.is_pinned ? <Pin size={16} className="text-[#B5541A]" /> : <Bell size={16} className="text-[#7B1113]" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <button
                              onClick={() => setDetailNotice(n)}
                              className="font-semibold text-[#142B4A] hover:text-[#7B1113] text-left break-words"
                            >
                              {n.title}
                            </button>
                            {n.is_pinned && (
                              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[#B5541A]/15 text-[#B5541A]">Pinned</span>
                            )}
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${CATEGORY_BADGE[n.category] || CATEGORY_BADGE.general}`}>
                              {n.category || 'general'}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${ROLE_BADGE[n.target_role] || ROLE_BADGE.all}`}>
                              {n.target_role}
                            </span>
                            {n.dept_code && (
                              <span className="bg-[#142B4A]/10 text-[#142B4A] px-2 py-0.5 rounded-full text-xs font-medium">{n.dept_code}</span>
                            )}
                            {n.semester && (
                              <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full text-xs font-medium">Sem {n.semester}</span>
                            )}
                            {n.section && (
                              <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full text-xs font-medium">Sec {n.section}</span>
                            )}
                            {isExpired && (
                              <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full text-xs font-medium">Expired</span>
                            )}
                          </div>
                          <p className="text-gray-600 text-sm line-clamp-2">{n.content}</p>
                          <p className="text-gray-400 text-xs mt-2">
                            By {n.created_by_name} · {new Date(n.created_at).toLocaleDateString()}
                            {n.expires_at ? ` · Expires ${new Date(n.expires_at).toLocaleDateString()}` : ''}
                          </p>
                        </div>
                      </div>
                      {canModifyNotice(n) && (
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <button
                            onClick={() => openEditModal(n)}
                            title="Edit notice"
                            className="text-gray-400 hover:text-[#142B4A] transition-colors p-1"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(n)}
                            title="Delete notice"
                            className="text-gray-400 hover:text-red-500 transition-colors p-1"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <p className="text-xs text-gray-500">Page {page} of {totalPages}</p>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  className="p-2 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  className="p-2 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        /* Notification History Tab */
        <div>
          <div className="bg-white rounded-xl shadow-sm p-4 mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={notifReadFilter}
                onChange={e => { setNotifReadFilter(e.target.value); setNotifPage(1) }}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]"
              >
                <option value="">All Status</option>
                <option value="false">Unread</option>
                <option value="true">Read</option>
              </select>
              <select
                value={notifTypeFilter}
                onChange={e => { setNotifTypeFilter(e.target.value); setNotifPage(1) }}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]"
              >
                <option value="">All Types</option>
                <option value="info">Info</option>
                <option value="warning">Warning</option>
                <option value="success">Success</option>
                <option value="error">Error</option>
              </select>
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="flex items-center gap-1.5 text-sm font-medium text-[#7B1113] hover:text-[#B5541A]"
              >
                <CheckCheck size={16} /> Mark all as read
              </button>
            )}
          </div>

          {notifError && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-4 text-sm">{notifError}</div>
          )}

          {notifLoading ? (
            <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-400">Loading notifications...</div>
          ) : notifItems.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-400">No notifications found</div>
          ) : (
            <div className="space-y-3">
              {notifItems.map(item => {
                const Icon = NOTIF_ICON[item.type] || Info
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-4 flex items-start justify-between gap-3 ${
                      item.is_read ? 'bg-white border-gray-100' : 'bg-amber-50/40 border-[#B5541A]/30'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className={`p-2 rounded-lg border flex-shrink-0 ${NOTIF_BADGE[item.type] || NOTIF_BADGE.info}`}>
                        <Icon size={16} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-sm text-[#142B4A]">{item.title}</h4>
                          {!item.is_read && <span className="w-2 h-2 rounded-full bg-[#B5541A]" />}
                        </div>
                        <p className="text-sm text-gray-600 mt-0.5 break-words">{item.message}</p>
                        <p className="text-xs text-gray-400 mt-1">{new Date(item.created_at).toLocaleString()}</p>
                      </div>
                    </div>
                    {!item.is_read && (
                      <button
                        onClick={() => handleMarkOneRead(item.id)}
                        className="flex items-center gap-1 text-xs font-medium text-[#7B1113] hover:text-[#B5541A] flex-shrink-0"
                      >
                        <Check size={14} /> Mark read
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {notifTotalPages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <p className="text-xs text-gray-500">Page {notifPage} of {notifTotalPages}</p>
              <div className="flex items-center gap-2">
                <button
                  disabled={notifPage <= 1}
                  onClick={() => setNotifPage(p => Math.max(1, p - 1))}
                  className="p-2 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  disabled={notifPage >= notifTotalPages}
                  onClick={() => setNotifPage(p => Math.min(notifTotalPages, p + 1))}
                  className="p-2 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Notice Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 w-full max-w-lg my-8">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-[#7B1113]">{editingId ? 'Edit Notice' : 'New Notice'}</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                <input
                  required
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]"
                  placeholder="Notice title"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
                <textarea
                  required
                  rows={4}
                  value={form.content}
                  onChange={e => setForm({ ...form, content: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A] resize-none"
                  placeholder="Notice content..."
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={e => setForm({ ...form, category: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]"
                  >
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Target Role</label>
                  <select
                    value={form.target_role}
                    onChange={e => setForm({ ...form, target_role: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]"
                  >
                    {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                  <select
                    disabled={isDeptLocked}
                    value={form.department_id}
                    onChange={e => setForm({ ...form, department_id: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm disabled:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-[#B5541A]"
                  >
                    <option value="">All Depts</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.code}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
                  <select
                    value={form.semester}
                    onChange={e => setForm({ ...form, semester: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]"
                  >
                    <option value="">All</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(s => <option key={s} value={s}>Sem {s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Section</label>
                  <input
                    value={form.section}
                    onChange={e => setForm({ ...form, section: e.target.value })}
                    placeholder="e.g. A"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Expires At</label>
                  <input
                    type="datetime-local"
                    value={form.expires_at}
                    onChange={e => setForm({ ...form, expires_at: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B5541A]"
                  />
                </div>
                <label className="flex items-center gap-2 text-sm text-gray-700 pt-5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_pinned}
                    onChange={e => setForm({ ...form, is_pinned: e.target.checked })}
                    className="rounded border-gray-300 text-[#7B1113] focus:ring-[#B5541A]"
                  />
                  Pin notice to top
                </label>
              </div>
              {formError && <p className="text-red-600 text-sm">{formError}</p>}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-lg border border-gray-200 text-sm">Cancel</button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-[#7B1113] hover:bg-[#5f0d0f] text-white text-sm font-medium disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editingId ? 'Update Notice' : 'Publish Notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailNotice && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-lg">
            <div className="flex items-start justify-between gap-3 mb-3">
              <h2 className="text-lg font-bold text-[#142B4A]">{detailNotice.title}</h2>
              <button onClick={() => setDetailNotice(null)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <p className="text-sm text-gray-700 whitespace-pre-wrap mb-4">{detailNotice.content}</p>
            <p className="text-xs text-gray-400">
              Published by {detailNotice.created_by_name} on {new Date(detailNotice.created_at).toLocaleString()}
            </p>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm">
            <h3 className="text-base font-bold text-[#142B4A] mb-2">Delete Notice?</h3>
            <p className="text-sm text-gray-600 mb-5">Are you sure you want to delete "{deleteTarget.title}"?</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteTarget(null)} className="px-4 py-2 rounded-lg border border-gray-200 text-sm">Cancel</button>
              <button onClick={confirmDelete} className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium">Delete</button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
