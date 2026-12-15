# Bitsy — Deployment Guide

**Bitsy: An Interactive 3D Web-Based Learning Game on Computer Hardware Basics**
CC316 Group 3

This guide explains how to install, configure, and run Bitsy for study sessions,
classroom use, demonstrations, or online access. Bitsy is a LAMP/XAMPP web
application (PHP + MySQL/MariaDB) and can run in three ways:

| Option | Best for | Public URL | Cost |
|---|---|---|---|
| **A. XAMPP** | Offline computer-lab use | Local only | Free |
| **B. GitHub Codespaces / Dev Container** | Development, remote team access | GitHub-managed | Free tier |
| **C. Cloudflare Tunnel (`cloudflared`)** | Sharing a running copy on the internet | Yes (HTTPS) | Free |

---

## 1. Requirements

| Component | Minimum | Notes |
|---|---|---|
| PHP | 8.0+ (8.2 recommended) | Extensions: `pdo_mysql`, `session`, `mbstring` |
| Database | MySQL 5.7+ / MariaDB 10.4+ | Bundled by XAMPP |
| Web browser | Chrome, Edge, Firefox, Safari | WebGL required for the 3D games |
| Disk | ~50 MB | Plus uploaded part images |
| Internet | Optional | Three.js is bundled; only needed for the CDN fallback |

> **No database server?** Bitsy can also run on **SQLite** for demos and tests
> (see §5.3). This requires PHP's `pdo_sqlite` and `sqlite3` extensions.

---

## 2. Option A — Run on XAMPP (offline)

1. Install **XAMPP** from <https://www.apachefriends.org>.
2. Copy the whole `bitsy` folder into `C:\xampp\htdocs\`, so that
   `C:\xampp\htdocs\bitsy\index.php` exists.
3. Open the **XAMPP Control Panel** and start **Apache** and **MySQL**.
4. Import the database:
   - Go to <http://localhost/phpmyadmin> → **Import** → choose
     `database/bitsy.sql` → **Go**.
   - This creates the `bitsy` database with all starter parts, devices, cables,
     scenarios, and questions.
5. Open <http://localhost/bitsy> in your browser.

**Done.** Log in with the default content-manager account (see §6).

---

## 3. Option B — GitHub Codespaces / Dev Container

The repository ships a dev container (`.devcontainer/`) that installs PHP 8.2
and a MariaDB database, loaded from `database/bitsy.sql` on first start.

**GitHub Codespaces (browser):**
1. On GitHub, select the branch, then **Code → Codespaces → Create codespace**.
2. Wait for the build (a few minutes the first time). Bitsy starts on port
   **8080** and opens in a new tab. If not, open the **Ports** tab and click the
   globe next to port 8080.

**VS Code locally (Docker Desktop + Dev Containers):**
- Open the folder in VS Code → **Reopen in Container**. Bitsy opens at
  <http://localhost:8080>.

The server runs in the terminal that opens with the container
(`.devcontainer/start.sh`); **keep it open**. To restart it manually:

```bash
bash .devcontainer/start.sh
```

If the MariaDB container is unavailable (e.g. a codespace in recovery mode), the
script automatically builds a **SQLite** copy and runs with that instead.

The database keeps its data between restarts of the codespace.

---

## 4. Option C — Share it publicly for free (`cloudflared`)

Use Cloudflare Tunnel to expose a locally running copy (XAMPP or Codespaces) at a
public HTTPS address — **no server, no hosting fee, no port forwarding**.

**Step 1 — Run Bitsy locally** so it answers on a local URL:
- XAMPP: `http://localhost/bitsy`, or
- Codespaces: `http://localhost:8080` (already started by the dev container).

**Step 2 — Install `cloudflared` on the machine running Bitsy.**

*Codespaces / Linux:*
```bash
curl -L https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 -o cloudflared
chmod +x cloudflared
```

*Windows (XAMPP):*
```powershell
winget install --id Cloudflare.cloudflared
```

*macOS:* `brew install cloudflared`

**Step 3 — Open the tunnel** (point it at the URL from Step 1):

```bash
# XAMPP
cloudflared tunnel --url http://localhost/bitsy

# Codespaces / PHP built-in server
cloudflared tunnel --url http://localhost:8080
```

`cloudflared` prints a public URL such as:

```
Your quick Tunnel has been created! Visit it at:
https://random-words-1234.trycloudflare.com
```

Share that link — it works from any device, over HTTPS.

