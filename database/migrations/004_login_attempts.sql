-- Login throttling table (failed attempts per username + IP). Older installs
-- created it on demand at login; this makes it part of the normal schema.
CREATE TABLE IF NOT EXISTS login_attempts (
  k VARCHAR(64) NOT NULL PRIMARY KEY,
  fails INT NOT NULL DEFAULT 0,
  locked_until DATETIME NULL,
  updated_at DATETIME NOT NULL
) ENGINE=InnoDB;
