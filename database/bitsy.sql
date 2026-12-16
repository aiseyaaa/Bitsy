-- =====================================================================
-- Bitsy: An Interactive 3D Web-Based Learning Game on Computer Hardware Basics
-- Database schema and starter content (MySQL / MariaDB, e.g. XAMPP)
--
-- How to import: open phpMyAdmin > Import > choose this file > Go.
-- It creates the database "bitsy". Importing again resets everything.
--
-- Default admin (content manager) account:
--   username: admin    password: admin123   (change it after first login)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS bitsy CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bitsy;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS sus_responses;
DROP TABLE IF EXISTS user_badges;
DROP TABLE IF EXISTS attempts;
DROP TABLE IF EXISTS scores;
DROP TABLE IF EXISTS knowledge_checks;
DROP TABLE IF EXISTS kc_questions;
DROP TABLE IF EXISTS scenarios;
DROP TABLE IF EXISTS items;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS login_attempts;
DROP TABLE IF EXISTS schema_migrations;
DROP TABLE IF EXISTS audit_log;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- Accounts: learners and the content manager (admin)
-- ---------------------------------------------------------------------
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('learner','admin') NOT NULL DEFAULT 'learner',
  -- Demographics and consent, collected once at sign-up (see register.php).
  -- age_band: under13 | 13-17 | 18plus   (drives adult consent vs. minor assent)
  age_band VARCHAR(20) NULL,
  grade_level VARCHAR(40) NULL,
  prior_experience VARCHAR(20) NULL,
  consent_version VARCHAR(20) NULL,
  consented_at DATETIME NULL,
  guardian_consent TINYINT NOT NULL DEFAULT 0,
  -- Interface language chosen by the learner (see includes/i18n.php). NULL = default.
  language VARCHAR(5) NULL,
  created_at DATETIME NOT NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Throttling for failed logins (kept up to date automatically by the app).
