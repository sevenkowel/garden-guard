#!/bin/bash
# 四种剑各录一段原速录像（走排队跑；先开试手感屋子，PORT 默认 8867）：scripts/kat/show4.sh [太刀 巨剑 …] → rec/四_<名字>.mp4
#   顺序：打两套普攻 → 往右跑、掉头往回跑 → 跳两次 → 挨打 → 打飞 → 闪身 → 后跳；怪打不死
cd "$(dirname "$0")/../.."
EA='const h=g.h;h.hp=h.max;h.inv=0;g.input={mx:0,my:0};g.lock=[0,1400];if(i==0){h.x=420;h.y=55;h.face=1}const f=g.foes.find(q=>!q.dead);if(f){if(g.foes.length>1)g.foes.splice(0,g.foes.length,f);f.hp=f.max;f.armor=99;f.cd=9;f.y=55;f.z=0;if(f.st!="move"){f.st="move";f.act=""}f.x=i<400?h.x+88:1380}'
EA+=';if(i>30&&i<360&&i%3==0)V.press("atk");if(i>=430&&i<520){g.input={mx:1,my:0};h.run=1}if(i>=520&&i<610){g.input={mx:-1,my:0};h.run=1}if(i==650||i==710)V.press("jump");if(i==780)g.hurtMe(5,-1,false);if(i==850)g.hurtMe(5,-1,true);if(i==1010)V.press("dodge");if(i==1070)V.press("back")'
[ -n "$CHECK" ] && { node -e 'new Function("i","V","g",process.argv[1]);console.log("写法没问题")' "$EA"; exit; }
for n in "${@:-太刀 巨剑 钝器 光剑}"; do for k in $n; do case $k in 太刀) t=katana;; 巨剑) t=great;; 钝器) t=mace;; 光剑) t=ext;; esac; PORT=${PORT:-8867} HAND=1 EVERY=1 WAIT=1500 EACH="$EA" node feel/rec.mjs "四_$k" "cls=sword&diff=0&boss=0&ty=$t&reg=b" 19 </dev/null 2>&1 | cut -c1-400 | head -12; done; done
