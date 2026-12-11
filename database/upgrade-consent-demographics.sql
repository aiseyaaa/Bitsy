-- =====================================================================
-- Bitsy upgrade: consent + demographics on the users table
--
-- Run this ONCE on an existing Bitsy database that was created before these
-- columns existed. A fresh import of database/bitsy.sql already includes them,
-- so you do not need this file on a new install.
--
-- How to run: phpMyAdmin > choose the "bitsy" database > SQL tab > paste > Go.
-- Using MariaDB (XAMPP default) the "IF NOT EXISTS" makes it safe to run twice.
-- =====================================================================

USE bitsy;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS age_band VARCHAR(20) NULL AFTER role,
  ADD COLUMN IF NOT EXISTS grade_level VARCHAR(40) NULL AFTER age_band,
  ADD COLUMN IF NOT EXISTS prior_experience VARCHAR(20) NULL AFTER grade_level,
  ADD COLUMN IF NOT EXISTS consent_version VARCHAR(20) NULL AFTER prior_experience,
  ADD COLUMN IF NOT EXISTS consented_at DATETIME NULL AFTER consent_version,
  ADD COLUMN IF NOT EXISTS guardian_consent TINYINT NOT NULL DEFAULT 0 AFTER consented_at;
