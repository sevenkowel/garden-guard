#!/usr/bin/env bash
# 把网页版前端（public/js + public/styles.css）同步进小程序 miniprogram/web/ 和各个分包的 lib/
# 小程序用迷你 DOM（miniprogram/dom/）运行这份代码，所以网页版改了什么，小程序跟着就有
# 用法：./scripts/sync-core.sh          同步（内容没变的文件不重写，少写硬盘）
#       ./scripts/sync-core.sh --check  只检查是否一致（不一致就报错，什么都不写）
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
[[ -d "$ROOT/miniprogram" ]] || exit 0

if [[ "${1:-}" == "--check" ]]; then
  if SYNC_CHECK=1 node "$ROOT/scripts/sync-web.mjs" "$ROOT/public" "$ROOT/miniprogram"; then echo "✓ 小程序里的网页代码和 public/ 一致"; exit 0; fi
  echo "✗ 小程序里的网页代码过期了，请运行 ./scripts/sync-core.sh"; exit 1
fi
node "$ROOT/scripts/sync-web.mjs" "$ROOT/public" "$ROOT/miniprogram"
node "$ROOT/scripts/gen-tree-wxml.mjs" >/dev/null
echo "✓ 已同步网页代码到 miniprogram/web/"
