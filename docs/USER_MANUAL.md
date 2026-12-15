# Bitsy — User Manual

**Bitsy: An Interactive 3D Web-Based Learning Game on Computer Hardware Basics**
CC316 Group 3

This manual is for two audiences:

- **Learners** — students who play the three games and answer the checks and survey.
- **Content managers (researchers)** — the people who manage content and export the study data.

If you only need to install or host Bitsy, see the separate *Deployment Guide*.

---

## 1. What is Bitsy?

Bitsy teaches the basics of computer hardware through **three connected games**,
wrapped in a lightweight evaluation instrument:

| Game | Skill | Tagline |
|---|---|---|
| **1. Identification** | Name parts, devices, and cables | *Name that part* |
| **2. Classification** | Sort devices into Input / Output / Storage | *Sort it out* |
| **3. Build-a-PC 3D** | Build a 3D computer, then troubleshoot it | *Build and fix* |

Around the games, Bitsy records learning data: a **pre-test / post-test knowledge
check**, **normalized gain** (Hake, 1998), a **SUS usability survey**, **badges**,
and **anonymous answer statistics** the content manager can export to CSV.

Each game has three levels: **Easy**, **Medium**, and **Hard**.

---

## 2. Before you start

- **Browser:** Chrome, Edge, Firefox, or Safari. The 3D games need **WebGL**; if a
  device has none, Game 3 shows a message and Games 1–2 still work.
- **Sound:** on by default. The **speaker button** at the right of a game's title
  bar turns it off and on; your choice is remembered.
- **Language:** switch between **English** and **Filipino** any time with the
  language selector in the top bar.
- **Reduced motion:** if your system asks for reduced motion, Bitsy leaves out
  animations (sounds still play unless muted).

---

## 3. Navigating the interface

**Learner top bar** (left to right): the Bitsy logo, then
**My games**, **Study**, **My progress**, a **Log out** button, and the language
selector.

**Content-manager side panel:** opened with the **menu button** (three lines) at
the top left. Close it with the **X**, the **Esc** key, or a click outside. The
pages are grouped as **Content**, **Learners and data**, and **System**, with
**Log out** at the bottom and your profile (with a **gear**) above it.

---

## 4. Learner guide

### 4.1 Create an account

1. On the landing page, click **Sign up free**.
2. Complete the form: username, name, and a password.
   - Passwords need **at least 8 characters**, including a **letter and a number**,
     and must not be a common password or contain your username/name.
3. **Consent & demographics** — you agree to take part, and choose:
   - an **age group**,
   - a **school level (grade level)**, and
   - your **prior experience** with computer hardware.
   - If you are **under 18**, you must confirm that a **parent or guardian agreed**.
4. Submit. You are now signed in.

> The consent wording is versioned, and your demographic answers are used only in
> the anonymized CSV exports.

### 4.2 Log in

Enter your username and password on the login page. For your safety you are logged
out automatically after **60 minutes** of inactivity.

### 4.3 The knowledge check (pre-test)

The **knowledge check** is your starting point. It has **12 questions** (4 per
game) and takes about 5 minutes.

- Your score on each game's questions sets your **baseline (0–100%)** and your
  **starting level**:
  - 0–25% → **Easy**
  - 50–75% → **Medium**
  - 100% → **Hard**
- Questions show each device or cable as a **3D model you can turn** (drag it, or
  use the arrow keys).

Open it from the **Next mission** card on your dashboard, or via the prompt when a
game is still locked.

### 4.4 My games (your dashboard)

The dashboard is your home. It contains:

- **Your profile card** — your **rank** (Rookie → Tinkerer → Technician → Engineer
  → Hardware Hero) and **XP bar**. XP comes from your level scores.
- **Your games** — a deck of three cards, one per game. Each card shows its three
  levels and their state (locked, new, done, retry) and how many levels you have
  cleared. **Finish a game** (pass all 3 levels with **70% or more**) to unlock the
  next game card.
