import { useCallback, useEffect, useMemo, useState } from 'react'
import API from '../services/api'
import { NotificationsContext } from './useNotifications'

function sortNewestFirst(rows) {
  if (!Array.isArray(rows)) return []
  return [...rows].sort((a, b) => {
    const ta = a?.created_at ? Date.parse(a.created_at) : 0
    const tb = b?.created_at ? Date.parse(b.created_at) : 0
    const timeDiff = (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta)
    if (timeDiff !== 0) return timeDiff
    return (Number(b?.id) || 0) - (Number(a?.id) || 0)
  })
}

export default function NotificationsProvider({ children }) {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')))
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [markingId, setMarkingId] = useState(null)
  const [markingAll, setMarkingAll] = useState(false)

  const refresh = useCallback(async () => {
    if (!localStorage.getItem('token')) {
      setNotifications([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await API.get('/notifications')
      setNotifications(sortNewestFirst(res.data))
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load notifications')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!localStorage.getItem('token')) return
    let active = true
    API.get('/notifications')
      .then(res => {
        if (!active) return
        setNotifications(sortNewestFirst(res.data))
        setError('')
      })
      .catch(err => {
        if (!active) return
        setError(err.response?.data?.message || 'Could not load notifications')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const markAsRead = useCallback(async (id) => {
    if (!id || markingId === id) return false
    setMarkingId(id)
    setActionError('')
    try {
      await API.patch(`/notifications/${id}/read`)
      setNotifications(prev => prev.map(n => (n.id === id ? { ...n, is_read: true } : n)))
      return true
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to mark notification as read')
      return false
    } finally {
      setMarkingId(curr => (curr === id ? null : curr))
    }
  }, [markingId])

  const markAllAsRead = useCallback(async () => {
    if (markingAll) return false
    setMarkingAll(true)
    setActionError('')
    try {
      await API.patch('/notifications/read-all')
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
      return true
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to mark all notifications as read')
      return false
    } finally {
      setMarkingAll(false)
    }
  }, [markingAll])

  const unreadCount = useMemo(
    () => notifications.filter(n => !n.is_read).length,
    [notifications]
  )

  const value = useMemo(() => ({
    notifications,
    unreadCount,
    loading,
    error,
    actionError,
    markingId,
    markingAll,
    refresh,
    markAsRead,
    markAllAsRead,
    clearActionError: () => setActionError(''),
  }), [notifications, unreadCount, loading, error, actionError, markingId, markingAll, refresh, markAsRead, markAllAsRead])

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  )
}
