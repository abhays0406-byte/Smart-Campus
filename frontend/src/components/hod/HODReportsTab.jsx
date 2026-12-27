import { useState, useEffect, useCallback } from 'react'
import API from '../../services/api'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { Download, FileSpreadsheet, FileText, AlertCircle } from 'lucide-react'

const REPORT_TYPES = [
  { key: 'attendance', label: 'Department Attendance' },
  { key: 'shortage', label: 'Attendance Shortage (<75%)' },
  { key: 'performance', label: 'Student Academic Performance' },
  { key: 'risk', label: 'Academic Risk Students' },
  { key: 'workload', label: 'Faculty Workload' },
  { key: 'syllabus', label: 'Syllabus Completion' },
  { key: 'exams', label: 'Examination Results' },
]

export default function HODReportsTab() {
  const [selectedType, setSelectedType] = useState('attendance')
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadReport = useCallback(async (type) => {
    setLoading(true)
    setError('')
    try {
      const res = await API.get(`/hod/reports/${type}`)
      setReport(res.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load report')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadReport(selectedType)
  }, [selectedType, loadReport])

  const rows = report?.rows || []
  const columns = rows.length > 0 ? Object.keys(rows[0]) : []

  const downloadCsv = () => {
    if (!rows.length) return
    const header = columns.join(',') + '\n'
    const body = rows.map((r) => columns.map((c) => `"${String(r[c] ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `hod-${selectedType}-report.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const downloadPdf = () => {
    if (!rows.length) return
    const doc = new jsPDF({ orientation: columns.length > 5 ? 'landscape' : 'portrait' })
    const label = REPORT_TYPES.find((t) => t.key === selectedType)?.label || selectedType
    doc.setFontSize(14)
    doc.text(`${report?.department || 'Department'} — ${label}`, 14, 16)
    doc.setFontSize(9)
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 22)
    autoTable(doc, {
      startY: 27,
      head: [columns.map((c) => c.replace(/_/g, ' ').toUpperCase())],
      body: rows.map((r) => columns.map((c) => String(r[c] ?? '—'))),
      styles: { fontSize: 8 },
    })
    doc.save(`hod-${selectedType}-report.pdf`)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#142B4A]">Department Reports</h1>
          <p className="text-sm text-gray-500">Downloadable CSV &amp; PDF reports from live department records.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={downloadCsv}
            disabled={!rows.length}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 text-[#142B4A] text-xs font-medium rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            <FileSpreadsheet size={14} /> Export CSV
          </button>
          <button
            type="button"
            onClick={downloadPdf}
            disabled={!rows.length}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#142B4A] text-white text-xs font-medium rounded-lg hover:bg-[#1e3d68] disabled:opacity-50"
          >
            <Download size={14} /> Download PDF
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {REPORT_TYPES.map((rt) => (
          <button
            key={rt.key}
            type="button"
            onClick={() => setSelectedType(rt.key)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
              selectedType === rt.key ? 'bg-[#142B4A] text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            <FileText size={13} /> {rt.label}
          </button>
        ))}
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>}

      {loading ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500">Generating report...</div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F7FA] border-b border-gray-200 text-xs text-gray-500 uppercase">
              <tr>
                {columns.map((c) => <th key={c} className="px-4 py-2.5">{c.replace(/_/g, ' ')}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((r, i) => (
                <tr key={i} className="hover:bg-[#F5F7FA]">
                  {columns.map((c) => <td key={c} className="px-4 py-2.5 text-gray-700">{String(r[c] ?? '—')}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="text-center text-gray-400 py-10 text-sm">No records found for this report.</p>}
        </div>
      )}
    </div>
  )
}
