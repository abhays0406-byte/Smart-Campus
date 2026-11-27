const fs = require('fs')

// Subject mapping: [csv_col_index, subject_name, type]
// Theory: CS503, CS501, CS502, CS504A, Seminar
// Practical: CS506, CS501P, CS502P, CS505
const subjects = [
  { name: 'Theory Of Computation', code: 'CS501', type: 'theory' },
  { name: 'Database Management System', code: 'CS502', type: 'theory' },
  { name: 'Data Analytics', code: 'CS503', type: 'theory' },
  { name: 'Internet and Web Technologies', code: 'CS504A', type: 'theory' },
  { name: 'VAC (TAP Cell)', code: 'Seminar', type: 'theory' },
  { name: 'Python', code: 'CS506', type: 'practical' },
  { name: 'Theory Of Computation', code: 'CS501P', type: 'practical' },
  { name: 'Database Management System', code: 'CS502P', type: 'practical' },
  { name: 'Linux', code: 'CS505', type: 'practical' },
]

// Total classes per subject from CSV header row
// According to CSV: CS503[T]=27, CS501[T]=39, CS502[T]=24, CS504A[T]=37, Seminar[T]=33
// CS506[P]=10, CS501[P]=4, CS502[P]=6, CS505[P]=9
const totals = [39, 24, 27, 37, 33, 10, 4, 6, 9]

// Data from CSV (roll, name, batch, cs503, cs501, cs502, cs504a, seminar, th_total, cs506p, cs501p, cs502p, cs505p, pr_total, total, pct)
const students = [
  ['0905CS241001','AANYA BHADOURIA',16,27,10,21,15,8,2,4,7],
  ['0905CS241002','AASHI PAWAIYA',18,26,13,25,17,9,2,3,7],
  ['0905CS241003','AASTHA SALUNKE',23,31,18,26,25,8,2,3,9],
  ['0905CS241004','AAYUSH GUPTA',15,23,15,21,19,6,1,2,7],
  ['0905CS241005','ABHAY SINGH',18,24,17,22,18,7,4,4,6],
  ['0905CS241006','ABHAY SINGH RAJAWAT',0,0,1,0,3,0,0,0,0],
  ['0905CS241007','ABHIGYA SHARMA',22,27,18,24,21,7,1,3,7],
  ['0905CS241008','ABHIRAJ SINGH BUNDELA',11,14,11,6,14,7,2,3,4],
  ['0905CS241009','ABHISHEK SINGH BHADORIYA',7,11,8,8,10,6,2,2,2],
  ['0905CS241010','ABHISHEK SINGH GURJAR',7,16,10,8,14,6,3,1,4],
  ['0905CS241011','ABHISHEK SINGH TOMAR',16,23,13,16,16,7,1,2,6],
  ['0905CS241012','ABHISHEK YADAV',0,0,4,0,1,0,0,0,0],
  ['0905CS241013','ADITYA SHARMA',22,34,19,29,20,7,3,4,5],
  ['0905CS241014','ADITYA SHARMA',16,14,11,11,13,2,4,4,2],
  ['0905CS241015','ADITYA SHARMA',6,13,9,11,13,5,2,4,4],
  ['0905CS241016','ADITYA TOMAR',13,16,11,13,9,3,2,3,3],
  ['0905CS241017','ADITYA YADAV',0,0,0,0,0,0,0,0,0],
  ['0905CS241018','AGRIM AGRAWAL',18,26,18,22,15,10,2,4,7],
  ['0905CS241019','AKSHAT JAIN',23,35,21,34,23,9,4,5,5],
  ['0905CS241020','AMAN MATOLIYA',12,22,10,19,9,5,2,1,6],
  ['0905CS241021','AMAN SINGH KAURAV',8,19,13,14,11,4,3,4,5],
  ['0905CS241022','ANAMIKA GUPTA',4,9,8,9,4,3,1,2,3],
  ['0905CS241023','ANANT AGARWAL',19,29,19,25,17,10,2,5,6],
  ['0905CS241024','ANIKET JAIN',15,27,15,24,20,10,3,3,6],
  ['0905CS241025','ANIKET SHRIVASTAV',5,10,6,12,11,4,1,4,4],
  ['0905CS241026','ANIMESH MISHRA',14,14,6,12,11,4,2,2,7],
  ['0905CS241027','ANIRUDHA KHEMRIYA',15,18,15,18,16,6,2,4,5],
  ['0905CS241028','ANKESH',18,24,14,21,17,8,3,2,6],
  ['0905CS241029','ANKIT BHADORIYA',14,20,8,19,31,5,2,2,8],
  ['0905CS241030','ANKIT GOYAL',17,27,16,22,20,10,3,5,6],
  ['0905CS241031','ANKIT NARSWANI',16,28,15,25,18,7,2,2,8],
  ['0905CS241032','ANKIT RAJAK',13,17,9,16,14,5,2,1,5],
  ['0905CS241033','ANKUSH TYAGI',5,11,6,6,7,2,3,0,2],
  ['0905CS241034','ANMOL KHARYA',23,35,22,33,28,10,4,4,5],
  ['0905CS241035','ANOOP MAVAI',0,0,0,0,0,0,0,0,0],
  ['0905CS241036','ANOOP SINGH',4,12,9,8,7,3,2,3,3],
  ['0905CS241037','ANSH BANSAL',0,0,0,0,0,0,0,0,0],
  ['0905CS241038','ANSHMAN SHRIVASTAVA',15,21,16,22,19,9,2,3,4],
  ['0905CS241039','ANSHU JHA',18,28,16,25,18,8,3,4,8],
  ['0905CS241040','ANSHU KUMAR',0,0,0,0,1,0,0,0,0],
  ['0905CS241041','ANSHU RAJAK',19,30,18,31,24,10,3,3,8],
  ['0905CS241042','ANSHUL PACHAURI',18,27,19,28,22,10,2,4,8],
  ['0905CS241043','ANTRA CHAVHAN',3,3,3,5,2,5,1,1,2],
  ['0905CS241044','ANUJ SINGH',19,30,19,29,23,10,3,4,6],
  ['0905CS241045','ANUJ UPADHYAY',18,26,18,24,22,9,2,5,4],
  ['0905CS241046','ANURAG JOSHI',3,7,6,5,6,4,1,2,2],
  ['0905CS241047','ANURAG SINGH BHADORIYA',21,31,17,29,19,10,3,3,8],
  ['0905CS241048','ANUSHKA AGARWAL',17,25,15,24,19,8,2,4,6],
  ['0905CS241049','ANUSHKA SHRIVASTAVA',23,34,20,31,21,8,2,4,6],
  ['0905CS241050','ANVI SOMANI',22,27,19,25,23,6,3,5,6],
  ['0905CS241051','ARCHIT DIXIT',16,25,14,24,20,5,1,2,8],
  ['0905CS241052','ARJUN JHA',0,2,0,0,3,3,1,0,0],
  ['0905CS241053','ARJUN MISHRA',12,14,10,11,9,5,2,1,3],
  ['0905CS241054','ARYAN',0,1,0,0,1,0,0,0,0],
  ['0905CS241055','ARYAN DIXIT',20,29,18,26,20,6,4,6,6],
  ['0905CS241056','ARYAN SHARMA',10,20,13,13,14,5,3,3,5],
  ['0905CS241057','ARYAN SHARMA',0,0,0,1,0,0,0,0,0],
  ['0905CS241058','ARYAN SHRIVASTAVA',0,0,0,1,0,0,0,0,0],
  ['0905CS241059','ASHISH GOSWAMI',14,15,8,15,14,4,1,3,4],
  ['0905CS241060','ASHUTOSH GUPTA',15,21,15,19,17,6,4,4,5],
  ['0905CS241061','ASTHA GPTA',21,25,19,26,19,6,4,6,3],
  ['0905CS241062','ATHARV PURANIK',13,24,12,23,15,5,3,4,7],
  ['0905CS241063','ATHARVA NAYAK',19,28,13,29,22,4,5,7,6],
  ['0905CS241064','AVINASH SINGH',15,31,13,26,13,4,3,6,7],
]