**Important notes**
- The quick-tunnel URL is **random and changes every restart**; it is intended for
  demos, not a permanent site. A stable custom domain requires a named tunnel and a
  domain you own (Cloudflare's tunnel and DNS are still free).
- The tunnel only lives while both **the app** and the **`cloudflared` process**
  stay running. Codespaces also sleep when idle.
- `cloudflared` terminates TLS and forwards to the app over HTTP, so PHP sees a
  non-HTTPS request. To make the app treat the request as HTTPS (Secure session
  cookie + HSTS — see `is_https()` in `includes/functions.php`), set the
  `BITSY_TRUSTED_PROXIES` environment variable to `127.0.0.1` before starting the
  app. This is optional; the site works without it.

**Alternative (Codespaces only, no install):** open the **Ports** tab →
right-click port **8080** → **Port Visibility → Public**, then use the given
`https://<name>-8080.app.github.dev` URL.

---

## 5. Database setup

### 5.1 Import the schema

The full, current schema **and** starter content live in `database/bitsy.sql`.
Import it once via phpMyAdmin (§2) or:

```bash
mysql -u root bitsy < database/bitsy.sql
```

### 5.2 Use your own MySQL credentials

Out of the box Bitsy uses the XAMPP default (`root`, no password). To use a
different host, port, user, or password, copy the example config and edit it:

```bash
cp includes/config.local.php.example includes/config.local.php
```

`includes/config.local.php` is git-ignored, so credentials are never committed.
The same values can be supplied through environment variables:

| Variable | Purpose |
|---|---|
| `BITSY_DB_HOST` | Database host (default `127.0.0.1`) |
| `BITSY_DB_PORT` | Database port (default `3306`) |
| `BITSY_DB_NAME` | Database name (default `bitsy`) |
| `BITSY_DB_USER` | Database user (default `root`) |
| `BITSY_DB_PASS` | Database password (default empty) |
| `BITSY_DSN` | Full PDO DSN; overrides all of the above (e.g. `sqlite:...`) |
| `BITSY_TRUSTED_PROXIES` | Comma-separated proxy IPs allowed to set `X-Forwarded-Proto` |
| `BITSY_DEBUG` | `1` to show technical error details (never on a public server) |

### 5.3 SQLite (no database server required)

Bitsy can run entirely without MySQL, which is useful for demos and automated
tests:

```bash
php database/sqlite.php storage/bitsy.sqlite
BITSY_DSN="sqlite:$PWD/storage/bitsy.sqlite" php -S 0.0.0.0:8080
```

This is exactly the fallback the dev container uses when MariaDB is unavailable.

### 5.4 Keeping the database up to date

Schema changes ship as numbered files in `database/migrations/`. `bitsy.sql` is
always the full, current schema for new installs; migrations upgrade an
**existing** database.

- In the admin area, open **Database → Apply** (nothing shows as pending when up
  to date).
- Or from the command line:

```bash
php database/migrate.php            # apply pending migrations
php database/migrate.php --status   # check only
```

Applied migrations are recorded in `schema_migrations`, so each runs once. MySQL
does not roll DDL back, so the runner stops at the first failure and reports the
file.

---

## 6. Accounts and first login

| Role | Username | Password | Notes |
|---|---|---|---|
| Content manager (admin) | `admin` | `admin123` | Must change the password on first login |
| Learner | — | — | Self-registers via **Sign up free** |

For safety, an admin is kept on the **Your account** page until the default
password is changed. Afterwards, account options are under the **gear** on the
profile at the bottom of the admin side panel.

---

## 7. Verify the installation (smoke test)

1. Open the landing page (`index.php`) — it loads without errors.
2. Sign up a test learner (accept consent, choose demographics).
3. Take the **knowledge check** — 12 questions load.
4. Play one level of **Game 1** — the 3D model appears and can be turned.
5. Log in as `admin` and open **Statistics** — data is present.
6. Open **Data** and download a CSV — export works.

---

## 8. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| "Database connection failed" | MySQL not running / wrong credentials | Start MySQL; check `config.local.php` or env vars |
| Blank page / 500 error | PHP extension missing | Enable `pdo_mysql` (or `pdo_sqlite`) in `php.ini` |
| 3D game shows a friendly message | No WebGL in the browser | Use a WebGL-capable browser/GPU; Games 1–2 still work |
| Codespaces page says "didn't send any data" | Server not running | Run `bash .devcontainer/start.sh` |
| Old pages after an update | Browser cache | Hard-refresh; assets are versioned by `asset_v()` |
| Migrations list shows "pending" on a fresh import | Imported only part of `bitsy.sql` | Re-import the full file, or run `php database/migrate.php` |
| `cloudflared` "cannot execute binary file" | Architecture mismatch | Use the `arm64` build instead of `amd64` |

---

## 9. Security notes (for a public deployment)

- All database queries use **prepared statements**.
- Level results are **verified on the server**; the browser never sends a
  "correct" flag.
- Login uses **throttling** (lock-out after repeated failures); sessions use
  HttpOnly / Secure / SameSite cookies and **auto-logout after 60 minutes of
  inactivity** (`SESSION_IDLE_MINUTES`).
- Sign-up includes a **honeypot** and a simple **sum check** (no per-IP cap, so a
  class behind one school IP is not locked out).
- Passwords follow one shared rule (`password_problem()`): ≥ 8 characters, a
  letter and a number, not a common password, and not containing the username or
  name.
- Baseline browser-hardening headers (CSP with per-request nonces,
  `X-Frame-Options`, HSTS over HTTPS) are sent on every page.
- Every admin change is written to the **audit log** (who, what, when, IP).

**Before any real public deployment:** change the default `admin` password, set
`BITSY_DEBUG` to `0`, keep `config.local.php` out of version control, and serve
over HTTPS (the Cloudflare Tunnel provides this automatically).

---

## 10. Command reference

```bash
# Start (dev container / Codespace)
bash .devcontainer/start.sh

# Build a SQLite database from bitsy.sql
php database/sqlite.php storage/bitsy.sqlite

# Run with SQLite on the PHP built-in server
BITSY_DSN="sqlite:$PWD/storage/bitsy.sqlite" php -S 0.0.0.0:8080

# Apply schema migrations
php database/migrate.php            # apply
php database/migrate.php --status   # check only

# Run the automated test suite
php tests/run.php

# Expose a running copy for free
cloudflared tunnel --url http://localhost:8080
```
