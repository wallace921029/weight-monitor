#!/usr/bin/env bash
set -euo pipefail

# Keep in sync with vite.config.ts and backend/src/server.ts
FRONTEND_PORT=23092
BACKEND_PORT=30806

cd "$(dirname "${BASH_SOURCE[0]}")/.."

command -v lsof >/dev/null || {
  echo "缺少 lsof，无法检查端口占用" >&2
  exit 1
}

listeners() {
  lsof -t -iTCP:"$1" -sTCP:LISTEN 2>/dev/null || true
}

free_port() {
  local port=$1 pid parent targets=()
  for pid in $(listeners "$port"); do
    targets+=("$pid")
    # node --watch would otherwise survive and restart the server later
    parent=$(ps -o ppid= -p "$pid" | tr -d ' ')
    if [[ $(ps -o args= -p "$parent") == *"node --watch"* ]]; then
      targets+=("$parent")
    fi
  done
  ((${#targets[@]})) || return 0

  echo "端口 $port 被占用，结束进程：${targets[*]}"
  kill "${targets[@]}" 2>/dev/null || true
  for _ in {1..30}; do
    [[ -z $(listeners "$port") ]] && return 0
    sleep 0.1
  done

  kill -9 "${targets[@]}" 2>/dev/null || true
  sleep 0.2
  if [[ -n $(listeners "$port") ]]; then
    echo "无法释放端口 $port" >&2
    exit 1
  fi
}

[[ -d node_modules ]] || npm install
[[ -d backend/node_modules ]] || npm install --prefix backend

free_port "$BACKEND_PORT"
free_port "$FRONTEND_PORT"

pids=()
cleanup() {
  trap - EXIT INT TERM HUP
  for pid in "${pids[@]}"; do
    kill -- -"$pid" 2>/dev/null || true
  done
  wait
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP

# Job control gives each service its own process group, so cleanup reaches all children
set -m
PORT=$BACKEND_PORT npm run dev:server </dev/null &
pids+=($!)
npm run dev </dev/null &
pids+=($!)

echo "前端：http://localhost:$FRONTEND_PORT"
echo "后端：http://127.0.0.1:$BACKEND_PORT"
echo "按 Ctrl+C 停止"

wait -n
