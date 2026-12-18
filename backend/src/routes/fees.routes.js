const express = require('express')
const crypto = require('crypto')
const router = express.Router()
const { z } = require('zod')
const pool = require('../config/db')
const protect = require('../middleware/auth.middleware')
const { authorize } = require('../middleware/auth.middleware')

const VALID_MODES = ['cash', 'upi', 'bank_transfer', 'bank transfer']

const createStructureSchema = z.object({
  department_id: z.coerce.number().int().positive(),
  semester: z.coerce.number().int().min(1).max(8),
  amount: z.coerce.number().positive(),
  due_date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable().or(z.literal('')),
  academic_year: z.string().trim().min(1).max(30),
  description: z.string().trim().max(500).optional().nullable(),
})

const recordPaymentSchema = z.object({
  student_id: z.coerce.number().int().positive(),
  fee_structure_id: z.coerce.number().int().positive(),
  amount_paid: z.coerce.number().positive(),
  payment_mode: z.string().trim().transform((v) => v.toLowerCase()).refine(
    (v) => VALID_MODES.includes(v),
    { message: 'payment_mode must be Cash, UPI, or Bank Transfer' }
  ).default('cash'),
  remarks: z.string().trim().max(500).optional().nullable(),
})

function parsePositiveInt(val) {
  if (typeof val === 'number') return Number.isInteger(val) && val > 0 ? val : null
  if (typeof val === 'string' && /^\d+$/.test(val.trim())) {
    const n = parseInt(val.trim(), 10)
    return Number.isInteger(n) && n > 0 ? n : null
  }
  return null
}

function generateReceiptNo() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const randPart = crypto.randomBytes(4).toString('hex').toUpperCase()
  return `RCP-${datePart}-${randPart}`
}

async function getStaffDepartmentId(userId) {
  const res = await pool.query('SELECT department_id FROM teacher_profiles WHERE user_id = $1', [userId])
  return res.rows[0]?.department_id || null
}

