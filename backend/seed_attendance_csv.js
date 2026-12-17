// Seed attendance from "Attendance CSA.csv" (Theory [T] + Practical [P] columns)
// Usage:
//   DATABASE_URL="<neon-connection-string>" node seed_attendance_csv.js
// CSV path: project root (one level above backend/)

const fs = require('fs')
const path = require('path')
const { Pool } = require('pg')

const pool = new Pool(
  process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } }
    : {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        database: process.env.DB_NAME || 'smart_campus',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || '',
      }
)

// CSV column index -> { subject, class_type }
// Columns after Batch: 5 theory subjects, Theory Total, 4 practical subjects, Practical Total, T+P, %
const SUBJECT_COLUMNS = {
  4:  { subject: 'Data Analytics',                 class_type: 'theory' },
  5:  { subject: 'Theory Of Computation',          class_type: 'theory' },
  6:  { subject: 'Database Management System',      class_type: 'theory' },
  7:  { subject: 'Internet and Web Technologies',   class_type: 'theory' },
  8:  { subject: 'VAC (TAP Cell)',                 class_type: 'theory' },
  10: { subject: 'Python',                         class_type: 'practical' },
  11: { subject: 'Theory Of Computation',         class_type: 'practical' },
  12: { subject: 'Database Management System',     class_type: 'practical' },
  13: { subject: 'Linux',                          class_type: 'practical' },
}

function parseCSV(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/\r/g, '')
  const lines = raw.split('\n').filter(l => l.trim().length > 0)
  // line 0: subject headers, line 1: totals row (starts with '#'), rest: students
  const totalsLine = lines[1].split(',')
  const totals = {}
  Object.keys(SUBJECT_COLUMNS).forEach(idx => {
    totals[idx] = parseInt(totalsLine[idx], 10) || 0
  })

  const students = []
  for (let i = 2; i < lines.length; i++) {
    const cols = lines[i].split(',')
    const roll = cols[1]?.trim()
    if (!roll) continue
    const attended = {}
    Object.keys(SUBJECT_COLUMNS).forEach(idx => {
      attended[idx] = parseInt(cols[idx], 10) || 0
    })
    students.push({ roll, attended })
  }
  return { totals, students }
}

async function main() {
  const csvPath = path.join(__dirname, '..', 'Attendance CSA.csv')
  if (!fs.existsSync(csvPath)) {
    console.error('CSV not found at', csvPath)
    process.exit(1)
  }

  const { totals, students } = parseCSV(csvPath)
  console.log(`Parsed ${students.length} students from CSV`)

  const client = await pool.connect()
  try {
    // Purani seeded attendance hatao (CSE sem 5) — CSV data hi source of truth hai
    await client.query(`DELETE FROM attendance a USING departments d
      WHERE a.department_id = d.id AND d.code = 'CSE' AND a.semester = 5 AND a.section = 'A'`)
    console.log('Old attendance rows cleared')

    // Roll -> user id map
    const users = await client.query(`
      SELECT sp.user_id, sp.roll_number FROM student_profiles sp
    `)
    const rollToId = {}
    users.rows.forEach(r => { rollToId[r.roll_number] = r.user_id })

    const deptRes = await client.query(`SELECT id FROM departments WHERE code = 'CSE' LIMIT 1`)
    const deptId = deptRes.rows[0].id

    let inserted = 0
    for (const s of students) {
      const uid = rollToId[s.roll]
      if (!uid) { console.warn('Skip (no user):', s.roll); continue }

      const values = []
      const params = []
      let p = 1
      Object.keys(SUBJECT_COLUMNS).forEach(colIdx => {
        const { subject, class_type } = SUBJECT_COLUMNS[colIdx]
        const total = totals[colIdx]
        const attended = Math.min(s.attended[colIdx], total)
        for (let i = 1; i <= total; i++) {
          const d = new Date(Date.now() - (total - i) * 86400000).toISOString().slice(0, 10)
          values.push(`($${p++}, $${p++}, $${p++}, $${p++}, $${p++}, $${p++}, $${p++}, $${p++}, $${p++})`)
          params.push(uid, deptId, 5, 'A', subject, d, class_type,
            i <= attended ? 'present' : 'absent', null)
        }
      })

      // chunks of 300 rows
      for (let start = 0; start < values.length; start += 300) {
        const chunkVals = values.slice(start, start + 300)
        const chunkParams = params.slice(start * 9, (start + 300) * 9)
        await client.query(
          `INSERT INTO attendance
             (student_id, department_id, semester, section, subject, date, class_type, status, marked_by)
           VALUES ${chunkVals.join(', ')}
           ON CONFLICT (student_id, subject, class_type, date) DO NOTHING`,
          chunkParams
        )
        inserted += chunkVals.length
      }
    }

    console.log(`Inserted ${inserted} attendance rows`)
    console.log('Done ✓')
  } finally {
    client.release()
    await pool.end()
  }
}

main().catch(err => {
  console.error('Seed failed:', err.message)
  process.exit(1)
})
