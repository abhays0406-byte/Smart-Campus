-- =============================================
-- SMART CAMPUS - Complete Database Setup
-- Paste this entire file in Neon SQL Editor
-- =============================================

-- TABLES

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('super_admin', 'college_admin', 'director', 'dean', 'hod', 'teacher', 'staff', 'student', 'parent')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS departments (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  code VARCHAR(20) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS student_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  roll_number VARCHAR(50) UNIQUE NOT NULL,
  department_id INTEGER REFERENCES departments(id),
  semester INTEGER NOT NULL DEFAULT 1,
  section VARCHAR(10),
  admission_year INTEGER NOT NULL,
  phone VARCHAR(15),
  address TEXT,
  guardian_name VARCHAR(100),
  guardian_phone VARCHAR(15),
  guardian_email VARCHAR(100)
);

CREATE TABLE IF NOT EXISTS teacher_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  employee_id VARCHAR(50) UNIQUE NOT NULL,
  department_id INTEGER REFERENCES departments(id),
  designation VARCHAR(100),
  phone VARCHAR(15),
  joining_date DATE
);

CREATE TABLE IF NOT EXISTS timetable (
  id SERIAL PRIMARY KEY,
  department_id INTEGER REFERENCES departments(id),
  semester INTEGER NOT NULL,
  section VARCHAR(10) NOT NULL,
  day VARCHAR(10) NOT NULL CHECK (day IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday')),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  subject VARCHAR(100) NOT NULL,
  teacher_id INTEGER REFERENCES users(id),
  room VARCHAR(50)
);

CREATE TABLE IF NOT EXISTS attendance (
  id SERIAL PRIMARY KEY,
  student_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  department_id INTEGER REFERENCES departments(id),
  semester INTEGER NOT NULL,
  section VARCHAR(10),
  subject VARCHAR(100) NOT NULL,
  date DATE NOT NULL,
  class_type VARCHAR(10) NOT NULL DEFAULT 'theory' CHECK (class_type IN ('theory', 'practical')),
  status VARCHAR(10) NOT NULL CHECK (status IN ('present', 'absent', 'leave')),
  marked_by INTEGER REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(student_id, subject, class_type, date)
);

CREATE TABLE IF NOT EXISTS examinations (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  department_id INTEGER REFERENCES departments(id),
  semester INTEGER NOT NULL,
  subject VARCHAR(100) NOT NULL,
  exam_date DATE NOT NULL,
  start_time TIME,
  end_time TIME,
  room VARCHAR(50),
  max_marks INTEGER DEFAULT 100,
  exam_type VARCHAR(20) DEFAULT 'internal' CHECK (exam_type IN ('internal','external','practical','viva')),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS exam_results (
  id SERIAL PRIMARY KEY,
  exam_id INTEGER REFERENCES examinations(id) ON DELETE CASCADE,
  student_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  marks_obtained NUMERIC(5,2),
  remarks TEXT,
  UNIQUE(exam_id, student_id)
);

CREATE TABLE IF NOT EXISTS fee_structures (
  id SERIAL PRIMARY KEY,
  department_id INTEGER REFERENCES departments(id),
  semester INTEGER NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  due_date DATE,
  academic_year VARCHAR(20) NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS fee_payments (
  id SERIAL PRIMARY KEY,
  student_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  fee_structure_id INTEGER REFERENCES fee_structures(id),
  amount_paid NUMERIC(10,2) NOT NULL,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_mode VARCHAR(50) DEFAULT 'cash',
  receipt_no VARCHAR(50) UNIQUE NOT NULL,
  remarks TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notices (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  content TEXT NOT NULL,
  target_role VARCHAR(20) DEFAULT 'all',
  department_id INTEGER REFERENCES departments(id),
  created_by INTEGER REFERENCES users(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS guardian_student (
  id SERIAL PRIMARY KEY,
  guardian_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  student_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  relation VARCHAR(50) DEFAULT 'parent',
  UNIQUE(guardian_id, student_id)
);

CREATE TABLE IF NOT EXISTS courses (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  department_id INTEGER REFERENCES departments(id),
  semester INTEGER NOT NULL,
  credits INTEGER DEFAULT 3,
  course_type VARCHAR(20) DEFAULT 'theory' CHECK (course_type IN ('theory', 'practical', 'elective')),
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  message TEXT,
  type VARCHAR(20) DEFAULT 'info' CHECK (type IN ('info','warning','success','error')),
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);

-- =============================================
-- ADMIN
-- =============================================

INSERT INTO users (name, email, password_hash, role) VALUES
('Super Admin', 'admin@smartcampus.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'super_admin')
ON CONFLICT (email) DO NOTHING;

-- =============================================
-- DEPARTMENTS
-- =============================================

INSERT INTO departments (name, code) VALUES
('Computer Science Engineering', 'CSE'),
('Information Technology', 'IT'),
('Electronics & Communication', 'ECE'),
('AI & Machine Learning', 'AIML')
ON CONFLICT (code) DO NOTHING;

-- =============================================
-- DIRECTOR
-- =============================================

INSERT INTO users (name, email, password_hash, role)
VALUES ('Dr. Meenakshi Mazumdar', 'meenakshi.mazumdar@smartcampus.com', '$2b$10$8Rwlvqg1Al1UtIS9R1akIOQoQH1qZncxaYaAS033kzhqKSE7/jYrC', 'director')
ON CONFLICT (email) DO NOTHING;

-- =============================================
-- DEAN
-- =============================================

INSERT INTO users (name, email, password_hash, role)
VALUES ('Dr. S. S. Chauhan', 'ss.chauhan@smartcampus.com', '$2b$10$ofSzoux4FcgQXdY.GGr0sucPb2ZrjghpOaV3DXYB/iw0tJUKui4Zi', 'dean')
ON CONFLICT (email) DO NOTHING;

-- =============================================
-- TEACHERS
-- =============================================

DO $$
DECLARE
  dept_id INTEGER;
  uid INTEGER;
BEGIN
  SELECT id INTO dept_id FROM departments WHERE code = 'CSE' LIMIT 1;

  INSERT INTO users (name, email, password_hash, role)
  VALUES ('Mr. Gaurav Dubey', 'gaurav.dubey@smartcampus.com', '$2b$10$6LEYoXrihq15xz65o9TE1egzM7Gm5H3v6rqX51rZ8TlsMmf6Cn7My', 'teacher')
  ON CONFLICT (email) DO NOTHING RETURNING id INTO uid;
  IF uid IS NOT NULL THEN
    INSERT INTO teacher_profiles (user_id, employee_id, department_id, designation, joining_date)
    VALUES (uid, 'EMP0001', dept_id, 'Professor', CURRENT_DATE) ON CONFLICT DO NOTHING;
  END IF;

  INSERT INTO users (name, email, password_hash, role)
  VALUES ('Dr. Archana Tomar', 'archana.tomar@smartcampus.com', '$2b$10$qpc85v1WynXfomQmbQz42OOnDm2BJqmIslhRhk8K6m8aawqxgdxtK', 'teacher')
  ON CONFLICT (email) DO NOTHING RETURNING id INTO uid;
  IF uid IS NOT NULL THEN
    INSERT INTO teacher_profiles (user_id, employee_id, department_id, designation, joining_date)
    VALUES (uid, 'EMP0002', dept_id, 'Associate Professor', CURRENT_DATE) ON CONFLICT DO NOTHING;
  END IF;

  INSERT INTO users (name, email, password_hash, role)
  VALUES ('Dr. Pradeep Yadav', 'pradeep.yadav@smartcampus.com', '$2b$10$OCvdombuWbAqT8lqbhlMPOUGFkJDEwQ.jqPoaYu2QQ84LCSudVebi', 'hod')
  ON CONFLICT (email) DO NOTHING RETURNING id INTO uid;
  IF uid IS NOT NULL THEN
    INSERT INTO teacher_profiles (user_id, employee_id, department_id, designation, joining_date)
    VALUES (uid, 'EMP0003', dept_id, 'Associate Professor', CURRENT_DATE) ON CONFLICT DO NOTHING;
  END IF;

  INSERT INTO users (name, email, password_hash, role)
  VALUES ('Ms. Aruna Bajpai', 'aruna.bajpai@smartcampus.com', '$2b$10$vy4RDPI.pBq.jV3pxg.UJuiEw5vMQp2CY3QAJKjlvuQUGnDpnWLfe', 'teacher')
  ON CONFLICT (email) DO NOTHING RETURNING id INTO uid;
  IF uid IS NOT NULL THEN
    INSERT INTO teacher_profiles (user_id, employee_id, department_id, designation, joining_date)
    VALUES (uid, 'EMP0004', dept_id, 'Assistant Professor', CURRENT_DATE) ON CONFLICT DO NOTHING;
  END IF;

  INSERT INTO users (name, email, password_hash, role)
  VALUES ('Mr. Deepak Goswami', 'deepak.goswami@smartcampus.com', '$2b$10$3Qa/vKXYQzHuaHi7x3ZoSeaQiwxlP/NJshWlDonKwE6jRkwDuR5tG', 'teacher')
  ON CONFLICT (email) DO NOTHING RETURNING id INTO uid;
  IF uid IS NOT NULL THEN
    INSERT INTO teacher_profiles (user_id, employee_id, department_id, designation, joining_date)
    VALUES (uid, 'EMP0005', dept_id, 'Assistant Professor', CURRENT_DATE) ON CONFLICT DO NOTHING;
  END IF;

  INSERT INTO users (name, email, password_hash, role)
  VALUES ('Mr. Shailendra Pal', 'shailendra.pal@smartcampus.com', '$2b$10$cYBI55n7POC1.RYkWrj1/.5vL8CcecVs9bu0W.GNCvWgjXD6WfFMy', 'teacher')
  ON CONFLICT (email) DO NOTHING RETURNING id INTO uid;
  IF uid IS NOT NULL THEN
    INSERT INTO teacher_profiles (user_id, employee_id, department_id, designation, joining_date)
    VALUES (uid, 'EMP0006', dept_id, 'Lecturer', CURRENT_DATE) ON CONFLICT DO NOTHING;
  END IF;

END $$;

-- =============================================
-- TIMETABLE
-- =============================================

DO $$
DECLARE
  dept_id INTEGER;
BEGIN
  SELECT id INTO dept_id FROM departments WHERE code = 'CSE' LIMIT 1;

  DELETE FROM timetable WHERE department_id = dept_id AND semester = 5 AND section IN ('A', 'A-B1', 'A-B2');

  INSERT INTO timetable (department_id, semester, section, day, start_time, end_time, subject, room) VALUES
  (dept_id, 5, 'A', 'Monday', '11:00', '11:50', 'Data Analytics', 'CR 416'),
  (dept_id, 5, 'A', 'Monday', '11:50', '12:40', 'Database Management System', 'CR 416'),
  (dept_id, 5, 'A', 'Monday', '14:50', '15:40', 'VAC (TAP Cell)', 'CR 307'),
  (dept_id, 5, 'A', 'Monday', '15:40', '16:30', 'Theory Of Computation', 'CR 307'),
  (dept_id, 5, 'A', 'Monday', '16:30', '17:20', 'Internet and Web Technologies', 'CR 307'),
  (dept_id, 5, 'A', 'Tuesday', '12:40', '13:30', 'Data Analytics', 'CR 307'),
  (dept_id, 5, 'A', 'Tuesday', '13:30', '14:20', 'Database Management System', 'CR 307'),
  (dept_id, 5, 'A', 'Tuesday', '14:50', '15:40', 'VAC (TAP Cell)', 'CR 416'),
  (dept_id, 5, 'A', 'Tuesday', '15:40', '16:30', 'Internet and Web Technologies', 'CR 416'),
  (dept_id, 5, 'A', 'Tuesday', '16:30', '17:20', 'Theory Of Computation', 'CR 416'),
  (dept_id, 5, 'A', 'Wednesday', '11:00', '11:50', 'Internet and Web Technologies', 'CR 416'),
  (dept_id, 5, 'A', 'Wednesday', '11:50', '12:40', 'Theory Of Computation', 'CR 416'),
  (dept_id, 5, 'A', 'Wednesday', '12:40', '13:30', 'Data Analytics', 'CR 416'),
  (dept_id, 5, 'A', 'Wednesday', '13:30', '14:20', 'Database Management System', 'CR 416'),
  (dept_id, 5, 'A', 'Wednesday', '14:50', '15:40', 'VAC (TAP Cell)', 'Project Lab'),
  (dept_id, 5, 'A', 'Thursday', '11:00', '11:50', 'Internet and Web Technologies', 'CR 307'),
  (dept_id, 5, 'A', 'Thursday', '11:50', '12:40', 'Theory Of Computation', 'CR 307'),
  (dept_id, 5, 'A', 'Thursday', '14:50', '15:40', 'VAC (TAP Cell)', 'CR 416'),
  (dept_id, 5, 'A', 'Thursday', '15:40', '16:30', 'Data Analytics', 'CR 416'),
  (dept_id, 5, 'A', 'Thursday', '16:30', '17:20', 'Database Management System', 'CR 416'),
  (dept_id, 5, 'A', 'Friday', '11:00', '11:50', 'Data Analytics', 'JAVA LAB'),
  (dept_id, 5, 'A', 'Friday', '11:50', '12:40', 'Database Management System', 'JAVA LAB'),
  (dept_id, 5, 'A', 'Friday', '12:40', '13:30', 'Internet and Web Technologies', 'JAVA LAB'),
  (dept_id, 5, 'A', 'Friday', '13:30', '14:20', 'Theory Of Computation', 'JAVA LAB'),
  (dept_id, 5, 'A', 'Friday', '14:50', '15:40', 'VAC (TAP Cell)', 'JAVA LAB'),
  (dept_id, 5, 'A-B1', 'Monday', '12:40', '14:20', 'Theory Of Computation', 'ADA NRB'),
  (dept_id, 5, 'A-B1', 'Tuesday', '11:00', '12:40', 'Python', 'MBA KB'),
  (dept_id, 5, 'A-B1', 'Wednesday', '15:40', '17:20', 'Linux', 'DBMS NRB LAB'),
  (dept_id, 5, 'A-B1', 'Thursday', '12:40', '14:20', 'Database Management System', 'DBMS LAB NRB'),
  (dept_id, 5, 'A-B1', 'Friday', '15:40', '17:20', 'Project Based Learning', 'JAVA LAB'),
  (dept_id, 5, 'A-B2', 'Monday', '12:40', '14:20', 'Python', 'DBMS LAB'),
  (dept_id, 5, 'A-B2', 'Tuesday', '11:00', '12:40', 'Database Management System', 'DBMS LAB NRB'),
  (dept_id, 5, 'A-B2', 'Wednesday', '15:40', '17:20', 'Theory Of Computation', 'Project Lab'),
  (dept_id, 5, 'A-B2', 'Thursday', '12:40', '14:20', 'Linux', 'Project Lab'),
  (dept_id, 5, 'A-B2', 'Friday', '15:40', '17:20', 'Project Based Learning', 'JAVA LAB');

  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0001') WHERE subject = 'Theory Of Computation';
  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0002') WHERE subject IN ('Database Management System', 'Project Based Learning');
  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0003') WHERE subject = 'Data Analytics';
  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0004') WHERE subject = 'Internet and Web Technologies';
  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0005') WHERE subject = 'Linux';
  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0006') WHERE subject = 'Python';
  UPDATE timetable SET teacher_id = (SELECT u.id FROM users u JOIN teacher_profiles tp ON tp.user_id = u.id WHERE tp.employee_id = 'EMP0002') WHERE subject = 'VAC (TAP Cell)';

END $$;
- -   C S - A   5 t h   S e m   S t u d e n t s   I n s e r t   S c r i p t 
 - -   R u n :   p s q l   - U   p o s t g r e s   - d   s m a r t _ c a m p u s   - f   i n s e r t _ s t u d e n t s . s q l 
 
 D O   $ $ 
 D E C L A R E 
     d e p t _ i d   I N T E G E R ; 
     s t u d e n t _ u i d   I N T E G E R ; 
     p a r e n t _ u i d   I N T E G E R ; 
 B E G I N 
     S E L E C T   i d   I N T O   d e p t _ i d   F R O M   d e p a r t m e n t s   W H E R E   c o d e   =   ' C S E '   L I M I T   1 ; 
 
     - -   A A N Y A   B H A D O U R I A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A A N Y A   B H A D O U R I A ' ,   ' a a n y a b h a d o r i a 2 3 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ A L 0 s Z q 5 H 7 J I 1 n y E P V 8 K P h . G S Z N G l v h Z W j P M M 7 4 l L 0 U X 8 7 C a B / l S D G ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 0 1 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 3 0 1 1 5 0 7 8 8 ' ,   ' S U B O D H   S I N G H   B H A D O U R I A   &   D E E P A   B H A D O U R I A ' ,   ' 9 7 1 3 1 4 2 2 3 3 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' S U B O D H   S I N G H   B H A D O U R I A ' ,   ' 9 7 1 3 1 4 2 2 3 3 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ O E t b q I 1 7 d 9 R g A / S o Z T l V L e d n L D 2 H y c S B / J 4 q D U 1 T p l v B g 5 g W H s e J q ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A A S H I   P A W A I Y A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A A S H I   P A W A I Y A ' ,   ' a a s h i p a w a i y a 0 4 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ 2 y D S j j 8 x l 4 s I a K m Q 1 A u T I O a 6 d F L O l s 6 m / x m K L n g / A G h X F a F c K 6 t 0 O ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 0 2 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 8 2 7 2 6 2 7 7 8 ' ,   ' S H A I L E N D R A   S I N G H   P A W A I Y A   &   R A N I   P A W A I Y A ' ,   ' 7 8 0 3 0 8 4 2 3 7 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' S H A I L E N D R A   S I N G H   P A W A I Y A ' ,   ' 7 8 0 3 0 8 4 2 3 7 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ z 2 d V u e A 5 7 c N 3 i T 9 q Q h f G 5 u p B Y u d O S t 4 9 o q p 9 S g Z z 4 J G j t E O K 7 8 H C y ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A A S T H A   S A L U N K E 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A A S T H A   S A L U N K E ' ,   ' a a s t h a s a l u n k e 1 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ M I C B 7 3 q d u S e S o v n w V J b q t u N z . K u h e f h 7 U 1 a i M c a s T g 4 x h M E J R U E k K ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 0 3 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 8 2 7 6 8 0 8 9 5 ' ,   ' S H E K H A R   R A O   S A L U N K E   &   N E H A   S A L U N K E ' ,   ' 9 3 4 0 2 9 1 5 4 2 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' S H E K H A R   R A O   S A L U N K E ' ,   ' 9 3 4 0 2 9 1 5 4 2 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ / o 0 h 6 M f I F f t 8 v u O 0 U G D w L . 0 6 O S 5 6 E k Y n k n S K q l X Y A p G K d z 7 M Z M d E S ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A A Y U S H   G U P T A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A A Y U S H   G U P T A ' ,   ' a a y u s h g 6 2 6 9 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ q K W K e z C 3 t M V n i U k i 7 G 1 0 2 . k / S c 9 Y p B C A M / y N 0 p d / q i k 1 D W k W T q g H m ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 0 4 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 6 2 6 9 8 6 0 6 3 4 ' ,   ' R A J E S H   G U P T A   &   M A N J U   G U P T A ' ,   ' 9 3 0 1 8 0 2 4 5 1 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' R A J E S H   G U P T A ' ,   ' 9 3 0 1 8 0 2 4 5 1 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ / Z A b s m d 2 9 t M Z I q d G S 6 z a 8 u X O i i n v l R 9 N n c m G T r / 2 i D p p x Y 5 f j T r t u ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A B H A Y   S I N G H 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A B H A Y   S I N G H ' ,   ' a b h a y 9 7 5 2 5 6 1 5 1 2 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ C x 4 7 M s 7 i e . P A Y G 2 J T A N G V e W F o 5 u E g C 0 6 O v q R z V Z e K k i V t I W b L I b S . ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 0 5 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 7 5 2 5 6 1 5 1 2 ' ,   ' A R V I N D   S I N G H   &   S A R O J ' ,   ' 8 8 7 8 9 2 3 4 2 2 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' A R V I N D   S I N G H ' ,   ' 8 8 7 8 9 2 3 4 2 2 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ o S y 8 z o G F l d T V m r H f 0 j V E B O S q c v b v Y r A Z O F 0 s J 5 C d 2 z q Q P b Q 8 I S 4 q m ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A B H A Y   S I N G H   R A J A W A T 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A B H A Y   S I N G H   R A J A W A T ' ,   ' a b h a y s i n g h 2 0 3 0 2 0 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ / o 2 V X G c h t 1 a n q 4 P c I r 9 D g u Q h U X a y V o m j 6 9 1 9 s K W T D f t P Y z D f A 6 d j K ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 0 6 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 7 7 0 9 3 4 1 2 7 ' ,   ' S U D H I R   S I N G H   R A J A W A T   &   R A D H A   R A J A W A T ' ,   ' 7 0 4 7 6 6 9 8 3 7 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' S U D H I R   S I N G H   R A J A W A T ' ,   ' 7 0 4 7 6 6 9 8 3 7 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ Y 4 4 H c / s 9 y 5 L z W E f b p I d j m u U a o n Q A . p M 4 B c t 8 U S K V 5 x D l R P r C U 1 C f . ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A B H I G Y A   S H A R M A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A B H I G Y A   S H A R M A ' ,   ' a h r a a a 5 6 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ A c o t C P T V s z V 3 3 / 4 D q N / z h . y d y E 2 u h 9 d 1 K c N 2 0 x 4 a r J Z O K z I e . B B 1 G ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 0 7 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 7 7 2 8 4 8 3 7 5 ' ,   ' H I T E N D R A   S H A R M A   &   R U C H I   S H A R M A ' ,   ' 8 9 8 9 4 8 1 9 3 8 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' H I T E N D R A   S H A R M A ' ,   ' 8 9 8 9 4 8 1 9 3 8 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ l m g f B 6 1 0 A s w 7 8 J 6 h 1 r p K t . / r s n n 3 9 b 6 q r y 0 9 w 3 F n Z T N m N n 5 C y t T 6 O ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A B H I R A J   S I N G H   B U N D E L A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A B H I R A J   S I N G H   B U N D E L A ' ,   ' a b h i r a j b u n d e l a 1 5 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ B f v / u f S 8 / z m 8 B D N h / H R A . O H 8 6 y U j 2 S 0 c Z L a L 7 O s N f u H f a Y 9 t / b q O 6 ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 0 8 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 8 7 9 9 5 2 2 5 2 ' ,   ' R A V I N D R A   S I N G H   B U N D E L A   &   R A N I   P A R M A R ' ,   ' 7 9 9 9 4 9 3 0 5 9 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' R A V I N D R A   S I N G H   B U N D E L A ' ,   ' 7 9 9 9 4 9 3 0 5 9 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ R D R C a 4 y t j q v h X 4 F w 2 u R l i u F p 7 Z 0 s h 9 r o I z T . s X W b c l t N z E 3 2 n y v P W ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A B H I S H E K   S I N G H   B H A D O R I Y A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A B H I S H E K   S I N G H   B H A D O R I Y A ' ,   ' s h i v a b h a d o u r i y a 2 4 9 8 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ C D w S z A Z t N L z H b P M 0 . 2 p S t . F 6 l T R e 5 l Z 5 L X Q T f C b b e a w R g C 4 8 6 h S r 6 ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 0 9 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 9 7 4 7 8 3 6 3 4 ' ,   ' I T E N D R A   S I N G H   B H A D O R I Y A   &   A R C H A N A   D E V I ' ,   ' 9 6 6 9 0 7 3 0 0 8 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' I T E N D R A   S I N G H   B H A D O R I Y A ' ,   ' 9 6 6 9 0 7 3 0 0 8 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ v e l t 5 8 K a 7 . 1 t M 8 k e w I s n i u 1 n h w . q O H o S . 3 B Q k 5 2 q u g w 1 H Z p i r s s J a ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A B H I S H E K   S I N G H   G U R J A R 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A B H I S H E K   S I N G H   G U R J A R ' ,   ' a b h i s h e k g u r j a r 9 8 9 3 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ R c D b r . p b f K x V a 7 I O z E B 8 O O 1 j d i T E 2 m a F Y E V o c H i e I A F g a b Z U u W / R G ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 1 0 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 6 2 6 1 0 3 4 8 2 8 ' ,   ' L O K E N D R A   S I N G H   G U R J A R   &   M A N J E S H   G U R J A R ' ,   ' 8 8 7 8 9 0 5 9 0 1 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' L O K E N D R A   S I N G H   G U R J A R ' ,   ' 8 8 7 8 9 0 5 9 0 1 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ / 1 / f 1 a S v L A d Z n J T n Y 0 B C 2 . j I 0 3 j y e h 8 v H . i F B 8 e z A y K Q n p l 8 p X H w K ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A B H I S H E K   S I N G H   T O M A R 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A B H I S H E K   S I N G H   T O M A R ' ,   ' a b h i s h e k s i n g h 3 0 0 6 0 5 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ z 2 L t g P Q p 4 y g k q w T G 6 O . M z e 7 g o O U j 7 j 3 I w 3 s 8 Q V I a G q 3 P . k E N m h h Z i ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 1 1 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 2 2 2 9 3 1 3 5 2 ' ,   ' D H R U B   S I N G H   T O M A R   &   S A N G E E T A   T O M A R ' ,   ' 7 9 8 7 1 3 8 6 9 4 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' D H R U B   S I N G H   T O M A R ' ,   ' 7 9 8 7 1 3 8 6 9 4 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ 4 I A 9 i R 7 t h V Q x B 0 / R k K Q U Q O 2 0 N n z U v D 2 C J K l A H e P v Q m a 9 Z 2 T Y / i b B a ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A B H I S H E K   Y A D A V 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A B H I S H E K   Y A D A V ' ,   ' a b h i s h e k y d v 0 8 0 9 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ c z Z c d G z P Y q 6 C P M 1 g E K 0 l 2 e v a 9 R 2 l h I L 5 Q c f H 0 G 3 c R u H 5 S X s X g h K . m ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 1 2 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 2 0 1 0 5 0 8 9 6 ' ,   ' R A J E S H   Y A D A V   &   R A D H A   Y A D A V ' ,   ' 9 2 8 5 5 6 9 3 9 7 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' R A J E S H   Y A D A V ' ,   ' 9 2 8 5 5 6 9 3 9 7 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ y r J Y c Q C T K I q f . Q o B 2 L W n c . l F W s V S O a U J v j h x R k 8 M W D R 4 W S b l h v U 2 e ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A D I T Y A   S H A R M A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A D I T Y A   S H A R M A ' ,   ' a d i t y a s h a r m a z z z z z z z z z z 4 3 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ M J C O 6 W E e c d H c Z A C z e Y 8 Y p O q i I 7 z g O G i 8 F 5 a Z y T g b v R D r a g Q 6 n 6 V q 2 ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 1 3 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 3 9 9 2 4 3 2 8 0 ' ,   ' L A L I T   M O H A N   S H A R M A   &   U M A   S H A R M A ' ,   ' 9 8 2 6 2 1 1 0 6 2 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' L A L I T   M O H A N   S H A R M A ' ,   ' 9 8 2 6 2 1 1 0 6 2 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ 8 U b M . k B S Y p d 1 1 b R H D F z r H e t c o 6 N 8 H 0 d 1 e l X 1 e c S o / z t F l d z o Q w m t W ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A D I T Y A   S H A R M A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A D I T Y A   S H A R M A ' ,   ' s h a r m a a d i t y a 2 0 0 6 0 4 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ O c B e 2 r 8 t 1 2 p J H w . b r v p T f u e p . m M X t o T Z Z s r . S q V R x P J V h d A z R l y v S ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 1 4 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 8 8 2 1 9 4 7 0 4 6 ' ,   ' S A N J E E V   S H A R M A   &   R E K H A   S H A R M A ' ,   ' 7 8 9 8 2 2 8 8 1 9 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' S A N J E E V   S H A R M A ' ,   ' 7 8 9 8 2 2 8 8 1 9 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ n s O F t x H W j Z L s k z J 3 h O S N x u f v l 9 S H F 9 N g 1 B S j E e z C M p B . y q k i 7 6 E Q G ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A D I T Y A   S H A R M A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A D I T Y A   S H A R M A ' ,   ' u m a s 2 4 0 3 7 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ e F q 8 . H F k E w U 3 i 6 Q r a 1 m 2 0 O U K F Q K m Z I i j W B N M Y l M D V n K R U Y X k f i 9 / O ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 1 5 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 9 7 4 2 5 9 2 6 4 ' ,   ' M A N I S H   S H A R M A   &   P O O N A M   S H A R M A ' ,   ' 8 8 7 8 9 3 2 5 8 5 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' M A N I S H   S H A R M A ' ,   ' 8 8 7 8 9 3 2 5 8 5 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ n . G V e Q D W 0 n 4 E l J A 8 x 5 1 r J u a / Y O . l e w c u Q o 4 d 3 E s N d 9 M E E U t m E o H / O ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A D I T Y A   T O M A R 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A D I T Y A   T O M A R ' ,   ' a d i t y a t o m a r @ 0 7 8 7 9 g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ / U G 3 g z H Z E B b C x Y i i J x X N X u Q 3 . t 1 B n F r . a / y J / V 2 t v D R 6 Y 2 H J K t r T G ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 1 6 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 8 7 9 3 5 4 8 6 3 ' ,   ' L T   R A J E N D R A   S I N G H   T O M A R   &   S A N D H Y A   T O M A R ' ,   ' 7 8 7 9 4 6 8 8 7 2 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' L T   R A J E N D R A   S I N G H   T O M A R ' ,   ' 7 8 7 9 4 6 8 8 7 2 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ X h z Y g s T j R O z J x 3 2 r 6 5 n b l e Y S l r e K 6 U e s i x T n u o 2 b B 2 z t 6 L K P . 4 j M K ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A D I T Y A   Y A D A V 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A D I T Y A   Y A D A V ' ,   ' a d i t y y a d a v 7 4 2 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ 2 M 9 R W i c e u G n l r q w D 3 N V t 7 . 7 b 4 C x U G O U q C V Z 3 . a J w . q / X c N D q J w k S a ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 1 7 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 7 5 4 7 7 2 2 7 4 ' ,   ' B U D D H   S I N G H   Y A D A V   &   R A N J A N A   Y A D A V ' ,   ' 7 4 8 9 4 1 1 7 4 2 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' B U D D H   S I N G H   Y A D A V ' ,   ' 7 4 8 9 4 1 1 7 4 2 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ N q q W S t Y a v E q q n y Y r O N y h d O J Y A G w G x f C t 6 i S R b t a o O 2 B q S 6 L h n z i 8 6 ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A G R I M   A G R A W A L 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A G R I M   A G R A W A L ' ,   ' a g r i m a g r a w a l 1 3 2 5 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ n 3 4 o X / W B S m a Y L m j u X P 3 Q o e Z r I V X z x v d p s H 6 6 i w g S k p Q g C F t . d l Q E C ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 1 8 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 0 3 9 7 2 5 5 6 2 ' ,   ' M O H A N   A G R A W A L   &   N E E L A M   A G R A W A L ' ,   ' 8 2 2 4 0 8 0 5 7 0 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' M O H A N   A G R A W A L ' ,   ' 8 2 2 4 0 8 0 5 7 0 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ l 1 t 3 N C J 2 J h g / u Z g e . Z E Q J O . 8 g f z p 7 M E o E Z D d e C r Z d f D O B Z C G F s a r C ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A K S H A T   J A I N 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A K S H A T   J A I N ' ,   ' a k s h a t j a i n 6 1 1 9 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ v K V k u 8 L O 7 v w Z x s E i y 1 F 7 V O o j 5 T w A / w m Z p 7 6 L 0 d . V M H X L y Z 6 2 E L Z H u ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 1 9 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 8 9 8 9 7 4 0 4 1 7 ' ,   ' A M I T   J A I N   &   R A J N I   J A I N ' ,   ' 9 4 2 5 1 1 3 2 3 9 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' A M I T   J A I N ' ,   ' 9 4 2 5 1 1 3 2 3 9 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ Q v Y x l H y b 1 l h M F 4 7 . 4 R A d x u i Y d v L H 6 e m w j a J E E L r . Z z 4 L Q Q Q c N 7 S s 6 ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A M A N   M A T O L I Y A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A M A N   M A T O L I Y A ' ,   ' s k 1 2 3 4 5 6 7 8 9 0 0 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ p 1 w D 7 K k Q q 3 I 9 C . 4 c A q h i b . C W o v 6 M E w p A j X Z J D . w Q A X m X r w G K w w q e 6 ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 2 0 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 2 2 3 9 7 6 6 1 1 ' ,   ' S U R E S H   M A T O L I Y A   &   S H A R D A   M A T O L I Y A ' ,   ' 9 9 2 6 9 6 5 7 5 5 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' S U R E S H   M A T O L I Y A ' ,   ' 9 9 2 6 9 6 5 7 5 5 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ 3 s D J Q l v r b J p D H s d R 6 . w k k O d P 6 m d 8 U s H y 5 4 W Q A R 6 Q w F P U W Y K U y g L h O ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A M A N   S I N G H   K A U R A V 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A M A N   S I N G H   K A U R A V ' ,   ' a m a n s k a u r a v 1 2 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ Z g 7 / U v o l 3 d e P k J F I I s Y E 7 . 6 S B V J 8 X s I N f J 1 F y V T Y h o I 3 y A n 6 7 D e z C ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 2 1 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 8 1 0 3 8 0 8 9 5 7 ' ,   ' R A V I N D R A   S I N G H   K A U R A V   &   S H I M L A   K A U R A V ' ,   ' 7 6 9 4 0 8 3 5 9 3 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' R A V I N D R A   S I N G H   K A U R A V ' ,   ' 7 6 9 4 0 8 3 5 9 3 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ k 7 Y B u x 4 e q L J J v 0 w M r v a k 9 e F y T v S l s b F L C q 2 o a j c C E t a y 3 p u r S 8 H Q S ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N A M I K A   G U P T A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N A M I K A   G U P T A ' ,   ' a n a m i k a g u p t a 9 3 0 2 1 4 5 6 4 4 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ S H y t 3 W h F e F / A b o i 0 x d L g M . j z P H 2 Z 1 Z S R 2 9 d v R y 6 6 / 6 L b q w I L 1 m J R i ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 2 2 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 3 0 2 1 4 5 6 4 4 ' ,   ' R A V I S H A N K A R   G U P T A   &   T R I L O K A N I   G U P T A ' ,   ' 8 2 2 3 0 5 9 4 5 3 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' R A V I S H A N K A R   G U P T A ' ,   ' 8 2 2 3 0 5 9 4 5 3 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ j P k U 0 N E D A Y Q . 2 L r m 9 b p q A . o 3 U t q p u P u 0 g U Q N P J a J z J 0 P 0 C g m z e y r m ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N A N T   A G A R W A L 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N A N T   A G A R W A L ' ,   ' a n a n t a g a r w a l 7 7 4 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ F L O Z 4 B 7 H b 0 b t v X G k H O O q Q . 8 c . H X n E f e W b n 5 u 9 M l b C X g L z O p h G k 2 i u ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 2 3 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 6 2 6 5 0 8 5 2 0 5 ' ,   ' D I N E S H   A G A R W A L   &   N E E R U P M A   A G A R W A L ' ,   ' 7 9 8 7 7 3 0 9 3 7 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' D I N E S H   A G A R W A L ' ,   ' 7 9 8 7 7 3 0 9 3 7 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ j t 8 . s / O B c X J b m l g j t 9 E X p u N a 1 y M M I d a 8 m 1 B 7 k A . p C g 2 A Y e 3 J t / 0 6 q ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N I K E T   J A I N 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N I K E T   J A I N ' ,   ' j a i n a n i k e t 1 0 2 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ w E i e u l m a B f x 6 Y l b M m 0 p h S . 9 M 8 o s z I 7 P D D L . R e e U m p 8 b Y i 5 d x R y F K 6 ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 2 4 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 8 6 0 2 4 7 1 5 3 5 ' ,   ' V I J A Y   J A I N   &   A N J U   J A I N ' ,   ' 8 6 0 2 9 4 2 0 2 1 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' V I J A Y   J A I N ' ,   ' 8 6 0 2 9 4 2 0 2 1 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ E j S 7 y e A E 4 o h u s 3 M W z L L S w . C e Z . K 8 c N g m s n c / C f E c a e y J Q / G W j T R p G ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N I K E T   S H R I V A S T A V 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N I K E T   S H R I V A S T A V ' ,   ' a s 9 8 2 2 5 7 5 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ Y 6 n w J G S F / D V 0 v Z B 5 1 T F U 4 e b N 0 N r i k J Q / 1 n w N / W x A p w S w G V s B m D p . y ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 2 5 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 8 9 8 2 3 3 2 4 7 3 ' ,   ' V I J A Y   S H R I V A S T A V   &   P R I T I   S H R I V A S T A V ' ,   ' 8 1 2 0 0 2 0 4 4 6 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' V I J A Y   S H R I V A S T A V ' ,   ' 8 1 2 0 0 2 0 4 4 6 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ D S i 2 U y 7 o a q A P 7 j 2 0 J 4 Y D o . S T x d Y O g R h O c E N N o T h G E N y v l w P e v s P 3 W ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N I M E S H   M I S H R A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N I M E S H   M I S H R A ' ,   ' a n i m e s h m i s h r a 0 6 5 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ C 1 3 D F 3 S U F T n O L j a l b 1 / S / O / 9 T L H c A U / N P X 1 7 x T T y A w x Q n v M D r G 7 Q G ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 2 6 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 3 0 1 8 3 2 1 0 9 ' ,   ' A N U P A M   M I S H R A   &   S A R I T A   M I S H R A ' ,   ' 6 2 6 4 6 4 0 8 9 4 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' A N U P A M   M I S H R A ' ,   ' 6 2 6 4 6 4 0 8 9 4 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ i 0 e V e G R N 1 t K v 7 n S V a P w k p . 3 W e y Y y g W i o c 7 O G e S 7 X N m h B 9 Q q H 5 f B Q u ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N I R U D H A   K H E M R I Y A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N I R U D H A   K H E M R I Y A ' ,   ' a n i r u d k h e m r i y a @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ / r O L 1 n r j Z n 1 Z Z S P b W l 6 q S . B y k l C d / 4 u R 8 j 2 T g j z y i t G O W 6 6 e L 6 X . i ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 2 7 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 1 0 9 4 5 7 4 9 4 ' ,   ' S U R E N D R A   K H E M R I Y A   &   P O O J A ' ,   ' 9 1 3 1 0 7 8 0 7 0 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' S U R E N D R A   K H E M R I Y A ' ,   ' 9 1 3 1 0 7 8 0 7 0 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ m 7 N Q J 1 O c K l F r w G I 7 a H D u V . 0 z E m 2 q e 1 R b C Z e d 4 7 F O 9 N S 4 h d 7 f D 8 o Q C ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N K E S H 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N K E S H ' ,   ' c o n g r e s s g 6 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ o t Q n K h r R 6 / x f E N q T 3 l Y n k e u Y E l B U b N S X R l M E m a O 4 4 o X E 9 M w 6 P s u 1 G ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 2 8 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 8 1 2 0 1 6 7 1 9 8 ' ,   ' R A M L A K H A N   &   G E E T A ' ,   ' 9 7 5 4 8 1 7 6 0 4 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' R A M L A K H A N ' ,   ' 9 7 5 4 8 1 7 6 0 4 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ G 2 d 0 A Z P k d P z g z t B T 4 P 8 R L e v y D A 8 / 7 1 P z . 6 d H R F g B h l g g 4 u u U O m I Y 2 ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N K I T   B H A D O R I Y A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N K I T   B H A D O R I Y A ' ,   ' m a n o r a m a b h a d o r i y a 0 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ T d z 7 F k K O W U S P J K u b R f k v q e I T Z c w u G X f / s X . k 9 h d x 8 U l V K H C g f j l q y ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 2 9 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 0 6 7 8 0 3 2 4 6 ' ,   ' D H I R E N D R A   S I N G H   B H A D O R I Y A   &   M A N O R A M A   B H A D O R I Y A ' ,   ' 9 3 0 2 4 6 1 7 3 3 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' D H I R E N D R A   S I N G H   B H A D O R I Y A ' ,   ' 9 3 0 2 4 6 1 7 3 3 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ R B d E N H w 9 5 j r h / v 4 7 J g k h 5 e e m S Z B 8 k n 5 q n d 0 f D g F L w 4 5 W g 9 b Q y V H s 2 ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N K I T   G O Y A L 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N K I T   G O Y A L ' ,   ' a n k i t a g o y a l s b i 0 1 2 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ V j c / F u u C S y 5 r 3 p 1 E O M 0 Y Q u p 1 e f 0 f w e / j b C G y 0 0 r c 9 a v z v p o s H j N c e ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 3 0 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 5 6 6 3 8 6 2 5 0 ' ,   ' R A M K U M A R   G O Y A L   &   M A N J U   G O Y A L ' ,   ' ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
     E N D   I F ; 
 
     - -   A N K I T   N A R S W A N I 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N K I T   N A R S W A N I ' ,   ' n a r s w a n i a n k i t 2 5 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ L R D I 5 H g b D r r R b A x t a E B E 6 u d 9 E k f W 2 0 k J l K o F D T V d a C p 3 h 8 R I b C C K e ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 3 1 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 8 7 9 6 2 8 2 3 8 ' ,   ' A J A Y   K U M A R   N A R S W A N I   &   H A N I S H A   N A R S W A N I ' ,   ' 8 7 7 0 1 3 0 2 9 0 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' A J A Y   K U M A R   N A R S W A N I ' ,   ' 8 7 7 0 1 3 0 2 9 0 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ r C H . w y Z N 6 o 7 G M 2 E r J 1 F 9 e . 2 W o C t x 9 Q r p w u M K h Z K 0 V W z 2 i K t e h p B A i ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N K I T   R A J A K 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N K I T   R A J A K ' ,   ' a n k i t r a j a k 0 0 3 6 9 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ 7 Y o R l x z i N 6 C A v z h Z U T k d a e O 0 m o S L g Z a w M b S 7 G i . 9 e L n Z l C K w R 2 d u G ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 3 2 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 2 8 5 3 8 7 3 5 9 ' ,   ' S H Y A M   K U M A R   R A J A K   &   R E K H A   R A J A K ' ,   ' 9 1 7 4 9 1 8 6 8 7 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' S H Y A M   K U M A R   R A J A K ' ,   ' 9 1 7 4 9 1 8 6 8 7 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ 9 p Y R 5 n A l P a / 7 d x d I k m G Q J u m p f T s . 5 D R e w M O c z 3 1 S o j k 1 t . m I 0 4 f E . ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N K U S H   T Y A G I 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N K U S H   T Y A G I ' ,   ' a n k u s h t y a g i 3 8 7 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ H R M h W a Y m z F J q r u M Y F W w 8 A . 2 W a z 3 y / 2 6 9 U J 6 . J 2 N y n T / Y G / r 7 8 j C R y ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 3 3 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 5 8 4 6 2 0 4 9 2 ' ,   ' S A T I S H   T Y A G I   &   N E E T U   T Y A G I ' ,   ' 7 6 9 7 1 7 4 0 9 2 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' S A T I S H   T Y A G I ' ,   ' 7 6 9 7 1 7 4 0 9 2 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ N p e j L P 3 z w e 0 K w 9 w L 1 u J E 9 u y 9 D g n G . j t q P k E B 6 d 2 I f y 0 f 6 6 F U B V u 9 m ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N M O L   K H A R Y A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N M O L   K H A R Y A ' ,   ' k h a r y a a n m o l @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ O u x f o D 7 B 8 g n s K 1 O B S X 5 j X e w Z R o W v R Z C x X c 0 K Q X r 3 6 S X l 7 Q e D m x 0 o S ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 3 4 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 0 0 0 4 0 2 0 7 4 ' ,   ' S A N J A Y   K H A R Y A   &   R A D H A   K H A R Y A ' ,   ' 7 9 0 5 3 3 6 9 2 4 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' S A N J A Y   K H A R Y A ' ,   ' 7 9 0 5 3 3 6 9 2 4 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ q 8 i B . b S j D 4 Y I U M 3 Y h H . O / e . N j w u A g M x A m A 1 K Z P B . c E W 8 6 5 s O I Z X b q ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N O O P   M A V A I 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N O O P   M A V A I ' ,   ' a n o o p m a v a i 0 9 7 9 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ / 5 4 A 0 u y Z f . V j H t s r 3 s E w F O y C t j l V G M k / H t 0 Z w O U 7 w h B z g c v h 8 u h 7 a ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 3 5 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 8 7 9 4 1 6 1 3 4 ' ,   ' M O H A N   S I N G H   M A V A I   &   M A M T A   M A V A I ' ,   ' 9 9 2 6 9 1 6 2 2 1 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' M O H A N   S I N G H   M A V A I ' ,   ' 9 9 2 6 9 1 6 2 2 1 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ u R 1 J K 7 . 9 0 C H s R Z W b y 3 i U x e 1 Q 4 8 7 j . G 9 U A g W Y 3 8 m l W W Q b L 0 o / N g r W C ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N O O P   S I N G H 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N O O P   S I N G H ' ,   ' a n o o p t o m a r 1 2 1 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ 8 5 j . D Z s B v U G e A a r h t R l z U u j f Z K t S v Y 7 N W o I L G S d g b a Y z Y R Z X W G O o S ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 3 6 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 5 8 4 1 6 8 7 3 3 ' ,   ' K A U S H L E N D R A   S I N G H   T O M A R   &   M A N O J   D E V I ' ,   ' 8 1 2 0 1 7 6 6 7 9 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' K A U S H L E N D R A   S I N G H   T O M A R ' ,   ' 8 1 2 0 1 7 6 6 7 9 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ A G w r O Z 3 p Y W t l U Y 9 / w x e f / . Y o G T o 0 X J M p 9 3 i l G A T m 5 N j 3 R h 1 Q X U N z K ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N S H   B A N S A L 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N S H   B A N S A L ' ,   ' b a n s a l a n s h 2 8 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ Q n z x m k v G G d D 3 C 3 u m N Z g A 3 u Z 1 R N L 8 g o 8 5 W Q n l e w H M q y c U 2 O 3 u 1 V D m K ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 3 7 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 8 6 9 9 8 0 3 6 4 ' ,   ' M U K E S H   B A N S A L   &   J Y O T I ' ,   ' 9 8 9 3 1 4 0 1 3 1 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' M U K E S H   B A N S A L ' ,   ' 9 8 9 3 1 4 0 1 3 1 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ N a B 4 h U b 2 8 i G 8 V g w E 2 Y B 9 X u v H B 6 3 b m i 6 K h E F 8 a K f Q t N 5 m J 7 m O i d m t C ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N S H M A N   S H R I V A S T A V A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N S H M A N   S H R I V A S T A V A ' ,   ' a n s h m a n s h r i v a s t a v a 4 2 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ o 3 g 0 r z g b 7 9 P a c X J C A F h K b u N a C v q b F n 8 Q S y e 4 T x 5 o Q J 3 v y 5 4 4 E W J t C ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 3 8 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 4 0 0 6 9 2 3 3 0 ' ,   ' V I R E N D R A   S H R I V A S T A V A   &   A N A M I K A   S H R I V A S T A V A ' ,   ' 9 7 5 5 5 6 6 5 0 2 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' V I R E N D R A   S H R I V A S T A V A ' ,   ' 9 7 5 5 5 6 6 5 0 2 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ 2 Y t P G 9 i D O t d b H H v q B d R H H . c v J S 8 H 9 S n j R m P S c T 6 D . 3 Z I 8 l f p s P 4 T S ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N S H U   J H A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N S H U   J H A ' ,   ' a j h a 6 6 0 5 8 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ 6 P 2 s z j / l C X j 3 f j Q W O 0 p U . . n l c o M 3 v 3 0 L V d / t N F G 8 O F x a A O M j E v h U 6 ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 3 9 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 3 0 1 5 9 0 6 5 0 ' ,   ' L A L I T   J H A   &   U S H A   J H A ' ,   ' 9 0 7 4 7 0 9 0 6 2 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' L A L I T   J H A ' ,   ' 9 0 7 4 7 0 9 0 6 2 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ l b F c q m U t 7 M . D 7 E o D I g g 3 j u F w w h u B m g U q h 7 6 V / U F r 8 g T m 6 M X d W i F y K ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N S H U   K U M A R 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N S H U   K U M A R ' ,   ' k h u s u 2 7 2 9 c @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ b S v 8 H 4 / k o 6 8 X i 1 3 Y Y G l A k . 6 3 o s k f p E x l R 4 M X g F T u Q b m S 4 I R 4 H K 9 L K ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 4 0 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 8 1 0 2 2 1 8 5 4 7 ' ,   ' U P E N D R A   P R A S A D   &   G E E T A   D E V I ' ,   ' 9 8 3 4 2 8 8 6 9 8 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' U P E N D R A   P R A S A D ' ,   ' 9 8 3 4 2 8 8 6 9 8 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ U O c J t P K p d b Z W . 9 a z N W Y I G u H . x x T g a h V f O P X K 8 g e F U 5 0 1 Y P y D 9 v b R G ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N S H U   R A J A K 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N S H U   R A J A K ' ,   ' r a j a k a n s h u 2 5 8 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ P v X S A o g v Z 8 I W I K 9 p 8 8 h G V . C H 0 Y 8 5 L Y X C r L U k n U T p i A 5 M L Y f U E E 1 5 G ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 4 1 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 8 9 8 9 9 6 5 3 5 5 ' ,   ' N A R E N D R A   R A J A K   &   S U S H M A   R A J A K ' ,   ' 8 1 2 0 6 2 4 7 8 5 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' N A R E N D R A   R A J A K ' ,   ' 8 1 2 0 6 2 4 7 8 5 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ l C r G k 1 r b u R i u y p R I s / s k z e A c G A b 9 4 w y R h w 4 a R b R x q A S u 3 x 4 8 q 7 T b u ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N S H U L   P A C H A U R I 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N S H U L   P A C H A U R I ' ,   ' a n s h u l p a c h a u r i 2 0 0 4 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ 6 h s I i L m R M H A f l m / 8 J F v / o O G P k C u N l B 3 M x B . D 4 a N s r k W h P q 8 i R o z X O ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 4 2 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 3 8 9 0 1 9 5 7 7 ' ,   ' R A V I   P A C H A U R I   &   S E E M A   P A C H A U R I ' ,   ' 8 9 8 9 8 0 7 3 9 7 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' R A V I   P A C H A U R I ' ,   ' 8 9 8 9 8 0 7 3 9 7 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ B t X Z J S o Y f T y P Y o e y d D U . w . h o A u g q 9 x r / . E V R h n x B h X g N B 4 3 Z 5 S Q C O ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N T R A   C H A V H A N 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N T R A   C H A V H A N ' ,   ' a n t r a c h a v h a n @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ m j T k K t z 0 g x t z n 1 . / I D n q M e k D 9 s 4 R o d v F r o H L x A 2 j d i V . 2 M f B P Y 3 5 m ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 4 3 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 3 2 9 7 1 4 0 8 0 ' ,   ' D H A R M E N D R A   R A V   C H A V H A N   &   R I N K Y   C H A V H A N ' ,   ' 6 2 6 1 0 0 7 8 4 8 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' D H A R M E N D R A   R A V   C H A V H A N ' ,   ' 6 2 6 1 0 0 7 8 4 8 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ d a B T 4 N s v A H 5 h 2 X t O 3 p D a U e q v d o C 4 B 5 o 5 w x L O d T F W P w i R k w r E 8 5 7 a C ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N U J   S I N G H 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N U J   S I N G H ' ,   ' a n u j s i n g h 9 0 3 9 8 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ z H / q M 5 A V 7 o 0 o C L T R C J 7 M 0 O . S u k K s I c S U . 9 i 4 A U z P l k R e W h T h T Y K U 6 ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 4 4 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 0 3 9 8 1 4 3 6 3 ' ,   ' R A J B E E R   S I N G H   &   A N U R A D H A   D E V I ' ,   ' 7 3 0 0 0 8 5 3 5 0 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' R A J B E E R   S I N G H ' ,   ' 7 3 0 0 0 8 5 3 5 0 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ f A K f C c J m q o G G z Q R / 6 B Y x 8 . A R C / o q y W C 3 j i v M Q J y 6 v x x E f q r n s 4 O X 2 ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N U J   U P A D H Y A Y 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N U J   U P A D H Y A Y ' ,   ' a n u j e x t r a @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ 3 X C D q I j C t P B n n s E F Z R X F D e Z c 4 b j I Q / x v t l f a z V M z H o V 2 r 6 E Y 3 Y 2 u q ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 4 5 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 7 2 5 8 1 9 1 8 3 ' ,   ' M A N I S H   U P A D H Y A Y   &   P O O N A M   U P A D H Y A Y ' ,   ' 8 4 5 8 9 8 0 5 2 7 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' M A N I S H   U P A D H Y A Y ' ,   ' 8 4 5 8 9 8 0 5 2 7 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ P O 2 m T L N 7 A w y Z q t y I i 7 D M v . x N W r F H W l 5 U f R t 9 / A u k 9 Z Y k S J a o E w 1 e a ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N U R A G   J O S H I 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N U R A G   J O S H I ' ,   ' s j 6 5 7 8 0 4 5 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ b C e V q k P V T 2 9 z S Z r e n W 9 5 o u G r i Q d h n Y o y s V n V p Q z M E F O . A R h R J t 0 8 C ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 4 6 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 5 0 9 4 9 2 8 9 6 ' ,   ' S O N U   J O S H I   &   M A N I S H A   J O S H I ' ,   ' 9 6 9 1 8 2 9 5 5 2 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' S O N U   J O S H I ' ,   ' 9 6 9 1 8 2 9 5 5 2 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ b 8 . o A d g i m w F t 6 S t m T Y f u 5 O 4 C G S V t j f y 2 / X m g 6 g f A V m m 8 S J A C i Q X A O ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N U R A G   S I N G H   B H A D O R I Y A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N U R A G   S I N G H   B H A D O R I Y A ' ,   ' b h a d o r i y a a n u r a g 6 2 1 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ n 2 1 a D 1 S 0 O j Z l h w A p S 1 S J Q . L E V A y P / A l w O F g P O D O D O 1 G M Q Z T o N I C y . ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 4 7 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 8 2 6 2 3 6 9 0 0 ' ,   ' N A R E N D R A   S I N G H   B H A D O R I Y A   &   M E E N A   B H A D O R I Y A ' ,   ' 9 4 7 9 3 4 2 5 1 3 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' N A R E N D R A   S I N G H   B H A D O R I Y A ' ,   ' 9 4 7 9 3 4 2 5 1 3 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ q C g A d P W D b y q h O X F f O J W 3 C e Y y U d 4 F q F I G r r n D 8 p p I V p U w O N J m Q i Z V C ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N U S H K A   A G A R W A L 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N U S H K A   A G A R W A L ' ,   ' a n u s h k a a g a r w a l 8 1 2 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ 5 0 . 7 2 W M s g M N 1 I z 4 t M m F X d e w T q z / 3 e 3 V O C J o 8 P T K t S / i j X Y s j h y j e y ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 4 8 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 1 3 1 2 9 7 5 8 9 ' ,   ' A N S H U   A G A R W A L   &   R U C H I   A G A R W A L ' ,   ' 9 8 2 6 2 2 5 5 4 8 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' A N S H U   A G A R W A L ' ,   ' 9 8 2 6 2 2 5 5 4 8 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ 8 Q / A P Z D F D O C V 3 g x B Y l i T 0 . n 8 0 D 3 V z v 4 y G U F d k x d 2 U F 2 n Y B V 2 y P J w 6 ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N U S H K A   S H R I V A S T A V A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N U S H K A   S H R I V A S T A V A ' ,   ' a n u s h s h r i v a s t a v a 8 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ K e 7 D F Y U Q 2 b N N Q H 8 D 4 3 6 / K u V L 3 J M P n 5 0 9 1 Z B W m 2 c q T Y I V j g H 1 Y D M y G ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 4 9 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 8 2 6 5 6 2 1 1 3 ' ,   ' L O K R A N J A N   S H R I V A S T A V A   &   S E E M A   S H R I V A S T A V A ' ,   ' 7 9 9 9 7 1 1 3 9 7 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' L O K R A N J A N   S H R I V A S T A V A ' ,   ' 7 9 9 9 7 1 1 3 9 7 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ H D j P O W l i g n J M F p t C V A k d 6 O u u j e x t Q 9 Z i H B c Y 0 m x v w w L v G C Z q 6 F d d S ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A N V I   S O M A N I 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A N V I   S O M A N I ' ,   ' a n v i s o m a n i 3 4 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ u W v W 2 E J p C 3 P U D E g v P A Y M K O 3 l r U j i B 9 z h W u 5 h M O Y 4 q t 9 Q Q s 9 N D Y . 9 S ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 5 0 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 8 0 3 8 4 9 0 0 7 ' ,   ' S H I V P R A K A S H   S O M A N I   &   V A N D A N A   S O M A N I ' ,   ' 7 4 1 5 5 7 0 9 2 2 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' S H I V P R A K A S H   S O M A N I ' ,   ' 7 4 1 5 5 7 0 9 2 2 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ 2 8 S F p X 0 f 6 s 3 Y z O P n w i q Q i e q 9 M 4 h c P B y R z H l z K G Y L k c e e q s l S z F 6 K y ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A R C H I T   D I X I T 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A R C H I T   D I X I T ' ,   ' a r c h i t d i x i t 1 0 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ d H 1 l I / j G A r C E 7 F c K s 7 W s w u y q A j R x H F . W d L 6 y f B 2 z v x l m N v o y I P c K q ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 5 1 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 1 7 9 9 3 4 6 5 9 ' ,   ' R A J E S H   D I X I T   &   K I R A N   L A T A   D I X I T ' ,   ' 8 8 3 9 4 3 8 6 5 7 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' R A J E S H   D I X I T ' ,   ' 8 8 3 9 4 3 8 6 5 7 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ b p y f W R U D B w f R V q v x D s 5 2 I u / w q v . T 3 E 8 L q s / m Y X s F a g W L 0 3 t u 4 o 8 5 O ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A R J U N   J H A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A R J U N   J H A ' ,   ' j h a a r j u n 7 2 1 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ p s j K 7 n k p 8 y 5 M g . 2 o q N B 9 f u F 4 e r J I m 3 W Y q i D X 6 t P w u r K p z X h A 3 u X w G ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 5 2 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 1 3 1 1 6 3 3 4 5 ' ,   ' A N I L   K U M A R   J H A   &   G E E T A   J H A ' ,   ' 9 5 8 9 2 2 8 5 0 1 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' A N I L   K U M A R   J H A ' ,   ' 9 5 8 9 2 2 8 5 0 1 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ . V w t F x / 1 5 6 j q r m 2 m L m o 8 m u B J F i H Q 9 N 3 3 Q 1 l k T C w Q N X v y a L s P U a i l u ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A R J U N   M I S H R A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A R J U N   M I S H R A ' ,   ' a r j u n m i s h r a 1 2 2 3 3 3 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ j P a l g v / V m 4 k B J e P 5 d V / K H e a 1 c L 3 1 S / x h d 1 1 p O k K K S D T 3 X a / F b u R h . ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 5 3 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 0 4 9 3 2 5 1 1 4 ' ,   ' G O V I N D   M I S H R A   &   R E N U   M I S H R A ' ,   ' 8 7 7 0 4 4 9 7 0 5 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' G O V I N D   M I S H R A ' ,   ' 8 7 7 0 4 4 9 7 0 5 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ W L E x 6 N f 6 9 l z v k V l h 3 5 a q Q e . J I q c t e X w F H k q b d 6 D c m y s K W u 0 m 5 d G 9 2 ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A R Y A N 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A R Y A N ' ,   ' y a d a n a 7 6 2 5 8 0 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ C t s N M H 3 9 f k R P D K h 8 Y W t p 9 . d V I I w s m . Z z q C v 9 u 4 J N s N N l O 0 M K h L 8 e m ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 5 4 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 9 8 7 9 6 3 1 6 9 ' ,   ' B H U P   S I N G H   &   R E K H A ' ,   ' 9 7 5 4 3 9 7 6 2 9 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' B H U P   S I N G H ' ,   ' 9 7 5 4 3 9 7 6 2 9 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ C U u k o s H b z A D n . Q V l e y Z 9 q e N x 5 o p . / 0 E C X x U y c y v h c D c U 2 / I g v Q t F a ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A R Y A N   D I X I T 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A R Y A N   D I X I T ' ,   ' d i x i t a r y a n 0 0 5 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ F O a e H 6 y B P O 1 E 5 / q B a 0 K Z o O 8 B b r 3 . o w h S d p E p r 7 / 0 x 0 h g V H V M G 8 l 0 q ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 5 5 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 8 1 2 0 0 3 3 4 9 4 ' ,   ' A K H I L E S H W A R   D I X I T   &   V I M L E S H   D I X I T ' ,   ' 7 4 8 9 1 7 7 8 0 4 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' A K H I L E S H W A R   D I X I T ' ,   ' 7 4 8 9 1 7 7 8 0 4 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ W 9 o 0 z R v g u c W F Z j 1 8 L d 3 q g e G / 1 r R N w r K c J r / S a v w n Q c 3 M u x x B z w r d G ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A R Y A N   S H A R M A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A R Y A N   S H A R M A ' ,   ' a r y a n m a r c h 3 9 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ t 2 q k i s p 0 S O 7 y y 3 6 b E K / . i u s a V H E 6 i Q K y d l i P Q u v P 0 f z x G P T . D c Z / q ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 5 6 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 8 2 6 9 2 8 3 4 4 6 ' ,   ' R A M A N   S H A R M A   &   A N I L   S H A R M A ' ,   ' 9 4 2 5 1 4 0 1 5 2 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' R A M A N   S H A R M A ' ,   ' 9 4 2 5 1 4 0 1 5 2 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ N R q M j S A E V f E k L g Q l r y M b W . 4 z V j x Q r h Z Y V 4 4 p a P m n j u f R Y b 2 T x w F u y ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A R Y A N   S H A R M A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A R Y A N   S H A R M A ' ,   ' a s 6 9 0 1 4 9 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ 6 E m e R K 4 y e 2 H P U j O 7 W f y G L e a z J 0 C s F b m J v B N Y n g l x d l 1 4 H q a K W U i 0 m ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 5 7 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 9 8 7 7 8 1 0 8 9 ' ,   ' A J A Y   S H A R M A   &   M E E N U   S H A R M A ' ,   ' 9 8 2 6 2 1 6 3 6 7 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' A J A Y   S H A R M A ' ,   ' 9 8 2 6 2 1 6 3 6 7 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ a p I 0 p 2 8 V G N y 1 R X m y 5 j e i g O e f Q G S O / K J l n 1 E / W p k Y b / T F I u w h 0 J Q u q ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A R Y A N   S H R I V A S T A V A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A R Y A N   S H R I V A S T A V A ' ,   ' s h r i v a s t a v a a r y n 4 7 0 9 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ c E G l W R X 2 E I 8 u 9 8 B I . f 1 y W e i n o m p J E L L B b q k M M f N 8 G 2 A 5 y K 5 N a n E G e ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 5 8 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 6 9 1 9 9 2 3 8 9 ' ,   ' P A N K A J   K U M A R   P A B I A   &   J A G R A T I   S H R I V A S T A V A ' ,   ' 9 4 2 5 4 0 1 9 4 6 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' P A N K A J   K U M A R   P A B I A ' ,   ' 9 4 2 5 4 0 1 9 4 6 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ 5 l d A N I c u P 2 8 E 0 y r 4 i X I d N . T z d e d S 8 k P K J y B D E u g n G A L n q N K o X n o I y ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A S H I S H   G O S W A M I 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A S H I S H   G O S W A M I ' ,   ' g o s w a m i a s h i s h 4 8 8 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ y . T e n X A M Y 6 t 8 y E w 2 7 A h 6 Y O v p c x o f T 5 K I l G F m 9 H W 6 w e 1 x c 7 l u a f I f u ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 5 9 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 0 3 9 6 7 8 8 4 8 ' ,   ' S A T V E E R   G I R I   &   R A S H M I   G O S W A M I ' ,   ' 9 5 8 4 8 0 2 2 9 5 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' S A T V E E R   G I R I ' ,   ' 9 5 8 4 8 0 2 2 9 5 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ G 3 c K z g H 0 U u w n B 9 t d i 6 h k S O a A z b 9 D p 7 5 . T K V 3 p E T 2 C U K 0 h L p . f C F j W ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A S H U T O S H   G U P T A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A S H U T O S H   G U P T A ' ,   ' a s h u t o s h . 0 0 1 . g u p t a @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ 0 u i V v y t a y c B p Y l J I c 4 X q c . r U T T q Q W 1 7 S k c 8 L F 3 j n Y p 3 B s b H N O g T r K ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 6 0 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 0 0 0 4 6 3 2 6 4 ' ,   ' S A N J E E V   K U M A R   G U P T A   &   S E E M A   G U P T A ' ,   ' 9 6 6 9 8 1 1 6 4 8 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' S A N J E E V   K U M A R   G U P T A ' ,   ' 9 6 6 9 8 1 1 6 4 8 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ S d t / Y e b e A Y d 3 i P P R r 4 c p f . N x . Q / 2 z g C l 0 M A 1 H S B X I p H H k x s Q 8 z Y 8 2 ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A S T H A   G P T A 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A S T H A   G P T A ' ,   ' n e w s a n j e e v g u p t a @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ N N z 9 j O h M j g t / v T E T q G / H R e D m 3 5 i v W P d Q 1 p P E I U x b P x I I l . V 4 k q N N S ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 6 1 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 6 9 1 9 7 1 0 1 5 ' ,   ' S A N J E E V   G U P T A   &   V A R S H A   G U P T A ' ,   ' 9 1 7 1 0 7 8 8 0 7 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' S A N J E E V   G U P T A ' ,   ' 9 1 7 1 0 7 8 8 0 7 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ J b D R N g U G v Q D y P V x b b 1 C u K . S I 6 m k 6 F 9 w 2 s e 8 Y k x b 8 0 1 R i 4 E b J o 4 o w K ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A T H A R V   P U R A N I K 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A T H A R V   P U R A N I K ' ,   ' a t h a r v p u r a n i k 2 0 0 5 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ 7 f f S G x C I c n l k v v p h 5 . u 1 0 . g 3 C s h 2 P R Y 4 m Z Z S f A n G 8 T T A f c Y h o g Q A q ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 6 2 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 7 4 4 0 9 8 1 7 4 2 ' ,   ' M I L I N D   P U R A N I K   &   C H I T R A   P U R A N I K ' ,   ' 8 1 0 9 2 5 0 4 1 4 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' M I L I N D   P U R A N I K ' ,   ' 8 1 0 9 2 5 0 4 1 4 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ P 7 I 4 n B 5 r c L X h x d j V m h n J . O r a n B D u E G p n W / P h F y P j r k V e n c l P b A d K 6 ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A T H A R V A   N A Y A K 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A T H A R V A   N A Y A K ' ,   ' a t h a r v a n a y a k 2 0 0 6 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ V O J f . N C R i J 8 N K z v E C c D d Z O C O F / z p V F T 8 8 0 d W E h D Y U g a e w A n f T p 1 O G ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 6 3 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 8 3 0 5 0 2 9 1 1 8 ' ,   ' A J E S H   K U M A R   N A Y A K   &   B I N T I   N A Y A K ' ,   ' 9 3 4 3 4 5 1 8 7 0 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' A J E S H   K U M A R   N A Y A K ' ,   ' 9 3 4 3 4 5 1 8 7 0 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ . 3 2 u V x u 9 v o G x s 4 I w n G M Q Q u K U k z E o k H B 9 M 6 Y U U P f 5 i Y P / D I M 5 7 h a R i ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
     - -   A V I N A S H   S I N G H 
     I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
     V A L U E S   ( ' A V I N A S H   S I N G H ' ,   ' i t s y o u r a v i 9 9 0 @ g m a i l . c o m ' ,   ' $ 2 b $ 1 0 $ B S / r 9 J n 6 x 6 V 3 6 l 6 l S J o J 7 . 6 p f x y / Y 2 w W 3 . T B 4 k e 6 1 T f o Y n h A b Q U u u ' ,   ' s t u d e n t ' ) 
     O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
     R E T U R N I N G   i d   I N T O   s t u d e n t _ u i d ; 
     I F   s t u d e n t _ u i d   I S   N O T   N U L L   T H E N 
         I N S E R T   I N T O   s t u d e n t _ p r o f i l e s   ( u s e r _ i d ,   r o l l _ n u m b e r ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   a d m i s s i o n _ y e a r ,   p h o n e ,   g u a r d i a n _ n a m e ,   g u a r d i a n _ p h o n e ,   a d d r e s s ) 
         V A L U E S   ( s t u d e n t _ u i d ,   ' 0 9 0 5 C S 2 4 1 0 6 4 ' ,   d e p t _ i d ,   5 ,   ' A ' ,   2 0 2 4 ,   ' 9 3 9 9 6 1 3 3 4 5 ' ,   ' S A N J O O   S I N G H   &   M A Y A   D E V I ' ,   ' 8 1 0 9 1 8 9 3 8 6 ' ,   ' G w a l i o r ,   M P ' ) 
         O N   C O N F L I C T   ( r o l l _ n u m b e r )   D O   N O T H I N G ; 
         I N S E R T   I N T O   u s e r s   ( n a m e ,   e m a i l ,   p a s s w o r d _ h a s h ,   r o l e ) 
         V A L U E S   ( ' S A N J O O   S I N G H ' ,   ' 8 1 0 9 1 8 9 3 8 6 @ p a r e n t . l o c a l ' ,   ' $ 2 b $ 1 0 $ M 6 p I 4 2 q 2 7 h R i 8 5 p 1 c c 6 h M u g . j f l Q a A m 8 8 I M 7 K H F v J Y / 8 s v w y 4 t u G G ' ,   ' p a r e n t ' ) 
         O N   C O N F L I C T   ( e m a i l )   D O   N O T H I N G 
         R E T U R N I N G   i d   I N T O   p a r e n t _ u i d ; 
         I F   p a r e n t _ u i d   I S   N O T   N U L L   T H E N 
             I N S E R T   I N T O   g u a r d i a n _ s t u d e n t   ( g u a r d i a n _ i d ,   s t u d e n t _ i d )   V A L U E S   ( p a r e n t _ u i d ,   s t u d e n t _ u i d )   O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   I F ; 
     E N D   I F ; 
 
 E N D   $ $ ; - -   A t t e n d a n c e   I n s e r t   S c r i p t   f o r   C S - A   5 t h   S e m 
 D O   $ $ 
 D E C L A R E 
     s _ i d   I N T E G E R ; 
     d e p t _ i d   I N T E G E R ; 
     i   I N T E G E R ; 
 B E G I N 
     S E L E C T   i d   I N T O   d e p t _ i d   F R O M   d e p a r t m e n t s   W H E R E   c o d e   =   ' C S E '   L I M I T   1 ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 0 1 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 6 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 7 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 0 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 1 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 5 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   8 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   4 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   7 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 0 2 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 8 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 6 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 3 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 5 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 7 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   9 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   3 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   7 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 0 3 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   2 3 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   2 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   3 1 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 8 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 6 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   2 5 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   2 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   8 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   3 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   9 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 0 4 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 5 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 3 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 5 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 1 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 9 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   6 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   1 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   2 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   7 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 0 5 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 8 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 4 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 7 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 2 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 8 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   7 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   4 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   4 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   6 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 0 6 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   0 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   0 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   0 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   3 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   0 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   0 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   0 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   0 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 0 7 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   2 2 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   2 2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 7 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 8 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 4 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   2 1 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   2 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   7 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   1 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   3 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   7 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 0 8 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 1 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   1 4 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 1 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   6 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 4 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   7 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   3 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   4 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 0 9 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   7 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   1 1 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   8 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   8 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 0 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   6 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   2 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   2 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 1 0 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   7 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   1 6 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 0 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   8 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 4 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   6 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   3 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   1 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   4 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 1 1 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 6 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 3 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 3 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   1 6 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 6 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   7 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   1 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   2 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   6 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 1 2 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   0 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   0 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   4 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   0 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   0 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   0 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   0 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   0 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 1 3 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   2 2 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   2 2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   3 4 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 9 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 9 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   2 0 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   2 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   7 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   3 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   4 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   5 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 1 4 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 6 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   1 4 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 1 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   1 1 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 3 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   2 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   4 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   4 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   2 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 1 5 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   6 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   1 3 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   9 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   1 1 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 3 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   5 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   4 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   4 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 1 6 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 3 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   1 6 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 1 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   1 3 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   9 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   3 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   3 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   3 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 1 7 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   0 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   0 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   0 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   0 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   0 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   0 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   0 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   0 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   0 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 1 8 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 8 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 6 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 8 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 2 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 5 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   1 0 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   1 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   4 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   7 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 1 9 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   2 3 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   2 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   3 5 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   2 1 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   3 4 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   3 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   2 3 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   2 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   9 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   4 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   5 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   5 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 2 0 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 2 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 2 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 0 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   1 9 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   9 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   5 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   1 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   6 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 2 1 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   8 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   1 9 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 3 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   1 4 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 1 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   4 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   3 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   4 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   5 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 2 2 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   4 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   9 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   8 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   9 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   4 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   3 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   1 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   2 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   3 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 2 3 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 9 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 9 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 9 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 5 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 7 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   1 0 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   1 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   5 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   6 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 2 4 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 5 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 7 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 5 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 4 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   2 0 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   2 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   1 0 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   1 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   3 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   3 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   6 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 2 5 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   5 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   1 0 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   6 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   1 2 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 1 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   4 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   1 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   4 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   4 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 2 6 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 4 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   1 4 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   6 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   1 2 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 1 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   4 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   2 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   7 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 2 7 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 5 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   1 8 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 5 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   1 8 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 6 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   6 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   4 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   5 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 2 8 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 8 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 4 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 4 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 1 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 7 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   8 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   3 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   2 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   6 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 2 9 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 4 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 0 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   8 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   1 9 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   3 1 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   3 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   5 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   2 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   8 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 3 0 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 7 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 7 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 6 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 2 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   2 0 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   2 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   1 0 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   1 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   3 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   5 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   6 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 3 1 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 6 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 8 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 5 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 5 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 8 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   7 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   2 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   8 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 3 2 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 3 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   1 7 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1 7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   9 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   1 6 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 4 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   5 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   1 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   5 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 3 3 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   5 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   1 1 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   6 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   6 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   7 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   2 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   3 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   0 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   2 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 3 4 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   2 3 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   2 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   3 5 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   2 2 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   3 3 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   3 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   2 8 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   2 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   1 0 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   1 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   4 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   4 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   5 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 3 5 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   0 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   0 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   0 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   0 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   0 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   0 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   0 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   0 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   0 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 3 6 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   4 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   1 2 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1 2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   9 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   8 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   7 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   3 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   3 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   3 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 3 7 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   0 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   0 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   0 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   0 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   0 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   0 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   0 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   0 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   0 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 3 8 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 5 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 1 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 6 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 2 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 9 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   9 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   3 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   4 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 3 9 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 8 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 8 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 6 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 5 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 8 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   8 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   3 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   4 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   8 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 4 0 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   0 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   0 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   0 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   0 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   0 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   0 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   0 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   0 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 4 1 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 9 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   3 0 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 8 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   3 1 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   3 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   2 4 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   2 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   1 0 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   1 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   3 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   3 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   8 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 4 2 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 8 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 7 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 9 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 8 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   2 2 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   2 2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   1 0 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   1 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   4 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   8 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 4 3 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   3 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   3 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   3 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   5 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   2 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   5 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   1 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   1 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   2 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 4 4 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 9 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   3 0 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 9 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 9 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   2 3 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   2 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   1 0 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   1 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   3 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   4 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   6 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 4 5 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 8 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 6 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 8 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 4 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   2 2 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   2 2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   9 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   5 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   4 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 4 6 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   3 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   7 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   6 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   5 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   6 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   4 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   1 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   2 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   2 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 4 7 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   2 1 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   2 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   3 1 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 7 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 9 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 9 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   1 0 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   1 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   3 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   3 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   8 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 4 8 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 7 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 5 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 5 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 4 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 9 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   8 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   4 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   6 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 4 9 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   2 3 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   2 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   3 4 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   2 0 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   3 1 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   3 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   2 1 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   2 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   8 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   4 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   6 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 5 0 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   2 2 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   2 2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 7 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 9 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 5 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   2 3 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   2 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   6 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   3 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   5 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   6 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 5 1 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 6 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 5 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 4 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 4 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   2 0 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   2 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   5 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   1 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   2 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   8 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 5 2 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   0 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   0 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   0 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   3 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   3 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   1 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   0 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   0 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 5 3 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 2 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   1 4 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 0 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   1 1 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   9 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   5 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   2 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   1 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   3 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 5 4 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   0 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   1 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   0 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   0 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   0 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   0 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   0 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   0 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 5 5 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   2 0 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   2 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 9 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 8 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 6 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   2 0 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   2 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   6 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   4 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   6 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   6 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 5 6 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 0 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 0 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 3 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   1 3 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 4 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   5 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   3 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   3 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   5 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 5 7 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   0 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   0 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   0 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   1 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   0 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   0 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   0 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   0 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   0 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 5 8 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   0 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   0 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   0 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   1 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   0 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   0 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   0 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   0 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   0 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   0   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 5 9 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 4 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   1 5 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   8 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   1 5 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 4 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   4 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   1 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   3 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   4 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 6 0 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 5 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 1 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 5 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   1 9 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 7 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   6 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   4 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   4 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   5 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 6 1 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   2 1 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   2 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 5 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 9 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 6 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 9 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   6 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   4 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   6 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   3 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 6 2 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 3 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 4 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 2 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 3 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 5 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   5 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   3 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   4 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   7 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 6 3 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 9 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   2 8 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   2 8   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 3 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 9 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 9   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   2 2 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   2 2   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   4 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   5 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   7 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   6 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
     S E L E C T   u . i d   I N T O   s _ i d   F R O M   u s e r s   u   J O I N   s t u d e n t _ p r o f i l e s   s p   O N   s p . u s e r _ i d   =   u . i d   W H E R E   s p . r o l l _ n u m b e r   =   ' 0 9 0 5 C S 2 4 1 0 6 4 ' ; 
     I F   s _ i d   I S   N O T   N U L L   T H E N 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 ) :   1 5 / 3 9 
         F O R   i   I N   1 . . 3 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 3 9   -   i ) ,   
                 C A S E   W H E N   i   < =   1 5   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 ) :   3 1 / 2 4 
         F O R   i   I N   1 . . 2 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 2 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3 1   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a   A n a l y t i c s   ( C S 5 0 3 ) :   1 3 / 2 7 
         F O R   i   I N   1 . . 2 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a   A n a l y t i c s ' ,   C U R R E N T _ D A T E   -   ( 2 7   -   i ) ,   
                 C A S E   W H E N   i   < =   1 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   I n t e r n e t   a n d   W e b   T e c h n o l o g i e s   ( C S 5 0 4 A ) :   2 6 / 3 7 
         F O R   i   I N   1 . . 3 7   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' I n t e r n e t   a n d   W e b   T e c h n o l o g i e s ' ,   C U R R E N T _ D A T E   -   ( 3 7   -   i ) ,   
                 C A S E   W H E N   i   < =   2 6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   V A C   ( T A P   C e l l )   ( S e m i n a r ) :   1 3 / 3 3 
         F O R   i   I N   1 . . 3 3   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' V A C   ( T A P   C e l l ) ' ,   C U R R E N T _ D A T E   -   ( 3 3   -   i ) ,   
                 C A S E   W H E N   i   < =   1 3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   P y t h o n   ( C S 5 0 6 ) :   4 / 1 0 
         F O R   i   I N   1 . . 1 0   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' P y t h o n ' ,   C U R R E N T _ D A T E   -   ( 1 0   -   i ) ,   
                 C A S E   W H E N   i   < =   4   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   T h e o r y   O f   C o m p u t a t i o n   ( C S 5 0 1 P ) :   3 / 4 
         F O R   i   I N   1 . . 4   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' T h e o r y   O f   C o m p u t a t i o n ' ,   C U R R E N T _ D A T E   -   ( 4   -   i ) ,   
                 C A S E   W H E N   i   < =   3   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   D a t a b a s e   M a n a g e m e n t   S y s t e m   ( C S 5 0 2 P ) :   6 / 6 
         F O R   i   I N   1 . . 6   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' D a t a b a s e   M a n a g e m e n t   S y s t e m ' ,   C U R R E N T _ D A T E   -   ( 6   -   i ) ,   
                 C A S E   W H E N   i   < =   6   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
         - -   L i n u x   ( C S 5 0 5 ) :   7 / 9 
         F O R   i   I N   1 . . 9   L O O P 
             I N S E R T   I N T O   a t t e n d a n c e   ( s t u d e n t _ i d ,   d e p a r t m e n t _ i d ,   s e m e s t e r ,   s e c t i o n ,   s u b j e c t ,   d a t e ,   s t a t u s ,   m a r k e d _ b y ) 
             V A L U E S   ( s _ i d ,   d e p t _ i d ,   5 ,   ' A ' ,   ' L i n u x ' ,   C U R R E N T _ D A T E   -   ( 9   -   i ) ,   
                 C A S E   W H E N   i   < =   7   T H E N   ' p r e s e n t '   E L S E   ' a b s e n t '   E N D ,   N U L L ) 
             O N   C O N F L I C T   D O   N O T H I N G ; 
         E N D   L O O P ; 
     E N D   I F ; 
 
 E N D   $ $ ; 