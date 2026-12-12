#!/usr/bin/env bash
# Starts Bitsy on port 8080 once the database is ready (run by the dev container when you open it).
cd "$(dirname "$0")/.." || exit 1

if php -r 'exit(@fsockopen("127.0.0.1", 8080) ? 0 : 1);'; then
  echo "Bitsy is already running on port 8080. Open the Ports tab and click the globe next to 8080."
  exit 0
fi

echo "Waiting for the database..."
for _ in $(seq 1 90); do
  if php -r 'require "includes/config.php"; try { new PDO("mysql:host=" . DB_HOST . ";port=" . DB_PORT . ";dbname=" . DB_NAME, DB_USER, DB_PASS); exit(0); } catch (Exception $e) { exit(1); }'; then
    break
  fi
  sleep 2
done

echo ""
echo "Bitsy is running on port 8080."
echo "It should open in a new tab. If not: open the Ports tab and click the globe next to port 8080."
echo "Log in as admin / admin123 (content manager), or register a learner account."
echo "Keep this terminal open; press Ctrl+C to stop the server."
echo ""
exec php -S 0.0.0.0:8080
