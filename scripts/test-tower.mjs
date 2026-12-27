// 用心闯塔自测（12-26）：node scripts/test-tower.mjs [每座爬几次]（约 3 秒，在 check.sh 里）。规则、12 种平台奇遇、8 种半路奇遇、15 座塔不管抽到什么都走得通
import * as C from '../public/js/play/tower-core.js'; import { TOWERS } from '../public/js/play/tower-lv.js';
let bad = 0; const ok = (c, t) => { if (!c) { bad++; console.log('✗', t); } }; const N = +process.argv[2] || 40;
const seg = (v, last) => ({ put: C.parse(v), last }); const S0 = seg('S 2,1 2,2 5,3m D 4 # 9,3 6,1 K B 3,2 4,2 3,2 @S 9,4');
{ // 规则
  let s = C.start(); ok(C.cost(S0, s, 1) === 1 && C.cost(S0, { ...s, sw: 1 }, 1) === 0 && C.cost(S0, { ...s, sh: 9 }, 1) === 1, '掉几颗心：剑多砍一份，盾最少还疼 1 颗'); ok(C.cost(S0, s, 3) === 12 && C.cost(S0, { ...s, sh: 2 }, 3) === 12, '盾挡不住法师'); ok(C.why(S0, s, 3) === 'hp' && !C.act(S0, s, 3), '要掉的心不够就不能打'); ok(!C.act(S0, s, 0), '怪挡着，后面的拿不到'); s = C.act(S0, s, 1); ok(s.hp === 9 && C.canReach(s, 0), '打倒了就拿得到'); s = C.act(S0, s, 0); ok(s.sw === 1, '拿到剑'); ok(C.why(S0, s, 6) === 'key' || !C.canReach(s, 6), '没钥匙开不了门'); ok(C.path(s, 2).length === 3, `走过去的路 ${C.path(s, 2).length} 步`);
  const f = { ...C.start(), free: 1 }; ok(C.price(S0, f, 1) === 0 && C.price(S0, f, 15) > 0, '护身符白打小怪，看门的不算'); ok(C.act(S0, f, 1).free === 0, '护身符用一次'); ok(C.act(S0, { ...C.start(), bomb: 1 }, 1, true).hp === 10 && !C.act(S0, { ...C.start(), bomb: 1, left: 1 << 15 }, 15, true), '樱桃响炮炸小怪，炸不了看门的');
  const r = C.rest(S0, C.start({ hp: 2 })); ok(r.hp === 6 && r.sw === 1 && r.sh === 1 && r.miss === 2, '上平台补心、补漏拿的'); ok(C.starOf(4) === 3 && C.starOf(2) === 2 && C.starOf(1) === 1, '星星');
  for (const [k, e] of Object.entries(C.EVS)) { const a = C.after({ hp: 8, sw: 2, sh: 2, free: 0, bomb: 0, king: 0 }, e.o[0]); ok(a.hp >= C.KEEP && a.hp <= C.CAP && a.sh >= 1, `${k} 选完还有心`); ok(e.o.length === 2 && e.say.length <= 12, `${k} 两样选一样`); }
}
const seenE = {}; const seenM = {}; let climbs = 0; const hearts = []; let stuck = 0;
TOWERS.forEach((t, ti) => {
  const P = t.map((l, p) => l.map((v) => seg(v, p === 2))); ok(P.length === 3 && P[1].length === 2 && P[2].length === 2, `第 ${ti + 1} 座段数`); ok(t.flat().every((v) => v.split(' ').length === 16), `第 ${ti + 1} 座格子数`);
  const g = (x) => x.put.reduce((a, q) => a + (q.k === 'sword' ? 1 : q.k === 'shield' ? 100 : 0), 0); ok(g(P[1][0]) === g(P[1][1]) && g(P[2][0]) === g(P[2][1]), `第 ${ti + 1} 座两条路给的剑盾一样多`);
  for (const p of [0, 1, 2]) for (const x of P[p]) for (const c of C.worst([P[0][0], P[1][0], P[2][0]], p)) ok(C.passes(x, C.start(c)), `第 ${ti + 1} 座第 ${p + 1} 段 ${JSON.stringify(c)} 走不通`);
  for (let n = 0; n < N; n++) { const R = C.rng(ti * 1000 + n); const seed = n ? Math.floor(R() * 1e9) : ti + 1; let c = {}; let way = Math.floor(R() * 2); const seen = []; climbs++;
    for (let p = 0; p < 3; p++) {
      const sg = P[p][p ? way : 0]; let s = C.start(c); const plan = C.midPlan(seed, p); let k = 0; let first = C.solve(sg, s).first;
      ok(first != null, `第 ${ti + 1} 座 ${p + 1} 段一开始就走不通（${n}）`); if (first == null) return;
      while (!s.win) { const i = C.solve(sg, s); if (i.best < 0) { ok(false, `第 ${ti + 1} 座走到一半不通了`); return; } s = C.act(sg, s, i.first % 100, i.first >= 100); k++;
        if (!s.win && !s.mid && k === plan.at) { const b0 = C.solve(sg, s).best; const e = plan.k.find((q) => C.midDo(q, sg, s)); if (e) { s = C.midDo(e, sg, s).s; seenM[e] = (seenM[e] || 0) + 1; const b1 = C.solve(sg, s).best; ok(b1 >= b0, `半路 ${e} 以后反而更差（${b0} → ${b1}）`); } } }
      if (p === 2) { hearts.push(s.hp); break; } const b = C.rest(sg, s); const e = C.pickEvent(seed, p, b, P[p + 1], seen); seen.push(e); seenE[e] = (seenE[e] || 0) + 1; const o = C.EVS[e].o.filter((x) => C.afford(b.hp, x)); const x = o[Math.floor(R() * o.length)]; ok(o.length && b.keys === 0, '选得了'); c = C.after(b, x); way = x.way ?? Math.floor(R() * 2);
    } }
});
ok(Object.keys(seenE).length === 12, `平台奇遇只碰到 ${Object.keys(seenE).length} 种`); ok(Object.keys(seenM).length === 8, `半路奇遇只碰到 ${Object.keys(seenM).length} 种：${Object.keys(seenM)}`); void stuck;
const avg = hearts.reduce((a, b) => a + b, 0) / hearts.length; console.log(`平台 ${JSON.stringify(seenE)} 半路 ${JSON.stringify(seenM)}`); console.log(bad ? `✗ ${bad} 项没过` : `15 座塔爬了 ${climbs} 次都到顶，走得最好时平均剩 ${avg.toFixed(1)} 颗心`); process.exit(bad ? 1 : 0);
