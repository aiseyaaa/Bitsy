#!/usr/bin/env bash
# Starts Bitsy on port 8080 (run by the dev container when you open it; you can also run it yourself:
#   bash .devcontainer/start.sh
# It uses the MariaDB container when it is there. If no MariaDB answers (for example in a
# codespace that opened in recovery mode), it builds a local SQLite copy of the database instead.
cd "$(dirname "$0")/.." || exit 1

if ! command -v php > /dev/null; then
  echo "PHP is not installed in this container. Rebuild it: Ctrl+Shift+P -> Codespaces: Rebuild Container."
  exit 1
fi

if php -r 'exit(@fsockopen("127.0.0.1", 8080) ? 0 : 1);'; then
  echo "Something is already running on port 8080 (probably Bitsy). Open the Ports tab and click the globe next to 8080."
  echo "To restart it, stop the other server first (Ctrl+C in its terminal)."
  exit 0
fi

mysql_ok() {
  php -r 'if (!extension_loaded("pdo_mysql")) exit(1); require "includes/config.php"; try { new PDO("mysql:host=" . DB_HOST . ";port=" . DB_PORT . ";dbname=" . DB_NAME, DB_USER, DB_PASS); exit(0); } catch (Exception $e) { exit(1); }' 2> /dev/null
}

echo "Waiting for the database..."
db=""
for _ in $(seq 1 30); do
  if mysql_ok; then db="mariadb"; break; fi
  sleep 2
done

if [ -z "$db" ]; then
  if ! php -r 'exit(extension_loaded("pdo_sqlite") ? 0 : 1);'; then
    echo "No database: MariaDB does not answer and PHP has no SQLite driver. Rebuild the container."
    exit 1
  fi
  file=".devcontainer/data/bitsy.sqlite"
  mkdir -p .devcontainer/data
  if [ ! -f "$file" ]; then
    php database/sqlite.php "$file" || { rm -f "$file"; exit 1; }
  fi
  export BITSY_DSN="sqlite:$PWD/$file"
  db="sqlite"
fi

echo ""
if [ "$db" = "mariadb" ]; then
  echo "Database: MariaDB."
else
  echo "Database: MariaDB is not available, so Bitsy uses a local SQLite file ($file)."
fi
echo "Bitsy is running on port 8080."
echo "It should open in a new tab. If not: open the Ports tab and click the globe next to port 8080."
echo "Log in as admin / admin123 (content manager), or register a learner account."
echo "Keep this terminal open; press Ctrl+C to stop the server."
echo ""
# The router lets the browser keep scripts, fonts and the 3D library between pages instead of
# downloading them again on every game (see .devcontainer/router.php).
exec php -S 0.0.0.0:8080 .devcontainer/router.php