- **Next mission** — a smart call-to-action that tells you what to do next
  (take the check, play a level, or take the final check).
- **Achievements** — all eight badges, with the ones you've earned in colour and
  locked ones greyed out.
- **Finish line** (appears once every game is started) — shortcuts to the **Final
  check**, the **Rate Bitsy** survey, and **My report**.

### 4.5 Game 1 — Identification

- **Easy:** peripherals and common devices. **Medium:** system unit parts.
  **Hard:** cables and ports.
- Two question styles: **picture → name** and **name → picture**.
- After each answer, read what the part does. Wrong answers get a short
  correction, not just a red mark.
- **Hard** finishes with a round that matches cables to their ports (tap or drag).
- Every part is a **3D model you can turn**: drag the big picture, or use the
  arrow keys (double-click resets the view). Left alone, it turns slowly by itself.

### 4.6 Game 2 — Classification

- **Drag** (or **tap**) each device into **Input**, **Output**, or **Storage**.
- A device counts as correct only if it lands in the right box on the **first
  try**.
- The device cards are 3D models that turn as you point at them. Tapping a device
  shows it larger next to the message line, where you can drag it to turn.

### 4.7 Game 3 — Build-a-PC 3D

Three camera views: **Desk**, **Back**, and **Inside**.

- **Easy:** plug peripheral devices into the right ports.
- **Medium:** install CPU, cooler, RAM, SSD, and graphics card.
- **Hard:** build the full system unit, then connect the power and data cables.

**How to build**
- Place a part by **dragging** it from the list onto a **glowing slot**, or by
  **clicking** the part then the slot. While you hold a part, open slots get a
  yellow outline (green under the pointer).
- Parts already inside can be picked up in the 3D view and moved to another slot.
- **Cables behave like cables:** grab a plug and the cable stretches from the
  device to your hand; over a port it turns to line up. Drag a plug that is in to
  pull it out.
- Point at a part to see its name (e.g. "Motherboard · SATA port").

**Power On test** — finds missing parts, parts in the wrong slot, and loose
cables.

**Troubleshooting** — the same computer is broken (unplugged cable, loose part,
missing part, or a PSU switched off) and the monitor shows a matching symptom
("No signal", black screen, "No bootable device", heat warning). **Click the part
that causes it.** Fix it on the first try for full points.

