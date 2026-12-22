#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
PORT="${PORT:-4173}"
echo "Starting Personal portfolio at http://localhost:$PORT"
(sleep 1 && open "http://localhost:$PORT") >/dev/null 2>&1 || true
exec python3 -m http.server "$PORT"
