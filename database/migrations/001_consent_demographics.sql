-- 001: consent and demographics columns on the users table.
--
-- Uses plain "ADD COLUMN" because MariaDB and Oracle MySQL 8 differ here:
-- MariaDB supports "ADD COLUMN IF NOT EXISTS" but MySQL 8 does not. The
-- migration runner ignores a "duplicate column" error, so this is still safe
-- to run again on a database that already has the columns, and on an older
-- install that used the manual SQL it changes nothing.

ALTER TABLE users
  ADD COLUMN age_band VARCHAR(20) NULL AFTER role,
  ADD COLUMN grade_level VARCHAR(40) NULL AFTER age_band,
  ADD COLUMN prior_experience VARCHAR(20) NULL AFTER grade_level,
  ADD COLUMN consent_version VARCHAR(20) NULL AFTER prior_experience,
  ADD COLUMN consented_at DATETIME NULL AFTER consent_version,
  ADD COLUMN guardian_consent TINYINT NOT NULL DEFAULT 0 AFTER consented_at;
