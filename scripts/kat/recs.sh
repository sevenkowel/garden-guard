#!/bin/bash
# 一个位子里挨个录：scripts/kat/recs.sh "名字|参数|秒" …；一直连着点攻击，不死。默认只留一只打不死的怪，等它站起来再打一整套（逐帧看用），LIVE=1 是真打一群；CHECK=1 只查写法不录
EA='const h=g.h;h.hp=h.max;g.input={mx:0,my:0};'
[ -z "$LIVE" ] && EA+='if(i==0){h.x=250;h.y=50;h.face=1;g._w=0}const f0=g.foes.find(q=>!q.dead);if(f0){if(g.foes.length>1)g.foes.splice(0,g.foes.length,f0);f0.hp=f0.max;f0.armor=0;f0.y=50;f0.cd=9;const go=/^a[1-9]/.test(h.act);const last=h.act=="a"+g.wk.T.acts.length;if(go){g._w=0;if(!last&&i%3==0)V.press("atk")}else{g._w++;if(f0.st!="air"&&f0.st!="down"&&f0.st!="up"){if(f0.st!="move"){f0.st="move";f0.act=""}f0.z=0;f0.inv=0;if(h.x>330){h.x=250;f0.x=380}if(g._w>34){f0.x=h.x+88;h.face=1;if(g._w>40&&i%3==0)V.press("atk")}}}}'
[ -n "$LIVE" ] && EA+='if(i==0){h.x=430;h.face=1}for(const q of g.foes)if(!q._r){q._r=1;if(q.x<h.x)q.x=Math.min(h.x*2-q.x,h.x+330)}const f=g.foes.filter(q=>!q.dead).sort((a,b)=>Math.abs(a.x-h.x)-Math.abs(b.x-h.x))[0];if(f&&(Math.abs(f.x-h.x)>105||Math.abs(f.y-h.y)>14)&&!h.act){g.input={mx:Math.abs(f.x-h.x)>105?Math.sign(f.x-h.x):0,my:Math.abs(f.y-h.y)>14?Math.sign(f.y-h.y):0}}else if(f&&i%5==0)V.press("atk")'
EA+=';(window.__m||=[]).push([V.info().view.map(q=>q*1).concat(V.info().U),g.combo,g.hold>0?1:0,h.act])' # 量手感用：镜头偏了多少、连击数、停没停、哪一下（feel.py 读）
[ -n "$CHECK" ] && { node -e 'new Function("i","V","g",process.argv[1]);console.log("写法没问题")' "$EA"; exit; }
for s in "$@"; do IFS='|' read -r n q t <<<"$s"; HAND=1 EVERY=${EVERY:-1} WAIT=${WAIT:-1200} EACH="$EA" node feel/rec.mjs "$n" "$q" "$t" </dev/null 2>&1 | cut -c1-600 | grep -v "^ *at \|^$" | head -12; done
