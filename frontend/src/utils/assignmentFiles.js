import API from '../services/api'

export const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.txt', '.png', '.jpg', '.jpeg']
export const MAX_FILE_BYTES = 5 * 1024 * 1024
export const MAX_FILES = 3

export function validateSelectedFiles(fileList, existingCount = 0, maxFiles = MAX_FILES) {
  const files = Array.from(fileList || [])
  if (existingCount + files.length > maxFiles) {
    return { ok: false, message: `Maximum ${maxFiles} attachments allowed` }
  }
  for (const f of files) {
    const name = String(f.name || '')
    const dot = name.lastIndexOf('.')
    const ext = dot >= 0 ? name.slice(dot).toLowerCase() : ''
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return {
        ok: false,
        message: `Unsupported file '${name}'. Allowed: PDF, DOC, DOCX, TXT, PNG, JPG`,
      }
    }
    if (!f.size || f.size <= 0) {
      return { ok: false, message: `File '${name}' is empty` }
    }
    if (f.size > MAX_FILE_BYTES) {
      return { ok: false, message: `File '${name}' exceeds 5 MB limit` }
    }
  }
  return { ok: true, files }
}

export function formatFileSize(bytes) {
  const n = Number(bytes)
  if (!Number.isFinite(n) || n <= 0) return '0 B'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(2)} MB`
}

export function formatDateTime(value) {
  if (!value) return '—'
  const dt = new Date(value)
  if (Number.isNaN(dt.getTime())) return '—'
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function toDatetimeLocalValue(value) {
  if (!value) return ''
  const dt = new Date(value)
  if (Number.isNaN(dt.getTime())) return ''
  const pad = n => String(n).padStart(2, '0')
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`
}

export async function downloadProtectedFile(url, fallbackName = 'attachment') {
  const res = await API.get(url, { responseType: 'blob' })
  const disposition = res.headers?.['content-disposition'] || ''
  let filename = fallbackName
  const utfMatch = disposition.match(/filename\*=UTF-8''([^;]+)/i)
  const plainMatch = disposition.match(/filename="([^"]+)"/i)
  if (utfMatch?.[1]) {
    try {
      filename = decodeURIComponent(utfMatch[1])
    } catch {
      filename = fallbackName
    }
  } else if (plainMatch?.[1]) {
    filename = plainMatch[1]
  }

  const blobUrl = URL.createObjectURL(res.data)
  const a = document.createElement('a')
  a.href = blobUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000)
}
