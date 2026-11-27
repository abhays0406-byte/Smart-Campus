-- CS-A 5th Sem Students Insert Script
-- Run: psql -U postgres -d smart_campus -f insert_students.sql

DO $$
DECLARE
  dept_id INTEGER;
  student_uid INTEGER;
  parent_uid INTEGER;
BEGIN
  SELECT id INTO dept_id FROM departments WHERE code = 'CSE' LIMIT 1;

  -- AANYA BHADOURIA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('AANYA BHADOURIA', 'aanyabhadoria23@gmail.com', '$2b$10$AL0sZq5H7JI1nyEPV8KPh.GSZNGlvhZWjPMM74lL0UX87CaB/lSDG', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241001', dept_id, 5, 'A', 2024, '9301150788', 'SUBODH SINGH BHADOURIA & DEEPA BHADOURIA', '9713142233', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('SUBODH SINGH BHADOURIA', '9713142233@parent.local', '$2b$10$OEtbqI17d9RgA/SoZTlVLednLD2HycSB/J4qDU1TplvBg5gWHseJq', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- AASHI PAWAIYA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('AASHI PAWAIYA', 'aashipawaiya04@gmail.com', '$2b$10$2yDSjj8xl4sIaKmQ1AuTIOa6dFLOls6m/xmKLng/AGhXFaFcK6t0O', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241002', dept_id, 5, 'A', 2024, '9827262778', 'SHAILENDRA SINGH PAWAIYA & RANI PAWAIYA', '7803084237', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('SHAILENDRA SINGH PAWAIYA', '7803084237@parent.local', '$2b$10$z2dVueA57cN3iT9qQhfG5upBYudOSt49oqp9SgZz4JGjtEOK78HCy', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- AASTHA SALUNKE
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('AASTHA SALUNKE', 'aasthasalunke1@gmail.com', '$2b$10$MICB73qduSeSovnwVJbqtuNz.Kuhefh7U1aiMcasTg4xhMEJRUEkK', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241003', dept_id, 5, 'A', 2024, '9827680895', 'SHEKHAR RAO SALUNKE & NEHA SALUNKE', '9340291542', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('SHEKHAR RAO SALUNKE', '9340291542@parent.local', '$2b$10$/o0h6MfIFft8vuO0UGDwL.06OS56EkYnknSKqlXYApGKdz7MZMdES', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- AAYUSH GUPTA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('AAYUSH GUPTA', 'aayushg6269@gmail.com', '$2b$10$qKWKezC3tMVniUki7G102.k/Sc9YpBCAM/yN0pd/qik1DWkWTqgHm', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241004', dept_id, 5, 'A', 2024, '6269860634', 'RAJESH GUPTA & MANJU GUPTA', '9301802451', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('RAJESH GUPTA', '9301802451@parent.local', '$2b$10$/ZAbsmd29tMZIqdGS6za8uXOiinvlR9NncmGTr/2iDppxY5fjTrtu', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ABHAY SINGH
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ABHAY SINGH', 'abhay9752561512@gmail.com', '$2b$10$Cx47Ms7ie.PAYG2JTANGVeWFo5uEgC06OvqRzVZeKkiVtIWbLIbS.', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241005', dept_id, 5, 'A', 2024, '9752561512', 'ARVIND SINGH & SAROJ', '8878923422', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('ARVIND SINGH', '8878923422@parent.local', '$2b$10$oSy8zoGFldTVmrHf0jVEBOSqcvbvYrAZOF0sJ5Cd2zqQPbQ8IS4qm', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ABHAY SINGH RAJAWAT
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ABHAY SINGH RAJAWAT', 'abhaysingh203020@gmail.com', '$2b$10$/o2VXGcht1anq4PcIr9DguQhUXayVomj6919sKWTDftPYzDfA6djK', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241006', dept_id, 5, 'A', 2024, '9770934127', 'SUDHIR SINGH RAJAWAT & RADHA RAJAWAT', '7047669837', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('SUDHIR SINGH RAJAWAT', '7047669837@parent.local', '$2b$10$Y44Hc/s9y5LzWEfbpIdjmuUaonQA.pM4Bct8USKV5xDlRPrCU1Cf.', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ABHIGYA SHARMA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ABHIGYA SHARMA', 'ahraaa56@gmail.com', '$2b$10$AcotCPTVszV33/4DqN/zh.ydyE2uh9d1KcN20x4arJZOKzIe.BB1G', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241007', dept_id, 5, 'A', 2024, '7772848375', 'HITENDRA SHARMA & RUCHI SHARMA', '8989481938', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('HITENDRA SHARMA', '8989481938@parent.local', '$2b$10$lmgfB610Asw78J6h1rpKt./rsnn39b6qry09w3FnZTNmNn5CytT6O', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ABHIRAJ SINGH BUNDELA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ABHIRAJ SINGH BUNDELA', 'abhirajbundela15@gmail.com', '$2b$10$Bfv/ufS8/zm8BDNh/HRA.OH86yUj2S0cZLaL7OsNfuHfaY9t/bqO6', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241008', dept_id, 5, 'A', 2024, '7879952252', 'RAVINDRA SINGH BUNDELA & RANI PARMAR', '7999493059', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('RAVINDRA SINGH BUNDELA', '7999493059@parent.local', '$2b$10$RDRCa4ytjqvhX4Fw2uRliuFp7Z0sh9roIzT.sXWbcltNzE32nyvPW', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ABHISHEK SINGH BHADORIYA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ABHISHEK SINGH BHADORIYA', 'shivabhadouriya2498@gmail.com', '$2b$10$CDwSzAZtNLzHbPM0.2pSt.F6lTRe5lZ5LXQTfCbbeawRgC486hSr6', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241009', dept_id, 5, 'A', 2024, '7974783634', 'ITENDRA SINGH BHADORIYA & ARCHANA DEVI', '9669073008', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('ITENDRA SINGH BHADORIYA', '9669073008@parent.local', '$2b$10$velt58Ka7.1tM8kewIsniu1nhw.qOHoS.3BQk52qugw1HZpirssJa', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ABHISHEK SINGH GURJAR
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ABHISHEK SINGH GURJAR', 'abhishekgurjar9893@gmail.com', '$2b$10$RcDbr.pbfKxVa7IOzEB8OO1jdiTE2maFYEVocHieIAFgabZUuW/RG', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241010', dept_id, 5, 'A', 2024, '6261034828', 'LOKENDRA SINGH GURJAR & MANJESH GURJAR', '8878905901', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('LOKENDRA SINGH GURJAR', '8878905901@parent.local', '$2b$10$/1/f1aSvLAdZnJTnY0BC2.jI03jyeh8vH.iFB8ezAyKQnpl8pXHwK', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ABHISHEK SINGH TOMAR
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ABHISHEK SINGH TOMAR', 'abhisheksingh300605@gmail.com', '$2b$10$z2LtgPQp4ygkqwTG6O.Mze7goOUj7j3Iw3s8QVIaGq3P.kENmhhZi', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241011', dept_id, 5, 'A', 2024, '7222931352', 'DHRUB SINGH TOMAR & SANGEETA TOMAR', '7987138694', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('DHRUB SINGH TOMAR', '7987138694@parent.local', '$2b$10$4IA9iR7thVQxB0/RkKQUQO20NnzUvD2CJKlAHePvQma9Z2TY/ibBa', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ABHISHEK YADAV
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ABHISHEK YADAV', 'abhishekydv0809@gmail.com', '$2b$10$czZcdGzPYq6CPM1gEK0l2eva9R2lhIL5QcfH0G3cRuH5SXsXghK.m', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241012', dept_id, 5, 'A', 2024, '9201050896', 'RAJESH YADAV & RADHA YADAV', '9285569397', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('RAJESH YADAV', '9285569397@parent.local', '$2b$10$yrJYcQCTKIqf.QoB2LWnc.lFWsVSOaUJvjhxRk8MWDR4WSblhvU2e', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ADITYA SHARMA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ADITYA SHARMA', 'adityasharmazzzzzzzzzz43@gmail.com', '$2b$10$MJCO6WEecdHcZACzeY8YpOqiI7zgOGi8F5aZyTgbvRDragQ6n6Vq2', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241013', dept_id, 5, 'A', 2024, '9399243280', 'LALIT MOHAN SHARMA & UMA SHARMA', '9826211062', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('LALIT MOHAN SHARMA', '9826211062@parent.local', '$2b$10$8UbM.kBSYpd11bRHDFzrHetco6N8H0d1elX1ecSo/ztFldzoQwmtW', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ADITYA SHARMA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ADITYA SHARMA', 'sharmaaditya200604@gmail.com', '$2b$10$OcBe2r8t12pJHw.brvpTfuep.mMXtoTZZsr.SqVRxPJVhdAzRlyvS', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241014', dept_id, 5, 'A', 2024, '8821947046', 'SANJEEV SHARMA & REKHA SHARMA', '7898228819', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('SANJEEV SHARMA', '7898228819@parent.local', '$2b$10$nsOFtxHWjZLskzJ3hOSNxufvl9SHF9Ng1BSjEezCMpB.yqki76EQG', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ADITYA SHARMA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ADITYA SHARMA', 'umas24037@gmail.com', '$2b$10$eFq8.HFkEwU3i6Qra1m20OUKFQKmZIijWBNMYlMDVnKRUYXkfi9/O', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241015', dept_id, 5, 'A', 2024, '7974259264', 'MANISH SHARMA & POONAM SHARMA', '8878932585', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('MANISH SHARMA', '8878932585@parent.local', '$2b$10$n.GVeQDW0n4ElJA8x51rJua/YO.lewcuQo4d3EsNd9MEEUtmEoH/O', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ADITYA TOMAR
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ADITYA TOMAR', 'adityatomar@07879gmail.com', '$2b$10$/UG3gzHZEBbCxYiiJxXNXuQ3.t1BnFr.a/yJ/V2tvDR6Y2HJKtrTG', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241016', dept_id, 5, 'A', 2024, '7879354863', 'LT RAJENDRA SINGH TOMAR & SANDHYA TOMAR', '7879468872', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('LT RAJENDRA SINGH TOMAR', '7879468872@parent.local', '$2b$10$XhzYgsTjROzJx32r65nbleYSlreK6UesixTnuo2bB2zt6LKP.4jMK', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ADITYA YADAV
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ADITYA YADAV', 'adityyadav742@gmail.com', '$2b$10$2M9RWiceuGnlrqwD3NVt7.7b4CxUGOUqCVZ3.aJw.q/XcNDqJwkSa', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241017', dept_id, 5, 'A', 2024, '9754772274', 'BUDDH SINGH YADAV & RANJANA YADAV', '7489411742', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('BUDDH SINGH YADAV', '7489411742@parent.local', '$2b$10$NqqWStYavEqqnyYrONyhdOJYAGwGxfCt6iSRbtaoO2BqS6Lhnzi86', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- AGRIM AGRAWAL
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('AGRIM AGRAWAL', 'agrimagrawal1325@gmail.com', '$2b$10$n34oX/WBSmaYLmjuXP3QoeZrIVXzxvdpsH66iwgSkpQgCFt.dlQEC', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241018', dept_id, 5, 'A', 2024, '9039725562', 'MOHAN AGRAWAL & NEELAM AGRAWAL', '8224080570', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('MOHAN AGRAWAL', '8224080570@parent.local', '$2b$10$l1t3NCJ2Jhg/uZge.ZEQJO.8gfzp7MEoEZDdeCrZdfDOBZCGFsarC', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- AKSHAT JAIN
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('AKSHAT JAIN', 'akshatjain6119@gmail.com', '$2b$10$vKVku8LO7vwZxsEiy1F7VOoj5TwA/wmZp76L0d.VMHXLyZ62ELZHu', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241019', dept_id, 5, 'A', 2024, '8989740417', 'AMIT JAIN & RAJNI JAIN', '9425113239', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('AMIT JAIN', '9425113239@parent.local', '$2b$10$QvYxlHyb1lhMF47.4RAdxuiYdvLH6emwjaJEELr.Zz4LQQQcN7Ss6', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- AMAN MATOLIYA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('AMAN MATOLIYA', 'sk12345678900@gmail.com', '$2b$10$p1wD7KkQq3I9C.4cAqhib.CWov6MEwpAjXZJD.wQAXmXrwGKwwqe6', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241020', dept_id, 5, 'A', 2024, '7223976611', 'SURESH MATOLIYA & SHARDA MATOLIYA', '9926965755', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('SURESH MATOLIYA', '9926965755@parent.local', '$2b$10$3sDJQlvrbJpDHsdR6.wkkOdP6md8UsHy54WQAR6QwFPUWYKUygLhO', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- AMAN SINGH KAURAV
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('AMAN SINGH KAURAV', 'amanskaurav12@gmail.com', '$2b$10$Zg7/Uvol3dePkJFIIsYE7.6SBVJ8XsINfJ1FyVTYhoI3yAn67DezC', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241021', dept_id, 5, 'A', 2024, '8103808957', 'RAVINDRA SINGH KAURAV & SHIMLA KAURAV', '7694083593', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('RAVINDRA SINGH KAURAV', '7694083593@parent.local', '$2b$10$k7YBux4eqLJJv0wMrvak9eFyTvSlsbFLCq2oajcCEtay3purS8HQS', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANAMIKA GUPTA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANAMIKA GUPTA', 'anamikagupta9302145644@gmail.com', '$2b$10$SHyt3WhFeF/Aboi0xdLgM.jzPH2Z1ZSR29dvRy66/6LbqwIL1mJRi', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241022', dept_id, 5, 'A', 2024, '9302145644', 'RAVISHANKAR GUPTA & TRILOKANI GUPTA', '8223059453', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('RAVISHANKAR GUPTA', '8223059453@parent.local', '$2b$10$jPkU0NEDAYQ.2Lrm9bpqA.o3UtqpuPu0gUQNPJaJzJ0P0Cgmzeyrm', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANANT AGARWAL
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANANT AGARWAL', 'anantagarwal774@gmail.com', '$2b$10$FLOZ4B7Hb0btvXGkHOOqQ.8c.HXnEfeWbn5u9MlbCXgLzOphGk2iu', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241023', dept_id, 5, 'A', 2024, '6265085205', 'DINESH AGARWAL & NEERUPMA AGARWAL', '7987730937', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('DINESH AGARWAL', '7987730937@parent.local', '$2b$10$jt8.s/OBcXJbmlgjt9EXpuNa1yMMIda8m1B7kA.pCg2AYe3Jt/06q', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANIKET JAIN
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANIKET JAIN', 'jainaniket102@gmail.com', '$2b$10$wEieulmaBfx6YlbMm0phS.9M8oszI7PDDL.ReeUmp8bYi5dxRyFK6', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241024', dept_id, 5, 'A', 2024, '8602471535', 'VIJAY JAIN & ANJU JAIN', '8602942021', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('VIJAY JAIN', '8602942021@parent.local', '$2b$10$EjS7yeAE4ohus3MWzLLSw.CeZ.K8cNgmsnc/CfEcaeyJQ/GWjTRpG', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANIKET SHRIVASTAV
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANIKET SHRIVASTAV', 'as9822575@gmail.com', '$2b$10$Y6nwJGSF/DV0vZB51TFU4ebN0NrikJQ/1nwN/WxApwSwGVsBmDp.y', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241025', dept_id, 5, 'A', 2024, '8982332473', 'VIJAY SHRIVASTAV & PRITI SHRIVASTAV', '8120020446', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('VIJAY SHRIVASTAV', '8120020446@parent.local', '$2b$10$DSi2Uy7oaqAP7j20J4YDo.STxdYOgRhOcENNoThGENyvlwPevsP3W', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANIMESH MISHRA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANIMESH MISHRA', 'animeshmishra065@gmail.com', '$2b$10$C13DF3SUFTnOLjalb1/S/O/9TLHcAU/NPX17xTTyAwxQnvMDrG7QG', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241026', dept_id, 5, 'A', 2024, '9301832109', 'ANUPAM MISHRA & SARITA MISHRA', '6264640894', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('ANUPAM MISHRA', '6264640894@parent.local', '$2b$10$i0eVeGRN1tKv7nSVaPwkp.3WeyYygWioc7OGeS7XNmhB9QqH5fBQu', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANIRUDHA KHEMRIYA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANIRUDHA KHEMRIYA', 'anirudkhemriya@gmail.com', '$2b$10$/rOL1nrjZn1ZZSPbWl6qS.ByklCd/4uR8j2TgjzyitGOW66eL6X.i', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241027', dept_id, 5, 'A', 2024, '9109457494', 'SURENDRA KHEMRIYA & POOJA', '9131078070', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('SURENDRA KHEMRIYA', '9131078070@parent.local', '$2b$10$m7NQJ1OcKlFrwGI7aHDuV.0zEm2qe1RbCZed47FO9NS4hd7fD8oQC', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANKESH
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANKESH', 'congressg6@gmail.com', '$2b$10$otQnKhrR6/xfENqT3lYnkeuYElBUbNSXRlMEmaO44oXE9Mw6Psu1G', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241028', dept_id, 5, 'A', 2024, '8120167198', 'RAMLAKHAN & GEETA', '9754817604', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('RAMLAKHAN', '9754817604@parent.local', '$2b$10$G2d0AZPkdPzgztBT4P8RLevyDA8/71Pz.6dHRFgBhlgg4uuUOmIY2', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANKIT BHADORIYA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANKIT BHADORIYA', 'manoramabhadoriya0@gmail.com', '$2b$10$Tdz7FkKOWUSPJKubRfkvqeITZcwuGXf/sX.k9hdx8UlVKHCgfjlqy', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241029', dept_id, 5, 'A', 2024, '7067803246', 'DHIRENDRA SINGH BHADORIYA & MANORAMA BHADORIYA', '9302461733', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('DHIRENDRA SINGH BHADORIYA', '9302461733@parent.local', '$2b$10$RBdENHw95jrh/v47Jgkh5eemSZB8kn5qnd0fDgFLw45Wg9bQyVHs2', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANKIT GOYAL
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANKIT GOYAL', 'ankitagoyalsbi012@gmail.com', '$2b$10$Vjc/FuuCSy5r3p1EOM0YQup1ef0fwe/jbCGy00rc9avzvposHjNce', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241030', dept_id, 5, 'A', 2024, '7566386250', 'RAMKUMAR GOYAL & MANJU GOYAL', '', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
  END IF;

  -- ANKIT NARSWANI
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANKIT NARSWANI', 'narswaniankit25@gmail.com', '$2b$10$LRDI5HgbDrrRbAxtaEBE6ud9EkfW20kJlKoFDTVdaCp3h8RIbCCKe', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241031', dept_id, 5, 'A', 2024, '7879628238', 'AJAY KUMAR NARSWANI & HANISHA NARSWANI', '8770130290', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('AJAY KUMAR NARSWANI', '8770130290@parent.local', '$2b$10$rCH.wyZN6o7GM2ErJ1F9e.2WoCtx9QrpwuMKhZK0VWz2iKtehpBAi', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANKIT RAJAK
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANKIT RAJAK', 'ankitrajak00369@gmail.com', '$2b$10$7YoRlxziN6CAvzhZUTkdaeO0moSLgZawMbS7Gi.9eLnZlCKwR2duG', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241032', dept_id, 5, 'A', 2024, '9285387359', 'SHYAM KUMAR RAJAK & REKHA RAJAK', '9174918687', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('SHYAM KUMAR RAJAK', '9174918687@parent.local', '$2b$10$9pYR5nAlPa/7dxdIkmGQJumpfTs.5DRewMOcz31Sojk1t.mI04fE.', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANKUSH TYAGI
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANKUSH TYAGI', 'ankushtyagi387@gmail.com', '$2b$10$HRMhWaYmzFJqruMYFWw8A.2Waz3y/269UJ6.J2NynT/YG/r78jCRy', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241033', dept_id, 5, 'A', 2024, '9584620492', 'SATISH TYAGI & NEETU TYAGI', '7697174092', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('SATISH TYAGI', '7697174092@parent.local', '$2b$10$NpejLP3zwe0Kw9wL1uJE9uy9DgnG.jtqPkEB6d2Ify0f66FUBVu9m', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANMOL KHARYA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANMOL KHARYA', 'kharyaanmol@gmail.com', '$2b$10$OuxfoD7B8gnsK1OBSX5jXewZRoWvRZCxXc0KQXr36SXl7QeDmx0oS', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241034', dept_id, 5, 'A', 2024, '7000402074', 'SANJAY KHARYA & RADHA KHARYA', '7905336924', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('SANJAY KHARYA', '7905336924@parent.local', '$2b$10$q8iB.bSjD4YIUM3YhH.O/e.NjwuAgMxAmA1KZPB.cEW865sOIZXbq', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANOOP MAVAI
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANOOP MAVAI', 'anoopmavai0979@gmail.com', '$2b$10$/54A0uyZf.VjHtsr3sEwFOyCtjlVGMk/Ht0ZwOU7whBzgcvh8uh7a', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241035', dept_id, 5, 'A', 2024, '7879416134', 'MOHAN SINGH MAVAI & MAMTA MAVAI', '9926916221', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('MOHAN SINGH MAVAI', '9926916221@parent.local', '$2b$10$uR1JK7.90CHsRZWby3iUxe1Q487j.G9UAgWY38mlWWQbL0o/NgrWC', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANOOP SINGH
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANOOP SINGH', 'anooptomar121@gmail.com', '$2b$10$85j.DZsBvUGeAarhtRlzUujfZKtSvY7NWoILGSdgbaYzYRZXWGOoS', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241036', dept_id, 5, 'A', 2024, '9584168733', 'KAUSHLENDRA SINGH TOMAR & MANOJ DEVI', '8120176679', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('KAUSHLENDRA SINGH TOMAR', '8120176679@parent.local', '$2b$10$AGwrOZ3pYWtlUY9/wxef/.YoGTo0XJMp93ilGATm5Nj3Rh1QXUNzK', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANSH BANSAL
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANSH BANSAL', 'bansalansh28@gmail.com', '$2b$10$QnzxmkvGGdD3C3umNZgA3uZ1RNL8go85WQnlewHMqycU2O3u1VDmK', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241037', dept_id, 5, 'A', 2024, '7869980364', 'MUKESH BANSAL & JYOTI', '9893140131', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('MUKESH BANSAL', '9893140131@parent.local', '$2b$10$NaB4hUb28iG8VgwE2YB9XuvHB63bmi6KhEF8aKfQtN5mJ7mOidmtC', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANSHMAN SHRIVASTAVA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANSHMAN SHRIVASTAVA', 'anshmanshrivastava42@gmail.com', '$2b$10$o3g0rzgb79PacXJCAFhKbuNaCvqbFn8QSye4Tx5oQJ3vy544EWJtC', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241038', dept_id, 5, 'A', 2024, '7400692330', 'VIRENDRA SHRIVASTAVA & ANAMIKA SHRIVASTAVA', '9755566502', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('VIRENDRA SHRIVASTAVA', '9755566502@parent.local', '$2b$10$2YtPG9iDOtdbHHvqBdRHH.cvJS8H9SnjRmPScT6D.3ZI8lfpsP4TS', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANSHU JHA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANSHU JHA', 'ajha66058@gmail.com', '$2b$10$6P2szj/lCXj3fjQWO0pU..nlcoM3v30LVd/tNFG8OFxaAOMjEvhU6', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241039', dept_id, 5, 'A', 2024, '9301590650', 'LALIT JHA & USHA JHA', '9074709062', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('LALIT JHA', '9074709062@parent.local', '$2b$10$lbFcqmUt7M.D7EoDIgg3juFwwhuBmgUqh76V/UFr8gTm6MXdWiFyK', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANSHU KUMAR
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANSHU KUMAR', 'khusu2729c@gmail.com', '$2b$10$bSv8H4/ko68Xi13YYGlAk.63oskfpExlR4MXgFTuQbmS4IR4HK9LK', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241040', dept_id, 5, 'A', 2024, '8102218547', 'UPENDRA PRASAD & GEETA DEVI', '9834288698', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('UPENDRA PRASAD', '9834288698@parent.local', '$2b$10$UOcJtPKpdbZW.9azNWYIGuH.xxTgahVfOPXK8geFU501YPyD9vbRG', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANSHU RAJAK
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANSHU RAJAK', 'rajakanshu258@gmail.com', '$2b$10$PvXSAogvZ8IWIK9p88hGV.CH0Y85LYXCrLUknUTpiA5MLYfUEE15G', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241041', dept_id, 5, 'A', 2024, '8989965355', 'NARENDRA RAJAK & SUSHMA RAJAK', '8120624785', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('NARENDRA RAJAK', '8120624785@parent.local', '$2b$10$lCrGk1rbuRiuypRIs/skzeAcGAb94wyRhw4aRbRxqASu3x48q7Tbu', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANSHUL PACHAURI
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANSHUL PACHAURI', 'anshulpachauri2004@gmail.com', '$2b$10$6hsIiLmRMHAflm/8JFv/oOGPkCuNlB3MxB.D4aNsrkWhPq8iRozXO', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241042', dept_id, 5, 'A', 2024, '9389019577', 'RAVI PACHAURI & SEEMA PACHAURI', '8989807397', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('RAVI PACHAURI', '8989807397@parent.local', '$2b$10$BtXZJSoYfTyPYoeydDU.w.hoAugq9xr/.EVRhnxBhXgNB43Z5SQCO', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANTRA CHAVHAN
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANTRA CHAVHAN', 'antrachavhan@gmail.com', '$2b$10$mjTkKtz0gxtzn1./IDnqMekD9s4RodvFroHLxA2jdiV.2MfBPY35m', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241043', dept_id, 5, 'A', 2024, '9329714080', 'DHARMENDRA RAV CHAVHAN & RINKY CHAVHAN', '6261007848', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('DHARMENDRA RAV CHAVHAN', '6261007848@parent.local', '$2b$10$daBT4NsvAH5h2XtO3pDaUeqvdoC4B5o5wxLOdTFWPwiRkwrE857aC', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANUJ SINGH
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANUJ SINGH', 'anujsingh90398@gmail.com', '$2b$10$zH/qM5AV7o0oCLTRCJ7M0O.SukKsIcSU.9i4AUzPlkReWhThTYKU6', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241044', dept_id, 5, 'A', 2024, '9039814363', 'RAJBEER SINGH & ANURADHA DEVI', '7300085350', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('RAJBEER SINGH', '7300085350@parent.local', '$2b$10$fAKfCcJmqoGGzQR/6BYx8.ARC/oqyWC3jivMQJy6vxxEfqrns4OX2', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANUJ UPADHYAY
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANUJ UPADHYAY', 'anujextra@gmail.com', '$2b$10$3XCDqIjCtPBnnsEFZRXFDeZc4bjIQ/xvtlfazVMzHoV2r6EY3Y2uq', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241045', dept_id, 5, 'A', 2024, '7725819183', 'MANISH UPADHYAY & POONAM UPADHYAY', '8458980527', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('MANISH UPADHYAY', '8458980527@parent.local', '$2b$10$PO2mTLN7AwyZqtyIi7DMv.xNWrFHWl5UfRt9/Auk9ZYkSJaoEw1ea', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANURAG JOSHI
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANURAG JOSHI', 'sj6578045@gmail.com', '$2b$10$bCeVqkPVT29zSZrenW95ouGriQdhnYoysVnVpQzMEFO.ARhRJt08C', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241046', dept_id, 5, 'A', 2024, '7509492896', 'SONU JOSHI & MANISHA JOSHI', '9691829552', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('SONU JOSHI', '9691829552@parent.local', '$2b$10$b8.oAdgimwFt6StmTYfu5O4CGSVtjfy2/Xmg6gfAVmm8SJACiQXAO', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANURAG SINGH BHADORIYA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANURAG SINGH BHADORIYA', 'bhadoriyaanurag621@gmail.com', '$2b$10$n21aD1S0OjZlhwApS1SJQ.LEVAyP/AlwOFgPODODO1GMQZToNICy.', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241047', dept_id, 5, 'A', 2024, '9826236900', 'NARENDRA SINGH BHADORIYA & MEENA BHADORIYA', '9479342513', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('NARENDRA SINGH BHADORIYA', '9479342513@parent.local', '$2b$10$qCgAdPWDbyqhOXFfOJW3CeYyUd4FqFIGrrnD8ppIVpUwONJmQiZVC', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANUSHKA AGARWAL
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANUSHKA AGARWAL', 'anushkaagarwal812@gmail.com', '$2b$10$50.72WMsgMN1Iz4tMmFXdewTqz/3e3VOCJo8PTKtS/ijXYsjhyjey', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241048', dept_id, 5, 'A', 2024, '9131297589', 'ANSHU AGARWAL & RUCHI AGARWAL', '9826225548', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('ANSHU AGARWAL', '9826225548@parent.local', '$2b$10$8Q/APZDFDOCV3gxBYliT0.n80D3Vzv4yGUFdkxd2UF2nYBV2yPJw6', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANUSHKA SHRIVASTAVA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANUSHKA SHRIVASTAVA', 'anushshrivastava8@gmail.com', '$2b$10$Ke7DFYUQ2bNNQH8D436/KuVL3JMPn5091ZBWm2cqTYIVjgH1YDMyG', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241049', dept_id, 5, 'A', 2024, '9826562113', 'LOKRANJAN SHRIVASTAVA & SEEMA SHRIVASTAVA', '7999711397', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('LOKRANJAN SHRIVASTAVA', '7999711397@parent.local', '$2b$10$HDjPOWlignJMFptCVAkd6OuujextQ9ZiHBcY0mxvwwLvGCZq6FddS', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ANVI SOMANI
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ANVI SOMANI', 'anvisomani34@gmail.com', '$2b$10$uWvW2EJpC3PUDEgvPAYMKO3lrUjiB9zhWu5hMOY4qt9QQs9NDY.9S', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241050', dept_id, 5, 'A', 2024, '7803849007', 'SHIVPRAKASH SOMANI & VANDANA SOMANI', '7415570922', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('SHIVPRAKASH SOMANI', '7415570922@parent.local', '$2b$10$28SFpX0f6s3YzOPnwiqQieq9M4hcPByRzHlzKGYLkceeqslSzF6Ky', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ARCHIT DIXIT
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ARCHIT DIXIT', 'architdixit10@gmail.com', '$2b$10$dH1lI/jGArCE7FcKs7WswuyqAjRxHF.WdL6yfB2zvxlmNvoyIPcKq', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241051', dept_id, 5, 'A', 2024, '9179934659', 'RAJESH DIXIT & KIRAN LATA DIXIT', '8839438657', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('RAJESH DIXIT', '8839438657@parent.local', '$2b$10$bpyfWRUDBwfRVqvxDs52Iu/wqv.T3E8Lqs/mYXsFagWL03tu4o85O', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ARJUN JHA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ARJUN JHA', 'jhaarjun721@gmail.com', '$2b$10$psjK7nkp8y5Mg.2oqNB9fuF4erJIm3WYqiDX6tPwurKpzXhA3uXwG', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241052', dept_id, 5, 'A', 2024, '9131163345', 'ANIL KUMAR JHA & GEETA JHA', '9589228501', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('ANIL KUMAR JHA', '9589228501@parent.local', '$2b$10$.VwtFx/156jqrm2mLmo8muBJFiHQ9N33Q1lkTCwQNXvyaLsPUailu', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ARJUN MISHRA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ARJUN MISHRA', 'arjunmishra122333@gmail.com', '$2b$10$jPalgv/Vm4kBJeP5dV/KHea1cL31S/xhd11pOkKKSDT3Xa/FbuRh.', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241053', dept_id, 5, 'A', 2024, '7049325114', 'GOVIND MISHRA & RENU MISHRA', '8770449705', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('GOVIND MISHRA', '8770449705@parent.local', '$2b$10$WLEx6Nf69lzvkVlh35aqQe.JIqcteXwFHkqbd6DcmysKWu0m5dG92', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ARYAN
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ARYAN', 'yadana762580@gmail.com', '$2b$10$CtsNMH39fkRPDKh8YWtp9.dVIIwsm.ZzqCv9u4JNsNNlO0MKhL8em', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241054', dept_id, 5, 'A', 2024, '7987963169', 'BHUP SINGH & REKHA', '9754397629', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('BHUP SINGH', '9754397629@parent.local', '$2b$10$CUukosHbzADn.QVleyZ9qeNx5op./0ECXxUycyvhcDcU2/IgvQtFa', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ARYAN DIXIT
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ARYAN DIXIT', 'dixitaryan005@gmail.com', '$2b$10$FOaeH6yBPO1E5/qBa0KZoO8Bbr3.owhSdpEpr7/0x0hgVHVMG8l0q', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241055', dept_id, 5, 'A', 2024, '8120033494', 'AKHILESHWAR DIXIT & VIMLESH DIXIT', '7489177804', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('AKHILESHWAR DIXIT', '7489177804@parent.local', '$2b$10$W9o0zRvgucWFZj18Ld3qgeG/1rRNwrKcJr/SavwnQc3MuxxBzwrdG', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ARYAN SHARMA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ARYAN SHARMA', 'aryanmarch39@gmail.com', '$2b$10$t2qkisp0SO7yy36bEK/.iusaVHE6iQKydliPQuvP0fzxGPT.DcZ/q', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241056', dept_id, 5, 'A', 2024, '8269283446', 'RAMAN SHARMA & ANIL SHARMA', '9425140152', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('RAMAN SHARMA', '9425140152@parent.local', '$2b$10$NRqMjSAEVfEkLgQlryMbW.4zVjxQrhZYV44paPmnjufRYb2TxwFuy', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ARYAN SHARMA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ARYAN SHARMA', 'as690149@gmail.com', '$2b$10$6EmeRK4ye2HPUjO7WfyGLeazJ0CsFbmJvBNYnglxdl14HqaKWUi0m', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241057', dept_id, 5, 'A', 2024, '7987781089', 'AJAY SHARMA & MEENU SHARMA', '9826216367', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('AJAY SHARMA', '9826216367@parent.local', '$2b$10$apI0p28VGNy1RXmy5jeigOefQGSO/KJln1E/WpkYb/TFIuwh0JQuq', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ARYAN SHRIVASTAVA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ARYAN SHRIVASTAVA', 'shrivastavaaryn4709@gmail.com', '$2b$10$cEGlWRX2EI8u98BI.f1yWeinompJELLBbqkMMfN8G2A5yK5NanEGe', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241058', dept_id, 5, 'A', 2024, '9691992389', 'PANKAJ KUMAR PABIA & JAGRATI SHRIVASTAVA', '9425401946', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('PANKAJ KUMAR PABIA', '9425401946@parent.local', '$2b$10$5ldANIcuP28E0yr4iXIdN.TzdedS8kPKJyBDEugnGALnqNKoXnoIy', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ASHISH GOSWAMI
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ASHISH GOSWAMI', 'goswamiashish488@gmail.com', '$2b$10$y.TenXAMY6t8yEw27Ah6YOvpcxofT5KIlGFm9HW6we1xc7luafIfu', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241059', dept_id, 5, 'A', 2024, '9039678848', 'SATVEER GIRI & RASHMI GOSWAMI', '9584802295', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('SATVEER GIRI', '9584802295@parent.local', '$2b$10$G3cKzgH0UuwnB9tdi6hkSOaAzb9Dp75.TKV3pET2CUK0hLp.fCFjW', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ASHUTOSH GUPTA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ASHUTOSH GUPTA', 'ashutosh.001.gupta@gmail.com', '$2b$10$0uiVvytaycBpYlJIc4Xqc.rUTTqQW17Skc8LF3jnYp3BsbHNOgTrK', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241060', dept_id, 5, 'A', 2024, '7000463264', 'SANJEEV KUMAR GUPTA & SEEMA GUPTA', '9669811648', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('SANJEEV KUMAR GUPTA', '9669811648@parent.local', '$2b$10$Sdt/YebeAYd3iPPRr4cpf.Nx.Q/2zgCl0MA1HSBXIpHHkxsQ8zY82', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ASTHA GPTA
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ASTHA GPTA', 'newsanjeevgupta@gmail.com', '$2b$10$NNz9jOhMjgt/vTETqG/HReDm35ivWPdQ1pPEIUxbPxIIl.V4kqNNS', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241061', dept_id, 5, 'A', 2024, '7691971015', 'SANJEEV GUPTA & VARSHA GUPTA', '9171078807', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('SANJEEV GUPTA', '9171078807@parent.local', '$2b$10$JbDRNgUGvQDyPVxbb1CuK.SI6mk6F9w2se8Ykxb801Ri4EbJo4owK', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ATHARV PURANIK
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ATHARV PURANIK', 'atharvpuranik2005@gmail.com', '$2b$10$7ffSGxCIcnlkvvph5.u10.g3Csh2PRY4mZZSfAnG8TTAfcYhogQAq', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241062', dept_id, 5, 'A', 2024, '7440981742', 'MILIND PURANIK & CHITRA PURANIK', '8109250414', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('MILIND PURANIK', '8109250414@parent.local', '$2b$10$P7I4nB5rcLXhxdjVmhnJ.OranBDuEGpnW/PhFyPjrkVenclPbAdK6', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ATHARVA NAYAK
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('ATHARVA NAYAK', 'atharvanayak2006@gmail.com', '$2b$10$VOJf.NCRiJ8NKzvECcDdZOCOF/zpVFT880dWEhDYUgaewAnfTp1OG', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241063', dept_id, 5, 'A', 2024, '8305029118', 'AJESH KUMAR NAYAK & BINTI NAYAK', '9343451870', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('AJESH KUMAR NAYAK', '9343451870@parent.local', '$2b$10$.32uVxu9voGxs4IwnGMQQuKUkzEokHB9M6YUUPf5iYP/DIM57haRi', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- AVINASH SINGH
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('AVINASH SINGH', 'itsyouravi990@gmail.com', '$2b$10$BS/r9Jn6x6V36l6lSJoJ7.6pfxy/Y2wW3.TB4ke61TfoYnhAbQUuu', 'student')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO student_uid;
  IF student_uid IS NOT NULL THEN
    INSERT INTO student_profiles (user_id, roll_number, department_id, semester, section, admission_year, phone, guardian_name, guardian_phone, address)
    VALUES (student_uid, '0905CS241064', dept_id, 5, 'A', 2024, '9399613345', 'SANJOO SINGH & MAYA DEVI', '8109189386', 'Gwalior, MP')
    ON CONFLICT (roll_number) DO NOTHING;
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('SANJOO SINGH', '8109189386@parent.local', '$2b$10$M6pI42q27hRi85p1cc6hMug.jflQaAm88IM7KHFvJY/8svwy4tuGG', 'parent')
    ON CONFLICT (email) DO NOTHING
    RETURNING id INTO parent_uid;
    IF parent_uid IS NOT NULL THEN
      INSERT INTO guardian_student (guardian_id, student_id) VALUES (parent_uid, student_uid) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

END $$;