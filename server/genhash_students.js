const bcrypt = require('bcryptjs')

const students = [
  ['0905CS241001','AANYA BHADOURIA','aanyabhadoria23@gmail.com','SUBODH SINGH BHADOURIA','DEEPA BHADOURIA','9301150788','9713142233'],
  ['0905CS241002','AASHI PAWAIYA','aashipawaiya04@gmail.com','SHAILENDRA SINGH PAWAIYA','RANI PAWAIYA','9827262778','7803084237'],
  ['0905CS241003','AASTHA SALUNKE','aasthasalunke1@gmail.com','SHEKHAR RAO SALUNKE','NEHA SALUNKE','9827680895','9340291542'],
  ['0905CS241004','AAYUSH GUPTA','aayushg6269@gmail.com','RAJESH GUPTA','MANJU GUPTA','6269860634','9301802451'],
  ['0905CS241005','ABHAY SINGH','abhay9752561512@gmail.com','ARVIND SINGH','SAROJ','9752561512','8878923422'],
  ['0905CS241006','ABHAY SINGH RAJAWAT','abhaysingh203020@gmail.com','SUDHIR SINGH RAJAWAT','RADHA RAJAWAT','9770934127','7047669837'],
  ['0905CS241007','ABHIGYA SHARMA','ahraaa56@gmail.com','HITENDRA SHARMA','RUCHI SHARMA','7772848375','8989481938'],
  ['0905CS241008','ABHIRAJ SINGH BUNDELA','abhirajbundela15@gmail.com','RAVINDRA SINGH BUNDELA','RANI PARMAR','7879952252','7999493059'],
  ['0905CS241009','ABHISHEK SINGH BHADORIYA','shivabhadouriya2498@gmail.com','ITENDRA SINGH BHADORIYA','ARCHANA DEVI','7974783634','9669073008'],
  ['0905CS241010','ABHISHEK SINGH GURJAR','abhishekgurjar9893@gmail.com','LOKENDRA SINGH GURJAR','MANJESH GURJAR','6261034828','8878905901'],
  ['0905CS241011','ABHISHEK SINGH TOMAR','abhisheksingh300605@gmail.com','DHRUB SINGH TOMAR','SANGEETA TOMAR','7222931352','7987138694'],
  ['0905CS241012','ABHISHEK YADAV','abhishekydv0809@gmail.com','RAJESH YADAV','RADHA YADAV','9201050896','9285569397'],
  ['0905CS241013','ADITYA SHARMA','adityasharmazzzzzzzzzz43@gmail.com','LALIT MOHAN SHARMA','UMA SHARMA','9399243280','9826211062'],
  ['0905CS241014','ADITYA SHARMA','sharmaaditya200604@gmail.com','SANJEEV SHARMA','REKHA SHARMA','8821947046','7898228819'],
  ['0905CS241015','ADITYA SHARMA','umas24037@gmail.com','MANISH SHARMA','POONAM SHARMA','7974259264','8878932585'],
  ['0905CS241016','ADITYA TOMAR','adityatomar@07879gmail.com','LT RAJENDRA SINGH TOMAR','SANDHYA TOMAR','7879354863','7879468872'],
  ['0905CS241017','ADITYA YADAV','adityyadav742@gmail.com','BUDDH SINGH YADAV','RANJANA YADAV','9754772274','7489411742'],
  ['0905CS241018','AGRIM AGRAWAL','agrimagrawal1325@gmail.com','MOHAN AGRAWAL','NEELAM AGRAWAL','9039725562','8224080570'],
  ['0905CS241019','AKSHAT JAIN','akshatjain6119@gmail.com','AMIT JAIN','RAJNI JAIN','8989740417','9425113239'],
  ['0905CS241020','AMAN MATOLIYA','sk12345678900@gmail.com','SURESH MATOLIYA','SHARDA MATOLIYA','7223976611','9926965755'],
  ['0905CS241021','AMAN SINGH KAURAV','amanskaurav12@gmail.com','RAVINDRA SINGH KAURAV','SHIMLA KAURAV','8103808957','7694083593'],
  ['0905CS241022','ANAMIKA GUPTA','anamikagupta9302145644@gmail.com','RAVISHANKAR GUPTA','TRILOKANI GUPTA','9302145644','8223059453'],
  ['0905CS241023','ANANT AGARWAL','anantagarwal774@gmail.com','DINESH AGARWAL','NEERUPMA AGARWAL','6265085205','7987730937'],
  ['0905CS241024','ANIKET JAIN','jainaniket102@gmail.com','VIJAY JAIN','ANJU JAIN','8602471535','8602942021'],
  ['0905CS241025','ANIKET SHRIVASTAV','as9822575@gmail.com','VIJAY SHRIVASTAV','PRITI SHRIVASTAV','8982332473','8120020446'],
  ['0905CS241026','ANIMESH MISHRA','animeshmishra065@gmail.com','ANUPAM MISHRA','SARITA MISHRA','9301832109','6264640894'],
  ['0905CS241027','ANIRUDHA KHEMRIYA','anirudkhemriya@gmail.com','SURENDRA KHEMRIYA','POOJA','9109457494','9131078070'],
  ['0905CS241028','ANKESH','congressg6@gmail.com','RAMLAKHAN','GEETA','8120167198','9754817604'],
  ['0905CS241029','ANKIT BHADORIYA','manoramabhadoriya0@gmail.com','DHIRENDRA SINGH BHADORIYA','MANORAMA BHADORIYA','7067803246','9302461733'],
  ['0905CS241030','ANKIT GOYAL','ankitagoyalsbi012@gmail.com','RAMKUMAR GOYAL','MANJU GOYAL','7566386250',''],
  ['0905CS241031','ANKIT NARSWANI','narswaniankit25@gmail.com','AJAY KUMAR NARSWANI','HANISHA NARSWANI','7879628238','8770130290'],
  ['0905CS241032','ANKIT RAJAK','ankitrajak00369@gmail.com','SHYAM KUMAR RAJAK','REKHA RAJAK','9285387359','9174918687'],
  ['0905CS241033','ANKUSH TYAGI','ankushtyagi387@gmail.com','SATISH TYAGI','NEETU TYAGI','9584620492','7697174092'],
  ['0905CS241034','ANMOL KHARYA','kharyaanmol@gmail.com','SANJAY KHARYA','RADHA KHARYA','7000402074','7905336924'],
  ['0905CS241035','ANOOP MAVAI','anoopmavai0979@gmail.com','MOHAN SINGH MAVAI','MAMTA MAVAI','7879416134','9926916221'],
  ['0905CS241036','ANOOP SINGH','anooptomar121@gmail.com','KAUSHLENDRA SINGH TOMAR','MANOJ DEVI','9584168733','8120176679'],
  ['0905CS241037','ANSH BANSAL','bansalansh28@gmail.com','MUKESH BANSAL','JYOTI','7869980364','9893140131'],
  ['0905CS241038','ANSHMAN SHRIVASTAVA','anshmanshrivastava42@gmail.com','VIRENDRA SHRIVASTAVA','ANAMIKA SHRIVASTAVA','7400692330','9755566502'],
  ['0905CS241039','ANSHU JHA','ajha66058@gmail.com','LALIT JHA','USHA JHA','9301590650','9074709062'],
  ['0905CS241040','ANSHU KUMAR','khusu2729c@gmail.com','UPENDRA PRASAD','GEETA DEVI','8102218547','9834288698'],
  ['0905CS241041','ANSHU RAJAK','rajakanshu258@gmail.com','NARENDRA RAJAK','SUSHMA RAJAK','8989965355','8120624785'],
  ['0905CS241042','ANSHUL PACHAURI','anshulpachauri2004@gmail.com','RAVI PACHAURI','SEEMA PACHAURI','9389019577','8989807397'],
  ['0905CS241043','ANTRA CHAVHAN','antrachavhan@gmail.com','DHARMENDRA RAV CHAVHAN','RINKY CHAVHAN','9329714080','6261007848'],
  ['0905CS241044','ANUJ SINGH','anujsingh90398@gmail.com','RAJBEER SINGH','ANURADHA DEVI','9039814363','7300085350'],
  ['0905CS241045','ANUJ UPADHYAY','anujextra@gmail.com','MANISH UPADHYAY','POONAM UPADHYAY','7725819183','8458980527'],
  ['0905CS241046','ANURAG JOSHI','sj6578045@gmail.com','SONU JOSHI','MANISHA JOSHI','7509492896','9691829552'],
  ['0905CS241047','ANURAG SINGH BHADORIYA','bhadoriyaanurag621@gmail.com','NARENDRA SINGH BHADORIYA','MEENA BHADORIYA','9826236900','9479342513'],
  ['0905CS241048','ANUSHKA AGARWAL','anushkaagarwal812@gmail.com','ANSHU AGARWAL','RUCHI AGARWAL','9131297589','9826225548'],
  ['0905CS241049','ANUSHKA SHRIVASTAVA','anushshrivastava8@gmail.com','LOKRANJAN SHRIVASTAVA','SEEMA SHRIVASTAVA','9826562113','7999711397'],
  ['0905CS241050','ANVI SOMANI','anvisomani34@gmail.com','SHIVPRAKASH SOMANI','VANDANA SOMANI','7803849007','7415570922'],
  ['0905CS241051','ARCHIT DIXIT','architdixit10@gmail.com','RAJESH DIXIT','KIRAN LATA DIXIT','9179934659','8839438657'],
  ['0905CS241052','ARJUN JHA','jhaarjun721@gmail.com','ANIL KUMAR JHA','GEETA JHA','9131163345','9589228501'],
  ['0905CS241053','ARJUN MISHRA','arjunmishra122333@gmail.com','GOVIND MISHRA','RENU MISHRA','7049325114','8770449705'],
  ['0905CS241054','ARYAN','yadana762580@gmail.com','BHUP SINGH','REKHA','7987963169','9754397629'],
  ['0905CS241055','ARYAN DIXIT','dixitaryan005@gmail.com','AKHILESHWAR DIXIT','VIMLESH DIXIT','8120033494','7489177804'],
  ['0905CS241056','ARYAN SHARMA','aryanmarch39@gmail.com','RAMAN SHARMA','ANIL SHARMA','8269283446','9425140152'],
  ['0905CS241057','ARYAN SHARMA','as690149@gmail.com','AJAY SHARMA','MEENU SHARMA','7987781089','9826216367'],
  ['0905CS241058','ARYAN SHRIVASTAVA','shrivastavaAryn4709@gmail.com','PANKAJ KUMAR PABIA','JAGRATI SHRIVASTAVA','9691992389','9425401946'],
  ['0905CS241059','ASHISH GOSWAMI','goswamiashish488@gmail.com','SATVEER GIRI','RASHMI GOSWAMI','9039678848','9584802295'],
  ['0905CS241060','ASHUTOSH GUPTA','ashutosh.001.gupta@gmail.com','SANJEEV KUMAR GUPTA','SEEMA GUPTA','7000463264','9669811648'],
  ['0905CS241061','ASTHA GPTA','newsanjeevgupta@gmail.com','SANJEEV GUPTA','VARSHA GUPTA','7691971015','9171078807'],
  ['0905CS241062','ATHARV PURANIK','atharvpuranik2005@gmail.com','MILIND PURANIK','CHITRA PURANIK','7440981742','8109250414'],
  ['0905CS241063','ATHARVA NAYAK','atharvanayak2006@gmail.com','AJESH KUMAR NAYAK','BINTI NAYAK','8305029118','9343451870'],
  ['0905CS241064','AVINASH SINGH','itsyouravi990@gmail.com','SANJOO SINGH','MAYA DEVI','9399613345','8109189386'],
]

