const bcrypt = require('bcryptjs')
const fs = require('fs')

const teachers = [
  ['EMP0001', 'Mr. Gaurav Dubey',    'gaurav.dubey@smartcampus.com',    'Professor'],
  ['EMP0002', 'Dr. Archana Tomar',   'archana.tomar@smartcampus.com',   'Associate Professor'],
  ['EMP0003', 'Dr. Pradeep Yadav',   'pradeep.yadav@smartcampus.com',   'Associate Professor'],
  ['EMP0004', 'Ms. Aruna Bajpai',    'aruna.bajpai@smartcampus.com',    'Assistant Professor'],
  ['EMP0005', 'Mr. Deepak Goswami',  'deepak.goswami@smartcampus.com',  'Assistant Professor'],
  ['EMP0006', 'Mr. Shailendra Pal',  'shailendra.pal@smartcampus.com',  'Lecturer'],
]

async function generate() {
  const lines = []
  lines.push('DO $$')
  lines.push('DECLARE')
  lines.push('  dept_id INTEGER;')
  lines.push('  uid INTEGER;')
  lines.push('BEGIN')
  lines.push("  SELECT id INTO dept_id FROM departments WHERE code = 'CSE' LIMIT 1;")
  lines.push('')

  for (const [emp_id, name, email, designation] of teachers) {
    const hash = await bcrypt.hash('0905', 10)
    lines.push(`  -- ${name}`)
    lines.push(`  INSERT INTO users (name, email, password_hash, role)`)
    lines.push(`  VALUES ('${name}', '${email}', '${hash}', 'teacher')`)
    lines.push(`  ON CONFLICT (email) DO NOTHING`)
    lines.push(`  RETURNING id INTO uid;`)
    lines.push(`  IF uid IS NOT NULL THEN`)
    lines.push(`    INSERT INTO teacher_profiles (user_id, employee_id, department_id, designation, joining_date)`)
    lines.push(`    VALUES (uid, '${emp_id}', dept_id, '${designation}', CURRENT_DATE)`)
    lines.push(`    ON CONFLICT DO NOTHING;`)
    lines.push(`  END IF;`)
    lines.push('')
  }

  // Update timetable teacher_id based on subject mapping
  lines.push('  -- Link teachers to timetable subjects')
  lines.push("  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0001') WHERE subject = 'Theory Of Computation';")
  lines.push("  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0002') WHERE subject IN ('Database Management System', 'Project Based Learning');")
  lines.push("  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0003') WHERE subject = 'Data Analytics';")
  lines.push("  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0004') WHERE subject = 'Internet and Web Technologies';")
  lines.push("  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0005') WHERE subject = 'Linux';")
  lines.push("  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0006') WHERE subject = 'Python';")
  lines.push("  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0002') WHERE subject = 'VAC (TAP Cell)';")

  lines.push('')
  lines.push("  RAISE NOTICE 'Teachers inserted and timetable linked successfully';")
  lines.push('END $$;')

  fs.writeFileSync('insert_teachers.sql', lines.join('\n'))
  console.log('Done! insert_teachers.sql generated.')
}

generate()
