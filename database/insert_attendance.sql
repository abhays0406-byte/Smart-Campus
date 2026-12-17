-- DEPRECATED: Attendance ab "Attendance CSA.csv" se seed hoti hai.
-- Run: cd backend && DATABASE_URL="<neon-url>" node seed_attendance_csv.js
-- (Theory [T] + Practical [P] columns, class_type ke saath)
DO $$
DECLARE
  s_id INTEGER;
  dept_id INTEGER;
  i INTEGER;
BEGIN
  SELECT id INTO dept_id FROM departments WHERE code = 'CSE' LIMIT 1;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241001';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 16/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 16 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 27/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 27 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 10/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 10 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 21/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 21 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 15/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 15 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 8/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 4/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 7/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241002';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 18/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 18 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 26/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 26 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 13/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 13 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 25/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 25 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 17/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 17 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 9/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 9 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 3/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 7/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241003';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 23/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 23 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 31/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 31 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 18/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 18 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 26/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 26 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 25/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 25 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 8/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 3/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 9/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 9 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241004';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 15/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 15 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 23/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 23 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 15/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 15 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 21/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 21 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 19/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 19 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 6/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 1/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 2/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 7/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241005';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 18/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 18 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 24/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 24 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 17/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 17 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 22/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 22 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 18/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 18 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 7/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 4/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 4/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 6/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241006';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 0/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 0/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 1/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 0/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 3/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 0/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 0/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 0/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 0/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241007';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 22/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 22 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 27/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 27 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 18/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 18 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 24/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 24 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 21/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 21 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 7/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 1/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 3/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 7/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241008';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 11/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 11 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 14/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 14 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 11/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 11 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 6/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 14/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 14 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 7/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 3/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 4/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241009';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 7/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 11/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 11 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 8/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 8/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 10/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 10 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 6/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 2/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 2/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241010';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 7/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 16/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 16 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 10/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 10 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 8/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 14/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 14 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 6/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 3/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 1/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 4/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241011';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 16/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 16 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 23/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 23 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 13/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 13 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 16/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 16 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 16/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 16 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 7/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 1/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 2/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 6/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241012';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 0/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 0/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 4/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 0/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 1/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 0/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 0/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 0/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 0/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241013';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 22/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 22 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 34/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 34 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 19/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 19 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 29/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 29 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 20/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 20 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 7/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 3/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 4/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 5/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241014';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 16/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 16 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 14/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 14 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 11/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 11 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 11/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 11 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 13/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 13 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 2/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 4/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 4/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 2/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241015';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 6/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 13/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 13 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 9/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 9 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 11/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 11 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 13/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 13 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 5/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 4/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 4/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241016';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 13/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 13 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 16/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 16 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 11/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 11 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 13/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 13 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 9/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 9 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 3/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 3/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 3/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241017';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 0/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 0/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 0/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 0/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 0/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 0/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 0/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 0/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 0/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241018';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 18/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 18 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 26/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 26 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 18/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 18 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 22/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 22 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 15/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 15 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 10/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 10 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 4/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 7/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241019';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 23/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 23 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 35/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 35 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 21/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 21 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 34/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 34 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 23/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 23 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 9/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 9 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 4/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 5/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 5/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241020';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 12/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 12 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 22/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 22 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 10/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 10 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 19/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 19 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 9/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 9 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 5/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 1/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 6/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241021';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 8/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 19/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 19 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 13/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 13 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 14/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 14 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 11/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 11 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 4/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 3/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 4/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 5/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241022';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 4/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 9/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 9 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 8/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 9/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 9 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 4/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 3/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 1/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 2/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 3/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241023';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 19/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 19 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 29/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 29 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 19/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 19 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 25/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 25 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 17/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 17 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 10/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 10 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 5/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 6/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241024';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 15/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 15 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 27/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 27 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 15/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 15 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 24/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 24 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 20/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 20 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 10/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 10 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 3/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 3/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 6/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241025';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 5/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 10/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 10 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 6/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 12/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 12 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 11/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 11 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 4/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 1/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 4/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 4/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241026';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 14/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 14 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 14/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 14 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 6/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 12/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 12 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 11/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 11 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 4/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 2/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 7/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241027';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 15/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 15 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 18/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 18 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 15/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 15 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 18/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 18 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 16/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 16 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 6/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 4/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 5/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241028';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 18/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 18 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 24/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 24 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 14/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 14 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 21/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 21 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 17/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 17 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 8/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 3/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 2/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 6/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241029';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 14/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 14 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 20/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 20 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 8/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 19/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 19 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 31/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 31 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 5/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 2/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 8/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241030';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 17/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 17 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 27/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 27 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 16/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 16 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 22/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 22 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 20/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 20 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 10/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 10 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 3/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 5/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 6/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241031';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 16/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 16 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 28/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 28 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 15/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 15 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 25/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 25 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 18/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 18 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 7/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 2/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 8/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241032';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 13/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 13 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 17/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 17 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 9/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 9 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 16/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 16 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 14/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 14 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 5/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 1/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 5/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241033';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 5/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 11/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 11 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 6/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 6/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 7/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 2/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 3/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 0/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 2/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241034';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 23/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 23 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 35/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 35 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 22/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 22 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 33/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 33 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 28/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 28 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 10/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 10 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 4/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 4/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 5/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241035';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 0/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 0/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 0/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 0/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 0/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 0/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 0/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 0/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 0/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241036';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 4/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 12/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 12 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 9/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 9 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 8/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 7/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 3/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 3/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 3/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241037';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 0/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 0/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 0/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 0/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 0/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 0/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 0/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 0/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 0/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241038';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 15/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 15 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 21/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 21 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 16/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 16 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 22/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 22 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 19/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 19 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 9/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 9 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 3/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 4/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241039';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 18/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 18 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 28/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 28 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 16/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 16 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 25/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 25 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 18/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 18 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 8/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 3/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 4/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 8/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241040';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 0/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 0/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 0/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 0/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 1/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 0/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 0/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 0/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 0/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241041';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 19/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 19 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 30/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 30 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 18/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 18 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 31/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 31 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 24/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 24 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 10/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 10 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 3/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 3/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 8/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241042';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 18/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 18 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 27/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 27 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 19/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 19 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 28/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 28 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 22/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 22 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 10/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 10 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 4/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 8/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241043';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 3/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 3/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 3/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 5/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 2/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 5/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 1/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 1/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 2/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241044';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 19/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 19 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 30/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 30 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 19/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 19 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 29/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 29 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 23/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 23 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 10/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 10 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 3/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 4/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 6/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241045';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 18/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 18 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 26/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 26 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 18/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 18 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 24/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 24 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 22/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 22 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 9/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 9 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 5/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 4/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241046';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 3/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 7/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 6/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 5/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 6/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 4/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 1/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 2/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 2/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241047';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 21/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 21 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 31/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 31 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 17/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 17 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 29/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 29 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 19/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 19 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 10/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 10 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 3/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 3/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 8/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241048';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 17/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 17 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 25/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 25 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 15/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 15 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 24/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 24 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 19/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 19 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 8/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 4/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 6/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241049';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 23/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 23 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 34/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 34 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 20/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 20 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 31/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 31 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 21/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 21 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 8/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 4/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 6/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241050';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 22/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 22 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 27/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 27 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 19/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 19 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 25/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 25 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 23/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 23 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 6/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 3/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 5/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 6/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241051';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 16/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 16 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 25/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 25 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 14/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 14 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 24/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 24 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 20/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 20 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 5/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 1/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 2/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 8/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241052';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 0/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 2/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 0/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 0/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 3/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 3/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 1/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 0/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 0/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241053';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 12/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 12 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 14/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 14 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 10/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 10 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 11/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 11 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 9/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 9 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 5/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 2/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 2 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 1/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 3/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241054';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 0/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 1/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 0/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 0/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 1/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 0/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 0/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 0/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 0/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241055';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 20/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 20 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 29/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 29 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 18/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 18 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 26/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 26 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 20/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 20 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 6/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 4/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 6/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 6/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241056';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 10/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 10 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 20/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 20 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 13/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 13 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 13/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 13 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 14/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 14 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 5/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 3/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 3/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 5/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241057';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 0/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 0/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 0/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 1/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 0/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 0/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 0/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 0/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 0/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241058';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 0/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 0/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 0/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 1/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 0/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 0/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 0/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 0/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 0/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 0 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241059';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 14/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 14 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 15/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 15 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 8/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 8 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 15/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 15 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 14/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 14 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 4/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 1/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 1 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 3/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 4/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241060';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 15/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 15 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 21/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 21 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 15/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 15 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 19/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 19 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 17/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 17 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 6/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 4/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 4/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 5/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241061';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 21/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 21 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 25/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 25 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 19/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 19 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 26/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 26 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 19/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 19 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 6/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 4/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 6/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 3/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241062';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 13/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 13 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 24/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 24 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 12/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 12 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 23/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 23 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 15/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 15 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 5/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 3/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 4/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 7/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241063';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 19/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 19 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 28/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 28 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 13/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 13 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 29/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 29 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 22/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 22 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 4/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 5/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 5 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 7/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 6/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  SELECT u.id INTO s_id FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE sp.roll_number = '0905CS241064';
  IF s_id IS NOT NULL THEN
    -- Theory Of Computation (CS501): 15/39
    FOR i IN 1..39 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (39 - i), 
        CASE WHEN i <= 15 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502): 31/24
    FOR i IN 1..24 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (24 - i), 
        CASE WHEN i <= 31 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Data Analytics (CS503): 13/27
    FOR i IN 1..27 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Data Analytics', CURRENT_DATE - (27 - i), 
        CASE WHEN i <= 13 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Internet and Web Technologies (CS504A): 26/37
    FOR i IN 1..37 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Internet and Web Technologies', CURRENT_DATE - (37 - i), 
        CASE WHEN i <= 26 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- VAC (TAP Cell) (Seminar): 13/33
    FOR i IN 1..33 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'VAC (TAP Cell)', CURRENT_DATE - (33 - i), 
        CASE WHEN i <= 13 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Python (CS506): 4/10
    FOR i IN 1..10 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Python', CURRENT_DATE - (10 - i), 
        CASE WHEN i <= 4 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Theory Of Computation (CS501P): 3/4
    FOR i IN 1..4 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Theory Of Computation', CURRENT_DATE - (4 - i), 
        CASE WHEN i <= 3 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Database Management System (CS502P): 6/6
    FOR i IN 1..6 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Database Management System', CURRENT_DATE - (6 - i), 
        CASE WHEN i <= 6 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
    -- Linux (CS505): 7/9
    FOR i IN 1..9 LOOP
      INSERT INTO attendance (student_id, department_id, semester, section, subject, date, status, marked_by)
      VALUES (s_id, dept_id, 5, 'A', 'Linux', CURRENT_DATE - (9 - i), 
        CASE WHEN i <= 7 THEN 'present' ELSE 'absent' END, NULL)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

END $$;