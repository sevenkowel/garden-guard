#!/usr/bin/env bash
# 把网页版前端（public/js + public/styles.css）同步进小程序 miniprogram/web/
# 小程序用迷你 DOM（miniprogram/dom/）运行这份代码，所以网页版改了什么，小程序跟着就有
# 用法：./scripts/sync-core.sh          同步
#       ./scripts/sync-core.sh --check  只检查是否一致（不一致就报错）
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
[[ -d "$ROOT/miniprogram" ]] || exit 0

build() {
  local out="$1"
  mkdir -p "$out"
  node "$ROOT/scripts/sync-web.mjs" "$ROOT/public" "$out"
}

# 青青世界（分包 dig）：玩法和画面原样复制，网页外壳 web.js 不要
dig() { local out="$1" f; rm -rf "$out"; mkdir -p "$out"; for f in "$ROOT"/public/js/dig/*.js; do [[ "$f" == */web.js ]] || { echo "// ⚠️ 自动生成：从 public/js/dig 复制过来，不要在这里改"; cat "$f"; } > "$out/$(basename "$f")"; done; rm -f "$out/web.js"; }

if [[ "${1:-}" == "--check" ]]; then
  TMP="$(mktemp -d)"; build "$TMP" >/dev/null
  mv "$TMP/__learn" "$TMP.learn"; mv "$TMP/__play" "$TMP.play"; mv "$TMP/__cls" "$TMP.cls"; mv "$TMP/__tale" "$TMP.tale"; mv "$TMP/__evo" "$TMP.evo"; mv "$TMP/__dun" "$TMP.dun"; dig "$TMP.dig"
  if diff -rq "$TMP" "$ROOT/miniprogram/web" >/dev/null 2>&1 && diff -rq "$TMP.learn" "$ROOT/miniprogram/learn/lib" >/dev/null 2>&1 && diff -rq "$TMP.play" "$ROOT/miniprogram/play/lib" >/dev/null 2>&1 && diff -rq "$TMP.cls" "$ROOT/miniprogram/cls/lib" >/dev/null 2>&1 && diff -rq "$TMP.tale" "$ROOT/miniprogram/tale/lib" >/dev/null 2>&1 && diff -rq "$TMP.evo" "$ROOT/miniprogram/evo/lib" >/dev/null 2>&1 && diff -rq "$TMP.dun" "$ROOT/miniprogram/dun/lib" >/dev/null 2>&1 && diff -rq "$TMP.dig" "$ROOT/miniprogram/dig/lib" >/dev/null 2>&1; then echo "✓ 小程序里的网页代码和 public/ 一致"; rm -rf "$TMP" "$TMP.learn" "$TMP.play" "$TMP.cls" "$TMP.tale" "$TMP.evo" "$TMP.dun" "$TMP.dig"; exit 0; fi
  echo "✗ 小程序里的网页代码过期了，请运行 ./scripts/sync-core.sh"; rm -rf "$TMP" "$TMP.learn" "$TMP.play" "$TMP.cls" "$TMP.tale" "$TMP.evo" "$TMP.dun" "$TMP.dig"; exit 1
fi
rm -rf "$ROOT/miniprogram/web"
build "$ROOT/miniprogram/web"
# 课堂内容（分包 learn）
rm -rf "$ROOT/miniprogram/learn/lib"; mkdir -p "$ROOT/miniprogram/learn"
mv "$ROOT/miniprogram/web/__learn" "$ROOT/miniprogram/learn/lib"
# 小游戏屋（分包 play）
rm -rf "$ROOT/miniprogram/play/lib"; mkdir -p "$ROOT/miniprogram/play"
mv "$ROOT/miniprogram/web/__play" "$ROOT/miniprogram/play/lib"
# 小节课（分包 cls）
rm -rf "$ROOT/miniprogram/cls/lib"; mkdir -p "$ROOT/miniprogram/cls"
mv "$ROOT/miniprogram/web/__cls" "$ROOT/miniprogram/cls/lib"
# 木剑传说（分包 tale）
rm -rf "$ROOT/miniprogram/tale/lib"; mkdir -p "$ROOT/miniprogram/tale"
mv "$ROOT/miniprogram/web/__tale" "$ROOT/miniprogram/tale/lib"
# 万象进化（分包 evo）
rm -rf "$ROOT/miniprogram/evo/lib"; mkdir -p "$ROOT/miniprogram/evo"
mv "$ROOT/miniprogram/web/__evo" "$ROOT/miniprogram/evo/lib"
# 新地下城（分包 dun）
rm -rf "$ROOT/miniprogram/dun/lib"; mkdir -p "$ROOT/miniprogram/dun"
mv "$ROOT/miniprogram/web/__dun" "$ROOT/miniprogram/dun/lib"
dig "$ROOT/miniprogram/dig/lib"
node "$ROOT/scripts/gen-tree-wxml.mjs" >/dev/null
echo "✓ 已同步网页代码到 miniprogram/web/"
