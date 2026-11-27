-- Timetable: CS Branch, Batch-A (B1+B2), 5th Sem with rooms
-- B1 and B2 stored as separate sections: A-B1 and A-B2
DO $$
DECLARE
  dept_id INTEGER;
BEGIN
  SELECT id INTO dept_id FROM departments WHERE code = 'CSE' LIMIT 1;

  -- Clear existing
  DELETE FROM timetable WHERE department_id = dept_id AND semester = 5 AND section IN ('A', 'A-B1', 'A-B2');

  -- ===================== COMMON (Full Batch-A) =====================

  -- MONDAY common slots
  INSERT INTO timetable (department_id, semester, section, day, start_time, end_time, subject, teacher_id, room) VALUES
  (dept_id, 5, 'A', 'Monday', '11:00', '11:50', 'Data Analytics', NULL, 'CR 416'),
  (dept_id, 5, 'A', 'Monday', '11:50', '12:40', 'Database Management System', NULL, 'CR 416'),
  (dept_id, 5, 'A', 'Monday', '14:50', '15:40', 'VAC (TAP Cell)', NULL, 'CR 307'),
  (dept_id, 5, 'A', 'Monday', '15:40', '16:30', 'Theory Of Computation', NULL, 'CR 307'),
  (dept_id, 5, 'A', 'Monday', '16:30', '17:20', 'Internet and Web Technologies', NULL, 'CR 307');

  -- TUESDAY common slots
  INSERT INTO timetable (department_id, semester, section, day, start_time, end_time, subject, teacher_id, room) VALUES
  (dept_id, 5, 'A', 'Tuesday', '12:40', '13:30', 'Data Analytics', NULL, 'CR 307'),
  (dept_id, 5, 'A', 'Tuesday', '13:30', '14:20', 'Database Management System', NULL, 'CR 307'),
  (dept_id, 5, 'A', 'Tuesday', '14:50', '15:40', 'VAC (TAP Cell)', NULL, 'CR 416'),
  (dept_id, 5, 'A', 'Tuesday', '15:40', '16:30', 'Internet and Web Technologies', NULL, 'CR 416'),
  (dept_id, 5, 'A', 'Tuesday', '16:30', '17:20', 'Theory Of Computation', NULL, 'CR 416');

  -- WEDNESDAY common slots
  INSERT INTO timetable (department_id, semester, section, day, start_time, end_time, subject, teacher_id, room) VALUES
  (dept_id, 5, 'A', 'Wednesday', '11:00', '11:50', 'Internet and Web Technologies', NULL, 'CR 416'),
  (dept_id, 5, 'A', 'Wednesday', '11:50', '12:40', 'Theory Of Computation', NULL, 'CR 416'),
  (dept_id, 5, 'A', 'Wednesday', '12:40', '13:30', 'Data Analytics', NULL, 'CR 416'),
  (dept_id, 5, 'A', 'Wednesday', '13:30', '14:20', 'Database Management System', NULL, 'CR 416'),
  (dept_id, 5, 'A', 'Wednesday', '14:50', '15:40', 'VAC (TAP Cell)', NULL, 'Project Lab');

  -- THURSDAY common slots
  INSERT INTO timetable (department_id, semester, section, day, start_time, end_time, subject, teacher_id, room) VALUES
  (dept_id, 5, 'A', 'Thursday', '11:00', '11:50', 'Internet and Web Technologies', NULL, 'CR 307'),
  (dept_id, 5, 'A', 'Thursday', '11:50', '12:40', 'Theory Of Computation', NULL, 'CR 307'),
  (dept_id, 5, 'A', 'Thursday', '14:50', '15:40', 'VAC (TAP Cell)', NULL, 'CR 416'),
  (dept_id, 5, 'A', 'Thursday', '15:40', '16:30', 'Data Analytics', NULL, 'CR 416'),
  (dept_id, 5, 'A', 'Thursday', '16:30', '17:20', 'Database Management System', NULL, 'CR 416');

  -- FRIDAY common slots
  INSERT INTO timetable (department_id, semester, section, day, start_time, end_time, subject, teacher_id, room) VALUES
  (dept_id, 5, 'A', 'Friday', '11:00', '11:50', 'Data Analytics', NULL, 'JAVA LAB'),
  (dept_id, 5, 'A', 'Friday', '11:50', '12:40', 'Database Management System', NULL, 'JAVA LAB'),
  (dept_id, 5, 'A', 'Friday', '12:40', '13:30', 'Internet and Web Technologies', NULL, 'JAVA LAB'),
  (dept_id, 5, 'A', 'Friday', '13:30', '14:20', 'Theory Of Computation', NULL, 'JAVA LAB'),
  (dept_id, 5, 'A', 'Friday', '14:50', '15:40', 'VAC (TAP Cell)', NULL, 'JAVA LAB');

  -- ===================== BATCH B1 =====================
  -- Monday 12:40-14:20: CS501 B1 → Theory Of Computation in ADA NRB
  INSERT INTO timetable (department_id, semester, section, day, start_time, end_time, subject, teacher_id, room) VALUES
  (dept_id, 5, 'A-B1', 'Monday', '12:40', '14:20', 'Theory Of Computation', NULL, 'ADA NRB');

  -- Tuesday 11:00-12:40: CS506 B1 → Python in MBA KB
  INSERT INTO timetable (department_id, semester, section, day, start_time, end_time, subject, teacher_id, room) VALUES
  (dept_id, 5, 'A-B1', 'Tuesday', '11:00', '12:40', 'Python', NULL, 'MBA KB');

  -- Wednesday 15:40-17:20: CS505 B1 → Linux in DBMS NRB LAB
  INSERT INTO timetable (department_id, semester, section, day, start_time, end_time, subject, teacher_id, room) VALUES
  (dept_id, 5, 'A-B1', 'Wednesday', '15:40', '17:20', 'Linux', NULL, 'DBMS NRB LAB');

  -- Thursday 12:40-14:20: CS502 B1 → Database Management System in DBMS LAB NRB
  INSERT INTO timetable (department_id, semester, section, day, start_time, end_time, subject, teacher_id, room) VALUES
  (dept_id, 5, 'A-B1', 'Thursday', '12:40', '14:20', 'Database Management System', NULL, 'DBMS LAB NRB');

  -- Friday 15:40-17:20: PBL B1 → Project Based Learning in JAVA LAB
  INSERT INTO timetable (department_id, semester, section, day, start_time, end_time, subject, teacher_id, room) VALUES
  (dept_id, 5, 'A-B1', 'Friday', '15:40', '17:20', 'Project Based Learning', NULL, 'JAVA LAB');

  -- ===================== BATCH B2 =====================
  -- Monday 12:40-14:20: CS506 B2 → Python in DBMS LAB
  INSERT INTO timetable (department_id, semester, section, day, start_time, end_time, subject, teacher_id, room) VALUES
  (dept_id, 5, 'A-B2', 'Monday', '12:40', '14:20', 'Python', NULL, 'DBMS LAB');

  -- Tuesday 11:00-12:40: CS502 B2 → Database Management System in DBMS LAB NRB
  INSERT INTO timetable (department_id, semester, section, day, start_time, end_time, subject, teacher_id, room) VALUES
  (dept_id, 5, 'A-B2', 'Tuesday', '11:00', '12:40', 'Database Management System', NULL, 'DBMS LAB NRB');

  -- Wednesday 15:40-17:20: CS501 B2 → Theory Of Computation in Project Lab
  INSERT INTO timetable (department_id, semester, section, day, start_time, end_time, subject, teacher_id, room) VALUES
  (dept_id, 5, 'A-B2', 'Wednesday', '15:40', '17:20', 'Theory Of Computation', NULL, 'Project Lab');

  -- Thursday 12:40-14:20: CS505 B2 → Linux in Project Lab
  INSERT INTO timetable (department_id, semester, section, day, start_time, end_time, subject, teacher_id, room) VALUES
  (dept_id, 5, 'A-B2', 'Thursday', '12:40', '14:20', 'Linux', NULL, 'Project Lab');

  -- Friday 15:40-17:20: PBL B2 → Project Based Learning in JAVA LAB
  INSERT INTO timetable (department_id, semester, section, day, start_time, end_time, subject, teacher_id, room) VALUES
  (dept_id, 5, 'A-B2', 'Friday', '15:40', '17:20', 'Project Based Learning', NULL, 'JAVA LAB');

  RAISE NOTICE 'Timetable with B1/B2 batches inserted successfully';
END $$;
