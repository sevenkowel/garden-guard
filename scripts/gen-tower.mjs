// 摆塔（12-26）：node scripts/gen-tower.mjs [第几座…]（约 1 分钟，15 座一起摆）→ public/js/play/tower-lv.js
// 每座塔：第一段一种，第二、三段各两种（每次随机走一种，「两扇门」让孩子自己挑）。随机摆很多次，留下合格里最好的：
//   1 不管前面抽到什么、怎么选，都有路能过（worst） 2 乱走的过不过得去在想要的范围里（越往后越难） 3 只挑最便宜的打（白打）不一定过得去 4 这个地方的新花样真的有用
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import * as C from '../public/js/play/tower-core.js';
const OUT = fileURLToPath(new URL('../public/js/play/tower-lv.js', import.meta.url)); const { floor, max, min, ceil } = Math;
// 每座三段的东西：两边 6 个位置放什么 | 几扇门 | 几只法师
const PLAN = [
  ['S D 2 3 3 4|0|0', 'S D 2 3 3 4|0|0', 'S D 2 3 4 4|0|0'], ['S D 2 2 3 4|0|0', 'S D 2 3 3 4|0|0', 'S D 3 3 4 4|0|0'], ['S D 2 2 3 3|0|0', 'S D D 2 3 4|0|0', 'S S 2 3 4 4|0|0'],
  ['S D K 2 3 4|1|0', 'S D K 3 3 4|2|0', 'S D K 3 3 4|2|0'], ['S D K 2 3 3|2|0', 'S D K 3 3 4|2|0', 'S D K K 3 4|3|0'], ['S D K 2 3 4|2|0', 'S D K K 3 4|3|0', 'S D K 3 4 4|3|0'],
  ['S D B 2 3 4|0|0', 'S D B 3 3 4|0|0', 'S D B K 3 4|1|0'], ['S D B 2 3 3|0|0', 'S D B K 3 4|2|0', 'S D B K 3 4|2|0'], ['S D B K 2 4|2|0', 'S D B B 3 4|0|0', 'S D B K 4 4|2|0'],
  ['S D @S 2 3 4|0|0', 'S D @D 3 3 4|0|0', 'S D @S K 4 4|1|0'], ['S D @D 2 3 4|0|0', 'S @S @D K 3 4|1|0', 'S D @S B 4 4|0|0'], ['S D @S K 3 4|2|0', 'S D @D B 3 4|0|0', '@S @D S K 4 4|2|0'],
  ['S D 2 3 3 4|0|3', 'S D K 3 3 4|1|3', 'S D @S 3 4 4|0|3'], ['S D K 2 3 4|1|3', 'S D @S B 3 4|0|3', 'S D @D K 4 4|2|4'], ['S D @S 2 3 4|0|3', 'S D B K 4 4|2|4', 'S D @S K 4 4|2|4']];
