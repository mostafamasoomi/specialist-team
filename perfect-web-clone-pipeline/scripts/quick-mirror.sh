#!/usr/bin/env bash
# quick-mirror: wget mirror + serve on :3099 for rapid visual-fidelity check
# Usage: ./quick-mirror.sh <url>
set -euo pipefail
TARGET_URL="${1:?Usage: $0 <url>}"
BASENAME=$(basename "$TARGET_URL" | sed 's|/$||')
OUTDIR="/tmp/mirror-$(date +%Y%m%d%H%M)-${BASENAME}"
PORT="${2:-3099}"

echo "=== Mirroring $TARGET_URL ==="
mkdir -p "$OUTDIR"
wget -q --recursive --page-requisites --convert-links --adjust-extension --no-parent --span-hosts --wait=0.2 --random-wait \
  -e robots=off "$TARGET_URL" -P "$OUTDIR" 2>&1 || true

SIZEDIR=$(find "$OUTDIR" -mindepth 1 -maxdepth 1 -type d -name '*' | head -1) || SIZEDIR="$OUTDIR"
echo "Mirrored: $SIZEDIR ($(du -sh "$SIZEDIR" | cut -f1))"

echo "=== Starting HTTP server on :$PORT ==="
cd "$SIZEDIR"
python3 -m http.server "$PORT" --bind 0.0.0.0 &
SERVER_PID=$!
sleep 1
curl -sfI "http://127.0.0.1:$PORT/" >/dev/null && echo "✅ Server ready at http://127.0.0.1:$PORT/" || echo "⚠️ Server started but root returned non-200"
echo "Server PID: $SERVER_PID — kill it later with: kill $SERVER_PID"
