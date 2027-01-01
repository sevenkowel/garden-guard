// 看怪和植物在真局里动起来什么样（2027-01-01）：node scripts/mini-test/foe-look.mjs <存成什么名字> <地图> <怪,怪,…> <植物,植物,…>
// 每只怪从路口走进来、挨打、转弯、倒下；植物蓄力、出手、收回。OLD=1 换回老样子再录一遍（同一串随机数，同一局）；SEC=几秒（默认 9）；FAST=1 不录像，只出拼图；AWAKE=1 植物都觉醒；FULL=1 另存 5 张整屏（手机真实清晰度）-full.jpg；HIT=1 怪一直站在射程里挨打（看特效）；PLANT=1 植物的胶片每帧都排（一格 33 毫秒、四行，配 HIT=1 看一整下出手）；CHEST=1 中途在同一处掉两个宝箱、再点开
// 出：mini-test/out/foe/<名字>-new|old.mp4（手机真实清晰度的画面，30 帧）、-foe.jpg 每只怪一条胶片、-plant.jpg 每株植物一条胶片（一格 66 毫秒，放大两倍）；掉了宝箱另出 -chest.jpg：每次一行，连着 8 格（一格 33 毫秒，第 1 格是掉之前）
import { boot, sleep, testState } from './bg-lib.mjs';
import { film } from '../film.mjs';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs'; import { createCanvas } from '@napi-rs/canvas';
const OUT = fileURLToPath(new URL('./out/foe/', import.meta.url)); fs.mkdirSync(OUT, { recursive: true });
const [name = 'a', map = 'meadow', foes = 'normal,bat', plants = 'pea,star'] = process.argv.slice(2); const old = !!process.env.OLD; const SEC = +(process.env.SEC || 9); const tag = `${name}-${old ? 'old' : 'new'}`;
const m = await boot({ storage: testState() });
m.$$('.modal-bg').forEach((x) => x.remove()); m.load('dom/globals.js').location.search = '?nosync'; const win = m.load('dom/globals.js').window;
const A = m.load('learn/lib/foe-art.js'); if (old) for (const t of [A.FOES, A.PLANTS]) for (const k of Object.keys(t)) delete t[k];
const S = m.load('web/store.js'); const { runBattle } = m.load('learn/lib/arena.js'); const deck = plants.split(','); const F = foes.split(',');
const AR = m.load('web/art.js'); const P = m.load('learn/lib/foe-pose.js'); const { sprite } = m.load('web/battle.js'); const all = () => [...F.flatMap(P.foeUrls), ...deck.flatMap(P.plantUrls), ...(process.env.AWAKE ? deck.flatMap((k) => ['a', 'c', 'b', 'r'].map((q) => AR.awakenUrl(k, q))) : [])]; all().forEach((u) => sprite(u));
runBattle({ deck: [...new Set(deck)].slice(0, 8), st: { ...S.battleStatus(S.derive()), night: false, bonusPicks: 0, map }, onEnd: () => {} });
for (let i = 0; i < 100 && !win.__battleTest?.ultNow; i++) await sleep(50);
const b = win.__battle; const T = win.__battleTest; await sleep(300);
const go = () => { const st = b.state; if (st.placing) { b.slot(0); return false; } if (st.pendingPicks && m.$('#bt-overlay .bt-opt')) { b.pick(0); return false; } if (st.paused) { (m.$('[data-a="introok"]') || m.$('#bt-overlay [data-a="foeok"]') || m.$('.nq [data-quit]') || m.$('.modal-bg .m-x'))?.click?.(); return false; } return true; };
for (let i = 0; i < 200 && !(go() && b.state.clock > 300); i++) { b.run(33); await sleep(8); }
for (let i = 0; i < 100 && !all().every((u) => sprite(u)); i++) await sleep(50);
let seed = 7; const R0 = Math.random; Math.random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const order = T.slots().map((q, i) => [q.y, i]).sort((x, y) => x[0] - y[0]).map((q) => q[1]).filter((_, i) => i % 2); T.wipe(); deck.forEach((k, i) => { T.put(order[i], k); if (process.env.AWAKE) T.awake(order[i]); }); b.run(100); T.heal(); if (process.env.HIT) deck.forEach((_, i) => T.pin(order[i], F[i % F.length], 2, 0.16));
F.forEach((k) => T.spawn(k)); const D = T.dims(); const SL = T.slots(); const cv = () => m.$$('canvas.game').at(-1);
const draw = () => { const n0 = Date.now; Date.now = () => n0() + 1e5; b.draw(); Date.now = n0; };
const C = 150; const N = Math.floor(SEC * 1000 / 66); const keepN = Math.min(N, 96); const cols = 16; const pr = process.env.PLANT ? 4 : 2; const rows = Math.ceil(keepN / cols);
const sf = createCanvas(cols * C, F.length * rows * C); const xf = sf.getContext('2d'); const sp = createCanvas(cols * C, deck.length * pr * C); const xp = sp.getContext('2d');
const v = process.env.FAST ? null : film({ out: `${OUT}${tag}.mp4`, fps: 30, args: ['-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18'] });
const last = {}; let k = 0; const full = []; const chests = []; let had = 0; let prev = null; const copy = (c) => { const o = createCanvas(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); return o; };
for (let f = 0; f < SEC * 30; f++) {
  for (let q = 0; q < 20 && !go(); q++) await sleep(5); if (process.env.CHEST) { const [x, y] = SL[order[0]] ? [SL[order[0]].x * D.unit, SL[order[0]].y * D.unit] : [D.w / 2, D.h / 2]; if (f === 40) { T.loot2(x / D.w, y / D.h, 'gold'); T.loot2((x + D.unit * 0.12) / D.w, (y + D.unit * 0.06) / D.h, 'white'); } if (f === 90) for (const [a, q] of T.loot()) { chests.push({ x: a, y: q, c: [prev] }); T.tapLoot(a, q); } } b.run(33); if (f % 6 === 0) await sleep(2); draw(); const src = cv()._off; const r = src.width / D.w;
  if (v) await v.add(src.toBuffer('image/jpeg', 92)); if (process.env.FULL && f % 48 === 40 && full.length < 5) { const c = createCanvas(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0); full.push(c); }
  const L = T.loot(); if (L.length > had && chests.length < 6) { const [x, y] = L.at(-1); chests.push({ x, y, c: prev ? [prev] : [] }); } had = L.length; prev = copy(src); for (const q of chests) if (q.c.length < 8) q.c.push(prev);
  if ((pr > 2 || f % 2 === 0) && k < keepN) {
    F.forEach((t, i) => { const z = T.foes2?.()[i]; if (z) last[i] = z; const q = last[i]; if (!q) return; const w = D.unit * 0.3; const cx = Math.max(w / 2, Math.min(D.w - w / 2, q[0])); const cy = q[1] - w * 0.32 + (src.height / r - D.h) / 2; xf.drawImage(src, (cx - w / 2) * r, (cy - w / 2) * r, w * r, w * r, (k % cols) * C, (i * rows + ((k / cols) | 0)) * C, C, C); });
    if (k >= 20 && k < 20 + cols * pr) deck.forEach((_, i) => { const q = SL[order[i]]; const w = D.unit * 0.3; const cx = Math.max(w / 2, Math.min(D.w - w / 2, q.x * D.unit)); const cy = q.y * D.unit + (src.height / r - D.h) / 2; const j = k - 20; xp.drawImage(src, (cx - w / 2) * r, (cy - w / 2) * r, w * r, w * r, (j % cols) * C, (i * pr + ((j / cols) | 0)) * C, C, C); });
    k++;
  }
}
if (full.length) { const c = createCanvas(full[0].width * full.length, full[0].height); full.forEach((q, i) => c.getContext('2d').drawImage(q, i * q.width, 0)); fs.writeFileSync(`${OUT}${tag}-full.jpg`, c.toBuffer('image/jpeg', 90)); }
if (chests.length) {
  const S = 330; const c = createCanvas(S * 8, S * chests.length); const g = c.getContext('2d'); const r = prev.width / D.w; const w = D.unit * 1.1;
  chests.forEach((q, i) => q.c.forEach((o, j) => { const cx = Math.max(w / 2, Math.min(D.w - w / 2, q.x)); const cy = Math.max(w / 2, q.y - D.unit * 0.1 + (o.height / r - D.h) / 2); g.drawImage(o, (cx - w / 2) * r, (cy - w / 2) * r, w * r, w * r, j * S + 1, i * S + 1, S - 2, S - 2); })); fs.writeFileSync(`${OUT}${tag}-chest.jpg`, c.toBuffer('image/jpeg', 92));
}
Math.random = R0; if (v) await v.end(); fs.writeFileSync(`${OUT}${tag}-foe.jpg`, sf.toBuffer('image/jpeg', 90)); fs.writeFileSync(`${OUT}${tag}-plant.jpg`, sp.toBuffer('image/jpeg', 90));
console.log(tag, D, '画出错', b.frames()[1], [...new Set(m.errors)].slice(0, 3).join(' | ')); m.end(); process.exit(0);
