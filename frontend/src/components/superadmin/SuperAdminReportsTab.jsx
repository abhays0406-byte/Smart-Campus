import { useState, useEffect, useCallback } from 'react'
import API from '../../services/api'
import { Download, FileText } from 'lucide-react'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

const REPORT_TYPES = [
  { key: 'overview', label: 'Institution Overview' },
  { key: 'users', label: 'User Directory Summary' },
  { key: 'comparison', label: 'Department Comparison' },
  { key: 'students', label: 'Student Roster & Metrics' },
  { key: 'staff', label: 'Faculty & Staff' },
  { key: 'attendance', label: 'Attendance Report' },
  { key: 'performance', label: 'Academic Performance' },
  { key: 'exams', label: 'Examinations' },
  { key: 'fees', label: 'Fee Collections' },
  { key: 'approvals', label: 'Leave Approvals' },
  { key: 'leadership', label: 'Leadership Directory' },
  { key: 'activity', label: 'Super Admin Audit Activity' },
]

export default function SuperAdminReportsTab() {
  const [selected, setSelected] = useState('overview')
  const [rows, setRows] = useState([])
  const [generatedAt, setGeneratedAt] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadReport = useCallback(async (type) => {
    setLoading(true)
    setError('')
    try {
      const res = await API.get(`/super-admin/reports/${type}`)
      setRows(res.data.rows || [])
      setGeneratedAt(res.data.generated_at || '')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate report')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadReport(selected)
  }, [selected, loadReport])

  const columns = rows.length > 0 ? Object.keys(rows[0]) : []

  const exportCSV = () => {
    if (rows.length === 0) return
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const csv = [columns.join(','), ...rows.map((r) => columns.map((c) => escape(r[c])).join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `super-admin-${selected}-report.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportPDF = () => {
    if (rows.length === 0) return
    const doc = new jsPDF({ orientation: columns.length > 5 ? 'landscape' : 'portrait' })
    doc.setFontSize(14)
    doc.text(`Smart Campus — ${REPORT_TYPES.find((r) => r.key === selected)?.label || selected}`, 14, 16)
    doc.setFontSize(9)
    doc.text(`Generated: ${generatedAt ? new Date(generatedAt).toLocaleString() : new Date().toLocaleString()}`, 14, 22)
    autoTable(doc, {
      startY: 28,
      head: [columns],
      body: rows.map((r) => columns.map((c) => String(r[c] ?? ''))),
      styles: { fontSize: 8 },
    })
    doc.save(`super-admin-${selected}-report.pdf`)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#142B4A]">Institutional Reports & Exports</h1>
          <p className="text-sm text-gray-500">12 cross-campus analytical reports with CSV and PDF export</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={exportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#142B4A] text-white hover:opacity-90 disabled:opacity-40"
          >
            <Download size={14} /> Export CSV
          </button>
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={exportPDF}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#7B1113] text-white hover:opacity-90 disabled:opacity-40"
          >
            <FileText size={14} /> Export PDF
          </button>
        </div>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}

      <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 flex flex-wrap gap-2">
        {REPORT_TYPES.map((rt) => (
          <button
            key={rt.key}
            type="button"
            onClick={() => setSelected(rt.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              selected === rt.key ? 'bg-[#7B1113] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {rt.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-gray-500">Generating report...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 text-gray-600 uppercase">
                <tr>
                  {columns.map((c) => (
                    <th key={c} className="py-2.5 px-3 whitespace-nowrap">{c.replace(/_/g, ' ')}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((r, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    {columns.map((c) => (
                      <td key={c} className="py-2 px-3 whitespace-nowrap">{String(r[c] ?? '-')}</td>
                    ))}
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={Math.max(1, columns.length)} className="py-8 text-center text-gray-400">
                      No rows returned for this report.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