const want = (t, p) => { const m = [0.62, 0.4, 0.3][p] - t * [0.022, 0.018, 0.014][p]; return [max(0.04, m - 0.16), m + 0.1]; }; // 乱走过得去的比例
const GEAR = (t) => { let sw = 0; let sh = 0; return PLAN[t].map((s) => { const it = s.split('|')[0].split(' '); const r = [sw, sh]; sw += it.filter((x) => x === 'S').length; sh += it.filter((x) => x === 'D').length; return [...r, sw, sh]; }); };
if (!isMainThread) {
  const { t, seed, ms } = workerData; const R = C.rng(seed); const ri = (a, b) => a + floor(R() * (b - a + 1)); const pick = (l) => l[floor(R() * l.length)]; const mixed = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = floor(R() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const make = (p) => {
    const [it, dn, mn] = PLAN[t][p].split('|'); const [sw, sh, sw2, sh2] = GEAR(t)[p]; const v = Array(16); const side = mixed([0, 4, 5, 9, 10, 14]); it.split(' ').forEach((x, i) => { v[side[i]] = x; });
    const gate = mixed([1, 3, 6, 8, 11, 13].filter((i) => !/^[KB]$/.test(v[i % 5 === 1 ? i - 1 : i + 1]) || R() < 0.25)).slice(0, +dn); gate.forEach((i) => { v[i] = '#'; });
    const mob = mixed([1, 2, 3, 6, 7, 8, 11, 12, 13].filter((i) => !v[i])); mob.forEach((i, k) => { const mage = k < +mn; const n = pick([0, 1, 1, 1, 2, 2, 3]) + (i > 9 ? ri(0, 1) : 0); const h = (n + 1) * (1 + sw) - ri(0, sw); const a = mage ? ri(1, min(3, 1 + p + floor(R() * 2))) : sh + pick([1, 1, 2, 2, 3]); v[i] = `${h},${a}${mage ? 'm' : ''}`; });
    const goal = p < 2 ? ri(2, 4) : ri(4, 6); for (let k = 0; k < 60; k++) { const h = ri(3, 6) * (1 + sw2) - ri(0, sw2); const a = sh2 + ri(1, 3); if ((ceil(h / (1 + sw2)) - 1) * (a - sh2) === goal && (ceil(h / (1 + sw)) - 1) * (a - sh) > 7) { v[15] = `${h},${a}`; break; } }
    return v[15] ? v.join(' ') : null;
  };
  // 乱走：能动的里随便挑一个；白打：先挑不掉心的、最便宜的
  const walk = (seg, c, cheap) => { let s = C.start(c); for (;;) { let l = C.hits(s).filter((i) => !C.why(seg, s, i)); if (!l.length) return -1; const put = seg.put; if (cheap) { const pr = (i) => (C.isFoe(put[i]) ? C.price(seg, s, i) + 0.2 : put[i].k === 'well' ? 2.5 : 0); l = [l.reduce((a, b) => (pr(b) < pr(a) ? b : a))]; } s = C.act(seg, s, pick(l)); if (s.win) return s.hp; } };
  const strip = (str, f) => ({ put: C.parse(str).map(f) }); const parts = []; const T0 = Date.now(); let tried = 0;
  for (let p = 0; p < 3; p++) {
    const l = []; const [lo, hi] = want(t, p); const [sw, sh] = GEAR(t)[p]; const until = T0 + ms * (p ? (p === 1 ? 0.55 : 1) : 0.18); const base = p ? { hp: 8, sw, sh } : {}; const need = p ? 2 : 1; const prev = parts.map((x) => ({ put: C.parse(x[0].v) }));
    while (Date.now() < until || (l.length < need && Date.now() < T0 + ms * 4)) {
      const v = make(p); if (!v) continue; tried++; const seg = { put: C.parse(v), last: p === 2 }; const mobs = seg.put.map((x, i) => i).filter((i) => seg.put[i].k === 'mob'); const s0 = C.start(base);
      if (mobs.filter((i) => !C.cost(seg, s0, i)).length > 2) continue; const open = C.hits(s0); if (open.filter((i) => C.isFoe(seg.put[i])).length < 2) continue;
      let n = 0; for (let k = 0; k < 40; k++) if (walk(seg, base) >= 0) n++; if (n / 40 < lo - 0.08 || n / 40 > hi + 0.08) continue;
      const b = C.solve(seg, s0).best; if (b < (p < 2 ? 5 : 4) || b > (p < 2 ? 8 : 7)) continue; if (!C.worst(prev, p).every((c) => C.passes(seg, C.start(c)))) continue;
      let m = 0; for (let k = 0; k < 300; k++) if (walk(seg, base) >= 0) m++; const rate = m / 300; if (rate < lo || rate > hi) continue; const cheap = walk(seg, base, true);
      const st = PLAN[t][p]; let use = 0; // 新花样有没有用：炸弹 / 许愿井 / 钥匙拿掉以后，最好的结果要差一些
      if (/B/.test(st)) use += b - C.solve(strip(v, (x) => (x.k === 'bomb' ? { k: 'heart', n: 0 } : x)), s0).best; if (/@/.test(st)) use += b - C.solve(strip(v, (x) => (x.k === 'well' ? { k: 'heart', n: 0 } : x)), s0).best;
      if (/K/.test(st)) { const x = C.solve(strip(v, (q) => (q.k === 'key' ? { k: 'heart', n: 0 } : q)), s0).best; use += min(2, b - x); } if (/[B@K]/.test(st) && use < 1) continue;
      const kinds = new Set(mobs.map((i) => v.split(' ')[i])).size; const sc = min(use, 3) * 0.5 + (cheap < 0 ? 1.4 : cheap < b - 1 ? 0.7 : 0) + kinds * 0.08 - Math.abs(rate - (lo + hi) / 2) * 2; l.push({ v, sc, rate, b, cheap });
    }
    if (l.length < need) { parentPort.postMessage({ t, err: `第 ${p + 1} 段摆不出来（试了 ${tried}）` }); process.exit(0); }
    l.sort((a, b) => b.sc - a.sc); const a = l[0]; const same = (x) => x.v.split(' ').filter((q, i) => q === a.v.split(' ')[i]).length; parts.push(p ? [a, l.slice(1, 40).reduce((x, y) => (y.sc - same(y) * 0.15 > x.sc - same(x) * 0.15 ? y : x))] : [a]);
  }
  parentPort.postMessage({ t, parts, tried });
} else {
  const only = process.argv.slice(2).map(Number); const todo = PLAN.map((_, i) => i).filter((i) => !only.length || only.includes(i + 1)); const old = fs.existsSync(OUT) ? (await import(OUT)).TOWERS : []; const res = [...old]; const MS = +process.env.MS || 24000; let bad = 0;
  const run = (t) => new Promise((ok) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { t, seed: 1226 + t * 97 + (+process.env.SEED || 0), ms: MS } }); w.on('message', (m) => { if (m.err) { bad++; console.log(`✗ 第 ${t + 1} 座 ${m.err}`); return; } res[t] = m.parts.map((p) => p.map((x) => x.v)); console.log(`第 ${String(t + 1).padStart(2)} 座：试了 ${m.tried}；${m.parts.map((p) => p.map((x) => `乱走 ${Math.round(x.rate * 100)}% 最好 ${x.b} 白打 ${x.cheap}`).join(' / ')).join('；')}`); }); w.on('error', (e) => { bad++; console.log('✗', t + 1, e.message); }); w.on('exit', ok); });
  const q = [...todo]; await Promise.all(Array.from({ length: 8 }, async () => { while (q.length) await run(q.shift()); }));
  fs.writeFileSync(OUT, `// 用心闯塔的 15 座塔：scripts/gen-tower.mjs 摆出来的，别手改。一座三段，第二、三段各两种；写法见 tower-core.js 的 parse\nexport const TOWERS = [\n${res.map((t) => `  [${t.map((p) => `[${p.map((x) => `'${x}'`).join(', ')}]`).join(',\n    ')}],`).join('\n')}\n];\n`); console.log(bad ? `✗ ${bad} 座没摆出来` : `写好 ${res.length} 座`); process.exit(bad ? 1 : 0);
}
