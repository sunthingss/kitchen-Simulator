#!/usr/bin/env bash

# 启动前端开发服务器 (端口 3002) 和 WebSocket 服务器 (端口 3001)
# 使用：第一次运行先赋予可执行权限 -> chmod +x start.sh
#      之后直接运行 -> ./start.sh

set -euo pipefail

PROJECT_DIR="/Users/mac/Downloads/淘淘的餐厅"
FRONTEND_PORT=3002
WS_PORT=3001

cd "$PROJECT_DIR"

echo "检查端口占用..."
for port in "$FRONTEND_PORT" "$WS_PORT"; do
  if lsof -ti:"$port" >/dev/null 2>&1; then
    echo "警告: 端口 $port 已被占用。如需释放请自行结束对应进程。"
  fi
done

echo "启动前端 (端口 $FRONTEND_PORT) 与 WebSocket (端口 $WS_PORT)..."
npm run dev:all



