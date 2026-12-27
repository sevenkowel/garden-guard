// 造桥「看搭法」的备选桥（12-26）：每一关找三座样子不一样的桥，打印出来，再由人配上讲解写进 public/js/play/bridge-plan.js
//   node scripts/gen-bridge-plan.mjs [关,关]（约 1 分钟，MS=每关找几毫秒）。结果在 scripts/mini-test/out/bridge-plan.json
//   稳：比最省的多 1～3 根，最不吃力；换：样子和另外两座差得多；省：找到的里面根数最少。都只用这一关给的材料。std 是标准桥（算星星）该有几根
import { Worker, isMainThread, parentPort } from 'node:worker_threads'; import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { cpus } from 'node:os';
import { T, KINDS, canPut, dec, enc, fits, key, len, over, same, trial } from '../public/js/play/bridge-core.js'; import { LEVELS } from '../public/js/play/bridge-lv.js';
const OUT = new URL('./mini-test/out/bridge-plan.json', import.meta.url); const old = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : []; /* 上次找到的接着用，越跑越好 */ const R = Math.random; const cnt = (B) => KINDS.map((k) => B.filter((b) => b.t === k).length); const id = (t, a, b) => [t, ...[key(a), key(b)].sort()].join('|'); const ids = (B) => B.map((b) => id(b.t, b.a, b.b)).sort();
// 左右照镜子：还在桥里的占几成；交叉：两根木条在半路穿过去
const sym = (L, B) => { if (L.dy) return 0.5; const s = new Set(ids(B)); const f = (p) => [L.g - p[0], p[1]]; return B.filter((b) => s.has(id(b.t, f(b.a), f(b.b)))).length / B.length; };
const cross = (B) => { const o = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); let n = 0; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const p = B[i]; const q = B[j]; if (o(p.a, p.b, q.a) * o(p.a, p.b, q.b) < 0 && o(q.a, q.b, p.a) * o(q.a, q.b, p.b) < 0) n++; } return n; };
function solve(i, ms) {
  const L = LEVELS[i]; const end = Date.now() + ms; const found = new Map(); const pin = (q) => L.pin.some((d) => key(d) === key(q)); const pole = (q) => L.pole.some((d) => key(d) === key(q));
  const fit = (B) => cnt(B).every((n, k) => n <= L.have[k]); const keep = (B) => { if (!fit(B)) return; const k = ids(B).join(' '); if (found.has(k)) return; const r = trial(L, B); if (r.over === 'win' && r.peak < 0.98) found.set(k, { B, n: B.length, peak: r.peak, tidy: sym(L, B) - cross(B) * 0.35 }); };
  const ok = (m) => (B) => { const r = trial(L, B); return r.over === 'win' && r.peak < m; }; keep(dec(L.sol)); for (const q of Object.values(old.find((r) => r.lv === i + 1) || {})) if (q?.sol) keep(dec(q.sol));
  while (Date.now() < end) {
    const road = []; let p = [0, 0]; for (let n = 0; p[0] < L.g && n < 20; n++) { const x = p[0] + Math.min(L.g - p[0], R() < 0.8 ? 2 : 1); const y = x === L.g ? L.dy : Math.max(Math.min(0, L.dy), Math.min(Math.max(0, L.dy), p[1] + (L.dy && R() < 0.5 ? Math.sign(L.dy) : 0))); road.push({ t: 'road', a: p, b: [x, y] }); p = [x, y]; }
    if (road.length > L.have[0] || road.some((b) => !fits(L, 'road', b.a, b.b))) continue; const deck = [...new Map(road.flatMap((b) => [b.a, b.b]).map((q) => [key(q), q])).values()]; const mir = !L.dy && R() < 0.6; const ex = new Map(); const den = 0.1 + R() * 0.3;
    if (L.have[1]) for (let x = 0; x <= L.g; x++) for (let y = -2; y <= L.top; y++) if (R() < den) for (const q of mir ? [[x, y], [L.g - x, y]] : [[x, y]]) if (canPut(L, q) && !deck.some((d) => key(d) === key(q))) ex.set(key(q), q);
    const pts = [...new Map([...deck, ...L.pin, ...ex.values()].map((q) => [key(q), q])).values()]; let B = [...road];
    for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) { const P = pts[a]; const Q = pts[b]; if ((pin(P) && pin(Q)) || B.some((q) => same(q, P, Q))) continue; const l = len(P, Q); if (L.have[2] && (pole(P) || pole(Q)) && l <= T.rope.max) B.push({ t: 'rope', a: P, b: Q }); else if (L.have[1] && l <= T.wood.max && !B.some((q) => over(q, P, Q, 'wood')) && R() < 0.85) B.push({ t: 'wood', a: P, b: Q }); }
    if (B.length > 46) continue; const lim = [0.6, 0.86, 0.98][Math.floor(R() * 3)]; const can = ok(lim); if (!can(B)) continue;
    for (let go = true; go && Date.now() < end + 1500;) { go = false; for (const b of B.filter((q) => q.t !== 'road').sort(() => R() - 0.5)) { const N = B.filter((q) => q !== b); if (can(N)) { B = N; go = true; } } } keep(B);
  }
  const all = [...found.values()]; const m = Math.min(...all.map((q) => q.n)); const top = (l, f) => l.sort((a, b) => f(b) - f(a))[0]; const save = top(all.filter((q) => q.n === m), (q) => q.tidy - q.peak); const sup = (q) => new Set(ids(q.B).filter((s) => !s.startsWith('road'))); const near = (a, b) => { const x = sup(a); const y = sup(b); const c = [...x].filter((s) => y.has(s)).length; return c / Math.max(1, x.size + y.size - c); };
  const mid = all.filter((q) => q.n > m && q.n <= m + 3 && q.peak < 0.86); const firm = top(mid.filter((q) => near(q, save) < 0.85), (q) => q.tidy * 0.6 - q.peak); const swap = firm && top(mid.filter((q) => q !== firm && near(q, save) < 0.7 && near(q, firm) < 0.7), (q) => q.tidy - near(q, save) - near(q, firm) - q.peak * 0.3);
  const safe = top(all.filter((q) => q.peak < 0.86), (q) => -q.n * 10 + q.tidy - q.peak); const out = (q) => q && { n: q.n, have: cnt(q.B).join('/'), peak: +q.peak.toFixed(2), sol: enc(q.B) }; return { lv: i + 1, now: dec(L.sol).length, found: all.length, std: out(safe), firm: out(firm), swap: out(swap), save: out(save) };
}
if (!isMainThread) parentPort.on('message', ([i, ms]) => parentPort.postMessage(solve(i, ms))); else {
  const todo = process.argv[2] ? process.argv[2].split(',').map((n) => n - 1) : LEVELS.map((_, i) => i).slice(1); const got = []; const ms = +process.env.MS || 20000;
  await Promise.all(Array.from({ length: Math.max(2, cpus().length - 2) }, () => new Promise((done) => { const w = new Worker(new URL(import.meta.url)); const next = () => { const i = todo.shift(); if (i == null) { w.terminate(); done(); } else w.postMessage([i, ms]); }; w.on('message', (r) => { got.push(r); next(); }); next(); })));
  got.sort((a, b) => a.lv - b.lv); mkdirSync(new URL('./', OUT), { recursive: true }); writeFileSync(OUT, JSON.stringify([...old.filter((r) => !got.some((g) => g.lv === r.lv)), ...got].sort((a, b) => a.lv - b.lv), null, 1)); const s = (q) => (q ? `${q.n}根(${q.have} ${q.peak})` : '✗ 没有');
  for (const r of got) console.log(`第 ${r.lv} 关 现在 ${r.now} 标准 ${s(r.std)}｜稳 ${s(r.firm)}｜换 ${s(r.swap)}｜省 ${s(r.save)}`);
}
