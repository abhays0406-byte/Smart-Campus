import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  CheckCircle,
  XCircle,
  Clock,
  Ban,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  Undo2,
  ShieldCheck,
} from 'lucide-react'
import API from '../../services/api'
import { useNotifications } from '../../context/useNotifications'
import {
  formatShortDate,
  formatDateTime,
  getTodayISO,
  isSafeHttpUrl,
} from './attendanceUtils'

const STATUS_FILTERS = ['all', 'pending', 'approved', 'rejected', 'withdrawn']

const STATUS_META = {
  approved: {
    label: 'Approved',
    pill: 'bg-green-100 text-green-700',
    icon: CheckCircle,
  },
  rejected: {
    label: 'Rejected',
    pill: 'bg-red-100 text-red-600',
    icon: XCircle,
  },
  pending: {
    label: 'Pending',
    pill: 'bg-yellow-100 text-yellow-700',
    icon: Clock,
  },
  withdrawn: {
    label: 'Withdrawn',
    pill: 'bg-gray-100 text-gray-600',
    icon: Ban,
  },
}

export default function ExtraAttendanceTab({ profile, attendance = [], timetable = [], onAdjusted }) {
  const { refresh: refreshNotifications } = useNotifications()
  const semester = profile?.semester || 1
  const todayISO = getTodayISO()

  // Build subject + class_type options from student's actual cohort subjects.
  const subjectOptions = useMemo(() => {
    const map = new Map()
    for (const a of attendance) {
      if (!a.subject) continue
      if (!map.has(a.subject)) map.set(a.subject, new Set())
      map.get(a.subject).add(a.class_type === 'practical' ? 'practical' : 'theory')
    }
    for (const t of timetable) {
      if (!t.subject) continue
      if (!map.has(t.subject)) map.set(t.subject, new Set())
      const isPractical = /-\s*B\d+$/i.test(String(t.section || ''))
      map.get(t.subject).add(isPractical ? 'practical' : 'theory')
    }
    return Array.from(map.entries())
      .map(([subject, types]) => ({ subject, types: Array.from(types) }))
      .sort((a, b) => a.subject.localeCompare(b.subject))
  }, [attendance, timetable])

  const [requests, setRequests] = useState([])
  const [allowance, setAllowance] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const [form, setForm] = useState({
    subject: '',
    class_type: 'theory',
    from_date: '',
    to_date: '',
    no_of_classes: '',
    no_of_days: '',
    reason: '',
    proof_url: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [submitMsg, setSubmitMsg] = useState('')
  const [submitErr, setSubmitErr] = useState('')
  const [withdrawingId, setWithdrawingId] = useState(null)

  const fetchRequests = useCallback(async () => {
    setLoading(true)
    setLoadErr('')
    try {
      const res = await API.get('/portal/student/attendance-requests', {
        params: { include_meta: 'true' },
      })
      const payload = res.data
      if (Array.isArray(payload)) {
        setRequests(payload)
        setAllowance(null)
      } else {
        setRequests(Array.isArray(payload?.requests) ? payload.requests : [])
        setAllowance(payload?.allowance || null)
      }
    } catch (err) {
      setLoadErr(err.response?.data?.message || 'Could not load extra attendance requests')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchRequests()
  }, [fetchRequests])

  const handleSubjectChange = subj => {
    const match = subjectOptions.find(s => s.subject === subj)
    let nextType = form.class_type
    if (match && match.types.length === 1) {
      nextType = match.types[0]
    }
    setForm(f => ({ ...f, subject: subj, class_type: nextType }))
  }

  const handleSubmit = async e => {
    e.preventDefault()
    if (submitting) return
    setSubmitMsg('')
    setSubmitErr('')

    if (!form.subject) return setSubmitErr('Please select a subject.')
    if (!form.from_date || !form.to_date) return setSubmitErr('From Date and To Date are required.')
    if (form.from_date > form.to_date) return setSubmitErr('From Date cannot be after To Date.')
    if (form.from_date > todayISO || form.to_date > todayISO) {
      return setSubmitErr('Future dates are not allowed.')
    }
    const classesNum = parseInt(form.no_of_classes, 10)
    if (!Number.isInteger(classesNum) || classesNum <= 0) {
      return setSubmitErr('Number of classes must be a positive integer.')
    }
    if (allowance && classesNum > allowance.remaining_classes) {
      return setSubmitErr(
        `Requested ${classesNum} classes exceeds your remaining allowance (${allowance.remaining_classes} left out of ${allowance.max_allowed}).`
      )
    }
    if (form.proof_url.trim() && !isSafeHttpUrl(form.proof_url)) {
      return setSubmitErr('Proof URL must start with http:// or https://')
    }

    setSubmitting(true)
    try {
      const res = await API.post('/portal/student/attendance-request', {
        subject: form.subject,
        class_type: form.class_type,
        semester,
        from_date: form.from_date,
        to_date: form.to_date,
        no_of_classes: classesNum,
        no_of_days: form.no_of_days ? parseInt(form.no_of_days, 10) : null,
        reason: form.reason.trim(),
        proof_url: form.proof_url.trim() || null,
      })
      setSubmitMsg(res.data?.message || 'Request submitted successfully!')
      setForm({
        subject: '',
        class_type: 'theory',
        from_date: '',
        to_date: '',
        no_of_classes: '',
        no_of_days: '',
        reason: '',
        proof_url: '',
      })
      await fetchRequests()
      if (onAdjusted) onAdjusted()
    } catch (err) {
      setSubmitErr(err.response?.data?.message || 'Failed to submit request')
    } finally {
      setSubmitting(false)
    }
  }

  const handleWithdraw = async id => {
    if (withdrawingId) return
    setWithdrawingId(id)
    setLoadErr('')
    try {
      await API.patch(`/portal/student/attendance-requests/${id}/withdraw`)
      await fetchRequests()
      refreshNotifications()
      if (onAdjusted) onAdjusted()
    } catch (err) {
      setLoadErr(err.response?.data?.message || 'Failed to withdraw request')
    } finally {
      setWithdrawingId(null)
    }
  }

  const countsByStatus = useMemo(() => {
    const counts = { all: requests.length, pending: 0, approved: 0, rejected: 0, withdrawn: 0 }
    for (const r of requests) {
      if (counts[r.status] !== undefined) counts[r.status] += 1
    }
    return counts
  }, [requests])

  const filteredRequests = useMemo(() => {
    if (statusFilter === 'all') return requests
    return requests.filter(r => r.status === statusFilter)
  }, [requests, statusFilter])

  const maxAllowed = allowance?.max_allowed ?? 0
  const approvedCls = allowance?.approved_classes ?? 0
  const pendingCls = allowance?.pending_classes ?? 0
  const remainingCls = allowance?.remaining_classes ?? 0
  const usedPct = maxAllowed > 0 ? Math.min(100, Math.round(((approvedCls + pendingCls) * 100) / maxAllowed)) : 0

  return (
    <>
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-[#7B1113]">Extra Attendance Request</h1>
        <p className="text-gray-500 text-sm mt-0.5">
          Submit verified medical, event, or official duty absence claims (capped at 15% of Semester {semester} classes).
        </p>
      </div>

      {/* 15% Allowance Progress Banner */}
      <div className="bg-white rounded-xl shadow-sm p-5 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <h2 className="text-sm font-semibold text-[#7B1113] flex items-center gap-2">
            <ShieldCheck size={16} className="text-[#B5541A]" />
            Semester {semester} Extra Attendance Allowance (15% Cap)
          </h2>
          {allowance ? (
            <span className="text-xs font-semibold text-[#142B4A]">
              {remainingCls} of {maxAllowed} classes remaining (Base total: {allowance.total_classes} classes)
            </span>
          ) : (
            <span className="text-xs text-gray-400">Loading allowance...</span>
          )}
        </div>
        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all ${remainingCls === 0 && maxAllowed > 0 ? 'bg-red-500' : 'bg-[#B5541A]'}`}
            style={{ width: `${usedPct}%` }}
          />
        </div>
        {allowance && (
          <div className="flex flex-wrap items-center gap-4 mt-2.5 text-xs text-gray-500">
            <span>Approved: <strong className="text-green-700">{approvedCls}</strong></span>
            <span>Pending: <strong className="text-yellow-700">{pendingCls}</strong></span>
            <span>Remaining: <strong className="text-[#7B1113]">{remainingCls}</strong></span>
            <span>Max Allowed: <strong className="text-[#142B4A]">{maxAllowed}</strong></span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Submission Form */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="font-semibold text-[#7B1113] mb-4">Submit New Request</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1">Subject</label>
                <select
                  required
                  aria-label="Request subject"
                  value={form.subject}
                  onChange={e => handleSubjectChange(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
                >
                  <option value="">-- Select Subject --</option>
                  {subjectOptions.map(s => (
                    <option key={s.subject} value={s.subject}>{s.subject}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Class Type</label>
                <select
                  required
                  aria-label="Request class type"
                  value={form.class_type}
                  onChange={e => setForm(f => ({ ...f, class_type: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
                >
                  <option value="theory">Theory</option>
                  <option value="practical">Practical</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Semester</label>
                <input
                  type="text"
                  readOnly
                  value={`Semester ${semester}`}
                  className="w-full border border-gray-200 bg-gray-50 text-gray-600 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">From Date</label>
                <input
                  type="date"
                  required
                  aria-label="Request from date"
                  value={form.from_date}
                  max={todayISO}
                  onChange={e => setForm(f => ({ ...f, from_date: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">To Date</label>
                <input
                  type="date"
                  required
                  aria-label="Request to date"
                  value={form.to_date}
                  max={todayISO}
                  onChange={e => setForm(f => ({ ...f, to_date: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">No. of Classes</label>
                <input
                  type="number"
                  required
                  min="1"
                  aria-label="Number of classes"
                  value={form.no_of_classes}
                  onChange={e => setForm(f => ({ ...f, no_of_classes: e.target.value }))}
                  placeholder="e.g. 2"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">No. of Days (optional)</label>
                <input
                  type="number"
                  min="1"
                  aria-label="Number of days"
                  value={form.no_of_days}
                  onChange={e => setForm(f => ({ ...f, no_of_days: e.target.value }))}
                  placeholder="e.g. 1"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-gray-600">Reason</label>
                <span className="text-[11px] text-gray-400">{form.reason.length}/1000</span>
              </div>
              <textarea
                required
                rows={3}
                maxLength={1000}
                aria-label="Request reason"
                value={form.reason}
                onChange={e => setForm(f => ({ ...f, reason: e.target.value }))}
                placeholder="Explain reason for absence..."
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Supporting Proof URL <span className="text-gray-400 font-normal">(optional — http/https link)</span>
              </label>
              <input
                type="url"
                aria-label="Supporting proof URL"
                value={form.proof_url}
                onChange={e => setForm(f => ({ ...f, proof_url: e.target.value }))}
                placeholder="https://drive.google.com/..."
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
              />
            </div>

            {submitMsg && <p className="text-green-600 text-sm bg-green-50 px-3 py-2 rounded-lg">{submitMsg}</p>}
            {submitErr && <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg">{submitErr}</p>}

            <button
              type="submit"
              disabled={submitting || (allowance && remainingCls === 0)}
              className="w-full bg-[#7B1113] hover:bg-[#5a0d0f] text-white py-2.5 rounded-lg font-semibold text-sm transition disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : allowance && remainingCls === 0 ? '15% Allowance Exhausted' : 'Submit Request'}
            </button>
          </form>
        </div>

        {/* My Requests History */}
        <div className="bg-white rounded-xl shadow-sm p-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="font-semibold text-[#7B1113]">My Requests ({filteredRequests.length})</h2>
            <button
              type="button"
              onClick={fetchRequests}
              className="text-xs text-gray-500 hover:text-[#7B1113] inline-flex items-center gap-1"
            >
              <RefreshCw size={12} /> Refresh
            </button>
          </div>

          {/* Status Filter Pills */}
          <div className="flex gap-1.5 flex-wrap mb-4">
            {STATUS_FILTERS.map(st => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize transition ${
                  statusFilter === st
                    ? 'bg-[#7B1113] text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {st} ({countsByStatus[st] ?? 0})
              </button>
            ))}
          </div>

          {loading ? (
            <p className="text-gray-400 text-sm text-center py-10">Loading requests...</p>
          ) : loadErr ? (
            <div className="text-center py-8">
              <AlertCircle size={24} className="text-red-500 mx-auto mb-2" />
              <p className="text-sm text-red-600">{loadErr}</p>
            </div>
          ) : filteredRequests.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-10">
              {requests.length === 0 ? 'No extra attendance requests submitted yet.' : `No ${statusFilter} requests found.`}
            </p>
          ) : (
            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-0.5">
              {filteredRequests.map(r => {
                const meta = STATUS_META[r.status] || STATUS_META.pending
                const Icon = meta.icon
                return (
                  <div key={r.id} className="border border-gray-100 rounded-xl p-4 hover:border-gray-200 transition">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-mono text-gray-400">#{r.id}</span>
                          <p className="font-semibold text-[#7B1113] text-sm truncate">{r.subject}</p>
                          <span className={`px-2 py-0.5 rounded text-[11px] font-medium capitalize ${
                            r.class_type === 'practical' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                          }`}>
                            {r.class_type}
                          </span>
                        </div>
                        <p className="text-gray-500 text-xs mt-1">
                          {formatShortDate(r.from_date)} → {formatShortDate(r.to_date)} ·{' '}
                          <strong>{r.no_of_classes}</strong> class{r.no_of_classes === 1 ? '' : 'es'}
                          {r.no_of_days ? ` · ${r.no_of_days} day${r.no_of_days === 1 ? '' : 's'}` : ''} · Sem {r.semester}
                        </p>
                        <p className="text-gray-600 text-xs mt-1.5 italic">“{r.reason}”</p>
                      </div>

                      <span className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold flex-shrink-0 ${meta.pill}`}>
                        <Icon size={11} />
                        {meta.label}
                      </span>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="space-y-0.5 text-gray-400">
                        {r.reviewed_by_name && (
                          <p className={r.status === 'rejected' ? 'text-red-500 font-medium' : 'text-gray-500'}>
                            {r.status === 'rejected' ? 'Rejected' : 'Reviewed'} by {r.reviewed_by_name}
                            {r.reviewed_at ? ` · ${formatDateTime(r.reviewed_at)}` : ''}
                          </p>
                        )}
                        {r.status === 'withdrawn' && r.withdrawn_at && (
                          <p className="text-gray-500">Withdrawn on {formatDateTime(r.withdrawn_at)}</p>
                        )}
                        {r.proof_url && isSafeHttpUrl(r.proof_url) && (
                          <a
                            href={r.proof_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[#B5541A] underline"
                          >
                            View Supporting Proof <ExternalLink size={11} />
                          </a>
                        )}
                      </div>

                      {r.status === 'pending' && (
                        <button
                          type="button"
                          disabled={withdrawingId === r.id}
                          onClick={() => handleWithdraw(r.id)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 font-medium transition disabled:opacity-50"
                        >
                          <Undo2 size={12} />
                          {withdrawingId === r.id ? 'Withdrawing...' : 'Withdraw'}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
