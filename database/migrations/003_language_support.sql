-- 003: language support.
--
-- Adds a place to remember each learner's language choice, and one optional
-- "_fil" column next to every piece of content that can be translated. A
-- missing or empty "_fil" value simply falls back to the English text, so this
-- migration changes nothing for an existing install until translations are
-- entered (in the admin forms, or by the Filipino starter content shipped with
-- a fresh import of bitsy.sql).
--
-- Uses plain "ADD COLUMN" because MariaDB supports "ADD COLUMN IF NOT EXISTS"
-- but Oracle MySQL 8 does not. The migration runner ignores a "duplicate
-- column" error, so re-running this is still safe.

ALTER TABLE users
  ADD COLUMN language VARCHAR(5) NULL AFTER guardian_consent;

ALTER TABLE items
  ADD COLUMN name_fil VARCHAR(100) NULL AFTER name,
  ADD COLUMN description_fil TEXT NULL AFTER description,
  ADD COLUMN port_name_fil VARCHAR(100) NULL AFTER port_name;

ALTER TABLE scenarios
  ADD COLUMN title_fil VARCHAR(150) NULL AFTER title,
  ADD COLUMN symptom_fil TEXT NULL AFTER symptom,
  ADD COLUMN hint_fil TEXT NULL AFTER hint,
  ADD COLUMN explanation_fil TEXT NULL AFTER explanation;

ALTER TABLE kc_questions
  ADD COLUMN prompt_fil VARCHAR(255) NULL AFTER prompt,
  ADD COLUMN choice_a_fil VARCHAR(150) NULL AFTER choice_a,
  ADD COLUMN choice_b_fil VARCHAR(150) NULL AFTER choice_b,
  ADD COLUMN choice_c_fil VARCHAR(150) NULL AFTER choice_c,
  ADD COLUMN choice_d_fil VARCHAR(150) NULL AFTER choice_d;
