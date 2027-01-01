#!/bin/zsh
# 双击就能玩：自己开本机网页、打开浏览器。不联外网，不碰孩子的存档。关掉这个窗口就停
cd "$(dirname "$0")" || exit 1
N="$(command -v node)"
for p in /opt/homebrew/bin/node /usr/local/bin/node "$HOME"/.nvm/versions/node/*/bin/node(NOn) "$HOME"/.volta/bin/node; do [ -n "$N" ] && break; [ -x "$p" ] && N="$p"; done
if [ -z "$N" ]; then echo "没找到 Node，打不开。"; read -k1 "?按任意键关掉"; exit 1; fi
clear; exec "$N" feel/serve.mjs 8866 open
