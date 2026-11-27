DO $$
DECLARE
  dept_id INTEGER;
  uid INTEGER;
BEGIN
  SELECT id INTO dept_id FROM departments WHERE code = 'CSE' LIMIT 1;

  -- Mr. Gaurav Dubey
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('Mr. Gaurav Dubey', 'gaurav.dubey@smartcampus.com', '$2b$10$6LEYoXrihq15xz65o9TE1egzM7Gm5H3v6rqX51rZ8TlsMmf6Cn7My', 'teacher')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO uid;
  IF uid IS NOT NULL THEN
    INSERT INTO teacher_profiles (user_id, employee_id, department_id, designation, joining_date)
    VALUES (uid, 'EMP0001', dept_id, 'Professor', CURRENT_DATE)
    ON CONFLICT DO NOTHING;
  END IF;

  -- Dr. Archana Tomar
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('Dr. Archana Tomar', 'archana.tomar@smartcampus.com', '$2b$10$qpc85v1WynXfomQmbQz42OOnDm2BJqmIslhRhk8K6m8aawqxgdxtK', 'teacher')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO uid;
  IF uid IS NOT NULL THEN
    INSERT INTO teacher_profiles (user_id, employee_id, department_id, designation, joining_date)
    VALUES (uid, 'EMP0002', dept_id, 'Associate Professor', CURRENT_DATE)
    ON CONFLICT DO NOTHING;
  END IF;

  -- Dr. Pradeep Yadav
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('Dr. Pradeep Yadav', 'pradeep.yadav@smartcampus.com', '$2b$10$OCvdombuWbAqT8lqbhlMPOUGFkJDEwQ.jqPoaYu2QQ84LCSudVebi', 'teacher')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO uid;
  IF uid IS NOT NULL THEN
    INSERT INTO teacher_profiles (user_id, employee_id, department_id, designation, joining_date)
    VALUES (uid, 'EMP0003', dept_id, 'Associate Professor', CURRENT_DATE)
    ON CONFLICT DO NOTHING;
  END IF;

  -- Ms. Aruna Bajpai
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('Ms. Aruna Bajpai', 'aruna.bajpai@smartcampus.com', '$2b$10$vy4RDPI.pBq.jV3pxg.UJuiEw5vMQp2CY3QAJKjlvuQUGnDpnWLfe', 'teacher')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO uid;
  IF uid IS NOT NULL THEN
    INSERT INTO teacher_profiles (user_id, employee_id, department_id, designation, joining_date)
    VALUES (uid, 'EMP0004', dept_id, 'Assistant Professor', CURRENT_DATE)
    ON CONFLICT DO NOTHING;
  END IF;

  -- Mr. Deepak Goswami
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('Mr. Deepak Goswami', 'deepak.goswami@smartcampus.com', '$2b$10$3Qa/vKXYQzHuaHi7x3ZoSeaQiwxlP/NJshWlDonKwE6jRkwDuR5tG', 'teacher')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO uid;
  IF uid IS NOT NULL THEN
    INSERT INTO teacher_profiles (user_id, employee_id, department_id, designation, joining_date)
    VALUES (uid, 'EMP0005', dept_id, 'Assistant Professor', CURRENT_DATE)
    ON CONFLICT DO NOTHING;
  END IF;

  -- Mr. Shailendra Pal
  INSERT INTO users (name, email, password_hash, role)
  VALUES ('Mr. Shailendra Pal', 'shailendra.pal@smartcampus.com', '$2b$10$cYBI55n7POC1.RYkWrj1/.5vL8CcecVs9bu0W.GNCvWgjXD6WfFMy', 'teacher')
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO uid;
  IF uid IS NOT NULL THEN
    INSERT INTO teacher_profiles (user_id, employee_id, department_id, designation, joining_date)
    VALUES (uid, 'EMP0006', dept_id, 'Lecturer', CURRENT_DATE)
    ON CONFLICT DO NOTHING;
  END IF;

  -- Link teachers to timetable subjects
  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0001') WHERE subject = 'Theory Of Computation';
  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0002') WHERE subject IN ('Database Management System', 'Project Based Learning');
  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0003') WHERE subject = 'Data Analytics';
  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0004') WHERE subject = 'Internet and Web Technologies';
  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0005') WHERE subject = 'Linux';
  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0006') WHERE subject = 'Python';
  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0002') WHERE subject = 'VAC (TAP Cell)';

  RAISE NOTICE 'Teachers inserted and timetable linked successfully';
END $$;