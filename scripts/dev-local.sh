#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
UVICORN_BIN="$ROOT_DIR/.venv/bin/uvicorn"
FRONTEND_PORT="${CLEANSET_FRONTEND_PORT:-3000}"
BACKEND_PORT="${CLEANSET_BACKEND_PORT:-8000}"
NODE_BIN="${CLEANSET_NODE_BIN:-node}"

if [ ! -x "$UVICORN_BIN" ]; then
  echo "Backend virtualenv not found: $UVICORN_BIN"
  echo "Install backend dependencies first, then run this command again."
  exit 1
fi

if ! command -v "$NODE_BIN" >/dev/null 2>&1; then
  echo "Node.js not found. Install Node.js 20+ or set CLEANSET_NODE_BIN."
  exit 1
fi

NODE_MAJOR="$("$NODE_BIN" -p "Number(process.versions.node.split('.')[0])" 2>/dev/null || echo 0)"
if [ "$NODE_MAJOR" -lt 20 ]; then
  FALLBACK_NODE="/home/fhinz/.nvm/versions/node/v24.14.0/bin/node"
  if [ -x "$FALLBACK_NODE" ]; then
    NODE_BIN="$FALLBACK_NODE"
  else
    echo "Next.js needs Node.js 20+. Current node is too old."
    echo "Use Node.js 20+ or set CLEANSET_NODE_BIN=/path/to/node."
    exit 1
  fi
fi

cleanup() {
  if [ -n "${BACKEND_PID:-}" ] && kill -0 "$BACKEND_PID" 2>/dev/null; then
    echo
    echo "Stopping backend..."
    kill "$BACKEND_PID" 2>/dev/null || true
    wait "$BACKEND_PID" 2>/dev/null || true
  fi
}

trap cleanup EXIT INT TERM

echo "Starting CleanSet AI"
echo "Backend:  http://127.0.0.1:$BACKEND_PORT"
echo "Frontend: http://localhost:$FRONTEND_PORT"
echo

cd "$BACKEND_DIR"
"$UVICORN_BIN" app.main:app --host 127.0.0.1 --port "$BACKEND_PORT" &
BACKEND_PID=$!

sleep 1
if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
  echo "Backend failed to start."
  wait "$BACKEND_PID"
  exit 1
fi

cd "$ROOT_DIR"
"$NODE_BIN" node_modules/next/dist/bin/next dev -p "$FRONTEND_PORT"
