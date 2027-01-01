#!/bin/bash
# 一个位子里挨个跑：难度（现在的 / 上一版，三档难度，会玩和手慢；TY=great 换武器）+ 规矩自测
cd "$(dirname "$0")/../.."; O=art-inbox/2027-01-01-kat/tmp
for d in 0 1 2; do for s in 0 2; do L=(); for v in "" 0; do L+=("sword|new|$d|{}|{\"ty\":\"${TY:-katana}\",\"kv\":\"$v\",\"slow\":$s}"); done; N=${N:-60} node feel/sim.mjs "${L[@]}"; done; done > $O/难度.txt 2>&1
{ node scripts/test-dun-weapon.mjs; node scripts/test-dun.mjs 规矩; } > $O/自测.txt 2>&1; echo "自测退出 $?"; tail -5 $O/自测.txt; cat $O/难度.txt | cut -c1-300
