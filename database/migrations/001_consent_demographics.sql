-- 001: consent and demographics columns on the users table.
--
-- MariaDB (the MySQL that ships with XAMPP) supports "ADD COLUMN IF NOT EXISTS",
-- so this migration is safe to run again on a database that already has the
-- columns. On an older install that used the manual SQL, running it changes
-- nothing.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS age_band VARCHAR(20) NULL AFTER role,
  ADD COLUMN IF NOT EXISTS grade_level VARCHAR(40) NULL AFTER age_band,
  ADD COLUMN IF NOT EXISTS prior_experience VARCHAR(20) NULL AFTER grade_level,
  ADD COLUMN IF NOT EXISTS consent_version VARCHAR(20) NULL AFTER prior_experience,
  ADD COLUMN IF NOT EXISTS consented_at DATETIME NULL AFTER consent_version,
  ADD COLUMN IF NOT EXISTS guardian_consent TINYINT NOT NULL DEFAULT 0 AFTER consented_at;
