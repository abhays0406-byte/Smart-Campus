import { useState, useEffect, useCallback, useMemo } from 'react'
import { History, Filter, ChevronLeft, ChevronRight, Award, AlertCircle, RefreshCw } from 'lucide-react'
import API from '../../services/api'
import { formatMonthLabel, formatShortDate, formatDateTime } from './attendanceUtils'

const STATUS_STYLE = {
  present: 'bg-green-100 text-green-700',
  absent: 'bg-red-100 text-red-600',
  leave: 'bg-yellow-100 text-yellow-700',
}

export default function AttendanceHistoryPanel({
  semester,
  subjectFilter = '',
  classTypeFilter = 'all',
  summary = null,
}) {
  const [statusFilter, setStatusFilter] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [historyData, setHistoryData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const dateRangeError = fromDate && toDate && fromDate > toDate
    ? 'From date cannot be after To date.'
    : ''

  // Reset page to 1 whenever upstream or local filters change.
  useEffect(() => {
    setPage(1)
  }, [semester, subjectFilter, classTypeFilter, statusFilter, fromDate, toDate, limit])

  const fetchHistory = useCallback(async () => {
    if (dateRangeError) return
    setLoading(true)
    setError('')
    try {
      const params = { page, limit }
      if (semester) params.semester = semester
      if (subjectFilter) params.subject = subjectFilter
      if (classTypeFilter !== 'all') params.class_type = classTypeFilter
      if (statusFilter) params.status = statusFilter
      if (fromDate) params.from_date = fromDate
      if (toDate) params.to_date = toDate
      const res = await API.get('/portal/student/attendance/history', { params })
      setHistoryData(res.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load attendance history')
    } finally {
      setLoading(false)
    }
  }, [semester, subjectFilter, classTypeFilter, statusFilter, fromDate, toDate, page, limit, dateRangeError])

  useEffect(() => {
    fetchHistory()
  }, [fetchHistory])

  const visibleAdjustments = useMemo(() => {
    return (historyData?.approved_adjustments || []).filter(adj => {
      if (subjectFilter && adj.subject !== subjectFilter) return false
      if (classTypeFilter !== 'all' && adj.class_type !== classTypeFilter) return false
      return true
    })
  }, [historyData, subjectFilter, classTypeFilter])

  const overall = summary?.overall
  const records = historyData?.records || []
  const monthly = historyData?.monthly_summary || []
  const pagination = historyData?.pagination || { page: 1, limit, total_records: 0, total_pages: 1 }

  return (
    <div className="space-y-5">
      {/* Raw vs Approved Adjustment vs Adjusted Summary Distinction */}
      {overall && (
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-[#7B1113] text-sm mb-3 flex items-center gap-2">
            <Award size={15} className="text-[#B5541A]" />
            Raw Attendance vs Approved Adjustments (Semester {summary.semester})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <div className="border border-gray-100 rounded-lg p-3.5 bg-[#F5F7FA]/60">
              <p className="text-xs text-gray-500">Raw Recorded Attendance</p>
              <p className="text-lg font-bold text-[#142B4A] mt-1">
                {overall.raw_present} / {overall.raw_total}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                Absent: {overall.raw_absent} · Leave: {overall.raw_leave}
              </p>
            </div>
            <div className="border border-gray-100 rounded-lg p-3.5 bg-[#B5541A]/5">
              <p className="text-xs text-gray-500">Approved Additional Attendance</p>
              <p className="text-lg font-bold text-[#B5541A] mt-1">
                +{overall.approved_adjustments} classes
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                Added to both Present and Total
              </p>
            </div>
            <div className="border border-gray-100 rounded-lg p-3.5 bg-[#F5F7FA]/60">
              <p className="text-xs text-gray-500">Adjusted Overall Attendance</p>
              <p className={`text-lg font-bold mt-1 ${
                overall.is_eligible === null ? 'text-gray-400' : overall.is_eligible ? 'text-green-600' : 'text-red-500'
              }`}>
                {overall.percentage !== null ? `${overall.percentage}%` : '—'} ({overall.present}/{overall.total})
              </p>
              <p className="text-xs text-gray-400 mt-0.5">Status: {overall.status}</p>
            </div>
          </div>
        </div>
      )}

      {/* History Filters */}
      <div className="bg-white rounded-xl shadow-sm p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="font-semibold text-[#7B1113] flex items-center gap-2">
            <History size={16} className="text-[#B5541A]" />
            Attendance History &amp; Monthly Summary
          </h2>
          {(statusFilter || fromDate || toDate) && (
            <button
              type="button"
              onClick={() => { setStatusFilter(''); setFromDate(''); setToDate('') }}
              className="text-xs text-[#7B1113] hover:underline font-medium"
            >
              Clear History Filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Status</label>
            <select
              aria-label="Filter history by status"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
            >
              <option value="">All Statuses</option>
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="leave">Leave</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">From Date</label>
            <input
              type="date"
              aria-label="History from date"
              value={fromDate}
              onChange={e => setFromDate(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">To Date</label>
            <input
              type="date"
              aria-label="History to date"
              value={toDate}
              onChange={e => setToDate(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Rows Per Page</label>
            <select
              aria-label="History rows per page"
              value={limit}
              onChange={e => setLimit(Number(e.target.value))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>

        {dateRangeError && (
          <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg mb-4">{dateRangeError}</p>
        )}

        {loading ? (
          <div className="py-10 text-center text-sm text-gray-400">Loading attendance history...</div>
        ) : error ? (
          <div className="py-8 text-center">
            <AlertCircle size={26} className="text-red-500 mx-auto mb-2" />
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={fetchHistory}
              className="mt-3 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#7B1113] text-white text-xs font-medium hover:bg-[#5a0d0f]"
            >
              <RefreshCw size={13} /> Retry
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Monthly Summary (strictly raw recorded attendance per month) */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 flex items-center gap-1.5">
                  <Filter size={12} className="text-[#B5541A]" /> Monthly Recorded Breakdown
                </h3>
                <span className="text-[11px] text-gray-400">
                  Reflects recorded classes only (approved adjustments are listed below)
                </span>
              </div>
              {monthly.length === 0 ? (
                <p className="text-xs text-gray-400 py-3">No monthly records match the current filters.</p>
              ) : (
                <div className="overflow-x-auto border border-gray-100 rounded-lg">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F5F7FA] border-b border-gray-200 text-xs">
                      <tr>
                        <th className="text-left px-4 py-2.5 text-gray-500 font-medium">Month</th>
                        <th className="text-left px-4 py-2.5 text-gray-500 font-medium">Present</th>
                        <th className="text-left px-4 py-2.5 text-gray-500 font-medium">Absent</th>
                        <th className="text-left px-4 py-2.5 text-gray-500 font-medium">Leave</th>
                        <th className="text-left px-4 py-2.5 text-gray-500 font-medium">Total</th>
                        <th className="text-left px-4 py-2.5 text-gray-500 font-medium">%</th>
                        <th className="text-left px-4 py-2.5 text-gray-500 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {monthly.map(m => (
                        <tr key={m.month} className="hover:bg-[#F5F7FA]">
                          <td className="px-4 py-2.5 font-medium text-[#142B4A]">{formatMonthLabel(m.month)}</td>
                          <td className="px-4 py-2.5 text-green-600 font-medium">{m.present}</td>
                          <td className="px-4 py-2.5 text-red-500 font-medium">{m.absent}</td>
                          <td className="px-4 py-2.5 text-yellow-600 font-medium">{m.leave}</td>
                          <td className="px-4 py-2.5 text-gray-600">{m.total}</td>
                          <td className="px-4 py-2.5 font-semibold">
                            {m.percentage !== null ? `${m.percentage}%` : '—'}
                          </td>
                          <td className="px-4 py-2.5">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              m.is_eligible === true
                                ? 'bg-green-100 text-green-700'
                                : m.is_eligible === false
                                  ? 'bg-red-100 text-red-600'
                                  : 'bg-gray-100 text-gray-500'
                            }`}>
                              {m.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Date-wise Paginated Records */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Date-wise Records ({pagination.total_records})
                </h3>
                <span className="text-xs text-gray-400">
                  Page {pagination.page} of {pagination.total_pages}
                </span>
              </div>

              {records.length === 0 ? (
                <p className="text-center text-gray-400 text-sm py-8 border border-dashed border-gray-200 rounded-lg">
                  No attendance records found for the selected filters.
                </p>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto border border-gray-100 rounded-lg">
                    <table className="w-full text-sm">
                      <thead className="bg-[#F5F7FA] border-b border-gray-200 text-xs">
                        <tr>
                          <th className="text-left px-4 py-2.5 text-gray-500 font-medium">Date</th>
                          <th className="text-left px-4 py-2.5 text-gray-500 font-medium">Subject</th>
                          <th className="text-left px-4 py-2.5 text-gray-500 font-medium">Class Type</th>
                          <th className="text-left px-4 py-2.5 text-gray-500 font-medium">Semester</th>
                          <th className="text-left px-4 py-2.5 text-gray-500 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {records.map(r => (
                          <tr key={r.id} className="hover:bg-[#F5F7FA]">
                            <td className="px-4 py-2.5 text-gray-600 whitespace-nowrap">{formatShortDate(r.date)}</td>
                            <td className="px-4 py-2.5 font-medium text-[#7B1113]">{r.subject}</td>
                            <td className="px-4 py-2.5">
                              <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${
                                r.class_type === 'practical' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                              }`}>
                                {r.class_type}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-gray-500">Sem {r.semester}</td>
                            <td className="px-4 py-2.5">
                              <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${STATUS_STYLE[r.status] || 'bg-gray-100 text-gray-600'}`}>
                                {r.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Card List */}
                  <div className="md:hidden space-y-2">
                    {records.map(r => (
                      <div key={r.id} className="border border-gray-100 rounded-lg p-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-[#7B1113] truncate">{r.subject}</p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {formatShortDate(r.date)} · Sem {r.semester} ·{' '}
                            <span className="capitalize">{r.class_type}</span>
                          </p>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize flex-shrink-0 ${STATUS_STYLE[r.status] || 'bg-gray-100 text-gray-600'}`}>
                          {r.status}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Pagination Controls */}
                  {pagination.total_pages > 1 && (
                    <div className="flex items-center justify-between gap-3 pt-3">
                      <button
                        type="button"
                        disabled={pagination.page <= 1}
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                      >
                        <ChevronLeft size={14} /> Previous
                      </button>
                      <span className="text-xs text-gray-500">
                        Page {pagination.page} of {pagination.total_pages}
                      </span>
                      <button
                        type="button"
                        disabled={pagination.page >= pagination.total_pages}
                        onClick={() => setPage(p => Math.min(pagination.total_pages, p + 1))}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                      >
                        Next <ChevronRight size={14} />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Approved Adjustments Separate Ledger */}
            <div className="pt-3 border-t border-gray-100">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
                Approved Attendance Adjustments ({visibleAdjustments.length})
              </h3>
              {visibleAdjustments.length === 0 ? (
                <p className="text-xs text-gray-400">No approved adjustments recorded for this filter.</p>
              ) : (
                <div className="space-y-2">
                  {visibleAdjustments.map(adj => (
                    <div key={adj.id} className="border border-[#B5541A]/20 bg-[#B5541A]/5 rounded-lg px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#142B4A]">
                          #{adj.request_id} · {adj.subject}{' '}
                          <span className="capitalize text-gray-500 font-normal">({adj.class_type})</span>
                        </p>
                        <p className="text-gray-500 mt-0.5">
                          Range: {formatShortDate(adj.from_date)} → {formatShortDate(adj.to_date)} ·{' '}
                          Approved by {adj.approved_by_name || 'Staff'} on {formatDateTime(adj.approved_at)}
                        </p>
                      </div>
                      <span className="bg-green-100 text-green-700 px-2.5 py-1 rounded-full font-semibold">
                        +{adj.classes_added} classes
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
