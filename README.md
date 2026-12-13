<p align="center"><img src="assets/img/bitsy-icon.png" width="120" alt="Bitsy icon"></p>

# Bitsy: An Interactive 3D Web-Based Learning Game on Computer Hardware Basics

A web app with **three connected games** that teach the parts of a computer:
**Identification**, **Classification**, and **Build-a-PC in 3D** with troubleshooting.
Built with PHP, MySQL, HTML, CSS, JavaScript and Three.js — it runs on any LAMP/XAMPP box.

Bitsy also works as a small **learning-evaluation instrument**: a pre/post knowledge check,
normalized gain, a SUS usability survey, badges, and anonymous answer statistics the
content manager can export to CSV.

---

## Run it in GitHub Codespaces or VS Code (no XAMPP needed)

The repository includes a dev container (`.devcontainer/`): PHP 8.2 plus a MariaDB database that is
filled from `database/bitsy.sql` the first time it starts.

**GitHub Codespaces (in the browser):**
1. On GitHub, pick the branch to run, then click **Code → Codespaces → Create codespace on …**.
2. Wait for it to build (a few minutes the first time). Bitsy starts by itself on port **8080** and
   opens in a new tab. If it does not, open the **Ports** tab and click the globe next to port 8080.
3. Log in as `admin` / `admin123` (you will be asked to change it), or sign up as a learner.

**VS Code on your computer:**
* With the **GitHub Codespaces** extension: open the codespace from VS Code (Remote Explorer → Codespaces).
* Or with **Docker Desktop** and the **Dev Containers** extension: open this folder in VS Code and choose
  **Reopen in Container**. Bitsy opens at <http://localhost:8080>.

