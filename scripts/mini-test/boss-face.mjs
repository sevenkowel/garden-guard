// 大王出手的光盖不盖自己的脸（2027-01-01，主人定：不超过两格，也就是 0.13 秒）：node scripts/mini-test/boss-face.mjs [meadow farm beach mushroom snow orchard volcano night]
// 场上不放植物，画面里的火和光都是大王自己的；大王画完那一刻记下头那一块，整帧画完再比。走着、发怒、残血各量一段。盖得最久的连续 12 格存到 out/boss/face_<地图>.jpg
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createCanvas } from '@napi-rs/canvas'; import { boot, sleep, testState } from './bg-lib.mjs';
const OUT = fileURLToPath(new URL('./out/boss/', import.meta.url)); fs.mkdirSync(OUT, { recursive: true }); const maps = process.argv.slice(2); let bad = 0; const LIMIT = 0.35;
const P = Object.getPrototypeOf(createCanvas(1, 1).getContext('2d')); const base = P.drawImage; const real = new Map(); let main = null; let hit = null; let quiet = false;
const file = (im) => { const s = im?.src; if (typeof s !== 'string') return ''; if (!real.has(s)) { let r = s; try { r = fs.realpathSync(s); } catch { /* 网址 */ } real.set(s, `${path.basename(path.dirname(r))}/${path.basename(r).split('?')[0]}`); } return real.get(s); };
// 别的东西不算光：掉血的数字、说话气泡、出场的大图、从大王前面走过的小怪和它们的血条
const SKIPF = /drawTalk|drawBanner|drawFoeBadges|drawUltBtns|drawStatBtn|drawInfoBtn|drawMoveBtn/; const skip = (c) => quiet && c === main && SKIPF.test(new Error().stack);
for (const k of ['fillText', 'strokeText', 'fill', 'stroke', 'fillRect']) { const f = P[k]; P[k] = function (...a) { return (quiet && this.canvas === main && /Text/.test(k)) || skip(this.canvas) ? undefined : f.apply(this, a); }; }
const who = new WeakMap(); const nameOf = (im) => who.get(im) || file(im); // 游戏把图缩小了存着反复用，缩小的那张也算这张图
// 头那一块：图里有东西的上半截（量一次存着）
const boxes = new Map(); const boxOf = (im, f) => { if (!boxes.has(f)) { /* 量一次 */ const c = createCanvas(100, 100); const g = c.getContext('2d'); base.call(g, im, 0, 0, 100, 100); const d = g.getImageData(0, 0, 100, 100).data; let t = 100; let b = 0; let l = 100; let r = 0; for (let j = 0, q = 3; j < 1e4; j++, q += 4) if (d[q] > 100) { const y = (j / 100) | 0; const x = j % 100; t = Math.min(t, y); b = Math.max(b, y); l = Math.min(l, x); r = Math.max(r, x); } boxes.set(f, [l / 100, t / 100, r / 100, (t + (b - t) * 0.55) / 100]); } return boxes.get(f); };
P.drawImage = function (im, ...a) {
  const f = nameOf(im); if (this.canvas !== main && f && a.length === 4 && !a[0] && !a[1]) who.set(this.canvas, f);
  if (!main || this.canvas !== main) return base.call(this, im, ...a); if (skip(main) || (quiet && /^(zombies|mobs|od)\/(?!boss_)|\/(zombie|mob|foe)_/.test(f))) return undefined; const r = base.call(this, im, ...a); if (!/\/boss_/.test(f)) return r; const t = this.getTransform(); let d = a.length >= 8 ? a.slice(4) : [a[0], a[1], a[2] ?? im.width, a[3] ?? im.height];
  // 走路时大王是切成一条一条画的：按这一条在整张图里的位置，推出整张图画在哪；同一张的几条合成一个头，最后一条画完再记底子
  const cut = a.length >= 8 && (a[2] < im.width * 0.98 || a[3] < im.height * 0.98); if (cut) { const kx = d[2] / a[2]; const ky = d[3] / a[3]; d = [d[0] - a[0] * kx, d[1] - a[1] * ky, im.width * kx, im.height * ky]; } if (Math.abs(d[2] * t.a) < 90) return r; // 血条旁边的小头像不算
  const q = boxOf(im, f); const pt = (u, v) => { const x = d[0] + d[2] * u; const y = d[1] + d[3] * v; return [t.a * x + t.c * y + t.e, t.b * x + t.d * y + t.f]; }; const A = pt(q[0], q[1]); const B = pt(q[2], q[3]); const x = Math.round(Math.min(A[0], B[0])); const y = Math.round(Math.min(A[1], B[1])); const w = Math.round(Math.abs(A[0] - B[0])); const h = Math.round(Math.abs(A[1] - B[1]));
  if (w < 20 || h < 20 || x < 0 || y < 0 || x + w > main.width || y + h > main.height) return r; // 身子还在画面外面
  const same = cut && hit?.cut && hit.f === f && a[1] > hit.sy; const b = same ? hit : { f, x, y, w, h, m: createCanvas(w, h) }; b.cut = cut; b.sy = a[1]; // 接着上一条
  const g = b.m.getContext('2d'); g.setTransform(t.a, t.b, t.c, t.d, t.e - b.x, t.f - b.y); base.call(g, im, ...a); b.px = this.getImageData(b.x, b.y, b.w, b.h).data; g.setTransform(1, 0, 0, 1, 0, 0); b.mask = g.getImageData(0, 0, b.w, b.h).data; hit = b; return r;
};
const m = await boot({ storage: testState(), width: 390, height: 844 }); m.$$('.modal-bg').forEach((x) => x.remove()); const G = m.load('dom/globals.js'); G.location.search = '?nosync'; const win = G.window; const S = m.load('web/store.js'); const { runBattle } = m.load('learn/lib/arena.js');
for (const name of maps.length ? maps : ['meadow', 'farm', 'beach', 'mushroom', 'snow', 'orchard', 'volcano', 'night']) {
  const night = name === 'night'; main = null; runBattle({ deck: ['sunflower'], st: { ...S.battleStatus(S.derive()), night, bonusPicks: 0, map: night ? 'meadow' : name }, onEnd() {} }); for (let i = 0; i < 100 && !win.__battleTest?.ultNow; i++) await sleep(30); const b = win.__battle; const T = win.__battleTest; await sleep(200);
  const go = () => { const st = b.state; if (st.placing) { b.slot(0); return false; } if (st.pendingPicks && m.$('#bt-overlay .bt-opt')) { b.pick(0); return false; } if (st.paused) { (m.$('[data-a="introok"]') || m.$('.modal-bg .m-x') || m.$('.nq [data-quit]') || m.$('#bt-overlay [data-a="foeok"]'))?.click(); return false; } return true; };
  for (let i = 0; i < 200 && !(go() && b.state.clock > 300); i++) { b.run(33); await sleep(4); } T.wipe(); T.spawn('BOSS'); T.tough(1000); await sleep(300); main = m.$$('canvas.game').at(-1)._off; quiet = true;
  let seen = 0; let run = 0; let best = 0; let max = 0; const pics = new Set(); let st = []; let top = []; let who = ''; const poses = new Set();
  for (let i = 0; i < 30 * 36; i++) {
    for (let k = 0; k < 20 && !go(); k++) await sleep(3); b.run(33); hit = null; b.draw(); if (i % 10 === 0) await sleep(1); if (i % 30 === 0) { T.heal(); T.foes(); } if (i === 360) T.tough(0.45); if (i === 720) T.tough(0.4); // 发怒、残血
    if (!hit) { run = 0; continue; } seen++; poses.add(hit.f); who = hit.f.split('_')[1]; const z = main.getContext('2d').getImageData(hit.x, hit.y, hit.w, hit.h).data; let n = 0; let c = 0; for (let q = 0; q < z.length; q += 4) { if (hit.mask[q + 3] < 200) continue; n++; if (Math.abs(z[q] - hit.px[q]) + Math.abs(z[q + 1] - hit.px[q + 1]) + Math.abs(z[q + 2] - hit.px[q + 2]) > 90) c++; }
    const v = n ? c / n : 0; max = Math.max(max, v); run = v > LIMIT ? run + 1 : 0; const o = createCanvas(160, 160); const s = Math.max(hit.w, hit.h) * 1.9; base.call(o.getContext('2d'), main, hit.x + hit.w / 2 - s / 2, hit.y + hit.h * 0.9 - s / 2, s, s, 0, 0, 160, 160); st.push(o); if (st.length > 12) st.shift(); if (run > best) { best = run; top = st.slice(); } else if (!best && v === max) top = st.slice();
  }
  quiet = false; const ms = best * 33; const o = createCanvas(160 * 12, 160); top.forEach((q, j) => base.call(o.getContext('2d'), q, j * 160, 0)); fs.writeFileSync(`${OUT}face_${name}.jpg`, o.toBuffer('image/jpeg', 88)); const fail = ms > 133 || seen < 300 || poses.size < 4; if (fail) bad++;
  console.log(`${fail ? '✗' : '✓'} ${name} ${who}：看了 ${seen} 格、${poses.size} 种姿势，脸最久被盖 ${ms} 毫秒、最多 ${Math.round(max * 100)}%`); main = null; (m.$('[data-a="quit"]') || {}).click?.(); b.stop?.(); m.$$('.modal-bg').forEach((q) => q.remove()); m.$$('.battle, #battle').forEach((q) => q.remove()); win.__battleTest = null; await sleep(30);
}
if (m.errors.length) { console.log(`✗ 报错 ${[...new Set(m.errors)].slice(0, 2).join(' | ')}`); bad++; } m.end(); process.exit(bad ? 1 : 0);