A **step box** at the top of the side panel tells you where you are (e.g. "Step 1
of 2 · Build", then "Step 2 of 2 · Troubleshoot · Problem 1 of 2").

### 4.8 Study corner

The **Study** page shows every part as the same 3D model, which turns while you
point at its card. Click a card (or press **Enter** on its name) to open the part
in the middle of the screen, where you can:

- **drag** to turn it, **scroll / pinch / + / −** to zoom,
- **spin** it, or **Reset view** (or double-click) to restore it,
- move through every part with **Previous / Next** (or the arrow keys).

Close with the **X**, **Close**, **Esc**, or a click outside.

### 4.9 The final check (post-test)

Once you have played **every game**, the **final check** unlocks: the **same 12
questions** as the pre-test, so the two can be compared.

> Because the pre-test and post-test are the same instrument, their **normalized
> gain** is the figure to report as *learning*. The in-game "Improvement"
> compares game scores with the pre-test and is better read as progress inside
> Bitsy.

### 4.10 Rate Bitsy (SUS survey)

Ten quick statements about how easy Bitsy is to use, scored with the standard
**System Usability Scale**. Open it from the **Finish line** section on your
dashboard.

### 4.11 My progress (report)

**My progress** shows your scores, improvement, and badges on one page. **Print**
it for a clean, plain, light layout.

### 4.12 Achievements (badges)

| Badge | Earned by |
|---|---|
| **First Steps** | Finishing your first level |
| **Part Spotter** | Passing all three Identification levels |
| **Sorting Star** | Passing all three Classification levels |
| **PC Builder** | Passing all three Build-a-PC levels |
| **Perfect Score** | Scoring 100% on any level |
| **Fixer** | Fixing every troubleshooting problem in a level on the first try |
| **Big Improver** | Reaching 50% improvement or more in a game |
| **Bitsy Graduate** | Passing all nine levels |

---

## 5. Content manager (admin) guide

Log in with an admin account (default `admin` / `admin123`; you must change the
password on first login). The menu is the **side panel** described in §3.

### 5.1 Statistics

An overview of participation and performance, including a most-missed items list.
Every part, device, and cable is shown as its 3D model (turning on hover).

### 5.2 Parts & devices

Create and edit every part, device, and cable used by the games: name, category,
class, notes, and a **built-in picture** or an uploaded image (max 2 MB). The part
appears as a large 3D model you can drag and turn; it changes with the built-in
picture you choose.

### 5.3 Scenarios

Manage the **troubleshooting** scenarios for Game 3: the faulty part shown, the
symptom message, and the correct fix.

### 5.4 Data (export)

View answer statistics as charts and **export every dataset to CSV**. The learner
summary export includes the pre/post test scores and the **`test_gain`**
normalized gain, along with the consent and demographic fields. These exports are
what you analyze for the study.

### 5.5 People

A searchable list of every learner: initials, username, join date, and number of
plays.

- **Reset password** — opens a small window for a new password.
- **Delete** — removes a learner (asks for confirmation first).

### 5.6 Database

Shows pending schema migrations and an **Apply** button. Nothing shows as pending
when the database is up to date.

### 5.7 Audit log

A plain record of every change made in the admin area — who, what, when, and IP.
Useful for documenting the study setup in the write-up.

### 5.8 Account

Change your own password or edit your display name. Opened from the **gear** on
your profile in the side panel; the pop-ups do not log you out.

---

## 6. Scoring and research measures (quick reference)

| Measure | Definition |
|---|---|
| **Knowledge check baseline** | Pre-test score per game (0–100%) sets the starting level |
| **Unlocking** | Pass a level with **70%** (`PASS_MARK`) to open the next; finish a game to open the next game |
| **Games 1 & 2 score** | `correct ÷ total × 100` |
| **Game 3 score** | Building = 50 pts (minus 10 per problem found by Power On); troubleshooting = 50 pts (100% / 60% / 30% / 10% by attempts) |
| **Current game score** | Average of the best score of each level played |
| **Improvement (in-game)** | Normalized gain vs the pre-test baseline |
| **Normalized gain** | `(current − baseline) ÷ (100 − baseline)` (Hake, 1998), computed server-side |
| **Test gain** | Normalized gain between the pre-test and post-test (the figure to report) |
| **SUS** | `( Σ (odd − 1) + Σ (5 − even) ) × 2.5` |

Anonymous right/wrong answers are logged in the `attempts` table **without a user
id**, so statistics carry no personal identifiers.

---

## 7. Accessibility

- **Reduced motion** is respected: splash, glow, and bouncing animations are left
  out.
- Sound can be turned off with the **speaker button**.
- Screen readers hear "3D picture" for the 3D models, never the part's name, so the
  picture never gives away an answer.
- Keyboard support: arrow keys turn 3D models; **Enter** opens a Study card; **Esc**
  closes dialogs and the side panel; games can be skipped with a key press.

---

## 8. Troubleshooting / FAQ

| Problem | Fix |
|---|---|
| "It says I must take the knowledge check first" | Games unlock after you complete the 12-question check |
| A game card is locked | Finish the earlier game by passing all 3 levels with 70%+ |
| The 3D model won't load | Your browser may lack WebGL; Games 1–2 still work |
| I can't sign in | Check your username/password; after several failed tries login is temporarily locked |
| I was logged out | Sessions end after 60 minutes of inactivity — log in again |
| The page looks stale after an update | Hard-refresh (Ctrl/Cmd + Shift + R) |
| The final check is not showing | It appears after every game has been played at least once |

---

*Bitsy — CC316 Group 3.*
