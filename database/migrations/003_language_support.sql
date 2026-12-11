-- 003: language support.
--
-- Adds a place to remember each learner's language choice, and one optional
-- "_fil" column next to every piece of content that can be translated. A
-- missing or empty "_fil" value simply falls back to the English text, so this
-- migration changes nothing for an existing install until translations are
-- entered (in the admin forms, or by the Filipino starter content shipped with
-- a fresh import of bitsy.sql).
--
-- MariaDB supports "ADD COLUMN IF NOT EXISTS", so re-running this is safe.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS language VARCHAR(5) NULL AFTER guardian_consent;

ALTER TABLE items
  ADD COLUMN IF NOT EXISTS name_fil VARCHAR(100) NULL AFTER name,
  ADD COLUMN IF NOT EXISTS description_fil TEXT NULL AFTER description,
  ADD COLUMN IF NOT EXISTS port_name_fil VARCHAR(100) NULL AFTER port_name;

ALTER TABLE scenarios
  ADD COLUMN IF NOT EXISTS title_fil VARCHAR(150) NULL AFTER title,
  ADD COLUMN IF NOT EXISTS symptom_fil TEXT NULL AFTER symptom,
  ADD COLUMN IF NOT EXISTS hint_fil TEXT NULL AFTER hint,
  ADD COLUMN IF NOT EXISTS explanation_fil TEXT NULL AFTER explanation;

ALTER TABLE kc_questions
  ADD COLUMN IF NOT EXISTS prompt_fil VARCHAR(255) NULL AFTER prompt,
  ADD COLUMN IF NOT EXISTS choice_a_fil VARCHAR(150) NULL AFTER choice_a,
  ADD COLUMN IF NOT EXISTS choice_b_fil VARCHAR(150) NULL AFTER choice_b,
  ADD COLUMN IF NOT EXISTS choice_c_fil VARCHAR(150) NULL AFTER choice_c,
  ADD COLUMN IF NOT EXISTS choice_d_fil VARCHAR(150) NULL AFTER choice_d;
