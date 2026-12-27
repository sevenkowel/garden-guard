// 造桥出关（12-26）：每一关先由程序自己搭一座过得去、又省材料的桥，再按它用掉的多少定给孩子几根。node scripts/gen-bridge.mjs [关…]（10 个核一起，全部约 40 秒）
//   写进 public/js/play/bridge-lv.js。改了规则（bridge-core.js）要重跑，再跑 node scripts/test-bridge.mjs
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { readFileSync, writeFileSync, existsSync } from 'node:fs'; import { cpus } from 'node:os';
import { T, canPut, enc, fits, key, len, over, same, trial } from '../public/js/play/bridge-core.js';
// wall：左右墙上的金钉子离路面几格；pole：岸边高柱子多高；rock：河里的石头；use：这关让用的绳子、最多几根木棍；top：桥面以上最多搭多高
const D = (g, o = {}) => ({ g, dy: 0, deep: 3, rock: [], pole: [], wl: [-1, -2], wr: [-1, -2], ...o });
export const SPEC = [
  D(2, { wl: [], wr: [], tip: '按住金色钉子，拖到对岸的钉子' }), D(3, { tip: '底下撑一根，桥就不会塌' }), D(5, { tip: '两边都撑一撑' }), D(5, { wr: [], tip: '右边墙上没有钉子，换个办法撑' }), D(6, { tip: '三角形不会歪，四边形一压就歪' }),
  D(5, { dy: 1, tip: '对岸高一点，路要斜着上去' }), D(5, { deep: 1, wl: [], wr: [], tip: '水太高，底下搭不了，往上面搭' }), D(6, { wl: [-1], wr: [], tip: '只有左边一颗钉子能借力' }), D(7, { dy: -1, tip: '下坡了，车会冲得快一点' }), D(8, { tip: '大桥！三角形一个接一个' }),
  D(4, { deep: 5, wl: [], wr: [], pole: [[0, 3], [4, 3]], wood: 0, tip: '绳子只能拉，从高处把桥吊住' }), D(6, { deep: 5, wl: [], wr: [], pole: [[0, 3], [6, 3]], wood: 1, tip: '两边的绳子一起使劲' }), D(5, { deep: 5, wl: [], wr: [-1], pole: [[0, 2]], wood: 3, tip: '左边吊，右边撑' }), D(7, { deep: 5, wl: [], wr: [], pole: [[0, 2], [7, 2]], wood: 5, tip: '柱子矮了，中间够不着，接一个三角形' }), D(6, { deep: 5, dy: 1, wl: [], wr: [], pole: [[0, 3], [6, 3]], wood: 3, tip: '对岸高一点，两根柱子一样高' }),
  D(7, { deep: 5, wl: [-1], wr: [], pole: [[7, 3]], wood: 5, tip: '左边撑，右边吊' }), D(8, { deep: 5, rock: [[4, -2]], wl: [], wr: [], wood: 9, rope: 0, tip: '河中间有块大石头，借它一下' }), D(8, { deep: 5, wl: [], wr: [], pole: [[0, 3], [8, 3]], wood: 6, tip: '吊不到的地方，用三角形接上' }), D(8, { deep: 5, dy: -1, wl: [-1], wr: [], pole: [[0, 3], [8, 2]], wood: 7, tip: '又宽又斜，绳子和木棍都用上' }), D(9, { deep: 5, wl: [-1], wr: [-1], pole: [[0, 3], [9, 3]], wood: 8, tip: '沙漠大桥！能吊的吊，能撑的撑' }),
];
const build = (s, i) => ({ g: s.g, dy: s.dy, deep: s.deep, car: Math.floor(i / 10), top: Math.max(2, ...s.pole.map((p) => p[1])), rock: s.rock, pole: s.pole, pin: [[0, 0], [s.g, s.dy], ...s.wl.map((y) => [0, y]), ...s.wr.map((y) => [s.g, y + s.dy]), ...s.pole, ...s.rock], tip: s.tip });
function solve(i, ms) {
  const s = SPEC[i]; const L = build(s, i); const R = Math.random; const end = Date.now() + ms; let best = null; const pick = (l) => l[Math.floor(R() * l.length)]; const cost = (B) => B.reduce((n, b) => n + (b.t === 'road' ? 1.2 : 1), 0); const rope = s.rope ?? (s.pole.length ? 9 : 0); const wood = s.wood ?? 20;
  const ok = (B) => { const r = trial(L, B); return r.over === 'win' && r.peak < 0.86; };
  while (Date.now() < end) {
    // 路：从左岸一段一段铺到右岸，高低慢慢过渡
    const road = []; let p = [0, 0]; for (let n = 0; p[0] < s.g && n < 20; n++) { const dx = Math.min(s.g - p[0], R() < 0.75 ? 2 : 1); const x = p[0] + dx; const y = x === s.g ? s.dy : Math.max(Math.min(0, s.dy), Math.min(Math.max(0, s.dy), p[1] + (s.dy && R() < 0.5 ? Math.sign(s.dy) : 0))); const q = [x, y]; road.push({ t: 'road', a: p, b: q }); p = q; }
    if (road.some((b) => !fits(L, 'road', b.a, b.b))) continue; const deck = [...new Map(road.flatMap((b) => [b.a, b.b]).map((q) => [key(q), q])).values()];
    // 随便撒几个节点，把能连的都连上，再一根一根抽掉，抽到不能再抽
    const ex = []; if (wood) for (let x = 0; x <= s.g; x++) for (let y = -2; y <= 2; y++) { const q = [x, y]; if (canPut(L, q) && !deck.some((d) => key(d) === key(q)) && R() < 0.34) ex.push(q); } const pts = [...new Map([...deck, ...L.pin, ...ex].map((q) => [key(q), q])).values()]; let B = [...road]; const isPin = (q) => L.pin.some((d) => key(d) === key(q));
    for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) { const P = pts[a]; const Q = pts[b]; if ((isPin(P) && isPin(Q)) || B.some((q) => same(q, P, Q))) continue; const l = len(P, Q); const top = s.pole.some((d) => key(d) === key(P) || key(d) === key(Q)); if (rope && top && l <= T.rope.max) B.push({ t: 'rope', a: P, b: Q }); else if (wood && l <= T.wood.max && !B.some((q) => over(q, P, Q, 'wood')) && R() < 0.85) B.push({ t: 'wood', a: P, b: Q }); }
    if (B.length > 46 || !ok(B)) continue;
    for (let go = true, n = 0; go && n < 3; n++) { go = false; for (const b of B.filter((q) => q.t !== 'road').sort(() => R() - 0.5)) { const N = B.filter((q) => q !== b); if (ok(N)) { B = N; go = true; } } if (Date.now() > end + 2500) break; }
    if (B.filter((b) => b.t === 'wood').length > wood || B.filter((b) => b.t === 'rope').length > rope) continue; if (s.pole.length && !B.some((b) => b.t === 'rope')) continue; if (!best || cost(B) < cost(best)) best = B;
  }
  return { i, L, best };
}
if (!isMainThread) { parentPort.on('message', ([i, ms]) => parentPort.postMessage(solve(i, ms))); } else {
  const out = new URL('../public/js/play/bridge-lv.js', import.meta.url); const want = process.argv.slice(2).map((n) => n - 1); const todo = want.length ? want : SPEC.map((_, i) => i); const ms = +process.env.MS || 14000; const got = {};
  if (want.length && existsSync(out)) for (const [i, l] of (await import(`${out}?${Date.now()}`)).LEVELS.entries()) got[i] = l;
  await Promise.all(Array.from({ length: Math.max(2, cpus().length - 2) }, () => new Promise((done) => { const w = new Worker(new URL(import.meta.url), { workerData }); const next = () => { const i = todo.shift(); if (i == null) { w.terminate(); done(); } else w.postMessage([i, ms]); }; w.on('message', ({ i, L, best }) => { if (!best) console.log(`✗ 第 ${i + 1} 关没搭出来`); else { const n = (t) => best.filter((b) => b.t === t).length; const s = SPEC[i]; const wood = i < 1 ? 0 : n('wood') + (i % 10 === 9 ? 3 : 2); const roads = Math.max(n('road') + 1, i % 10 < 4 ? s.g : 0); got[i] = { ...L, have: [roads, wood, n('rope') ? n('rope') + 1 : 0], sol: enc(best) }; console.log(`第 ${i + 1} 关 沟 ${s.g} 高差 ${s.dy}：路 ${n('road')} 木 ${n('wood')} 绳 ${n('rope')}，最吃力 ${trial(L, best).peak.toFixed(2)}`); } next(); }); next(); })));
  const list = SPEC.map((_, i) => got[i]).filter(Boolean); if (list.length === SPEC.length) writeFileSync(out, `// 造桥的关（scripts/gen-bridge.mjs 出的，别手改）：have 是 [路板, 木棍, 绳子] 各给几根，sol 是程序自己搭的一座过得去的桥\nexport const LEVELS = [\n${list.map((l) => `  ${JSON.stringify(l)},`).join('\n')}\n];\n`); else console.log('有的关没搭出来，没写文件');
}
