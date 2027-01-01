#!/bin/sh
# 几版一起套真家伙、拼成一张看：scripts/kat/wearall.sh 输出名 版[:格,格] …  → tmp/合_<输出名>.png（一版一版往下接）
o=$1; shift; T=art-inbox/2027-01-01-kat/tmp; for a; do v=${a%%:*}; i=全; case $a in *:*) i=${a#*:};; esac; (python3 -W ignore scripts/kat/take.py $v $i > $T/log_$v.txt 2>&1 || tail -3 $T/log_$v.txt) & done; wait
python3 - $T $o "$@" <<'P'
import sys, re; from PIL import Image; from pathlib import Path
T, o, *vs = sys.argv[1:]; A = []
for v in vs:
    v = v.split(':')[0]; n = re.search(r'(\d+) 页', Path(f'{T}/log_{v}.txt').read_text()); A += [Image.open(f'{T}/套_{v}_{k}.png') for k in range(int(n[1]) if n else 0)]
S = Image.new('RGB', (2000, sum(a.height + 8 for a in A))); y = 0
for a in A: S.paste(a, (0, y)); y += a.height + 8
S.save(f'{T}/合_{o}.png'); print(S.size)
P