The server runs in the terminal that opens with the container (`.devcontainer/start.sh`); keep it open.
If Bitsy is not running (for example the page says *didn't send any data*), open a terminal and run
`bash .devcontainer/start.sh`. If the MariaDB container is not there (a codespace in recovery mode), it
builds a local SQLite copy of the database (`database/sqlite.php`) and starts Bitsy with that instead.
The database keeps its data between restarts of the codespace.
PHP's built-in server sends files without caching headers, so `start.sh` runs it with a small router
(`.devcontainer/router.php`) that lets the browser keep the scripts, fonts and the 3D library (Three.js)
between pages: after the first game, a level only has to download its own page.

---

## 1. Run it on XAMPP

1. Install **XAMPP** (PHP 8.0 or newer recommended).
2. Copy this whole `bitsy` folder into `C:\xampp\htdocs\` so you have `C:\xampp\htdocs\bitsy\index.php`.
3. Open the **XAMPP Control Panel** and start **Apache** and **MySQL**.
4. Go to <http://localhost/phpmyadmin>, click **Import**, choose `database/bitsy.sql`, click **Go**.
   This creates the `bitsy` database with all the starter parts, devices, cables, scenarios and questions.
5. Open <http://localhost/bitsy> in Chrome, Edge or Firefox.

**Content-manager (admin) login:** username `admin` · password `admin123`.
For safety you are kept on the **Your account** page until you change it. After that, your account
options are under the gear on your profile at the bottom of the side panel.

Learners just click **Sign up free** and create their own account.

> **Upgrading an older install:** after updating the code, open the admin **Database** page and
> click **Apply**, or run `php database/migrate.php`. It applies any new schema changes
> (see `database/migrations/`). A fresh import of `bitsy.sql` already includes everything.

### Using your own MySQL details

Out of the box Bitsy uses the XAMPP default (`root` with no password). If your MySQL uses a
different user, password, port or host, copy the example file and edit it:

```bash
cp includes/config.local.php.example includes/config.local.php
```

`includes/config.local.php` is listed in `.gitignore`, so your password is never committed.
You can also set the same values through environment variables
(`BITSY_DB_HOST`, `BITSY_DB_PORT`, `BITSY_DB_NAME`, `BITSY_DB_USER`, `BITSY_DB_PASS`).

### Keeping the database up to date

Schema changes ship as numbered files in `database/migrations/`. `bitsy.sql` is always the full,
current schema for new installs; the migrations bring an **existing** database up to the same point.

* In the admin area, open **Database** and click **Apply** (nothing shows as pending when you are up to date).
* Or from the command line: `php database/migrate.php` (add `--status` to only check).
* Applied migrations are recorded in the `schema_migrations` table, so each one runs once.
  MySQL does not roll DDL back, so the runner stops at the first failure and reports the file.

---

## 2. The three games

### Game 1 — Identification *(name that part)*
* **Easy:** peripherals and common devices. **Medium:** system unit parts. **Hard:** cables and ports.
* Two question styles: *picture → name* and *name → picture*. After each answer the learner reads what the part does.
* Hard ends with a round that matches cables to their ports (tap, or drag and drop).
* Wrong answers get a short correction, not just a red mark.
* Every part is a **3D model the learner can turn** to see it from every side: drag the big picture (or use the
  arrow keys; double-click puts it back). In *name → picture* questions, drag a picture to turn it and click it
  to answer. Left alone, the big picture turns slowly by itself (not when the device asks for reduced motion).

### Game 2 — Classification *(sort it out)*
* Drag (or tap) each device into **Input**, **Output** or **Storage**.
* A device counts as correct only if it lands in the right box on the **first try**.
* The device cards are 3D models that turn while the mouse is over them. Tapping a device (or dropping it in a box)
  shows it bigger next to the message line, where it can be dragged to turn.

### Game 3 — Build-a-PC in 3D *(build and fix)*
* Three views — **Desk**, **Back** and **Inside** — of a realistic system unit on a desk in a computer lab
  (the lab room, desk, power strip, monitor, keyboard, mouse and every part come from the PC Parts 3D Kit).
  The room is kept plain (no mug, lamp, plants, bins or other desks) so the computer stands out.
* On a laptop or desktop screen the 3D view fills the window from the top bar down, edge to edge, with no
  fullscreen button and nothing to scroll. Everything else floats over the scene on see-through panels: the
  title bar, the camera buttons and **How to play** at the top left; the instructions, the parts list and
  **Power On** on the right; the controls hint at the bottom left. Parts are dragged straight from the floating
  list onto the scene. The camera keeps the computer in the middle of the space left of the list, and widens its
  view when that space is narrow, so the whole desk shows. Zooming out stops before the camera reaches the
  walls or the lockers, so the computer always stays in sight. On phones the page scrolls as usual, with a row of
  part cards to drag under the 3D view.
* **Easy:** plug the peripheral devices into the right ports. **Medium:** install CPU, cooler, RAM, SSD and
  graphics card. **Hard:** build the full system unit, then connect the power and data cables.
* Place a part by **dragging** it from the list onto a glowing slot, or by **clicking** the part and the slot.
  While a part is held, its 3D model follows the pointer, the open slots get a yellow outline (green under the
  pointer), and on drop the part slides in and clicks into place. Parts already inside the case can be picked up
  in the 3D view and dragged to another slot (dropped anywhere else, they go back where they were).
* Cables behave like cables: devices that are not connected yet sit on the desk with their plug lying next to them.
  Grab the plug (or its wire, or the device) in the 3D view and its cable stretches from the device to your hand.
  Over a port the plug turns to line up with it, and on drop it pushes straight in along the port with the
  cable following. Drag a plug that is in to pull it out; drop it on nothing and it falls back onto the desk.
* Every cable ends in a real plug (HDMI, USB, audio, AC, 24-pin, SATA), the monitor has its own power cord to the
  power strip, the fans spin and the RGB lights cycle while the computer is on, and the lab's network rack blinks.
  Pointing at a part names the bit under the pointer (for example "Motherboard · SATA port").
  Animations are kept still for people who ask for reduced motion.
* **Power On test** finds missing parts, parts in the wrong slot, and loose cables (e.g. a SATA cable with one end).
* **Troubleshooting:** the same computer is broken (unplugged cable, loose part, missing part, or a PSU switched off)
  and the monitor shows a matching symptom ("No signal", black screen, "No bootable device", heat warning…).
  The learner clicks the part that causes it.
* If a computer has no WebGL, Game 3 shows a friendly message and Games 1 and 2 still work.

### Game effects (all three games)
* **Sound effects**, made in the browser with the Web Audio API (no sound files): a chime for a right answer that
  climbs higher as the streak grows, a soft "bonk" for a wrong one, a pop when something is picked up or clicks
  into place, a fanfare at the end of a passed level, a ding for each star and a sparkle for a new badge. In
  Build-a-PC, Power On spins up the fan and gives one short beep when the computer passes its start-up check, or a
  click and three short beeps when it finds problems, like a real PC. The **speaker button** at the right end of
  the game's title bar turns the sounds off and on; the browser remembers the choice.
* A **loading screen** shows as soon as a level (Easy, Medium or Hard) is clicked, and stays until the level
  is on screen: Bitsy with a spinning ring in the game's colour, the game, level and topic, a moving bar and a
  short "Did you know?" fact. The game page starts with the same screen, so it looks like one screen from
  the click to "Ready? Go!". If it takes more than 8 seconds it offers **Try again** and **Cancel** (or **Back
  to my games**), and if the game fails to start it says so at once. It never shows when the Back button
  returns to the dashboard, or without JavaScript. Code: `game_loader_html()` in `includes/ui.php`,
  `assets/js/loader.js`, styles in `assets/css/arcade.css`.
* **"Ready? Go!"** shows the game, level and topic when a level starts (a click or any key skips it).
* **Score bar:** points that count up as each "+N pts" floats in, and a combo flame (×2, ×3 …) for right answers in a
  row that gets hotter at 5 and 10 and breaks apart on a miss. Points come only from answers that count for the
  score (first try) and add up to the level score: 100 points for a perfect level.
* A green glow round the edge of the screen for a right answer and a red one for a wrong answer; new questions slide in.
* In Build-a-PC, a big coloured **step box** at the top of the side panel says where the player is ("Step 1 of 2 ·
  Build", then "Step 2 of 2 · Troubleshoot · Problem 1 of 2") and pops each time it changes. Under it, what to do
  now stands out in bold blue on a light blue band. When the computer starts
  after a good build, a **"Build complete!"** stamp pops up over the 3D view with a chime, sparkles and confetti, the
  step box turns green with a tick, and then a **NEXT: TROUBLESHOOTING** button flashes at the bottom of the 3D view
  until the player clicks it (it is the only way on, so nothing else competes with it). The "Next problem" button in
  the side panel flashes the same way after each fix.
* At the end of a level a band sweeps across the screen for about a second and a half: **"Level complete!"** in gold
  with Bitsy hopping beside it and a few sparkles, or a calmer teal "Level finished" below the pass mark. A click
  or any key skips it.
* The level report then counts the score up from 0 and drops the stars in one at a time, each with a ding and a
  little burst of sparkles, then plays the fanfare and the confetti. A passed level gets soft light rays turning
  behind the score, and **Next level** glows gently when that level has just been opened.
* For people who ask for reduced motion, the motion is left out (no splash, glow or bouncing); sounds still play
  unless they are turned off.

---

## 3. Scoring, progress and research

* **Knowledge check** — 12 questions, 4 per game. Each game's part sets the learner's **baseline** (0–100%) and
  starting level: 0–25% → Easy, 50–75% → Medium, 100% → Hard.
* **Unlocking** — score **70%** or more on a level (`PASS_MARK`) to open the next one; finish a game to open the next game.
* **Games 1 & 2** — score = correct ÷ total × 100.
* **Game 3** — building is worth 50 points (minus 10 for each problem found by the Power On test) and troubleshooting
  is worth 50 points (full points on the first try, then 60% / 30% / 10%).
* **Current game score** = average of the best score of each level played.
* **Improvement** — normalized gain (Hake, 1998): `(current − baseline) ÷ (100 − baseline)`, computed by the server.
* **Badges** — First Steps, Part Spotter, Sorting Star, PC Builder, Perfect Score, Fixer, Big Improver, Bitsy Graduate.
* **Post-test** — the same 12 questions, unlocked once every game has been played, to compare with the pre-test.
  Because the pre-test and post-test are the same instrument, their normalized gain (`test_gain` in the learner
  summary export, and the Improvement row on the report page) is the figure to report as learning. The in-game
  "Improvement" compares game scores with the pre-test and is better read as progress inside Bitsy.
* **SUS** — the 10-item System Usability Scale: `( Σ (odd answers − 1) + Σ (5 − even answers) ) × 2.5`.
* **Consent & demographics** — at sign-up every learner agrees to take part and picks an age group,
  school level and prior experience; anyone under 18 also confirms a parent or guardian agreed. The
  consent wording is versioned (`CONSENT_VERSION`) and the answers are included in the CSV exports.
* **Anonymous statistics** — right/wrong answers are logged in the `attempts` table **without a user id**;
  the content manager can view charts and **export every dataset to CSV** (`admin/export.php`).

---

## 4. Offline and 3D notes

* **Three.js is bundled** in `assets/vendor/three.module.min.js`, so the 3D game needs no internet.
  If that file is removed, Bitsy falls back to the jsDelivr CDN.
* The 3D scene (computer lab, desk, power strip, tower, motherboard, parts, plugs, monitor, keyboard and mouse)
  comes from the PC Parts 3D Kit, ported to `assets/js/build3d/pc-kit.js`. Every model is built in code, so there
  is nothing extra to download. Game 3 uses `Lab(true)`, the lab without its props. The lab and desk are merged into a few meshes when the game starts
  (`mergeStatic` in `build3d/render-kit.js`) so they draw quickly. If that module cannot load, the game falls
  back to simple shapes.
* **The parts in Games 1 and 2** are 3D models too (`assets/js/build3d/item-models.js`, shown by
  `assets/js/items3d.js`). The monitor, keyboard, mouse, system unit, motherboard, CPU, cooler, RAM, SSD, hard
  drive, power supply, graphics card, case fan and the HDMI, VGA, power, SATA and 24-pin plugs come from the
  PC Parts 3D Kit; the other devices and cables (printer, microphone, flash drive, speakers, webcam, headphones,
  game controller, scanner, projector, memory card, graphics tablet, barcode reader, DVD drive, and the USB,
  USB-C, DisplayPort, Ethernet and audio cables) were made for Bitsy in the same style. One hidden WebGL canvas
  draws them all, so a page full of cards stays light. A part the content manager adds without a model, a part
  with an uploaded photo, and any browser without WebGL keep the flat pictures from `assets/js/icons.js`.
* **The knowledge checks** (the first check and the final check, `knowledge-check.php`) show each question's
  device, part or cable as its 3D model too, to drag and turn (a finger can still scroll the page up and down over
  it). Screen readers hear "3D picture", never the part's name, so the picture does not give the answer away.
* **The Study corner** (`study.php`) shows every part as the same 3D model, which turns while the mouse is over
  its card. Clicking a card (or pressing Enter on its name) opens the part in the middle of the screen
  (`assets/js/study.js`): the viewer grows out of the card, and the part can be dragged to turn, zoomed with
  the mouse wheel, a two-finger pinch or the + and − buttons, set spinning, and put back with **Reset view**
  (or a double-click). Its notes sit beside it, and **Previous** / **Next** (or the arrow keys) go through every
  part without closing. The X, **Close**, Esc or a click outside closes it, and it shrinks back into the card of
  the part shown last.
* **The admin area** (`admin/`) has the same dark look as the learner side: the background, glass cards,
  dark forms and coloured statistics tiles, with an **Admin** chip next to the logo. Its menu is a side panel on
  the left: the menu button (three lines) at the top left opens it, and the X, Esc or a click outside closes it.
  The pages are grouped (Content, Learners and data, System), the open page is marked, and **Log out** is at the
  bottom. It is a browser popover, so it opens and closes without a script. Above **Log out** is the content
  manager's own profile with a **gear**: a click shows the account options, **Change password** and **Edit your
  name**. Each opens a small pop-up window over the page you are on (`includes/admin-menu.php`,
  `assets/js/admin-menu.js`). Mistakes show inside the window; when it works, the window closes by itself and a
  short message at the bottom of the screen says so, then fades away. You stay logged in, and a new name shows
  in the panel at once. `admin/account.php` answers these windows; it is also the page an admin is kept on while
  the default password is still set, and the page the options open when JavaScript is off. The **People** page lists each
  learner on a row with their initials, username, join date and number of plays, with a search box; **Reset
  password** opens a small window for the new password, and **Delete** asks first. Every part, device and cable is shown as its 3D model too:
  in the **Parts & devices** list, the **Statistics** most-missed list and the **Scenarios** list (each turns
  while the mouse is over its row), and as a big model to drag and turn in the part form (it changes with the
  **Built-in picture**) and the scenario form (it shows the **Faulty part**). The helpers are `item3d_pic()` and
  `items3d_scripts()` in `includes/ui.php`.
* `assets/models/pc.glb` (the previous system-unit model) and `assets/vendor/GLTFLoader.js` are no longer used
  by the game. They are kept for reference and can be deleted.

---

## 5. Security

* Every database query uses **prepared statements**.
* Level results are **verified on the server** — the browser reports only what the learner chose/placed,
  never a ready-made "correct" flag.
* Login is protected by **throttling** (lock-out after repeated failures) and sessions use HttpOnly / Secure / SameSite cookies.
* Sessions **log out automatically** after 60 minutes without activity (`SESSION_IDLE_MINUTES`).
* Sign-up has a **honeypot and a simple sum check** (no per-IP cap, so a whole class behind one school IP is never locked out).
* New passwords are checked by one shared rule (`password_problem()`): at least 8 characters, a letter and a
  number, not a common password, and not containing the username or name. The same rule is used at sign-up,
  in the admin **People** page and when a content manager changes their own password.
* Baseline browser-hardening headers (CSP, `X-Frame-Options`, HSTS over HTTPS, …) are sent on every page.
* Every change made in the admin area is written to an **audit log** (who, what, when, IP), shown on the
  admin **Audit log** page. It is a plain record of the study setup, useful for the write-up.

---

## 6. Project layout

```
index.php, register.php, login.php, logout.php   Landing page, sign-up and login (PHP sessions)
dashboard.php, report.php                        Learner home and progress / final report (same dark look as the home;
                                                 printing the report gives the plain light page)
knowledge-check.php, survey.php                  Pre-test / post-test, and the SUS survey
study.php                                        "Study corner": every part in 3D, with a viewer to turn and zoom it
play.php                                         Loads a game level and its content from MySQL
api/submit.php                                   Verifies and saves a level result, gives badges, returns the report
admin/                                           Content manager: statistics, parts & devices,
                                                 scenarios, data export, people, audit log,
                                                 database, account (same dark look, parts in 3D;
                                                 the account options are pop-ups from the gear)
includes/                                        Config, DB, auth, helpers, shared header/footer
assets/                                          CSS, JS (games), images, 3D model, vendored Three.js
database/bitsy.sql                               Schema + starter content (full, current schema)
database/migrations/                             Numbered schema changes for existing databases
database/migrate.php                             Command-line migration runner
tests/                                           Dependency-free test runner
```

---

## 7. Tests

A small, dependency-free test suite checks the progress and scoring logic (level unlocking, normalized gain,
SUS scoring, the consent rules, the session idle timeout, the password policy, schema migrations and the
Game 3 build check):

```bash
php tests/run.php
```

GitHub Actions (`.github/workflows/ci.yml`) runs the same suite and lints every PHP file on each push and pull request.

---

## 8. Credits

* Three.js — MIT license (bundled in `assets/vendor/`).
* Inter typeface by Rasmus Andersson — SIL Open Font License 1.1 (bundled in `assets/fonts/`, with the license
  in `assets/fonts/Inter-OFL.txt`), so the letters look the same on Windows, Mac, Linux and phones.
* Bitsy icon and mascot (`assets/img/bitsy-icon.png`, the tab icons, and the robot cut out of it in
  `assets/img/bitsy-robot.png`) — supplied by the project team. The old drawn mascot `assets/img/favicon.svg` is kept
  but no longer used.
* Background doodles on the landing page and the learner pages (`assets/img/bg-doodles-light.svg` and
  `bg-doodles-dark.svg`, faint outlines of computer parts in one tile that repeats) — drawn for Bitsy.
* 3D computer models in `assets/js/build3d/pc-kit.js` — the PC Parts 3D Kit supplied for this project,
  ported to an ES module for Three.js r160 (see the notes at the top of that file).
* 3D models of the other devices and cables in Games 1 and 2 (`assets/js/build3d/item-models.js`) — made for Bitsy
  in the style of the PC Parts 3D Kit, using its materials and helpers.
* Previous 3D system-unit model `assets/models/pc.glb` (kept in the repository, no longer used) — based on
  ["Personal Computer"](https://sketchfab.com/3d-models/personal-computer-aa398650fe6e4baa8771c71266d842f4)
  by [CommunicationNode](https://sketchfab.com/Starven38), licensed under
  [CC BY-SA 4.0](http://creativecommons.org/licenses/by-sa/4.0/) (as recorded in the model file itself).
  The copy in Bitsy has extra named parts added, so this adapted model is shared under the same CC BY-SA 4.0 license.

---

CC316 Group 3 — Bitsy.