async function generate() {
  // CSE department id = 1 (first department), semester 5, section A
  // We'll get dept id from DB, for now hardcode as placeholder
  const lines = []
  lines.push('-- CS-A 5th Sem Students Insert Script')
  lines.push('-- Run: psql -U postgres -d smart_campus -f insert_students.sql')
  lines.push('')
  lines.push('DO $$')
  lines.push('DECLARE')
  lines.push('  dept_id INTEGER;')
  lines.push('  student_uid INTEGER;')
  lines.push('  parent_uid INTEGER;')
  lines.push('BEGIN')
  lines.push('  SELECT id INTO dept_id FROM departments WHERE code = \'CSE\' LIMIT 1;')
  lines.push('')

  for (const [roll, name, email, fatherName, motherName, phone, parentPhone] of students) {
    const studentHash = await bcrypt.hash(roll, 10)
    const guardianName = `${fatherName} & ${motherName}`
    const parentEmail = parentPhone ? `${parentPhone}@parent.local` : null
    const parentHash = parentPhone ? await bcrypt.hash(parentPhone, 10) : null
    const safeEmail = email.trim().toLowerCase()
    const safeParentName = guardianName.replace(/'/g, "''")
    const safeName = name.replace(/'/g, "''")
    const safeFather = fatherName.replace(/'/g, "''")

    lines.push(`  -- ${name}`)
    lines.push(`  INSERT INTO users (name, email, password_hash, role)`)
    lines.push(`  VALUES ('${safeName}', '${safeEmail}', '${studentHash}', 'student')`)
    lines.push(`  ON CONFLICT (email) DO NOTHING`)
    lines.push(`  RETURNING id INTO student_uid;`)
    lines.push(`  IF student_uid IS NOT NULL THEN`)
    lines.push(`    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)`)
    lines.push(`    VALUES (student_uid, '${roll}', dept_id, 5, 'A', 2024, '${phone}', '${safeParentName}', '${parentPhone}', 'Gwalior, MP')`)
    lines.push(`    ON CONFLICT (roll_number) DO NOTHING;`)

    if (parentPhone && parentEmail && parentHash) {
      const safeParentEmail = parentEmail.trim().toLowerCase()
      lines.push(`    INSERT INTO users (name, email, password_hash, role)`)
      lines.push(`    VALUES ('${safeFather}', '${safeParentEmail}', '${parentHash}', 'parent')`)
      lines.push(`    ON CONFLICT (email) DO NOTHING`)
      lines.push(`    RETURNING id INTO parent_uid;`)
      lines.push(`    IF parent_uid IS NOT NULL THEN`)
      lines.push(`      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;`)
      lines.push(`    END IF;`)
    }

    lines.push(`  END IF;`)
    lines.push('')
  }

  lines.push('END $$;')

  const fs = require('fs')
  fs.writeFileSync('insert_students.sql', lines.join('\n'))
  console.log('Done! insert_students.sql generated.')
}

generate()