// 1. Student own fee summary, semester breakdown & payment history
router.get('/student', protect, authorize('student'), async (req, res) => {
  try {
    const spRes = await pool.query(
      `SELECT sp.user_id, sp.roll_number, sp.department_id, sp.semester, sp.section,
              d.name AS department_name, d.code AS dept_code
       FROM student_profiles sp
       JOIN departments d ON d.id = sp.department_id
       WHERE sp.user_id = $1`,
      [req.user.id]
    )
    const sp = spRes.rows[0]
    if (!sp) return res.status(404).json({ message: 'Student profile not found' })

    const structRes = await pool.query(
      `SELECT fs.id, fs.department_id, fs.semester, fs.amount, fs.due_date, fs.academic_year, fs.description,
              COALESCE(SUM(fp.amount_paid), 0)::numeric AS paid
       FROM fee_structures fs
       LEFT JOIN fee_payments fp ON fp.fee_structure_id = fs.id AND fp.student_id = $1
       WHERE fs.department_id = $2
       GROUP BY fs.id
       ORDER BY fs.academic_year DESC, fs.semester ASC`,
      [req.user.id, sp.department_id]
    )

    const todayStr = new Date().toISOString().slice(0, 10)
    let totalFees = 0
    let totalPaid = 0

    const structures = structRes.rows.map((r) => {
      const amount = parseFloat(r.amount)
      const paid = parseFloat(r.paid)
      const pending = Math.max(0, Math.round((amount - paid) * 100) / 100)
      totalFees += amount
      totalPaid += paid

      const dueStr = r.due_date ? (r.due_date instanceof Date ? r.due_date.toISOString().slice(0, 10) : String(r.due_date).slice(0, 10)) : null
      let status = 'pending'
      if (pending <= 0) status = 'paid'
      else if (dueStr && dueStr < todayStr) status = 'overdue'
      else if (paid > 0) status = 'partial'

      return {
        ...r,
        amount,
        paid,
        pending,
        status,
      }
    })

    const payRes = await pool.query(
      `SELECT fp.id, fp.fee_structure_id, fp.amount_paid, fp.payment_date, fp.payment_mode,
              fp.receipt_no, fp.remarks, fp.created_at,
              fs.semester, fs.academic_year, fs.description
       FROM fee_payments fp
       JOIN fee_structures fs ON fs.id = fp.fee_structure_id
       WHERE fp.student_id = $1
       ORDER BY fp.payment_date DESC, fp.id DESC`,
      [req.user.id]
    )

    res.json({
      cohort: {
        roll_number: sp.roll_number,
        department_name: sp.department_name,
        dept_code: sp.dept_code,
        semester: sp.semester,
        section: sp.section,
      },
      summary: {
        total_fees: Math.round(totalFees * 100) / 100,
        total_paid: Math.round(totalPaid * 100) / 100,
        total_pending: Math.max(0, Math.round((totalFees - totalPaid) * 100) / 100),
      },
      structures,
      payments: payRes.rows,
    })
  } catch (err) {
    console.error('GET /fees/student error:', err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

// 2. Owner-only (or Admin) receipt lookup
router.get('/receipts/:id', protect, authorize('student', 'super_admin', 'college_admin'), async (req, res) => {
  const id = parsePositiveInt(req.params.id)
  if (!id) return res.status(400).json({ message: 'Invalid receipt id' })

  try {
    const rRes = await pool.query(
      `SELECT fp.*, u.name AS student_name, sp.roll_number, sp.semester AS student_semester, sp.section,
              d.name AS department_name, d.code AS dept_code,
              fs.academic_year, fs.semester AS fee_semester, fs.amount AS total_fee, fs.description
       FROM fee_payments fp
       JOIN users u ON u.id = fp.student_id
       JOIN student_profiles sp ON sp.user_id = fp.student_id
       JOIN departments d ON d.id = sp.department_id
       JOIN fee_structures fs ON fs.id = fp.fee_structure_id
       WHERE fp.id = $1`,
      [id]
    )
    if (rRes.rows.length === 0) return res.status(404).json({ message: 'Receipt not found' })
    const receipt = rRes.rows[0]

    if (req.user.role === 'student' && Number(receipt.student_id) !== Number(req.user.id)) {
      return res.status(403).json({ message: 'Forbidden: cannot access another student receipt' })
    }

    res.json(receipt)
  } catch (err) {
    console.error('GET /fees/receipts/:id error:', err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

// 3. GET fee structures (Admin full, HOD own department read-only)
router.get('/structures', protect, authorize('super_admin', 'college_admin', 'hod'), async (req, res) => {
  try {
    const params = []
    let whereSql = ''
    if (req.user.role === 'hod') {
      const hodDept = await getStaffDepartmentId(req.user.id)
      if (!hodDept) return res.status(403).json({ message: 'HOD department profile not found' })
      params.push(hodDept)
      whereSql = 'WHERE fs.department_id = $1'
    }

    const result = await pool.query(
      `SELECT fs.*, d.name AS department, d.code AS dept_code
       FROM fee_structures fs
       JOIN departments d ON d.id = fs.department_id
       ${whereSql}
       ORDER BY fs.academic_year DESC, fs.semester`,
      params
    )
    res.json(result.rows)
  } catch (err) {
    console.error('GET /fees/structures error:', err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

// 4. POST create fee structure (Super Admin, College Admin only)
router.post('/structures', protect, authorize('super_admin', 'college_admin'), async (req, res) => {
  const parsed = createStructureSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid fee structure data' })
  }
  const d = parsed.data
  try {
    const result = await pool.query(
      `INSERT INTO fee_structures (department_id, semester, amount, due_date, academic_year, description)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING *`,
      [d.department_id, d.semester, d.amount, d.due_date || null, d.academic_year, d.description || null]
    )
    res.status(201).json(result.rows[0])
  } catch (err) {
    console.error('POST /fees/structures error:', err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

// 5. GET student fee status (Admin full, HOD own department read-only)
router.get('/students', protect, authorize('super_admin', 'college_admin', 'hod'), async (req, res) => {
  const deptId = parsePositiveInt(req.query.department_id)
  const sem = parsePositiveInt(req.query.semester)
  const academicYear = String(req.query.academic_year || '').trim()

  if (!deptId || !sem || sem > 8 || !academicYear) {
    return res.status(400).json({ message: 'Valid department_id, semester (1-8), and academic_year are required' })
  }

  try {
    if (req.user.role === 'hod') {
      const hodDept = await getStaffDepartmentId(req.user.id)
      if (!hodDept || Number(deptId) !== Number(hodDept)) {
        return res.status(403).json({ message: 'HOD can only view fee status in their own department' })
      }
    }

    const result = await pool.query(
      `SELECT u.id, u.name, sp.roll_number,
              fs.amount AS total_fee, fs.id AS fee_structure_id, fs.due_date,
              COALESCE(SUM(fp.amount_paid), 0)::numeric AS paid,
              GREATEST(0, fs.amount - COALESCE(SUM(fp.amount_paid), 0))::numeric AS pending
       FROM users u
       JOIN student_profiles sp ON sp.user_id = u.id
       JOIN fee_structures fs ON fs.department_id = sp.department_id AND fs.semester = sp.semester
       LEFT JOIN fee_payments fp ON fp.student_id = u.id AND fp.fee_structure_id = fs.id
       WHERE sp.department_id = $1 AND sp.semester = $2 AND fs.academic_year = $3
       GROUP BY u.id, u.name, sp.roll_number, fs.amount, fs.id, fs.due_date
       ORDER BY sp.roll_number`,
      [deptId, sem, academicYear]
    )
    res.json(result.rows)
  } catch (err) {
    console.error('GET /fees/students error:', err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

// 6. POST record offline/manual payment (Admin only, transactional overpayment protection)
router.post('/pay', protect, authorize('super_admin', 'college_admin'), async (req, res) => {
  const parsed = recordPaymentSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid payment payload' })
  }
  const { student_id, fee_structure_id, amount_paid, payment_mode, remarks } = parsed.data

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`fee_pay:${student_id}:${fee_structure_id}`])

    const fsRes = await client.query('SELECT * FROM fee_structures WHERE id = $1 FOR UPDATE', [fee_structure_id])
    if (fsRes.rows.length === 0) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Fee structure not found' })
    }
    const fs = fsRes.rows[0]

    const stuRes = await client.query(
      'SELECT user_id FROM student_profiles WHERE user_id = $1 AND department_id = $2 AND semester = $3',
      [student_id, fs.department_id, fs.semester]
    )
    if (stuRes.rows.length === 0) {
      await client.query('ROLLBACK')
      return res.status(400).json({ message: 'Student does not belong to this fee structure cohort' })
    }

    const paidRes = await client.query(
      'SELECT COALESCE(SUM(amount_paid), 0)::numeric AS already_paid FROM fee_payments WHERE student_id = $1 AND fee_structure_id = $2',
      [student_id, fee_structure_id]
    )
    const alreadyPaid = parseFloat(paidRes.rows[0].already_paid)
    const totalFee = parseFloat(fs.amount)
    if (alreadyPaid + amount_paid > totalFee + 0.001) {
      await client.query('ROLLBACK')
      return res.status(400).json({
        message: `Payment exceeds pending balance (Pending: ₹${Math.max(0, totalFee - alreadyPaid).toFixed(2)})`,
      })
    }

    const receiptNo = generateReceiptNo()
    const ins = await client.query(
      `INSERT INTO fee_payments (student_id, fee_structure_id, amount_paid, payment_mode, receipt_no, remarks)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING *`,
      [student_id, fee_structure_id, amount_paid, payment_mode, receiptNo, remarks || null]
    )

    const title = 'Fee Payment Recorded'
    const message = `Payment of ₹${amount_paid} (${payment_mode.toUpperCase()}) recorded for Sem ${fs.semester} (${fs.academic_year}). Receipt: ${receiptNo}`
    await client.query(
      `INSERT INTO notifications (user_id, title, message, type)
       SELECT $1::int, $2::varchar(200), $3::text, 'success'::varchar(20)
       WHERE NOT EXISTS (
         SELECT 1 FROM notifications n WHERE n.user_id = $1::int AND n.title = $2::varchar(200) AND n.message = $3::text
       )`,
      [student_id, title, message]
    )

    await client.query('COMMIT')
    res.status(201).json(ins.rows[0])
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {})
    console.error('POST /fees/pay error:', err.message)
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
})

module.exports = router
