#!/bin/zsh
# 录一批：把种类写进 tmp/待录.txt（一行一个），轮到位子时按名单录（排队期间还能往里加）
cd "$(dirname "$0")"; for k in "$@"; do grep -qx $k tmp/待录.txt 2>/dev/null || echo $k >> tmp/待录.txt; done
while k=$(head -1 tmp/待录.txt); [ -n "$k" ]; do sed -i '' 1d tmp/待录.txt; case $k in 细量) (cd tmp/p2; node 细量.mjs > 细量.txt 2>&1); tail -3 tmp/p2/细量.txt;; 光*) node 光.mjs ${=k#光} 2>&1 | tail -4;; *) a=(${(z)k}); N=${a[3]:-} node rec2.mjs ${a[1]} ${a[2]:-f1} 2>&1 | tail -6;; esac; done
