#!/bin/bash
# 草图屋：把三种剑的骨架小人装进一份单独的副本里看（8867 是主人在试的，别往那边装）。scripts/kat/room3.sh 装 → art-inbox/2027-01-01-kat/屋/；scripts/kat/room3.sh 开 → 端口 8868，录完用 关
cd "$(dirname "$0")/../.."; W="$PWD/art-inbox/2027-01-01-kat/屋"; P="$W/serve.pid"
case "$1" in
 装) mkdir -p "$W/public/sprites/dun"; rm -rf "$W/feel" "$W/public/js"; cp -R feel "$W/feel"; cp -R "${JS:-public/js}" "$W/public/js"
   for f in public/*; do n=$(basename "$f"); case $n in js|sprites) ;; *) ln -sfn "$PWD/$f" "$W/public/$n";; esac; done
   for f in public/sprites/*; do n=$(basename "$f"); [ "$n" = dun ] || ln -sfn "$PWD/$f" "$W/public/sprites/$n"; done
   for f in public/sprites/dun/*; do ln -sfn "$PWD/$f" "$W/public/sprites/dun/$(basename "$f")"; done
   KATOUT="$W/public" python3 -W ignore scripts/kat/ship.py 装 小人 g m l;;
 开) (cd "$W" && { nohup node feel/serve.mjs 8868 > serve.log 2>&1 & echo $! > "$P"; }); sleep 1; curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8868/;;
 关) kill "$(cat "$P")" && rm "$P";;
esac
