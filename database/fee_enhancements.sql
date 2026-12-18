-- SMART CAMPUS — Module 07 (P2): Fees & Payments Database Foundation
-- Idempotent migration: safe to run multiple times without modifying existing data.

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