// subject order in data: CS501T, CS502T, CS503T, CS504AT, SeminarT, CS506P, CS501P, CS502P, CS505P
const subjectOrder = [0,1,2,3,4,5,6,7,8] // index into subjects array

const lines = []
lines.push('-- Attendance Insert Script for CS-A 5th Sem')
lines.push('DO $$')
lines.push('DECLARE')
lines.push('  s_id INTEGER;')
lines.push('  dept_id INTEGER;')
lines.push('  i INTEGER;')
lines.push('BEGIN')
lines.push('  SELECT id INTO dept_id FROM departments WHERE code = \'CSE\' LIMIT 1;')
lines.push('')

for (const row of students) {
  const roll = row[0]
  // present counts: CS501T, CS502T, CS503T, CS504AT, SeminarT, CS506P, CS501P, CS502P, CS505P
  const present = [row[2], row[3], row[4], row[5], row[6], row[7], row[8], row[9], row[10]]

  lines.push(`  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '${roll}';`)
  lines.push(`  IF s_id IS NOT NULL THEN`)

  for (let i = 0; i < subjects.length; i++) {
    const subj = subjects[i]
    const presentCount = present[i]
    const totalCount = totals[i]
    if (totalCount === 0) continue

    // Insert 'present' records and 'absent' records as individual date-based rows
    // We'll use a simpler approach: insert aggregate-style using generate_series for dates
    // Present classes first, then absent
    lines.push(`    -- ${subj.name} (${subj.code}): ${presentCount}/${totalCount}`)
    lines.push(`    FOR i IN 1..${totalCount} LOOP`)
    lines.push(`      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)`)
    lines.push(`      VALUES (s_id, dept_id, 5, 'A', '${subj.name}', CURRENT_DATE - (${totalCount} - i), `)
    lines.push(`        CASE WHEN i <= ${presentCount} THEN 'present' ELSE 'absent' END, NULL)`)
    lines.push(`      ON CONFLICT DO NOTHING;`)
    lines.push(`    END LOOP;`)
  }

  lines.push(`  END IF;`)
  lines.push('')
}

lines.push('END $$;')

fs.writeFileSync('insert_attendance.sql', lines.join('\n'))
console.log('Done! insert_attendance.sql generated.')
