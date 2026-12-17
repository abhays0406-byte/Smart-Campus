import { useState } from 'react'
import { Calculator, CheckCircle2, AlertTriangle, MinusCircle, Info } from 'lucide-react'
import { simulateAttendance } from './attendanceUtils'

const STATUS_BADGE = {
  Eligible: 'bg-green-100 text-green-700',
  Shortage: 'bg-red-100 text-red-600',
  'No classes': 'bg-gray-100 text-gray-500',
}

export default function AttendanceCalculatorCard({ summary, selectedSubject = '', selectedClassType = 'all' }) {
  const [simAttend, setSimAttend] = useState('')
  const [simMiss, setSimMiss] = useState('')
  const [scope, setScope] = useState('auto')

  if (!summary) return null

  const subjects = summary.subjects || []

  // Resolve active backend metrics object strictly from backend-computed fields.
  const resolveTarget = () => {
    if (scope === 'overall') return { label: 'Overall Semester Attendance', metrics: summary.overall }
    if (scope === 'theory') return { label: 'Theory Attendance', metrics: summary.theory }
    if (scope === 'practical') return { label: 'Practical Attendance', metrics: summary.practical }

    if (scope.startsWith('subj:')) {
      const [, subj, ct] = scope.split('::')
      const match = subjects.find(s => s.subject === subj && s.class_type === ct)
      if (match) {
        return {
          label: `${match.subject} (${match.class_type === 'practical' ? 'Practical' : 'Theory'})`,
          metrics: match,
        }
      }
    }

    // Auto mode follows active page filters if narrowed to a single subject+classType or classType.
    if (selectedSubject) {
      const matching = subjects.filter(
        s => s.subject === selectedSubject && (selectedClassType === 'all' || s.class_type === selectedClassType)
      )
      if (matching.length === 1) {
        const m = matching[0]
        return {
          label: `${m.subject} (${m.class_type === 'practical' ? 'Practical' : 'Theory'})`,
          metrics: m,
        }
      }
    }
    if (selectedClassType === 'theory') return { label: 'Theory Attendance', metrics: summary.theory }
    if (selectedClassType === 'practical') return { label: 'Practical Attendance', metrics: summary.practical }
    return { label: 'Overall Semester Attendance', metrics: summary.overall }
  }

  const { label, metrics } = resolveTarget()
  const active = metrics || {
    present: 0,
    total: 0,
    percentage: null,
    is_eligible: null,
    status: 'No classes',
    required_classes: 0,
    missable_classes: 0,
    approved_adjustments: 0,
  }

  const attendVal = Math.max(0, parseInt(simAttend, 10) || 0)
  const missVal = Math.max(0, parseInt(simMiss, 10) || 0)
  const hasSim = attendVal > 0 || missVal > 0
  const sim = hasSim ? simulateAttendance(active.present, active.total, attendVal, missVal) : null

  return (
    <div className="bg-white rounded-xl shadow-sm p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="font-semibold text-[#7B1113] flex items-center gap-2">
            <Calculator size={16} className="text-[#B5541A]" />
            Attendance Shortage Calculator (75% Target)
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Exact integer eligibility rule (4 × Present ≥ 3 × Total) · Viewing: <span className="font-medium text-[#142B4A]">{label}</span>
          </p>
        </div>
        <select
          aria-label="Calculator target scope"
          value={scope}
          onChange={e => setScope(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-medium text-[#142B4A] bg-white focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30 max-w-full"
        >
          <option value="auto">Follow Active Filters</option>
          <option value="overall">Overall (Theory + Practical)</option>
          <option value="theory">Theory Only</option>
          <option value="practical">Practical Only</option>
          {subjects.map(s => (
            <option key={`${s.subject}::${s.class_type}`} value={`subj::${s.subject}::${s.class_type}`}>
              {s.subject} ({s.class_type === 'practical' ? 'P' : 'T'})
            </option>
          ))}
        </select>
      </div>

      {/* Main Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <div className="border border-gray-100 rounded-lg p-3.5 bg-[#F5F7FA]/60">
          <p className="text-xs text-gray-500">Current Attendance</p>
          <p className={`text-2xl font-bold mt-1 ${
            active.is_eligible === null ? 'text-gray-400' : active.is_eligible ? 'text-green-600' : 'text-red-500'
          }`}>
            {active.percentage !== null ? `${active.percentage}%` : '—'}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">
            {active.present} / {active.total} classes
          </p>
        </div>

        <div className="border border-gray-100 rounded-lg p-3.5 bg-[#F5F7FA]/60">
          <p className="text-xs text-gray-500">Eligibility Status</p>
          <div className="mt-2">
            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_BADGE[active.status] || STATUS_BADGE['No classes']}`}>
              {active.is_eligible === true ? <CheckCircle2 size={12} /> : active.is_eligible === false ? <AlertTriangle size={12} /> : <MinusCircle size={12} />}
              {active.status}
            </span>
          </div>
          {active.approved_adjustments > 0 && (
            <p className="text-[11px] text-[#B5541A] font-medium mt-1.5">
              Includes +{active.approved_adjustments} approved adj.
            </p>
          )}
        </div>

        <div className="border border-gray-100 rounded-lg p-3.5 bg-[#F5F7FA]/60">
          <p className="text-xs text-gray-500">Classes Required for 75%</p>
          <p className={`text-2xl font-bold mt-1 ${active.required_classes > 0 ? 'text-red-500' : 'text-[#142B4A]'}`}>
            {active.required_classes}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">Consecutive classes to attend</p>
        </div>

        <div className="border border-gray-100 rounded-lg p-3.5 bg-[#F5F7FA]/60">
          <p className="text-xs text-gray-500">Safe Missable Allowance</p>
          <p className="text-2xl font-bold text-green-600 mt-1">{active.missable_classes}</p>
          <p className="text-xs text-gray-400 mt-0.5">Max classes you can miss</p>
        </div>
      </div>

      {/* Explanation Callout */}
      <div className={`flex items-start gap-2.5 rounded-lg px-3.5 py-2.5 text-xs mb-4 ${
        active.is_eligible === null
          ? 'bg-gray-50 text-gray-600 border border-gray-200'
          : active.is_eligible
            ? 'bg-green-50 text-green-800 border border-green-200'
            : 'bg-red-50 text-red-800 border border-red-200'
      }`}>
        <Info size={15} className="flex-shrink-0 mt-0.5" />
        <p>
          {active.is_eligible === null && 'No classes have been recorded yet for this selection. Eligibility starts once classes are marked.'}
          {active.is_eligible === false && (
            <>
              You are below the 75% minimum requirement. Attend the next{' '}
              <span className="font-bold">{active.required_classes}</span> consecutive class{active.required_classes === 1 ? '' : 'es'} without absence to reach 75%.
            </>
          )}
          {active.is_eligible === true && active.missable_classes > 0 && (
            <>
              You meet the 75% threshold and can miss up to{' '}
              <span className="font-bold">{active.missable_classes}</span> upcoming class{active.missable_classes === 1 ? '' : 'es'} while staying at or above 75%.
            </>
          )}
          {active.is_eligible === true && active.missable_classes === 0 && (
            <>
              You are right on the 75% border. Missing the next class will drop your attendance below 75%.
            </>
          )}
        </p>
      </div>

      {/* What-If Planner */}
      <div className="border-t border-gray-100 pt-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-[#142B4A]">What-If Planner:</span>
            <label className="flex items-center gap-1.5 text-xs text-gray-600">
              <span>Attend next</span>
              <input
                type="number"
                min="0"
                max="200"
                value={simAttend}
                onChange={e => setSimAttend(e.target.value)}
                placeholder="0"
                className="w-16 border border-gray-200 rounded-md px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
              />
            </label>
            <label className="flex items-center gap-1.5 text-xs text-gray-600">
              <span>Miss next</span>
              <input
                type="number"
                min="0"
                max="200"
                value={simMiss}
                onChange={e => setSimMiss(e.target.value)}
                placeholder="0"
                className="w-16 border border-gray-200 rounded-md px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-[#7B1113]/30"
              />
            </label>
            {hasSim && (
              <button
                type="button"
                onClick={() => { setSimAttend(''); setSimMiss('') }}
                className="text-xs text-[#7B1113] hover:underline font-medium"
              >
                Reset
              </button>
            )}
          </div>

          {sim && (
            <div className="flex items-center gap-2 text-xs bg-[#F5F7FA] px-3 py-1.5 rounded-lg">
              <span className="text-gray-500">Projected:</span>
              <span className="font-bold text-[#142B4A]">{sim.present}/{sim.total}</span>
              <span className={`font-bold ${sim.is_eligible ? 'text-green-600' : 'text-red-500'}`}>
                ({sim.percentage !== null ? `${sim.percentage}%` : '—'})
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_BADGE[sim.status]}`}>
                {sim.status}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
