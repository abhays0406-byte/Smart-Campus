import { useState, useEffect } from 'react'
import API from '../../services/api'
import { Settings, Save } from 'lucide-react'

export default function SuperAdminSettingsTab() {
  const [settings, setSettings] = useState([])
  const [drafts, setDrafts] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [savingKey, setSavingKey] = useState('')

  const loadSettings = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await API.get('/super-admin/settings')
      const rows = res.data.settings || []
      setSettings(rows)
      const nextDrafts = {}
      for (const s of rows) {
        nextDrafts[s.setting_key] = JSON.stringify(s.setting_value || {}, null, 2)
      }
      setDrafts(nextDrafts)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load system settings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSettings()
  }, [])

  const handleSave = async (key) => {
    setError('')
    setMsg('')
    let parsed
    try {
      parsed = JSON.parse(drafts[key] || '{}')
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setError(`Setting "${key}" must be a valid JSON object`)
        return
      }
    } catch {
      setError(`Invalid JSON syntax in "${key}"`)
      return
    }

    setSavingKey(key)
    try {
      await API.patch(`/super-admin/settings/${key}`, { setting_value: parsed })
      setMsg(`Updated system setting "${key}"`)
      await loadSettings()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update setting')
    } finally {
      setSavingKey('')
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#142B4A]">System Settings & Policies</h1>
        <p className="text-sm text-gray-500">Configure institution profile, attendance thresholds, and portal security policies</p>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">{msg}</div>}

      {loading ? (
        <div className="bg-white rounded-xl shadow-sm p-8 text-center text-xs text-gray-500">Loading settings...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {settings.map((s) => (
            <div key={s.setting_key} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Settings size={15} className="text-[#7B1113]" />
                  <div>
                    <div className="text-sm font-bold text-[#142B4A]">{s.setting_key}</div>
                    <div className="text-[11px] text-gray-400">Category: {s.category}</div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={savingKey === s.setting_key}
                  onClick={() => handleSave(s.setting_key)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#142B4A] text-white hover:opacity-90 disabled:opacity-50"
                >
                  <Save size={12} /> {savingKey === s.setting_key ? 'Saving...' : 'Save'}
                </button>
              </div>
              <textarea
                rows={4}
                value={drafts[s.setting_key] || ''}
                onChange={(e) => setDrafts({ ...drafts, [s.setting_key]: e.target.value })}
                className="w-full p-2.5 text-xs font-mono border rounded-lg bg-gray-50 focus:bg-white"
              />
            </div>
          ))}
          {settings.length === 0 && (
            <div className="col-span-2 bg-white rounded-xl p-8 text-center text-xs text-gray-400">No system settings found.</div>
          )}
        </div>
      )}
    </div>
  )
}
