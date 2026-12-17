const path = require('path')
const multer = require('multer')

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5 MB
const MAX_ATTACHMENTS = 3

const FORMAT_RULES = {
  '.pdf': {
    mimes: ['application/pdf'],
    canonicalMime: 'application/pdf',
    verifySignature: buf => buf.length >= 5 && buf.subarray(0, 5).equals(Buffer.from('%PDF-')),
  },
  '.doc': {
    mimes: ['application/msword'],
    canonicalMime: 'application/msword',
    verifySignature: buf =>
      buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])),
  },
  '.docx': {
    mimes: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    canonicalMime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    verifySignature: buf => {
      if (buf.length < 30) return false
      if (!buf.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))) return false
      return buf.includes(Buffer.from('[Content_Types].xml')) && buf.includes(Buffer.from('word/'))
    },
  },
  '.txt': {
    mimes: ['text/plain'],
    canonicalMime: 'text/plain',
    verifySignature: buf => {
      if (!buf.length || buf.includes(0x00)) return false
      try {
        const text = new TextDecoder('utf-8', { fatal: true }).decode(buf)
        // Disallow ASCII control characters other than tab, LF, CR, FF.
        for (let i = 0; i < text.length; i++) {
          const code = text.charCodeAt(i)
          if (code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d && code !== 0x0c) {
            return false
          }
        }
        return true
      } catch {
        return false
      }
    },
  },
  '.png': {
    mimes: ['image/png'],
    canonicalMime: 'image/png',
    verifySignature: buf =>
      buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  '.jpg': {
    mimes: ['image/jpeg', 'image/jpg'],
    canonicalMime: 'image/jpeg',
    verifySignature: buf => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
  },
  '.jpeg': {
    mimes: ['image/jpeg', 'image/jpg'],
    canonicalMime: 'image/jpeg',
    verifySignature: buf => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
  },
}

function sanitizeFilename(rawName) {
  if (typeof rawName !== 'string') return ''
  const base = path.win32.basename(path.posix.basename(rawName))
  const cleaned = base
    .replace(/[\x00-\x1f\x7f]/g, '')
    .replace(/[/\\?%*:|"<>`;]/g, '_')
    .replace(/\.{2,}/g, '.')
    .replace(/\s+/g, ' ')
    .trim()

  if (!cleaned || cleaned === '.' || cleaned === '..') return ''
  if (cleaned.length <= 255) return cleaned

  const ext = path.extname(cleaned)
  const stem = cleaned.slice(0, Math.max(1, 255 - ext.length))
  return `${stem}${ext}`.slice(0, 255)
}

function validateUploadedFiles(files) {
  if (!Array.isArray(files)) return { ok: true, files: [] }
  if (files.length > MAX_ATTACHMENTS) {
    return { ok: false, message: `Maximum ${MAX_ATTACHMENTS} attachments allowed` }
  }

  const validated = []
  for (const file of files) {
    const filename = sanitizeFilename(file?.originalname || '')
    if (!filename) {
      return { ok: false, message: 'Invalid filename' }
    }

    const ext = path.extname(filename).toLowerCase()
    const rule = FORMAT_RULES[ext]
    if (!rule) {
      return { ok: false, message: `Unsupported file type '${ext || 'unknown'}'. Allowed: PDF, DOC, DOCX, TXT, PNG, JPG` }
    }

    const buf = file?.buffer
    if (!Buffer.isBuffer(buf) || buf.length === 0) {
      return { ok: false, message: `File '${filename}' is empty` }
    }
    if (buf.length > MAX_FILE_SIZE) {
      return { ok: false, message: `File '${filename}' exceeds the 5 MB limit` }
    }

    const clientMime = typeof file.mimetype === 'string' ? file.mimetype.split(';')[0].trim().toLowerCase() : ''
    if (!rule.mimes.includes(clientMime)) {
      return { ok: false, message: `Invalid MIME type '${clientMime || 'unknown'}' for ${ext} file` }
    }

    if (!rule.verifySignature(buf)) {
      return { ok: false, message: `File '${filename}' failed binary signature verification` }
    }

    validated.push({
      filename,
      mimeType: rule.canonicalMime,
      size: buf.length,
      buffer: buf,
    })
  }

  return { ok: true, files: validated }
}

const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_ATTACHMENTS,
  },
})

function uploadFilesMiddleware(fieldName = 'files', maxCount = MAX_ATTACHMENTS) {
  const handler = memoryUpload.array(fieldName, maxCount)
  return (req, res, next) => {
    handler(req, res, err => {
      if (!err) return next()
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ message: 'Each file must be 5 MB or smaller' })
        }
        if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
          return res.status(400).json({ message: `Maximum ${maxCount} attachments allowed under field '${fieldName}'` })
        }
        return res.status(400).json({ message: err.message })
      }
      return res.status(400).json({ message: 'Invalid multipart upload' })
    })
  }
}

function buildContentDisposition(rawFilename) {
  const safe = sanitizeFilename(rawFilename) || 'attachment'
  const asciiFallback = safe.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_')
  const encoded = encodeURIComponent(safe)
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`
}

module.exports = {
  MAX_FILE_SIZE,
  MAX_ATTACHMENTS,
  sanitizeFilename,
  validateUploadedFiles,
  uploadFilesMiddleware,
  buildContentDisposition,
}
