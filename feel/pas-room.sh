#!/bin/bash
# 手机试新被动的屋子（三个职业）：把现在的版本复制一份固定的，从那一份开，主人玩的时候改代码不受影响。feel/pas-room.sh [端口]
#   文件夹 art-inbox/2027-01-02-被动/试玩屋/（不提交）；进程号记在 试玩屋/pid。整份换新：先看 试玩屋/log.txt 最后一行几点有人在玩，过了 10 分钟再跑一遍
set -e; cd "$(dirname "$0")/.."; PT=${1:-8872}; D=art-inbox/2027-01-02-被动/试玩屋; N=$D/$(date +%m%d-%H%M%S); mkdir -p "$N/public" "$N/feel"
for f in public/*; do case $f in */_mock|*/vendor) ;; *) cp -cR "$f" "$N/public/";; esac; done
cp feel/pas-room.html "$N/feel/index.html"; cp feel/pas-room.js feel/lab.js feel/safe.js feel/serve.mjs "$N/feel/"
# 先看代码能不能接上（少一个名字整个游戏都打不开，2027-01-01 出过），接不上就不换，旧的那份照开
(cd "$N" && node --input-type=module -e 'for (const f of ["view", "cls"]) await import(`${process.cwd()}/public/js/dun/${f}.js`).catch((e) => { if (e instanceof SyntaxError) { console.error("✗ 代码接不上，没有换：", e.message); process.exit(1); } });') || { rm -rf "$N"; exit 1; }
was=$(cat $D/pid 2>/dev/null || true); [ -n "$was" ] && ps -o command= -p "$was" | grep -q "serve.mjs $PT" && kill "$was" && sleep .5
nohup node "$N/feel/serve.mjs" "$PT" > $D/log.txt 2>&1 < /dev/null & echo $! > $D/pid; sleep 1; cat $D/log.txt; git rev-parse --short HEAD > "$N/版本.txt"
for o in "$D"/[0-9]*-*; do [ "$o" = "$N" ] || rm -rf "$o"; done