-- ---------------------------------------------------------------------
CREATE TABLE login_attempts (
  k VARCHAR(64) NOT NULL PRIMARY KEY,
  fails INT NOT NULL DEFAULT 0,
  locked_until DATETIME NULL,
  updated_at DATETIME NOT NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Which schema migrations have been applied (see includes/migrate.php).
-- A fresh import already contains the current schema, so the migrations that
-- shipped with it are recorded here as already applied and nothing is pending.
-- ---------------------------------------------------------------------
CREATE TABLE schema_migrations (
  filename VARCHAR(255) NOT NULL PRIMARY KEY,
  applied_at DATETIME NOT NULL
) ENGINE=InnoDB;

INSERT INTO schema_migrations (filename, applied_at) VALUES
('001_consent_demographics.sql', '2026-12-11 00:00:00'),
('002_audit_log.sql', '2026-12-11 00:00:00'),
('003_language_support.sql', '2026-12-11 00:00:00'),
('004_login_attempts.sql', '2026-12-12 00:00:00'),
('005_kc_question_icons.sql', '2026-12-16 00:00:00'),
('006_kc_choice_icons.sql', '2026-12-16 00:00:00');

-- ---------------------------------------------------------------------
-- Admin audit log: a record of who changed what in the admin area.
-- ---------------------------------------------------------------------
CREATE TABLE audit_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  actor_id INT NULL,
  actor_username VARCHAR(30) NULL,
  actor_role VARCHAR(20) NULL,
  action VARCHAR(60) NOT NULL,
  detail VARCHAR(255) NULL,
  ip VARCHAR(45) NULL,
  created_at DATETIME NOT NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Parts, devices and cables (managed by the admin)
--   ident_level: level in Game 1 Identification (0 = not used, 1 Easy, 2 Medium, 3 Hard)
--   class_level: level in Game 2 Classification (0 = not used)
--   icon / port_icon: built-in drawing names (see assets/js/icons.js)
-- ---------------------------------------------------------------------
CREATE TABLE items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(60) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  name_fil VARCHAR(100) NULL,
  category ENUM('peripheral','system_unit','cable') NOT NULL,
  device_class ENUM('input','output','storage','none') NOT NULL DEFAULT 'none',
  ident_level TINYINT NOT NULL DEFAULT 0,
  class_level TINYINT NOT NULL DEFAULT 0,
  description TEXT NOT NULL,
  description_fil TEXT NULL,
  icon VARCHAR(60) NULL,
  image_path VARCHAR(255) NULL,
  port_name VARCHAR(100) NULL,
  port_name_fil VARCHAR(100) NULL,
  port_icon VARCHAR(60) NULL,
  status ENUM('active','archived') NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Troubleshooting scenarios for Game 3 (managed by the admin)
--   fault_component: a part of the 3D computer (see includes/game_data.php)
-- ---------------------------------------------------------------------
CREATE TABLE scenarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  title_fil VARCHAR(150) NULL,
  symptom TEXT NOT NULL,
  symptom_fil TEXT NULL,
  level TINYINT NOT NULL,
  fault_component VARCHAR(60) NOT NULL,
  fault_type ENUM('unplugged','loose','missing','switched_off') NOT NULL,
  hint TEXT NOT NULL,
  hint_fil TEXT NULL,
  explanation TEXT NOT NULL,
  explanation_fil TEXT NULL,
  status ENUM('active','archived') NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Knowledge check (used as the starting check / pre-test and the post-test)
-- ---------------------------------------------------------------------
CREATE TABLE kc_questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  game TINYINT NOT NULL,
  prompt VARCHAR(255) NOT NULL,
  prompt_fil VARCHAR(255) NULL,
  icon VARCHAR(60) NULL,
  choice_a VARCHAR(150) NOT NULL,
  choice_a_fil VARCHAR(150) NULL,
  choice_b VARCHAR(150) NOT NULL,
  choice_b_fil VARCHAR(150) NULL,
  choice_c VARCHAR(150) NOT NULL,
  choice_c_fil VARCHAR(150) NULL,
  choice_d VARCHAR(150) NOT NULL,
  choice_d_fil VARCHAR(150) NULL,
  choice_a_icon VARCHAR(60) NULL,
  choice_b_icon VARCHAR(60) NULL,
  choice_c_icon VARCHAR(60) NULL,
  choice_d_icon VARCHAR(60) NULL,
  answer CHAR(1) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE knowledge_checks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  kind ENUM('pre','post') NOT NULL,
  g1_score INT NOT NULL,
  g2_score INT NOT NULL,
  g3_score INT NOT NULL,
  total_score INT NOT NULL,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Scores: one row per finished level
-- ---------------------------------------------------------------------
CREATE TABLE scores (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  game TINYINT NOT NULL,
  level TINYINT NOT NULL,
  score INT NOT NULL,
  correct INT NOT NULL DEFAULT 0,
  total INT NOT NULL DEFAULT 0,
  mistakes INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE INDEX idx_scores_user ON scores (user_id, game, level);

-- ---------------------------------------------------------------------
-- Attempts: anonymous right/wrong log per item or scenario
-- (no user id is stored, so admin statistics stay anonymous)
-- ---------------------------------------------------------------------
CREATE TABLE attempts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ref_type ENUM('item','scenario') NOT NULL,
  ref_id INT NOT NULL,
  game TINYINT NOT NULL,
  level TINYINT NOT NULL,
  is_correct TINYINT NOT NULL,
  created_at DATETIME NOT NULL
) ENGINE=InnoDB;
CREATE INDEX idx_attempts_ref ON attempts (ref_type, ref_id);

CREATE TABLE user_badges (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  badge_key VARCHAR(40) NOT NULL,
  earned_at DATETIME NOT NULL,
  UNIQUE (user_id, badge_key),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- System Usability Scale (Brooke, 1996) answers, 1 = strongly disagree ... 5 = strongly agree
-- ---------------------------------------------------------------------
CREATE TABLE sus_responses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  q1 TINYINT NOT NULL, q2 TINYINT NOT NULL, q3 TINYINT NOT NULL, q4 TINYINT NOT NULL, q5 TINYINT NOT NULL,
  q6 TINYINT NOT NULL, q7 TINYINT NOT NULL, q8 TINYINT NOT NULL, q9 TINYINT NOT NULL, q10 TINYINT NOT NULL,
  sus_score DECIMAL(5,2) NOT NULL,
  comments TEXT NULL,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================================
-- STARTER CONTENT
-- =====================================================================

INSERT INTO users (full_name, username, password_hash, role, created_at) VALUES
('Content Manager', 'admin', '$2y$10$grqCsp41uIi6ZExemgwMSeLvouR0m8svkDRjTUd2DpRRgz6ftjmtq', 'admin', '2026-11-26 00:00:00');

-- Peripherals and common devices
INSERT INTO items (slug, name, category, device_class, ident_level, class_level, icon, port_name, port_icon, description, created_at, updated_at) VALUES
('monitor', 'Monitor', 'peripheral', 'output', 1, 1, 'monitor', NULL, NULL, 'Shows pictures, text and videos from the computer on a screen.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('keyboard', 'Keyboard', 'peripheral', 'input', 1, 1, 'keyboard', NULL, NULL, 'Lets you type letters, numbers and commands into the computer.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('mouse', 'Mouse', 'peripheral', 'input', 1, 1, 'mouse', NULL, NULL, 'Moves the pointer on the screen so you can point, click and drag.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('system-unit', 'System Unit', 'peripheral', 'none', 1, 0, 'system-unit', NULL, NULL, 'The case that holds the main parts of the computer: the motherboard, CPU, memory, storage and power supply.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('printer', 'Printer', 'peripheral', 'output', 1, 1, 'printer', NULL, NULL, 'Puts documents and pictures from the computer onto paper.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('microphone', 'Microphone', 'peripheral', 'input', 1, 1, 'microphone', NULL, NULL, 'Picks up your voice and other sounds and sends them into the computer.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('flash-drive', 'USB Flash Drive', 'peripheral', 'storage', 1, 1, 'flash-drive', NULL, NULL, 'A small, portable stick that saves files. It plugs into a USB port.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('speakers', 'Speakers', 'peripheral', 'output', 1, 2, 'speakers', NULL, NULL, 'Play music, videos and other sounds from the computer out loud.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('webcam', 'Webcam', 'peripheral', 'input', 1, 2, 'webcam', NULL, NULL, 'A small camera that sends live video into the computer, for example for video calls.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('headphones', 'Headphones', 'peripheral', 'output', 1, 2, 'headphones', NULL, NULL, 'Play sound from the computer privately into your ears.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('game-controller', 'Game Controller', 'peripheral', 'input', 1, 2, 'game-controller', NULL, NULL, 'Sends your button presses and joystick moves into the computer when you play games.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('scanner', 'Scanner', 'peripheral', 'input', 1, 3, 'scanner', NULL, NULL, 'Copies paper documents and photos into the computer as pictures.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('projector', 'Projector', 'peripheral', 'output', 1, 3, 'projector', NULL, NULL, 'Shows the computer screen as a big picture on a wall or a screen.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('memory-card', 'Memory Card (SD Card)', 'peripheral', 'storage', 1, 3, 'memory-card', NULL, NULL, 'A tiny card that stores photos and files. Cameras and phones use them, and a card reader lets the computer open them.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('graphics-tablet', 'Graphics Tablet', 'peripheral', 'input', 1, 3, 'graphics-tablet', NULL, NULL, 'A flat pad and a special pen for drawing. Your pen strokes are sent into the computer.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('barcode-reader', 'Barcode Reader', 'peripheral', 'input', 1, 3, 'barcode-reader', NULL, NULL, 'Reads the black-and-white lines on products and sends the code into the computer.', '2026-11-26 00:00:00', '2026-11-26 00:00:00');

-- System unit parts
INSERT INTO items (slug, name, category, device_class, ident_level, class_level, icon, port_name, port_icon, description, created_at, updated_at) VALUES
('motherboard', 'Motherboard', 'system_unit', 'none', 2, 0, 'motherboard', NULL, NULL, 'The main circuit board. Every other part connects to it so they can work together.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('cpu', 'CPU (Processor)', 'system_unit', 'none', 2, 0, 'cpu', NULL, NULL, 'The "brain" of the computer. It follows the instructions of programs and does the calculations.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('ram', 'RAM (Memory)', 'system_unit', 'none', 2, 0, 'ram', NULL, NULL, 'Short-term memory that holds the programs and files you are using right now. It is emptied when the computer turns off.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('ssd', 'SSD (Solid State Drive)', 'system_unit', 'storage', 2, 2, 'ssd', NULL, NULL, 'Stores the operating system, programs and files using fast flash memory with no moving parts.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('hdd', 'Hard Disk Drive (HDD)', 'system_unit', 'storage', 2, 2, 'hdd', NULL, NULL, 'Stores lots of files on spinning magnetic disks. It is slower than an SSD but cheaper for big storage.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('psu', 'Power Supply (PSU)', 'system_unit', 'none', 2, 0, 'psu', NULL, NULL, 'Changes electricity from the wall outlet into the safe, steady power the computer parts need.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('gpu', 'Graphics Card (GPU)', 'system_unit', 'none', 2, 0, 'gpu', NULL, NULL, 'Makes the images you see on the monitor. It is important for games, videos and 3D work.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('cpu-cooler', 'CPU Cooler', 'system_unit', 'none', 2, 0, 'cpu-cooler', NULL, NULL, 'A metal heatsink and a fan that sit on top of the CPU to keep it from overheating.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('case-fan', 'Case Fan', 'system_unit', 'none', 2, 0, 'case-fan', NULL, NULL, 'Pulls cool air into the system unit and pushes hot air out.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('optical-drive', 'Optical Disc Drive', 'system_unit', 'storage', 2, 3, 'optical-drive', NULL, NULL, 'Reads and writes discs such as CDs, DVDs and Blu-ray discs.', '2026-11-26 00:00:00', '2026-11-26 00:00:00');

-- Cables (each one has the port it plugs into)
INSERT INTO items (slug, name, category, device_class, ident_level, class_level, icon, port_name, port_icon, description, created_at, updated_at) VALUES
('usb-cable', 'USB-A Cable', 'cable', 'none', 3, 0, 'usb-cable', 'USB-A Port', 'port-usb-a', 'The most common computer cable. Keyboards, mice, printers and flash drives use USB.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('usb-c-cable', 'USB-C Cable', 'cable', 'none', 3, 0, 'usb-c-cable', 'USB-C Port', 'port-usb-c', 'A small, oval plug that fits either way up. It carries power, data and even video.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('hdmi-cable', 'HDMI Cable', 'cable', 'none', 3, 0, 'hdmi-cable', 'HDMI Port', 'port-hdmi', 'Carries high-quality video and sound from the computer to a monitor or TV.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('vga-cable', 'VGA Cable', 'cable', 'none', 3, 0, 'vga-cable', 'VGA Port', 'port-vga', 'An older video cable with a blue 15-pin plug and two screws. It is still found on projectors and old monitors.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('displayport-cable', 'DisplayPort Cable', 'cable', 'none', 3, 0, 'displayport-cable', 'DisplayPort', 'port-displayport', 'A video cable used mostly with computer monitors. One corner of the plug is cut off.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('ethernet-cable', 'Ethernet Cable (RJ-45)', 'cable', 'none', 3, 0, 'ethernet-cable', 'Ethernet (LAN) Port', 'port-ethernet', 'Connects the computer to a router or network for wired internet. The plug has a small clip.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('audio-cable', '3.5 mm Audio Cable', 'cable', 'none', 3, 0, 'audio-cable', 'Audio Jack', 'port-audio', 'Carries sound to speakers or headphones, or from a microphone into the computer.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('power-cable', 'Power Cable', 'cable', 'none', 3, 0, 'power-cable', 'Power Inlet', 'port-power', 'Brings electricity from the wall outlet to the power supply of the computer.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('sata-cable', 'SATA Data Cable', 'cable', 'none', 3, 0, 'sata-cable', 'SATA Port', 'port-sata', 'A thin cable that connects hard drives, SSDs and disc drives to the motherboard so data can travel.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('atx-24pin', '24-pin ATX Power Cable', 'cable', 'none', 3, 0, 'atx-24pin', '24-pin Motherboard Connector', 'port-24pin', 'The widest cable from the power supply. It gives power to the motherboard.', '2026-11-26 00:00:00', '2026-11-26 00:00:00');

-- Troubleshooting scenarios (Game 3)
INSERT INTO scenarios (title, symptom, level, fault_component, fault_type, hint, explanation, created_at, updated_at) VALUES
('The computer will not turn on', 'You press the power button but nothing happens. No lights, no fan sound, nothing on the screen.', 1, 'power-cable', 'unplugged', 'Nothing works without electricity. Follow the cable that brings power from the wall.', 'The power cable was unplugged from the back of the computer. When a computer is completely dead, always check the power cable and the outlet first.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('The keyboard does not type', 'The computer starts normally, but nothing appears when you type.', 1, 'keyboard', 'unplugged', 'Which device do you type with? Check its cable.', 'The keyboard cable was unplugged. Plug it firmly into a USB port at the back of the system unit.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('There is no sound', 'A video is playing on the screen, but you cannot hear anything.', 1, 'speakers', 'unplugged', 'Sound comes out of an output device. Is it connected?', 'The speakers were unplugged from the audio jack. Plug the audio cable into the green audio jack.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('The monitor says "No signal"', 'The computer is on and the fans are spinning, but the monitor only says "No signal".', 1, 'monitor', 'loose', '"No signal" means the screen is not getting a picture. Check the video cable.', 'The monitor''s video (HDMI) cable was loose. Push it all the way into the HDMI port.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('Beeping and a black screen', 'The computer turns on and the fans spin, but it beeps again and again and the screen stays black.', 2, 'ram', 'loose', 'Repeated beeps at start-up often point to the computer''s short-term memory.', 'The RAM stick was not pushed fully into its slot. Press it down firmly until the clips snap shut.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('The computer shuts down by itself', 'The computer works for a few minutes, then shows a temperature warning and turns itself off.', 2, 'cpu-cooler', 'loose', 'Something is getting too hot. What keeps the CPU cool?', 'The CPU cooler was not attached properly, so the CPU overheated. A cooler must sit flat and tight on top of the CPU.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('"No bootable device"', 'The computer turns on, but the screen says "No bootable device found".', 2, 'ssd', 'loose', 'The computer cannot find where Windows or other programs are stored.', 'The SSD was loose in its M.2 slot, so the computer could not find the operating system. Seat it fully and fasten its screw.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('Nothing happens, but the outlet works', 'The power cable is plugged in and the outlet works, but pressing the power button does nothing.', 3, 'atx-24pin', 'unplugged', 'Power reaches the power supply. Does it reach the motherboard?', 'The 24-pin ATX power cable was unplugged from the motherboard. Without it the motherboard gets no power and cannot start.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('"Operating system not found"', 'The fans spin and the logo appears, then the screen says "Operating system not found".', 3, 'sata-cable', 'unplugged', 'The data on the hard drive cannot reach the motherboard. Check the data cable.', 'The SATA data cable was unplugged, so the motherboard could not read the hard drive. Connect both ends firmly.', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('Completely dead', 'Everything is plugged in, but there are no lights or sounds at all when you press the power button.', 3, 'psu', 'switched_off', 'Power supplies have their own switch at the back.', 'The switch on the back of the power supply was set to OFF (O). Flip it to ON (I).', '2026-11-26 00:00:00', '2026-11-26 00:00:00'),
('Overheating warning', 'The computer starts, but after a short time a "CPU temperature too high" warning appears.', 3, 'cpu-cooler', 'loose', 'Find the part that keeps the processor cool.', 'The CPU cooler was loose, so heat was not carried away from the CPU. Fasten the cooler flat on top of the CPU.', '2026-11-26 00:00:00', '2026-11-26 00:00:00');

-- Knowledge check: 4 questions per game (game 1 = Identification, 2 = Classification, 3 = Build and troubleshoot)
INSERT INTO kc_questions (game, prompt, icon, choice_a, choice_b, choice_c, choice_d, answer, sort_order) VALUES
(1, 'What is this part called?', 'cpu', 'RAM (Memory)', 'CPU (Processor)', 'Power Supply', 'Hard Disk Drive', 'b', 1),
(1, 'What is this cable called?', 'hdmi-cable', 'VGA Cable', 'USB Cable', 'HDMI Cable', 'Ethernet Cable', 'c', 2),
(1, 'Which part is the main circuit board that all the other parts connect to?', NULL, 'Motherboard', 'Graphics Card', 'SSD', 'Case Fan', 'a', 3),
(1, 'What is this device?', 'webcam', 'Microphone', 'Speaker', 'Printer', 'Webcam', 'd', 4),
(2, 'A keyboard is what kind of device?', 'keyboard', 'Input', 'Output', 'Storage', 'Processing', 'a', 5),
(2, 'A projector is what kind of device?', 'projector', 'Input', 'Output', 'Storage', 'Processing', 'b', 6),
(2, 'A memory card is what kind of device?', 'memory-card', 'Input', 'Output', 'Storage', 'Processing', 'c', 7),
(2, 'Which of these is an INPUT device?', 'scanner', 'Speakers', 'Monitor', 'Printer', 'Scanner', 'd', 8),
(3, 'Where do you install RAM?', 'ram', 'In the long memory slots next to the CPU', 'In the drive bay', 'In the power supply', 'In the USB port', 'a', 9),
(3, 'What goes on top of the CPU?', 'cpu-cooler', 'The RAM', 'The CPU cooler', 'The graphics card', 'The SSD', 'b', 10),
(3, 'A computer is completely dead: no lights and no fan. What should you check first?', 'power-cable', 'The mouse', 'The monitor brightness', 'The power cable and outlet', 'The speakers', 'c', 11),
(3, 'The computer turns on but says "No bootable device". What is the most likely cause?', 'ssd', 'The keyboard is unplugged', 'The speakers are off', 'The mouse is broken', 'The storage drive or its cable is loose', 'd', 12);

-- Question 3 shows a 3D model on each choice instead of one picture above the question.
UPDATE kc_questions SET choice_a_icon = 'motherboard', choice_b_icon = 'gpu', choice_c_icon = 'ssd', choice_d_icon = 'case-fan' WHERE game = 1 AND sort_order = 3;

-- =====================================================================
-- FILIPINO STARTER CONTENT
-- Translations of the content above. A blank translation just falls back to
-- the English text, so these can be edited any time in the admin forms.
-- Run after the English inserts (above) so the rows already exist.
-- =====================================================================

-- Parts, devices and cables (name / description / port name)
UPDATE items SET name_fil = 'Monitor', description_fil = 'Nagpapakita ng mga larawan, teksto at video mula sa computer sa isang screen.' WHERE slug = 'monitor';
UPDATE items SET name_fil = 'Keyboard', description_fil = 'Pinapayagan kang mag-type ng mga titik, numero at command sa computer.' WHERE slug = 'keyboard';
UPDATE items SET name_fil = 'Mouse', description_fil = 'Inililipat ang pointer sa screen upang makapag-point, click at drag ka.' WHERE slug = 'mouse';
UPDATE items SET name_fil = 'System Unit', description_fil = 'Ang casing na naglalaman ng mga pangunahing piyesa ng computer: motherboard, CPU, memory, storage at power supply.' WHERE slug = 'system-unit';
UPDATE items SET name_fil = 'Printer', description_fil = 'Nag-iimprenta ng mga dokumento at larawan mula sa computer sa papel.' WHERE slug = 'printer';
UPDATE items SET name_fil = 'Mikropono', description_fil = 'Sumasalo ng iyong boses at iba pang tunog at ipinapadala ito sa computer.' WHERE slug = 'microphone';
UPDATE items SET name_fil = 'USB Flash Drive', description_fil = 'Isang maliit at portable na stick na nagtatago ng mga file. Isinasaksak ito sa USB port.' WHERE slug = 'flash-drive';
UPDATE items SET name_fil = 'Speaker', description_fil = 'Nagpapatugtog ng musika, video at iba pang tunog mula sa computer nang malakas.' WHERE slug = 'speakers';
UPDATE items SET name_fil = 'Webcam', description_fil = 'Isang maliit na camera na nagpapadala ng live na video sa computer, halimbawa para sa video calls.' WHERE slug = 'webcam';
UPDATE items SET name_fil = 'Headphones', description_fil = 'Nagpapatugtog ng tunog mula sa computer nang pribado sa iyong tainga.' WHERE slug = 'headphones';
UPDATE items SET name_fil = 'Game Controller', description_fil = 'Ipinapadala ang iyong pagpindot at paggalaw ng joystick sa computer kapag naglalaro ka.' WHERE slug = 'game-controller';
UPDATE items SET name_fil = 'Scanner', description_fil = 'Kinokopya ang mga dokumentong papel at larawan sa computer bilang mga larawan.' WHERE slug = 'scanner';
UPDATE items SET name_fil = 'Projector', description_fil = 'Ipinapakita ang screen ng computer bilang malaking larawan sa dingding o screen.' WHERE slug = 'projector';
UPDATE items SET name_fil = 'Memory Card (SD Card)', description_fil = 'Isang maliit na card na nagtatago ng mga larawan at file. Ginagamit ito ng camera at telepono; binubuksan ito ng computer sa pamamagitan ng card reader.' WHERE slug = 'memory-card';
UPDATE items SET name_fil = 'Graphics Tablet', description_fil = 'Isang patag na pad at espesyal na panulat para sa pagguhit. Ipinapadala sa computer ang iyong mga stroke.' WHERE slug = 'graphics-tablet';
UPDATE items SET name_fil = 'Barcode Reader', description_fil = 'Binabasa ang mga itim-at-puting linya sa mga produkto at ipinapadala ang code sa computer.' WHERE slug = 'barcode-reader';
UPDATE items SET name_fil = 'Motherboard', description_fil = 'Ang pangunahing circuit board. Dito nakakabit ang lahat ng iba pang piyesa upang magtulungan sila.' WHERE slug = 'motherboard';
UPDATE items SET name_fil = 'CPU (Processor)', description_fil = 'Ang "utak" ng computer. Sinusundan nito ang mga tagubilin ng programa at ginagawa ang mga kalkulasyon.' WHERE slug = 'cpu';
UPDATE items SET name_fil = 'RAM (Memory)', description_fil = 'Panandaliang memory na nagtatago ng mga programang ginagamit mo ngayon. Nababakante ito kapag patay ang computer.' WHERE slug = 'ram';
UPDATE items SET name_fil = 'SSD (Solid State Drive)', description_fil = 'Nagtatago ng operating system, programa at file gamit ang mabilis na flash memory na walang gumagalaw na bahagi.' WHERE slug = 'ssd';
UPDATE items SET name_fil = 'Hard Disk Drive (HDD)', description_fil = 'Nagtatago ng maraming file sa umiikot na magnetic disk. Mas mabagal ito kaysa SSD pero mas mura para sa malaking storage.' WHERE slug = 'hdd';
UPDATE items SET name_fil = 'Power Supply (PSU)', description_fil = 'Pinapalitan ang kuryente mula sa saksakan tungo sa ligtas at tuloy-tuloy na kuryenteng kailangan ng mga piyesa.' WHERE slug = 'psu';
UPDATE items SET name_fil = 'Graphics Card (GPU)', description_fil = 'Gumagawa ng mga larawang nakikita mo sa monitor. Mahalaga ito para sa laro, video at 3D na gawain.' WHERE slug = 'gpu';
UPDATE items SET name_fil = 'CPU Cooler', description_fil = 'Isang metal na heatsink at fan na nasa ibabaw ng CPU upang hindi ito mag-overheat.' WHERE slug = 'cpu-cooler';
UPDATE items SET name_fil = 'Case Fan', description_fil = 'Humihigop ng malamig na hangin papasok sa system unit at naglalabas ng mainit na hangin.' WHERE slug = 'case-fan';
UPDATE items SET name_fil = 'Optical Disc Drive', description_fil = 'Nagbabasa at nagsusulat ng mga disc tulad ng CD, DVD at Blu-ray.' WHERE slug = 'optical-drive';
UPDATE items SET name_fil = 'USB-A Cable', port_name_fil = 'USB-A Port', description_fil = 'Ang pinakakaraniwang cable ng computer. Ginagamit ng keyboard, mouse, printer at flash drive ang USB.' WHERE slug = 'usb-cable';
UPDATE items SET name_fil = 'USB-C Cable', port_name_fil = 'USB-C Port', description_fil = 'Isang maliit at obal na plug na kasya kahit anong baliktad. Nagdadala ito ng kuryente, data at video.' WHERE slug = 'usb-c-cable';
UPDATE items SET name_fil = 'HDMI Cable', port_name_fil = 'HDMI Port', description_fil = 'Nagdadala ng de-kalidad na video at tunog mula sa computer tungo sa monitor o TV.' WHERE slug = 'hdmi-cable';
UPDATE items SET name_fil = 'VGA Cable', port_name_fil = 'VGA Port', description_fil = 'Mas lumang video cable na may asul na 15-pin na plug at dalawang tornilyo. Makikita pa ito sa projector at lumang monitor.' WHERE slug = 'vga-cable';
UPDATE items SET name_fil = 'DisplayPort Cable', port_name_fil = 'DisplayPort', description_fil = 'Video cable na kadalasang ginagamit sa monitor ng computer. Isa sa mga sulok ng plug ay putol.' WHERE slug = 'displayport-cable';
UPDATE items SET name_fil = 'Ethernet Cable (RJ-45)', port_name_fil = 'Ethernet (LAN) Port', description_fil = 'Nag-uugnay sa computer sa router o network para sa wired na internet. May maliit na clip ang plug.' WHERE slug = 'ethernet-cable';
UPDATE items SET name_fil = '3.5 mm Audio Cable', port_name_fil = 'Audio Jack', description_fil = 'Nagdadala ng tunog sa speaker o headphone, o mula sa mikropono papasok sa computer.' WHERE slug = 'audio-cable';
UPDATE items SET name_fil = 'Power Cable', port_name_fil = 'Saksakan ng kuryente', description_fil = 'Nagdadala ng kuryente mula sa saksakan sa dingding tungo sa power supply ng computer.' WHERE slug = 'power-cable';
UPDATE items SET name_fil = 'SATA Data Cable', port_name_fil = 'SATA Port', description_fil = 'Isang manipis na cable na nag-uugnay sa hard drive, SSD at disc drive sa motherboard upang makadaan ang data.' WHERE slug = 'sata-cable';
UPDATE items SET name_fil = '24-pin ATX Power Cable', port_name_fil = '24-pin na konektor ng motherboard', description_fil = 'Ang pinakamaluwang na cable mula sa power supply. Nagbibigay ito ng kuryente sa motherboard.' WHERE slug = 'atx-24pin';

-- Troubleshooting scenarios (title / symptom / hint / explanation)
UPDATE scenarios SET title_fil = 'Ayaw mag-on ng computer', symptom_fil = 'Pinindot mo ang power button pero walang nangyayari. Walang ilaw, walang tunog ng fan, walang nasa screen.', hint_fil = 'Walang gumagana kung walang kuryente. Sundan ang cable na nagdadala ng kuryente mula sa dingding.', explanation_fil = 'Nakabunot ang power cable sa likod ng computer. Kapag ganap na patay ang computer, palaging tingnan muna ang power cable at ang saksakan.' WHERE title = 'The computer will not turn on';
UPDATE scenarios SET title_fil = 'Hindi nagta-type ang keyboard', symptom_fil = 'Normal na nagbubukas ang computer, pero walang lumalabas kapag nagta-type ka.', hint_fil = 'Anong device ang ginagamit mo sa pag-type? Tingnan ang cable nito.', explanation_fil = 'Nakabunot ang cable ng keyboard. Isaksak ito nang mahigpit sa USB port sa likod ng system unit.' WHERE title = 'The keyboard does not type';
UPDATE scenarios SET title_fil = 'Walang tunog', symptom_fil = 'May video na nagpapatugtog sa screen, pero wala kang naririnig.', hint_fil = 'Lumalabas ang tunog sa output device. Nakakabit ba ito?', explanation_fil = 'Nakabunot ang speaker sa audio jack. Isaksak ang audio cable sa berdeng audio jack.' WHERE title = 'There is no sound';
UPDATE scenarios SET title_fil = 'Sinasabi ng monitor na "No signal"', symptom_fil = 'Bukas ang computer at umiikot ang mga fan, pero "No signal" lang ang nakasulat sa monitor.', hint_fil = 'Ang "No signal" ay nangangahulugang walang nakukuhang larawan ang screen. Tingnan ang video cable.', explanation_fil = 'Maluwag ang video (HDMI) cable ng monitor. Isaksak ito nang tuluyan sa HDMI port.' WHERE title = 'The monitor says "No signal"';
UPDATE scenarios SET title_fil = 'Umiibip at itim na screen', symptom_fil = 'Nagbubukas ang computer at umiikot ang mga fan, pero paulit-ulit itong umiibip at nananatiling itim ang screen.', hint_fil = 'Ang paulit-ulit na ibip sa pagsisimula ay madalas tumutukoy sa panandaliang memory ng computer.', explanation_fil = 'Hindi tuluyang naipasok ang RAM sa slot nito. Diinan ito nang mahigpit hanggang magsara ang mga clip.' WHERE title = 'Beeping and a black screen';
UPDATE scenarios SET title_fil = 'Kusang nagsasara ang computer', symptom_fil = 'Gumagana ang computer ng ilang minuto, pagkatapos ay nagpapakita ng babala sa temperatura at kusang nagsasara.', hint_fil = 'May umiinit nang sobra. Ano ang nagpapalamig sa CPU?', explanation_fil = 'Hindi maayos ang kabit ng CPU cooler, kaya nag-overheat ang CPU. Ang cooler ay dapat nakalapat at mahigpit sa ibabaw ng CPU.' WHERE title = 'The computer shuts down by itself';
UPDATE scenarios SET title_fil = '"No bootable device"', symptom_fil = 'Nagbubukas ang computer, pero sinasabi ng screen na "No bootable device found".', hint_fil = 'Hindi mahanap ng computer kung saan nakatago ang Windows o iba pang programa.', explanation_fil = 'Maluwag ang SSD sa M.2 slot nito, kaya hindi mahanap ng computer ang operating system. Ipasok ito nang tuluyan at higpitan ang tornilyo.' WHERE title = '"No bootable device"';
UPDATE scenarios SET title_fil = 'Walang nangyayari, pero gumagana ang saksakan', symptom_fil = 'Nakasaksak ang power cable at gumagana ang saksakan, pero walang nangyayari kapag pinindot ang power button.', hint_fil = 'Umaabot ang kuryente sa power supply. Umaabot ba ito sa motherboard?', explanation_fil = 'Nakabunot ang 24-pin na ATX power cable sa motherboard. Kung wala ito, walang kuryente ang motherboard at hindi ito makakapagsimula.' WHERE title = 'Nothing happens, but the outlet works';
UPDATE scenarios SET title_fil = '"Operating system not found"', symptom_fil = 'Umiikot ang mga fan at lumalabas ang logo, pagkatapos ay sinasabi ng screen na "Operating system not found".', hint_fil = 'Hindi umaabot sa motherboard ang data ng hard drive. Tingnan ang data cable.', explanation_fil = 'Nakabunot ang SATA data cable, kaya hindi mabasa ng motherboard ang hard drive. Ikabit nang mahigpit ang dalawang dulo.' WHERE title = '"Operating system not found"';
UPDATE scenarios SET title_fil = 'Ganap na patay', symptom_fil = 'Nakasaksak ang lahat, pero walang ilaw o tunog kapag pinindot ang power button.', hint_fil = 'May sariling switch ang mga power supply sa likod.', explanation_fil = 'Nakatakda sa OFF (O) ang switch sa likod ng power supply. Ilipat ito sa ON (I).' WHERE title = 'Completely dead';
UPDATE scenarios SET title_fil = 'Babala sa sobrang init', symptom_fil = 'Nagbubukas ang computer, pero makalipas ang maikling panahon ay lumalabas ang babalang "CPU temperature too high".', hint_fil = 'Hanapin ang piyesang nagpapalamig sa processor.', explanation_fil = 'Maluwag ang CPU cooler, kaya hindi natatanggal ang init mula sa CPU. Ikabit ang cooler nang patag sa ibabaw ng CPU.' WHERE title = 'Overheating warning';

-- Knowledge check questions (prompt / choices)
UPDATE kc_questions SET prompt_fil = 'Ano ang tawag sa piyesang ito?' WHERE sort_order = 1;
UPDATE kc_questions SET prompt_fil = 'Ano ang tawag sa cable na ito?' WHERE sort_order = 2;
UPDATE kc_questions SET prompt_fil = 'Aling piyesa ang pangunahing circuit board kung saan nakakabit ang lahat ng iba?' WHERE sort_order = 3;
UPDATE kc_questions SET prompt_fil = 'Ano ang device na ito?' WHERE sort_order = 4;
UPDATE kc_questions SET prompt_fil = 'Ang keyboard ay anong uri ng device?', choice_a_fil = 'Input', choice_b_fil = 'Output', choice_c_fil = 'Storage', choice_d_fil = 'Processing' WHERE sort_order = 5;
UPDATE kc_questions SET prompt_fil = 'Ang projector ay anong uri ng device?', choice_a_fil = 'Input', choice_b_fil = 'Output', choice_c_fil = 'Storage', choice_d_fil = 'Processing' WHERE sort_order = 6;
UPDATE kc_questions SET prompt_fil = 'Ang memory card ay anong uri ng device?', choice_a_fil = 'Input', choice_b_fil = 'Output', choice_c_fil = 'Storage', choice_d_fil = 'Processing' WHERE sort_order = 7;
UPDATE kc_questions SET prompt_fil = 'Alin sa mga ito ang INPUT device?', choice_a_fil = 'Speaker', choice_b_fil = 'Monitor', choice_c_fil = 'Printer', choice_d_fil = 'Scanner' WHERE sort_order = 8;
UPDATE kc_questions SET prompt_fil = 'Saan mo ikinakabit ang RAM?', choice_a_fil = 'Sa mahahabang memory slot sa tabi ng CPU', choice_b_fil = 'Sa drive bay', choice_c_fil = 'Sa power supply', choice_d_fil = 'Sa USB port' WHERE sort_order = 9;
UPDATE kc_questions SET prompt_fil = 'Ano ang nasa ibabaw ng CPU?', choice_a_fil = 'Ang RAM', choice_b_fil = 'Ang CPU cooler', choice_c_fil = 'Ang graphics card', choice_d_fil = 'Ang SSD' WHERE sort_order = 10;
UPDATE kc_questions SET prompt_fil = 'Ganap na patay ang computer: walang ilaw at fan. Ano ang dapat mong tingnan muna?', choice_a_fil = 'Ang mouse', choice_b_fil = 'Ang liwanag ng monitor', choice_c_fil = 'Ang power cable at saksakan', choice_d_fil = 'Ang speaker' WHERE sort_order = 11;
UPDATE kc_questions SET prompt_fil = 'Nagbubukas ang computer pero sinasabing "No bootable device". Ano ang pinakamalamang na sanhi?', choice_a_fil = 'Nakabunot ang keyboard', choice_b_fil = 'Patay ang speaker', choice_c_fil = 'Sira ang mouse', choice_d_fil = 'Maluwag ang storage drive o ang cable nito' WHERE sort_order = 12;
