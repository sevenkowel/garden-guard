// 小芽大进化的规则自测（约 2 秒，在 check.sh 里）：翻牌、锁定、回血、绝招、怪和 Boss 都来过、数字没算坏。node scripts/test-evo.mjs
import { makeRun, LINES, MOBS, BIG, nextAt, heroOf } from '../public/js/evo/core.js'; import fs from 'node:fs'; import { steer } from './mini-test/evo-bot.mjs';
let bad = 0; const ok = (c, t) => { if (!c) { bad++; console.log('✗', t); } }; const has = (n) => fs.existsSync(new URL(`../public/sprites/${n}.webp`, import.meta.url));
for (const l of Object.keys(LINES)) for (let q = 0; q < 4; q++) { const h = heroOf(l, q); ok(has(h.img) && has(h.b), `缺图 ${h.img} ${h.b}`); }
for (const [k, d] of [...Object.entries(MOBS), ...Object.entries(BIG)]) ok(has(d.walk || d.img) && (!d.b || has(d.b)), `缺图 ${k}`);
const fine = (g) => [g.x, g.y, g.hp, g.kills, g.ult, ...g.mobs.flatMap((m) => [m.x, m.y, m.hp])].every(Number.isFinite); const seen = new Set(); let kinds = 0;
for (const [seed, early] of [[1, 1], [2, 0], [3, 1]]) {
  const g = makeRun({ seed, vw: 400, vh: 780, pack: { heart: 1, card: 1 } }); let j = [0, 0]; let first = true; let lastLock = false;
  for (let i = 0; i < 26000 && !g.over; i++) {
    if (g.offer) { const f = g.offer; if (f.ask === 'card') { ok(f.cards.length === (first ? 4 : 3) || g.cardUp >= 0 && f.cards.length === 4, `牌数 ${f.cards.length}`); first = false; ok(f.cards.every((c) => c.hero && has(c.hero.img)), '牌上有人'); const b = f.cards.findIndex((c) => c.q > g.hero.q); const t = g.t; g.step(33, 1, 0); ok(g.t === t, '挑牌的时候要停住'); g.pick(g.hero.l ? b : 0); } else { g.lock(!!early); lastLock = !!early; } continue; }
    if (i % 6 === 0) j = steer(g); g.hp = Math.max(g.hp, 2); /* 不让它死，走完整局 */ if (g.ult >= g.need && g.mobs.length > 10) { g.useUlt(); ok(g.ult < g.need, '绝招放完要清零'); } g.step(33, ...j); for (const m of g.mobs) seen.add(m.k); g.ev.length = 0; if (i % 50 === 0) ok(fine(g), `${seed} 号局 ${Math.round(g.t)} 秒数字坏了`); if (bad > 8) break;
  }
  ok(g.over === 'win', `${seed} 号局没打完：${g.over} ${Math.round(g.t)} 秒`); ok(g.kills > 1000, `打倒太少 ${g.kills}`); ok(!lastLock || g.locked && g.mul() > 1.5, '锁定以后攻击要涨'); ok(nextAt(g.kills) > g.kills, '下一次进化');
}
for (const k of Object.keys(MOBS).concat(Object.keys(BIG))) { kinds++; ok(seen.has(k), `这只怪从来没出来过：${k}`); }
console.log(bad ? `✗ ${bad} 处` : `✓ 三局都打得完，${kinds} 种怪都来过，图都在`); process.exit(bad ? 1 : 0);
