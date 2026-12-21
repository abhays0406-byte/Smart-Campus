-- Module 08: Communication Centre Enhancements (Idempotent Migration)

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
