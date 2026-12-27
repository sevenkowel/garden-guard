// 造桥自测（约 3 秒，在 check.sh 里）：每一关程序自己的桥过得去、给的材料够搭、一根没搭好也塌得了（只铺路过不去），关和关不一样
import { LEVELS } from '../public/js/play/bridge-lv.js'; import { PLANS } from '../public/js/play/bridge-plan.js'; import { canPut, dec, feel, fits, KINDS, key, len, makeSim, over, same, trial } from '../public/js/play/bridge-core.js';
let bad = 0; const no = (s) => { console.log('✗', s); bad++; }; const ids = new Set();
LEVELS.forEach((L, i) => {
  const n = i + 1; const B = dec(L.sol); const c = KINDS.map((k) => B.filter((b) => b.t === k).length); const r = trial(L, B); if (r.over !== 'win') no(`第 ${n} 关：标准桥过不去（${r.over}）`); if (r.peak > 0.9) no(`第 ${n} 关：标准桥太悬，最吃力的一根用了 ${Math.round(r.peak * 100)}%`);
  c.forEach((q, k) => { if (q > L.have[k]) no(`第 ${n} 关：${KINDS[k]} 不够用`); if (!q && L.have[k] && k === 2) no(`第 ${n} 关：给了绳子却用不上`); });
  for (const b of B) { if (!(L.pin.some((q) => key(q) === key(b.a)) || canPut(L, b.a)) || !fits(L, b.t, b.a, b.b)) no(`第 ${n} 关：${b.t} ${b.a}→${b.b} 手指放不出来`); if (len(b.a, b.b) < 0.9) no(`第 ${n} 关：太短`); if (B.some((q) => q !== b && same(q, b.a, b.b))) no(`第 ${n} 关：放重了`); if (B.some((q) => q !== b && over(q, b.a, b.b, b.t))) no(`第 ${n} 关：两根叠在一起，手指放不出来`); }
  if (n > 1) { const f = trial(L, B.filter((b) => b.t === 'road')); if (f.over === 'win') no(`第 ${n} 关：只铺路就能过`); } const id = JSON.stringify([L.g, L.dy, L.pin]); if (ids.has(id)) no(`第 ${n} 关和前面的一样`); ids.add(id); if (L.tip.length > 20) no(`第 ${n} 关：提示太长`);
});
// 看搭法：三种都过得去、材料够、手指放得出来、样子不一样；最省的真的比另外两种少，也不比标准桥多；讲解里说的「绳子、橙的、蓝的、三角形」桥里真的有
const shape = (B) => B.map((b) => [b.t, ...[key(b.a), key(b.b)].sort()].join('|')).sort().join(' ');
LEVELS.forEach((L, i) => {
  const n = i + 1; const P = PLANS[n]; if (n === 1) { if (P) no('第 1 关不用看搭法'); return; } if (P?.length !== 3) { no(`第 ${n} 关：没有三种搭法`); return; } const Bs = P.map((p) => dec(p[3])); if (new Set(Bs.map(shape)).size < 3) no(`第 ${n} 关：有两种搭法一样`);
  if (Bs[2].length >= Math.min(Bs[0].length, Bs[1].length) || Bs[2].length > L.sol.split(' ').length) no(`第 ${n} 关：「最省的」不是最省`);
  Bs.forEach((B, k) => {
    const [name, why, tip] = P[k]; const at = `第 ${n} 关「${name}」`; const r = trial(L, B); if (r.over !== 'win' || r.peak > 0.98) no(`${at}：过不去（${r.over} ${r.peak.toFixed(2)}）`); KINDS.forEach((t, q) => { if (B.filter((b) => b.t === t).length > L.have[q]) no(`${at}：${t} 不够用`); });
    for (const b of B) { if (!(L.pin.some((q) => key(q) === key(b.a)) || canPut(L, b.a)) || !fits(L, b.t, b.a, b.b) || !(L.pin.some((q) => key(q) === key(b.b)) || canPut(L, b.b))) no(`${at}：${b.t} ${b.a}→${b.b} 放不出来`); if (B.some((q) => q !== b && same(q, b.a, b.b))) no(`${at}：放重了`); if (B.some((q) => q !== b && over(q, b.a, b.b, b.t))) no(`${at}：两根叠在一起，手指放不出来`); }
    const f = feel(L, B); const has = (s) => B.some((b, j) => b.t === 'wood' && f[j] === s); if (/绳/.test(why) && !B.some((b) => b.t === 'rope')) no(`${at}：说了绳子，桥里没有`); if (/橙/.test(why) && !has(-1)) no(`${at}：说了橙的，没有木棍在顶`); if (/蓝/.test(why) && !f.includes(1)) no(`${at}：说了蓝的，没有在拉的`); if (B.some((b, j) => b.t === 'rope' && f[j] < 0)) no(`${at}：绳子不会顶`);
    if (name.length > 6 || why.length > 38 || tip.length > 18) no(`${at}：讲解太长（${name.length} ${why.length} ${tip.length}）`);
  });
});
// 钉在长木头中间也要牢（12-27 用户录屏：第 2 关，木棍顶在两格长的路板正中间，一开车就掉）；只有一头钉着的照样会掉；不许叠着放
{ const L = LEVELS[1]; const T = (s) => trial(L, dec(s)); const v = T('0,0,0,2,0 0,2,0,3,0 1,1,0,0,-2 1,2,0,3,-2'); if (v.over !== 'win' || v.peak > 0.6) no(`顶在长路板中间的木棍没撑住（${v.over} ${v.peak.toFixed(2)}）`);
  const S = makeSim(L, dec('0,0,0,2,0 0,2,0,3,0 1,1,0,0,-2 1,2,0,3,-2')); while (!S.over) { S.step(); const n = S.N.get('1,0'); const a = S.N.get('0,0'); const c = S.N.get('2,0'); if (Math.hypot(n.x - (a.x + c.x) / 2, n.y - (a.y + c.y) / 2) > 0.05) { no('木棍从长路板中间脱开了'); break; } }
  const X = makeSim(L, dec('0,0,0,1,0 0,1,0,3,0 1,0,-1,1,-1')); for (let i = 0; i < 90; i++) X.step(); if (X.N.get('1,-1').y > -1.5) no('悬空的木棍该垂下去'); const r = dec('0,0,0,2,0')[0]; if (!over(r, [1, 0], [3, 0], 'road') || !over(r, [0, 0], [1, 0], 'wood') || over(r, [2, 0], [3, 0], 'road') || over(r, [1, 0], [0, -2], 'wood')) no('叠没叠着认错了'); }
if (!bad) console.log(`✓ 造桥 ${LEVELS.length} 关：标准桥都过得去，只铺路都会塌，材料都够；三种搭法都过得去，讲解对得上`); process.exitCode = bad ? 1 : 0;
