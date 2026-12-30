const pool = require('./config/db')

async function initTables() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS attendance_requests (
        id SERIAL PRIMARY KEY,
        student_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        from_date DATE NOT NULL,
        to_date DATE NOT NULL,
        no_of_classes INTEGER NOT NULL CHECK (no_of_classes > 0),
        no_of_days INTEGER CHECK (no_of_days IS NULL OR no_of_days > 0),
        subject VARCHAR(150) NOT NULL,
        class_type VARCHAR(10) NOT NULL DEFAULT 'theory' CHECK (class_type IN ('theory', 'practical')),
        semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
        reason TEXT NOT NULL,
        proof_url TEXT,
        status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','withdrawn')),
        reviewed_by INTEGER REFERENCES users(id),
        reviewed_at TIMESTAMP,
        withdrawn_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        CHECK (to_date >= from_date)
      );

      ALTER TABLE attendance_requests
        ADD COLUMN IF NOT EXISTS subject VARCHAR(150),
        ADD COLUMN IF NOT EXISTS class_type VARCHAR(10),
        ADD COLUMN IF NOT EXISTS semester INTEGER,
        ADD COLUMN IF NOT EXISTS withdrawn_at TIMESTAMP;

      ALTER TABLE attendance_requests
        DROP CONSTRAINT IF EXISTS attendance_requests_status_check;

      ALTER TABLE attendance_requests
        ADD CONSTRAINT attendance_requests_status_check
        CHECK (status IN ('pending','approved','rejected','withdrawn'));

      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conrelid = 'attendance_requests'::regclass
            AND conname = 'attendance_requests_class_type_check'
        ) THEN
          ALTER TABLE attendance_requests
            ADD CONSTRAINT attendance_requests_class_type_check
            CHECK (class_type IS NULL OR class_type IN ('theory', 'practical'));
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conrelid = 'attendance_requests'::regclass
            AND conname = 'attendance_requests_semester_check'
        ) THEN
          ALTER TABLE attendance_requests
            ADD CONSTRAINT attendance_requests_semester_check
            CHECK (semester IS NULL OR semester BETWEEN 1 AND 8);
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conrelid = 'attendance_requests'::regclass
            AND conname = 'attendance_requests_no_of_classes_check'
        ) THEN
          ALTER TABLE attendance_requests
            ADD CONSTRAINT attendance_requests_no_of_classes_check
            CHECK (no_of_classes > 0);
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conrelid = 'attendance_requests'::regclass
            AND conname = 'attendance_requests_no_of_days_check'
        ) THEN
          ALTER TABLE attendance_requests
            ADD CONSTRAINT attendance_requests_no_of_days_check
            CHECK (no_of_days IS NULL OR no_of_days > 0);
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conrelid = 'attendance_requests'::regclass
            AND conname = 'attendance_requests_date_range_check'
        ) THEN
          ALTER TABLE attendance_requests
            ADD CONSTRAINT attendance_requests_date_range_check
            CHECK (to_date >= from_date);
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM attendance_requests
          WHERE subject IS NULL OR class_type IS NULL OR semester IS NULL
        ) THEN
          ALTER TABLE attendance_requests
            ALTER COLUMN subject SET NOT NULL,
            ALTER COLUMN class_type SET DEFAULT 'theory',
            ALTER COLUMN class_type SET NOT NULL,
            ALTER COLUMN semester SET NOT NULL;
        END IF;
      END $$;

      CREATE INDEX IF NOT EXISTS idx_attendance_student_sem_date
        ON attendance (student_id, semester, date DESC);

      CREATE INDEX IF NOT EXISTS idx_att_requests_student_created
        ON attendance_requests (student_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS attendance_adjustments (
        id SERIAL PRIMARY KEY,
        request_id INTEGER NOT NULL REFERENCES attendance_requests(id) ON DELETE RESTRICT,
        student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        department_id INTEGER REFERENCES departments(id) ON DELETE RESTRICT,
        semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
        subject VARCHAR(150) NOT NULL,
        class_type VARCHAR(10) NOT NULL CHECK (class_type IN ('theory', 'practical')),
        classes_added INTEGER NOT NULL CHECK (classes_added > 0),
        status VARCHAR(20) NOT NULL DEFAULT 'approved' CHECK (status IN ('approved', 'revoked')),
        approved_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        approved_at TIMESTAMP NOT NULL DEFAULT NOW(),
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        CONSTRAINT uq_attendance_adjustments_request UNIQUE (request_id)
      );

      CREATE INDEX IF NOT EXISTS idx_att_adjustments_student_sem_subj
        ON attendance_adjustments (student_id, semester, subject, class_type);
    `)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS feedback (
        id SERIAL PRIMARY KEY,
        student_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        subject VARCHAR(100) NOT NULL,
        department_id INTEGER REFERENCES departments(id),
        semester INTEGER,
        teaching_quality INTEGER CHECK (teaching_quality BETWEEN 1 AND 5),
        content_clarity INTEGER CHECK (content_clarity BETWEEN 1 AND 5),
        punctuality INTEGER CHECK (punctuality BETWEEN 1 AND 5),
        overall INTEGER CHECK (overall BETWEEN 1 AND 5),
        comments TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(student_id, subject)
      )
    `)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS assignments (
        id SERIAL PRIMARY KEY,
        teacher_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
        semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
        section VARCHAR(20) NOT NULL,
        course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
        subject VARCHAR(150) NOT NULL,
        subject_code VARCHAR(30),
        title VARCHAR(200) NOT NULL,
        description TEXT,
        due_at TIMESTAMP NOT NULL,
        max_marks NUMERIC(6,2) NOT NULL CHECK (max_marks > 0),
        allow_late BOOLEAN NOT NULL DEFAULT false,
        allow_resubmission BOOLEAN NOT NULL DEFAULT false,
        status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'closed')),
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      ALTER TABLE assignments ALTER COLUMN status SET DEFAULT 'draft';

      CREATE TABLE IF NOT EXISTS assignment_attachments (
        id SERIAL PRIMARY KEY,
        assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
        filename VARCHAR(255) NOT NULL,
        mime_type VARCHAR(100) NOT NULL,
        file_size INTEGER NOT NULL CHECK (file_size > 0 AND file_size <= 5242880),
        file_data BYTEA NOT NULL,
        uploaded_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS assignment_submissions (
        id SERIAL PRIMARY KEY,
        assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
        student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        submission_text TEXT,
        status VARCHAR(20) NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'evaluated')),
        is_late BOOLEAN NOT NULL DEFAULT false,
        attempt_number INTEGER NOT NULL DEFAULT 1 CHECK (attempt_number >= 1),
        submitted_at TIMESTAMP NOT NULL DEFAULT NOW(),
        marks_obtained NUMERIC(6,2) CHECK (marks_obtained IS NULL OR marks_obtained >= 0),
        feedback TEXT,
        evaluated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        evaluated_at TIMESTAMP,
        CONSTRAINT uq_assignment_submissions_attempt UNIQUE (assignment_id, student_id, attempt_number)
      );

      CREATE TABLE IF NOT EXISTS submission_attachments (
        id SERIAL PRIMARY KEY,
        submission_id INTEGER NOT NULL REFERENCES assignment_submissions(id) ON DELETE CASCADE,
        file_name VARCHAR(255) NOT NULL,
        mime_type VARCHAR(100) NOT NULL,
        file_size INTEGER NOT NULL CHECK (file_size > 0 AND file_size <= 5242880),
        file_data BYTEA NOT NULL,
        uploaded_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_assignments_dept_sem_sec
        ON assignments (department_id, semester, section);
      CREATE INDEX IF NOT EXISTS idx_assignments_teacher_status
        ON assignments (teacher_id, status);
      CREATE INDEX IF NOT EXISTS idx_assignments_due_at
        ON assignments (due_at);
      CREATE INDEX IF NOT EXISTS idx_assignment_attachments_assignment
        ON assignment_attachments (assignment_id);
      CREATE INDEX IF NOT EXISTS idx_submissions_student_assignment
        ON assignment_submissions (student_id, assignment_id);
      CREATE INDEX IF NOT EXISTS idx_submission_attachments_submission
        ON submission_attachments (submission_id);

      CREATE OR REPLACE FUNCTION set_assignment_updated_at()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS trg_assignments_updated_at ON assignments;
      CREATE TRIGGER trg_assignments_updated_at
        BEFORE UPDATE ON assignments
        FOR EACH ROW
        EXECUTE FUNCTION set_assignment_updated_at();

      CREATE OR REPLACE FUNCTION validate_submission_marks()
      RETURNS TRIGGER AS $$
      DECLARE
        v_max_marks NUMERIC(6,2);
      BEGIN
        IF NEW.marks_obtained IS NOT NULL THEN
          SELECT max_marks INTO v_max_marks FROM assignments WHERE id = NEW.assignment_id;
          IF v_max_marks IS NULL THEN
            RAISE EXCEPTION 'Referenced assignment % does not exist', NEW.assignment_id
              USING ERRCODE = '23503';
          END IF;
          IF NEW.marks_obtained > v_max_marks THEN
            RAISE EXCEPTION 'marks_obtained (%) cannot exceed assignment max_marks (%)', NEW.marks_obtained, v_max_marks
              USING ERRCODE = '23514';
          END IF;
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS trg_submission_check_marks ON assignment_submissions;
      CREATE TRIGGER trg_submission_check_marks
        BEFORE INSERT OR UPDATE OF marks_obtained, assignment_id ON assignment_submissions
        FOR EACH ROW
        EXECUTE FUNCTION validate_submission_marks();

      CREATE OR REPLACE FUNCTION validate_assignment_max_marks()
      RETURNS TRIGGER AS $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM assignment_submissions
          WHERE assignment_id = NEW.id
            AND marks_obtained IS NOT NULL
            AND marks_obtained > NEW.max_marks
        ) THEN
          RAISE EXCEPTION 'Cannot lower max_marks (%) below existing marks_obtained', NEW.max_marks
            USING ERRCODE = '23514';
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS trg_assignments_check_max_marks ON assignments;
      CREATE TRIGGER trg_assignments_check_max_marks
        BEFORE UPDATE OF max_marks ON assignments
        FOR EACH ROW
        EXECUTE FUNCTION validate_assignment_max_marks();

      -- Module 03: Academic Management
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conrelid = 'courses'::regclass
            AND conname = 'courses_semester_check'
        ) THEN
          ALTER TABLE courses
            ADD CONSTRAINT courses_semester_check
            CHECK (semester BETWEEN 1 AND 8);
        END IF;

        IF EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conrelid = 'courses'::regclass
            AND conname = 'courses_credits_check'
        ) THEN
          ALTER TABLE courses DROP CONSTRAINT courses_credits_check;
        END IF;

        IF NOT EXISTS (SELECT 1 FROM courses WHERE credits IS NULL) THEN
          ALTER TABLE courses ALTER COLUMN credits SET NOT NULL;
        END IF;

        ALTER TABLE courses
          ADD CONSTRAINT courses_credits_check
          CHECK (credits > 0);
      END $$;

      CREATE INDEX IF NOT EXISTS idx_courses_dept_sem
        ON courses (department_id, semester);

      CREATE TABLE IF NOT EXISTS syllabus_units (
        id SERIAL PRIMARY KEY,
        department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
        semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
        course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
        subject VARCHAR(150) NOT NULL,
        unit_number INTEGER NOT NULL CHECK (unit_number BETWEEN 1 AND 20),
        title VARCHAR(200) NOT NULL,
        topics TEXT,
        status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
        completed_at TIMESTAMP,
        updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
        CONSTRAINT uq_syllabus_unit UNIQUE (department_id, semester, subject, unit_number)
      );

      CREATE INDEX IF NOT EXISTS idx_syllabus_dept_sem_subj
        ON syllabus_units (department_id, semester, subject, unit_number);

      CREATE TABLE IF NOT EXISTS study_materials (
        id SERIAL PRIMARY KEY,
        department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
        semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
        course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
        subject VARCHAR(150) NOT NULL,
        unit_number INTEGER CHECK (unit_number IS NULL OR (unit_number BETWEEN 1 AND 20)),
        title VARCHAR(200) NOT NULL,
        description TEXT,
        material_type VARCHAR(30) NOT NULL DEFAULT 'notes' CHECK (material_type IN ('notes', 'pdf', 'slides', 'reference', 'link')),
        external_url TEXT,
        file_name VARCHAR(255),
        mime_type VARCHAR(100),
        file_size INTEGER CHECK (file_size IS NULL OR (file_size > 0 AND file_size <= 5242880)),
        file_data BYTEA,
        uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
        CONSTRAINT chk_study_materials_source CHECK (file_data IS NOT NULL OR external_url IS NOT NULL)
      );

      CREATE INDEX IF NOT EXISTS idx_materials_dept_sem_subj
        ON study_materials (department_id, semester, subject, unit_number, created_at DESC);

      CREATE TABLE IF NOT EXISTS important_questions (
        id SERIAL PRIMARY KEY,
        department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
        semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
        course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
        subject VARCHAR(150) NOT NULL,
        unit_number INTEGER CHECK (unit_number IS NULL OR (unit_number BETWEEN 1 AND 20)),
        question_text TEXT NOT NULL,
        answer_hint TEXT,
        marks INTEGER CHECK (marks IS NULL OR (marks BETWEEN 1 AND 100)),
        priority VARCHAR(20) NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
        uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_questions_dept_sem_subj
        ON important_questions (department_id, semester, subject, unit_number);

      CREATE TABLE IF NOT EXISTS previous_year_papers (
        id SERIAL PRIMARY KEY,
        department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
        semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
        course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
        subject VARCHAR(150) NOT NULL,
        title VARCHAR(200) NOT NULL,
        exam_year INTEGER NOT NULL CHECK (exam_year BETWEEN 2000 AND 2100),
        exam_type VARCHAR(30) NOT NULL DEFAULT 'end_sem' CHECK (exam_type IN ('end_sem', 'mid_sem', 'internal', 'practical', 'supplementary')),
        file_name VARCHAR(255) NOT NULL,
        mime_type VARCHAR(100) NOT NULL,
        file_size INTEGER NOT NULL CHECK (file_size > 0 AND file_size <= 5242880),
        file_data BYTEA NOT NULL,
        uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_papers_dept_sem_subj_year
        ON previous_year_papers (department_id, semester, subject, exam_year DESC);

      CREATE OR REPLACE FUNCTION set_academic_updated_at()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS trg_syllabus_units_updated_at ON syllabus_units;
      CREATE TRIGGER trg_syllabus_units_updated_at
        BEFORE UPDATE ON syllabus_units
        FOR EACH ROW EXECUTE FUNCTION set_academic_updated_at();

      DROP TRIGGER IF EXISTS trg_study_materials_updated_at ON study_materials;
      CREATE TRIGGER trg_study_materials_updated_at
        BEFORE UPDATE ON study_materials
        FOR EACH ROW EXECUTE FUNCTION set_academic_updated_at();

      DROP TRIGGER IF EXISTS trg_important_questions_updated_at ON important_questions;
      CREATE TRIGGER trg_important_questions_updated_at
        BEFORE UPDATE ON important_questions
        FOR EACH ROW EXECUTE FUNCTION set_academic_updated_at();

      DROP TRIGGER IF EXISTS trg_previous_year_papers_updated_at ON previous_year_papers;
      CREATE TRIGGER trg_previous_year_papers_updated_at
        BEFORE UPDATE ON previous_year_papers
        FOR EACH ROW EXECUTE FUNCTION set_academic_updated_at();

      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'timetable_semester_check') THEN
          ALTER TABLE timetable
            ADD CONSTRAINT timetable_semester_check CHECK (semester BETWEEN 1 AND 8);
        END IF;

        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'timetable_time_order_check') THEN
          ALTER TABLE timetable
            ADD CONSTRAINT timetable_time_order_check CHECK (end_time > start_time);
        END IF;
      END $$;

      CREATE INDEX IF NOT EXISTS idx_timetable_cohort_day
        ON timetable (department_id, semester, section, day, start_time);

      CREATE INDEX IF NOT EXISTS idx_timetable_teacher_day
        ON timetable (teacher_id, day, start_time);

      ALTER TABLE student_profiles
        ADD COLUMN IF NOT EXISTS batch VARCHAR(10);

      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'student_profiles_batch_check') THEN
          ALTER TABLE student_profiles
            ADD CONSTRAINT student_profiles_batch_check CHECK (batch IS NULL OR batch IN ('B1', 'B2'));
        END IF;
      END $$;

      CREATE TABLE IF NOT EXISTS timetable_reminder_prefs (
        user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        enabled BOOLEAN NOT NULL DEFAULT true,
        lead_minutes INTEGER NOT NULL DEFAULT 15 CHECK (lead_minutes BETWEEN 5 AND 120),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'examinations_semester_check') THEN
          ALTER TABLE examinations
            ADD CONSTRAINT examinations_semester_check CHECK (semester BETWEEN 1 AND 8);
        END IF;

        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'examinations_max_marks_check') THEN
          ALTER TABLE examinations
            ADD CONSTRAINT examinations_max_marks_check CHECK (max_marks > 0);
        END IF;

        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'examinations_time_order_check') THEN
          ALTER TABLE examinations
            ADD CONSTRAINT examinations_time_order_check
            CHECK (start_time IS NULL OR end_time IS NULL OR end_time > start_time);
        END IF;

        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'exam_results_marks_check') THEN
          ALTER TABLE exam_results
            ADD CONSTRAINT exam_results_marks_check
            CHECK (marks_obtained IS NULL OR marks_obtained >= 0);
        END IF;
      END $$;

      CREATE INDEX IF NOT EXISTS idx_examinations_dept_sem_date
        ON examinations (department_id, semester, exam_date);

      ALTER TABLE examinations
        ADD COLUMN IF NOT EXISTS results_published BOOLEAN NOT NULL DEFAULT false;

      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fee_structures_semester_check') THEN
          ALTER TABLE fee_structures
            ADD CONSTRAINT fee_structures_semester_check CHECK (semester BETWEEN 1 AND 8);
        END IF;

        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fee_structures_amount_check') THEN
          ALTER TABLE fee_structures
            ADD CONSTRAINT fee_structures_amount_check CHECK (amount > 0);
        END IF;

        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fee_payments_amount_paid_check') THEN
          ALTER TABLE fee_payments
            ADD CONSTRAINT fee_payments_amount_paid_check CHECK (amount_paid > 0);
        END IF;

        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fee_payments_mode_check') THEN
          ALTER TABLE fee_payments
            ADD CONSTRAINT fee_payments_mode_check
            CHECK (LOWER(payment_mode) IN ('cash', 'upi', 'bank_transfer', 'bank transfer'));
        END IF;
      END $$;

      CREATE INDEX IF NOT EXISTS idx_fee_structures_dept_sem_year
        ON fee_structures (department_id, semester, academic_year);

      CREATE INDEX IF NOT EXISTS idx_fee_payments_student_structure
        ON fee_payments (student_id, fee_structure_id, payment_date DESC);

      -- Module 08: Communication Centre Enhancements
      ALTER TABLE notices
        ADD COLUMN IF NOT EXISTS category VARCHAR(30) NOT NULL DEFAULT 'general',
        ADD COLUMN IF NOT EXISTS semester INTEGER NULL,
        ADD COLUMN IF NOT EXISTS section VARCHAR(20) NULL,
        ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP NULL,
        ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT NOW();

      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'notices_category_check' AND conrelid = 'notices'::regclass
        ) THEN
          ALTER TABLE notices
            ADD CONSTRAINT notices_category_check
            CHECK (category IN ('general', 'academic', 'exam', 'event', 'urgent'));
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'notices_semester_check' AND conrelid = 'notices'::regclass
        ) THEN
          ALTER TABLE notices
            ADD CONSTRAINT notices_semester_check
            CHECK (semester IS NULL OR (semester BETWEEN 1 AND 8));
        END IF;
      END $$;

      CREATE INDEX IF NOT EXISTS idx_notices_active_pinned_created
        ON notices (is_active, is_pinned DESC, created_at DESC);

      CREATE INDEX IF NOT EXISTS idx_notices_audience
        ON notices (is_active, target_role, department_id, semester, section);

      CREATE INDEX IF NOT EXISTS idx_notifications_user_read_created
        ON notifications (user_id, is_read, created_at DESC);

      -- Module 09: Student Profile Enhancements
      ALTER TABLE student_profiles
        ADD COLUMN IF NOT EXISTS dob DATE NULL,
        ADD COLUMN IF NOT EXISTS gender VARCHAR(30) NULL,
        ADD COLUMN IF NOT EXISTS registration_number VARCHAR(60) NULL,
        ADD COLUMN IF NOT EXISTS father_name VARCHAR(150) NULL,
        ADD COLUMN IF NOT EXISTS mother_name VARCHAR(150) NULL,
        ADD COLUMN IF NOT EXISTS emergency_contact VARCHAR(30) NULL,
        ADD COLUMN IF NOT EXISTS profile_photo BYTEA NULL,
        ADD COLUMN IF NOT EXISTS profile_photo_mime VARCHAR(50) NULL;

      CREATE TABLE IF NOT EXISTS student_documents (
        id SERIAL PRIMARY KEY,
        student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(150) NOT NULL,
        doc_type VARCHAR(50) NOT NULL DEFAULT 'other',
        file_name VARCHAR(255) NOT NULL,
        mime_type VARCHAR(100) NOT NULL,
        file_size INTEGER NOT NULL CHECK (file_size > 0 AND file_size <= 5242880),
        file_data BYTEA NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_student_documents_student_created
        ON student_documents (student_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS student_achievements (
        id SERIAL PRIMARY KEY,
        student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(150) NOT NULL,
        category VARCHAR(30) NOT NULL DEFAULT 'academic'
          CHECK (category IN ('academic', 'extracurricular')),
        description TEXT NULL,
        achieved_on DATE NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_student_achievements_student_created
        ON student_achievements (student_id, created_at DESC);

      -- Module 10: Student Services
      CREATE TABLE IF NOT EXISTS student_service_requests (
        id SERIAL PRIMARY KEY,
        student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        department_id INTEGER NULL REFERENCES departments(id) ON DELETE SET NULL,
        service_type VARCHAR(30) NOT NULL
          CHECK (service_type IN ('leave', 'complaint', 'bonafide', 'id_card')),
        title VARCHAR(150) NOT NULL,
        description TEXT NOT NULL,
        details JSONB NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'pending'
          CHECK (status IN ('pending', 'in_review', 'approved', 'rejected', 'resolved', 'cancelled')),
        reviewed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        review_remarks TEXT NULL,
        reviewed_at TIMESTAMP NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_service_requests_student_created
        ON student_service_requests (student_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_service_requests_dept_type_status
        ON student_service_requests (department_id, service_type, status);

      CREATE TABLE IF NOT EXISTS service_request_attachments (
        id SERIAL PRIMARY KEY,
        request_id INTEGER NOT NULL REFERENCES student_service_requests(id) ON DELETE CASCADE,
        file_name VARCHAR(255) NOT NULL,
        mime_type VARCHAR(100) NOT NULL,
        file_size INTEGER NOT NULL CHECK (file_size > 0 AND file_size <= 5242880),
        file_data BYTEA NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS library_books (
        id SERIAL PRIMARY KEY,
        title VARCHAR(200) NOT NULL,
        author VARCHAR(150) NOT NULL,
        isbn VARCHAR(40) NULL UNIQUE,
        category VARCHAR(80) NOT NULL DEFAULT 'General',
        total_copies INTEGER NOT NULL DEFAULT 1 CHECK (total_copies >= 0),
        available_copies INTEGER NOT NULL DEFAULT 1 CHECK (available_copies >= 0),
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS campus_events (
        id SERIAL PRIMARY KEY,
        title VARCHAR(150) NOT NULL,
        description TEXT NULL,
        event_date TIMESTAMP NOT NULL,
        venue VARCHAR(150) NULL,
        department_id INTEGER NULL REFERENCES departments(id) ON DELETE SET NULL,
        max_participants INTEGER NULL CHECK (max_participants IS NULL OR max_participants > 0),
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS student_clubs (
        id SERIAL PRIMARY KEY,
        name VARCHAR(150) NOT NULL UNIQUE,
        description TEXT NULL,
        category VARCHAR(60) NOT NULL DEFAULT 'Technical',
        coordinator_id INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS event_registrations (
        id SERIAL PRIMARY KEY,
        event_id INTEGER NOT NULL REFERENCES campus_events(id) ON DELETE CASCADE,
        student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        status VARCHAR(20) NOT NULL DEFAULT 'registered' CHECK (status IN ('registered', 'cancelled')),
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        UNIQUE (event_id, student_id)
      );

      CREATE TABLE IF NOT EXISTS club_memberships (
        id SERIAL PRIMARY KEY,
        club_id INTEGER NOT NULL REFERENCES student_clubs(id) ON DELETE CASCADE,
        student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
        reviewed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
        UNIQUE (club_id, student_id)
      );

      CREATE TABLE IF NOT EXISTS placement_drives (
        id SERIAL PRIMARY KEY,
        company_name VARCHAR(150) NOT NULL,
        role_title VARCHAR(150) NOT NULL,
        package_lpa VARCHAR(50) NULL,
        eligibility TEXT NULL,
        deadline TIMESTAMP NOT NULL,
        description TEXT NULL,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS placement_applications (
        id SERIAL PRIMARY KEY,
        drive_id INTEGER NOT NULL REFERENCES placement_drives(id) ON DELETE CASCADE,
        student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        status VARCHAR(30) NOT NULL DEFAULT 'applied'
          CHECK (status IN ('applied', 'shortlisted', 'selected', 'rejected', 'withdrawn')),
        remarks TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
        UNIQUE (drive_id, student_id)
      );

      CREATE TABLE IF NOT EXISTS lost_found_items (
        id SERIAL PRIMARY KEY,
        reporter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        item_type VARCHAR(10) NOT NULL CHECK (item_type IN ('lost', 'found')),
        title VARCHAR(150) NOT NULL,
        description TEXT NOT NULL,
        category VARCHAR(60) NOT NULL DEFAULT 'Other',
        location VARCHAR(150) NULL,
        incident_date DATE NOT NULL,
        contact_info VARCHAR(150) NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'claimed', 'closed')),
        claimed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        reviewed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS faculty_leave_requests (
        id SERIAL PRIMARY KEY,
        teacher_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
        leave_type VARCHAR(30) NOT NULL DEFAULT 'casual'
          CHECK (leave_type IN ('casual', 'sick', 'earned', 'academic', 'other')),
        from_date DATE NOT NULL,
        to_date DATE NOT NULL,
        reason TEXT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending'
          CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
        reviewed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        review_remarks TEXT NULL,
        reviewed_at TIMESTAMP NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
        CONSTRAINT chk_faculty_leave_dates CHECK (to_date >= from_date)
      );

      CREATE INDEX IF NOT EXISTS idx_faculty_leaves_dept_status
        ON faculty_leave_requests (department_id, status, created_at DESC);

      CREATE INDEX IF NOT EXISTS idx_faculty_leaves_teacher
        ON faculty_leave_requests (teacher_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS hod_audit_logs (
        id SERIAL PRIMARY KEY,
        hod_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
        action VARCHAR(80) NOT NULL,
        target_type VARCHAR(50) NOT NULL,
        target_id INTEGER NULL,
        details JSONB NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_hod_audit_dept_created
        ON hod_audit_logs (department_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS dean_departments (
        id SERIAL PRIMARY KEY,
        dean_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        UNIQUE (dean_id, department_id)
      );

      CREATE INDEX IF NOT EXISTS idx_dean_departments_dean
        ON dean_departments (dean_id, department_id);

      CREATE TABLE IF NOT EXISTS dean_profiles (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        employee_id VARCHAR(50) NULL,
        designation VARCHAR(100) NOT NULL DEFAULT 'Dean of Academics',
        phone VARCHAR(25) NULL,
        office_location VARCHAR(150) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS dean_audit_logs (
        id SERIAL PRIMARY KEY,
        dean_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        department_id INTEGER NULL REFERENCES departments(id) ON DELETE SET NULL,
        action VARCHAR(80) NOT NULL,
        target_type VARCHAR(50) NOT NULL,
        target_id INTEGER NULL,
        details JSONB NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_dean_audit_dean_created
        ON dean_audit_logs (dean_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS director_profiles (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        employee_id VARCHAR(50) NULL,
        designation VARCHAR(100) NOT NULL DEFAULT 'Director',
        phone VARCHAR(25) NULL,
        office_location VARCHAR(150) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS director_audit_logs (
        id SERIAL PRIMARY KEY,
        director_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        department_id INTEGER NULL REFERENCES departments(id) ON DELETE SET NULL,
        action VARCHAR(80) NOT NULL,
        target_type VARCHAR(50) NOT NULL,
        target_id INTEGER NULL,
        details JSONB NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_director_audit_created
        ON director_audit_logs (director_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS system_settings (
        id SERIAL PRIMARY KEY,
        setting_key VARCHAR(100) NOT NULL UNIQUE,
        setting_value JSONB NOT NULL DEFAULT '{}'::jsonb,
        category VARCHAR(50) NOT NULL DEFAULT 'general',
        updated_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS role_permissions (
        id SERIAL PRIMARY KEY,
        role_name VARCHAR(40) NOT NULL UNIQUE,
        display_name VARCHAR(80) NOT NULL,
        permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
        updated_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS super_admin_profiles (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        employee_id VARCHAR(50) NULL,
        designation VARCHAR(100) NOT NULL DEFAULT 'Super Administrator',
        phone VARCHAR(25) NULL,
        office_location VARCHAR(150) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS super_admin_audit_logs (
        id SERIAL PRIMARY KEY,
        admin_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        action VARCHAR(80) NOT NULL,
        target_type VARCHAR(50) NOT NULL,
        target_id INTEGER NULL,
        details JSONB NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_super_admin_audit_created
        ON super_admin_audit_logs (created_at DESC);

      CREATE TABLE IF NOT EXISTS ai_conversations (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role VARCHAR(20) NOT NULL,
        feature_type VARCHAR(50) NOT NULL DEFAULT 'chat',
        title VARCHAR(200) NOT NULL DEFAULT 'New AI Conversation',
        context_ref JSONB NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_ai_conversations_user_updated
        ON ai_conversations (user_id, updated_at DESC);

      CREATE TABLE IF NOT EXISTS ai_messages (
        id SERIAL PRIMARY KEY,
        conversation_id INTEGER NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
        sender VARCHAR(20) NOT NULL CHECK (sender IN ('user', 'assistant')),
        content TEXT NOT NULL,
        sources JSONB NULL,
        metadata JSONB NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_ai_messages_conv_created
        ON ai_messages (conversation_id, created_at ASC);

      CREATE TABLE IF NOT EXISTS ai_usage_logs (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        user_role VARCHAR(20) NOT NULL,
        feature_type VARCHAR(50) NOT NULL,
        provider VARCHAR(40) NOT NULL DEFAULT 'fallback',
        model VARCHAR(80) NOT NULL DEFAULT 'deterministic-grounded',
        status VARCHAR(20) NOT NULL CHECK (status IN ('success', 'fallback', 'error', 'rate_limited')),
        prompt_tokens INTEGER NOT NULL DEFAULT 0 CHECK (prompt_tokens >= 0),
        completion_tokens INTEGER NOT NULL DEFAULT 0 CHECK (completion_tokens >= 0),
        estimated_cost_usd NUMERIC(10, 6) NOT NULL DEFAULT 0,
        latency_ms INTEGER NOT NULL DEFAULT 0 CHECK (latency_ms >= 0),
        error_code VARCHAR(60) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_created
        ON ai_usage_logs (created_at DESC);

      CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_user_created
        ON ai_usage_logs (user_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS ai_feedback (
        id SERIAL PRIMARY KEY,
        message_id INTEGER NOT NULL REFERENCES ai_messages(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        rating SMALLINT NOT NULL CHECK (rating IN (-1, 1)),
        comment TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        UNIQUE (message_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS ai_recommendations (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        user_role VARCHAR(20) NOT NULL,
        category VARCHAR(40) NOT NULL,
        priority VARCHAR(15) NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
        title VARCHAR(200) NOT NULL,
        summary TEXT NOT NULL,
        metrics JSONB NULL,
        is_dismissed BOOLEAN NOT NULL DEFAULT false,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_ai_recommendations_user
        ON ai_recommendations (user_id, is_dismissed, created_at DESC);

      CREATE TABLE IF NOT EXISTS ai_assessment_drafts (
        id SERIAL PRIMARY KEY,
        teacher_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        subject VARCHAR(150) NOT NULL,
        assessment_type VARCHAR(30) NOT NULL CHECK (assessment_type IN ('mcq', 'short_answer', 'long_answer', 'mixed', 'assignment', 'rubric')),
        difficulty VARCHAR(20) NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard', 'mixed')),
        title VARCHAR(200) NOT NULL,
        content JSONB NOT NULL DEFAULT '{}'::jsonb,
        status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'reviewed', 'archived')),
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_ai_assessment_drafts_teacher
        ON ai_assessment_drafts (teacher_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS qr_attendance_sessions (
        id SERIAL PRIMARY KEY,
        teacher_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
        semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
        section VARCHAR(20) NOT NULL,
        subject VARCHAR(150) NOT NULL,
        class_type VARCHAR(10) NOT NULL DEFAULT 'theory' CHECK (class_type IN ('theory', 'practical')),
        session_date DATE NOT NULL DEFAULT CURRENT_DATE,
        token VARCHAR(120) NOT NULL UNIQUE,
        expires_at TIMESTAMP NOT NULL,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_qr_att_sessions_active ON qr_attendance_sessions (is_active, expires_at DESC);

      CREATE TABLE IF NOT EXISTS exam_hall_tickets (
        id SERIAL PRIMARY KEY,
        exam_id INTEGER NOT NULL REFERENCES examinations(id) ON DELETE CASCADE,
        student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        hall_ticket_no VARCHAR(60) NOT NULL UNIQUE,
        room_number VARCHAR(40) NOT NULL,
        seat_number VARCHAR(20) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'revoked')),
        attendance_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (attendance_status IN ('pending', 'present', 'absent')),
        issued_at TIMESTAMP NOT NULL DEFAULT NOW(),
        UNIQUE (exam_id, student_id)
      );

      CREATE TABLE IF NOT EXISTS marks_correction_requests (
        id SERIAL PRIMARY KEY,
        exam_id INTEGER NOT NULL REFERENCES examinations(id) ON DELETE CASCADE,
        student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        requested_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        current_marks NUMERIC(6,2) NULL,
        requested_marks NUMERIC(6,2) NOT NULL CHECK (requested_marks >= 0),
        reason TEXT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
        reviewed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        review_remarks TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS fee_concessions (
        id SERIAL PRIMARY KEY,
        student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        concession_type VARCHAR(40) NOT NULL CHECK (concession_type IN ('scholarship', 'merit', 'financial_aid', 'installment_plan')),
        amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
        reason TEXT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
        reviewed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        review_remarks TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS library_transactions (
        id SERIAL PRIMARY KEY,
        book_id INTEGER NOT NULL REFERENCES library_books(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
        due_date DATE NOT NULL,
        return_date DATE NULL,
        fine_amount NUMERIC(8,2) NOT NULL DEFAULT 0 CHECK (fine_amount >= 0),
        status VARCHAR(20) NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'returned', 'overdue')),
        issued_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS library_reservations (
        id SERIAL PRIMARY KEY,
        book_id INTEGER NOT NULL REFERENCES library_books(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'fulfilled', 'cancelled')),
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        UNIQUE (book_id, user_id, status)
      );

      CREATE TABLE IF NOT EXISTS helpdesk_tickets (
        id SERIAL PRIMARY KEY,
        requester_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        requester_role VARCHAR(20) NOT NULL,
        category VARCHAR(50) NOT NULL CHECK (category IN ('academic', 'it_support', 'hostel', 'transport', 'fees', 'grievance', 'general')),
        priority VARCHAR(15) NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
        subject VARCHAR(200) NOT NULL,
        description TEXT NOT NULL,
        is_confidential BOOLEAN NOT NULL DEFAULT false,
        assigned_department_id INTEGER NULL REFERENCES departments(id) ON DELETE SET NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'escalated', 'resolved', 'closed')),
        escalation_level INTEGER NOT NULL DEFAULT 0 CHECK (escalation_level BETWEEN 0 AND 3),
        resolution_notes TEXT NULL,
        handled_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_helpdesk_requester ON helpdesk_tickets (requester_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS transport_routes (
        id SERIAL PRIMARY KEY,
        route_code VARCHAR(30) NOT NULL UNIQUE,
        route_name VARCHAR(150) NOT NULL,
        stops JSONB NOT NULL DEFAULT '[]'::jsonb,
        vehicle_number VARCHAR(40) NOT NULL,
        driver_name VARCHAR(100) NOT NULL,
        driver_phone VARCHAR(20) NULL,
        capacity INTEGER NOT NULL DEFAULT 40 CHECK (capacity > 0),
        monthly_fee NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (monthly_fee >= 0),
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS transport_allocations (
        id SERIAL PRIMARY KEY,
        route_id INTEGER NOT NULL REFERENCES transport_routes(id) ON DELETE CASCADE,
        student_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        stop_name VARCHAR(120) NOT NULL,
        fee_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (fee_status IN ('paid', 'pending', 'exempt')),
        status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS hostel_rooms (
        id SERIAL PRIMARY KEY,
        hostel_name VARCHAR(100) NOT NULL,
        room_number VARCHAR(30) NOT NULL,
        capacity INTEGER NOT NULL DEFAULT 2 CHECK (capacity > 0),
        monthly_fee NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (monthly_fee >= 0),
        status VARCHAR(20) NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'full', 'maintenance')),
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        UNIQUE (hostel_name, room_number)
      );

      CREATE TABLE IF NOT EXISTS hostel_allocations (
        id SERIAL PRIMARY KEY,
        room_id INTEGER NOT NULL REFERENCES hostel_rooms(id) ON DELETE CASCADE,
        student_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        fee_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (fee_status IN ('paid', 'pending')),
        status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'vacated')),
        allocated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS hostel_requests (
        id SERIAL PRIMARY KEY,
        student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        request_type VARCHAR(20) NOT NULL CHECK (request_type IN ('leave', 'visitor', 'maintenance')),
        details TEXT NOT NULL,
        from_date DATE NULL,
        to_date DATE NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'resolved')),
        reviewed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        review_remarks TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS campus_polls (
        id SERIAL PRIMARY KEY,
        question VARCHAR(250) NOT NULL,
        options JSONB NOT NULL DEFAULT '[]'::jsonb,
        target_role VARCHAR(20) NOT NULL DEFAULT 'all',
        created_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS campus_poll_votes (
        id SERIAL PRIMARY KEY,
        poll_id INTEGER NOT NULL REFERENCES campus_polls(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        selected_option VARCHAR(200) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        UNIQUE (poll_id, user_id)
      );

      ALTER TABLE student_service_requests
        DROP CONSTRAINT IF EXISTS student_service_requests_service_type_check;
      ALTER TABLE student_service_requests
        ADD CONSTRAINT student_service_requests_service_type_check
        CHECK (service_type IN ('leave', 'complaint', 'bonafide', 'id_card', 'character_certificate', 'transfer_certificate'));

      ALTER TABLE placement_applications
        ADD COLUMN IF NOT EXISTS interview_date TIMESTAMP NULL,
        ADD COLUMN IF NOT EXISTS interview_mode VARCHAR(40) NULL,
        ADD COLUMN IF NOT EXISTS interview_location VARCHAR(150) NULL;
    `)
    console.log('✓ attendance_requests, feedback, assignments, academics, timetable, exam & fee tables ready')
  } catch (err) {
    console.error('Table init error:', err.message)
  }
}

module.exports = initTables
