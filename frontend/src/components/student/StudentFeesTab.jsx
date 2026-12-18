import { useEffect, useState } from 'react'
import { IndianRupee, CheckCircle2, Clock, Download, Receipt } from 'lucide-react'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import API from '../../services/api'

const STATUS_BADGE = {
  paid: 'bg-emerald-100 text-emerald-700',
  partial: 'bg-blue-100 text-blue-700',
  pending: 'bg-amber-100 text-amber-800',
  overdue: 'bg-red-100 text-red-700',
}

export default function StudentFeesTab() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [dlErr, setDlErr] = useState('')

  useEffect(() => {
    let active = true
    API.get('/fees/student')
      .then((res) => {
        if (!active) return
        setData(res.data)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(err.response?.data?.message || 'Failed to load fee details')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const handleDownloadReceipt = async (paymentId) => {
    setDlErr('')
    try {
      const res = await API.get(`/fees/receipts/${paymentId}`)
      const r = res.data
      const doc = new jsPDF()
      doc.setFontSize(15)
      doc.setTextColor(123, 17, 19)
      doc.text('SMART CAMPUS — FEE PAYMENT RECEIPT', 14, 18)

      doc.setFontSize(10)
      doc.setTextColor(40)
      doc.text(`Receipt No: ${r.receipt_no}`, 14, 28)
      doc.text(`Payment Date: ${new Date(r.payment_date).toLocaleDateString()}`, 120, 28)
      doc.text(`Student: ${r.student_name} (${r.roll_number})`, 14, 35)
      doc.text(`Department: ${r.department_name} (${r.dept_code}) • Sem ${r.student_semester} • Sec ${r.section}`, 14, 42)

      autoTable(doc, {
        startY: 50,
        head: [['Academic Year', 'Fee Semester', 'Mode', 'Amount Paid (INR)', 'Remarks']],
        body: [[
          r.academic_year,
          `Sem ${r.fee_semester}`,
          String(r.payment_mode || 'cash').replace('_', ' ').toUpperCase(),
          `Rs. ${Number(r.amount_paid).toLocaleString()}`,
          r.remarks || '—',
        ]],
        headStyles: { fillColor: [123, 17, 19] },
        styles: { fontSize: 9 },
      })

      doc.save(`fee-receipt-${r.receipt_no}.pdf`)
    } catch (err) {
      setDlErr(err.response?.data?.message || 'Could not download receipt')
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-500 text-sm">
        Loading fee records...
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">
        {error}
      </div>
    )
  }

  const summary = data?.summary || { total_fees: 0, total_paid: 0, total_pending: 0 }
  const structures = data?.structures || []
  const payments = data?.payments || []

  return (
    <div className="space-y-6 w-full min-w-0">
      <div>
        <h1 className="text-2xl font-bold text-[#7B1113]">Fees & Payments</h1>
        {data?.cohort && (
          <p className="text-sm text-gray-500 mt-0.5">
            {data.cohort.department_name} ({data.cohort.dept_code}) • Semester {data.cohort.semester} • Roll {data.cohort.roll_number}
          </p>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">Total Fees</p>
            <p className="text-2xl font-bold text-[#7B1113] mt-1">₹{Number(summary.total_fees).toLocaleString()}</p>
          </div>
          <IndianRupee size={22} className="text-[#7B1113]/60" />
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">Paid Amount</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">₹{Number(summary.total_paid).toLocaleString()}</p>
          </div>
          <CheckCircle2 size={22} className="text-emerald-600/70" />
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">Pending Dues</p>
            <p className="text-2xl font-bold text-[#B5541A] mt-1">₹{Number(summary.total_pending).toLocaleString()}</p>
          </div>
          <Clock size={22} className="text-[#B5541A]/70" />
        </div>
      </div>

      {/* Semester-wise Fee Breakdown */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 bg-[#7B1113] text-white text-sm font-semibold">
          Semester-wise Fee Breakdown
        </div>
        {structures.length === 0 ? (
          <p className="text-center text-gray-400 py-10 text-sm">No fee structures assigned yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F5F7FA] border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Academic Year</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Semester</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Total</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Paid</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Pending</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Due Date</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {structures.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F5F7FA]">
                    <td className="px-4 py-3 font-medium text-[#7B1113]">{s.academic_year}</td>
                    <td className="px-4 py-3 text-gray-600">Sem {s.semester}</td>
                    <td className="px-4 py-3 text-gray-700">₹{Number(s.amount).toLocaleString()}</td>
                    <td className="px-4 py-3 text-emerald-700 font-medium">₹{Number(s.paid).toLocaleString()}</td>
                    <td className="px-4 py-3 text-[#B5541A] font-medium">₹{Number(s.pending).toLocaleString()}</td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {s.due_date ? new Date(s.due_date).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${STATUS_BADGE[s.status] || 'bg-gray-100 text-gray-700'}`}>
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment History */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 bg-[#7B1113] text-white text-sm font-semibold flex items-center gap-2">
          <Receipt size={16} />
          <span>Payment History</span>
        </div>
        {dlErr && <p className="px-5 py-2 text-xs text-red-600 bg-red-50">{dlErr}</p>}
        {payments.length === 0 ? (
          <p className="text-center text-gray-400 py-10 text-sm">No payments recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F5F7FA] border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Receipt No</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Date</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Semester</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Mode</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Amount</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F5F7FA]">
                    <td className="px-4 py-3 font-mono text-xs text-[#7B1113]">{p.receipt_no}</td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{new Date(p.payment_date).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-gray-600">Sem {p.semester} ({p.academic_year})</td>
                    <td className="px-4 py-3 uppercase text-xs font-medium text-gray-700">{String(p.payment_mode || '').replace('_', ' ')}</td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">₹{Number(p.amount_paid).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleDownloadReceipt(p.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F5F7FA] hover:bg-gray-200 text-xs font-medium text-[#7B1113]"
                      >
                        <Download size={12} /> PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
