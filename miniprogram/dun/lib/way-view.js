// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 三个职业各自的打法怎么画（12-31，试手感用；规则在 way.js）。没开新打法时什么都不画
//   剑客、枪手脚下、头上什么都不放（主人 12-31 定）：剑客攒满的那一下，一道亮光沿着剑刃滑过去加一声轻响，就一次；枪手轮到重枪时枪口亮一点（左轮红橙，别的枪还是紫的），打出去就没了
//   格斗家脚下还有一排小点（小、淡、在脚的下面）：亮的是接上的招
//   成了的那一下三个职业不一样：剑「叮」的一颗白星加金火星、短促两震；拳是贴地推出去的一圈金色气浪、长长一震；枪是枪口多一大口火、打中炸开、往后一顶（跳开的那发红火，打中几发轮到的那发小一档），四把枪两种都是红橙色，火和子弹由 rev-view.js、big-view.js 画，子弹还是各种武器自己的；没有紫色的火
import { quakeHand } from './snd.js';
const { min, max, hypot, sin, cos, random, PI, abs, floor } = Math; const cl = (v, a = 0, b = 1) => max(a, min(b, v)); const eo = (u) => 1 - (1 - cl(u)) ** 3;
export const WAY_IMG = { sword: ['fx_way_parry'], fist: ['way_marks', 'fx_way_ring'], gun: ['fx_way_imp'] };
export const wayImg = (cls, stat) => (stat?.way ? WAY_IMG[cls] || [] : []);
export function makeWayView(V) {
  const { c, img, ok, sx, sy, bit, dust, kick, rumble, snd, num, shards, cvs, J, calm } = V; let fx = []; let pop = []; let fullT = 9; let ripeT = 9; let T = 0; let shakeT = 9; let gun = 0; let dim = null;
  const S = () => V.g?.way;
  // 一张图切几格，按时间换格
  const inks = {}; const ink = (n, col) => { const im = img(n); if (!ok(im)) return im; if (!inks[n]) { const [cv, q] = cvs(im.width, im.height); q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = col; q.fillRect(0, 0, im.width, im.height); cv.vio = 1; inks[n] = cv; } return inks[n]; };
  const cells = (n, cols, rows, f, x, y, w, a = 1, o = {}) => { const im = o.tint ? ink(n, o.tint) : img(n); if (!ok(im) || a <= 0.01) return false; const cw = im.width / cols; const ch = im.height / rows; const h = (w * ch) / cw; c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(o.flip ? -1 : 1, o.sy || 1); c.globalAlpha = min(1, a); c.drawImage(im, (f % cols) * cw, floor(f / cols) * ch, cw, ch, -w * (o.ax ?? 0.5), -h * (o.ay ?? 0.5), w, h); c.restore(); return true; };
  // 格斗家脚下的小点：空的是同一张图压成灰白
  const mark = (x, y, w, on, a) => { const im = img('way_marks'); if (!ok(im)) return; if (!on && !dim) { const [cv, q] = cvs(im.width, im.height); q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(214,222,236,.95)'; q.fillRect(0, 0, im.width, im.height); dim = cv; } c.globalAlpha = a; c.drawImage(on ? im : dim, x - w / 2, y - w / 2, w, w); c.globalAlpha = 1; };
  // 一团小光
  const dot = (X, Y, r, a, b) => { const G = c.createRadialGradient(X, Y, 0, X, Y, r); G.addColorStop(0, `rgba(255,255,255,${a})`); G.addColorStop(0.4, `rgba(${b},${a * 0.7})`); G.addColorStop(1, `rgba(${b},0)`); c.fillStyle = G; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill(); };
  const star = (X, Y, r, a) => { dot(X, Y, r * 0.8, a * 0.8, '150,205,255'); c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); for (let i = 0; i < 8; i++) { const q = (i * PI) / 4; const k = i % 2 ? r * 0.13 : i % 4 ? r : r * 0.72; c.lineTo(X + cos(q) * k, Y + sin(q) * k); } c.fill(); };
  const EV = {
    full() { fullT = -0.1; snd('sheath', { rate: 1.5, vol: 0.6 }); },
    /* 满势没花掉：人收回来以后剑上再闪一下 */ kept() { fullT = -0.42; },
    /* 满势蓄满了，可以松手了：剑尖亮一颗大星，叮一声，手里震两下 */ ripe() { ripeT = 0; fullT = 9; snd('perfect', { rate: 1.5, vol: 0.75 }); quakeHand([[46, 40], [20, 0]]); V.flash(calm() ? 0.03 : 0.07); },
    parry(e) { const x = e.x + e.face * 8; fx.push({ n: 'fx_way_parry', cols: 4, rows: 1, x, y: e.y + 5, z: e.z, w: 158, d: 0.3, t: 0, flip: e.face < 0, mid: 1 }); V.clear?.(); snd('clang', { rate: 1.18 }); snd('perfect', { rate: 1.35, vol: 0.8 }); quakeHand([[42, 70], [16, 0]]); V.flash(calm() ? 0.06 : 0.16); V.punch(0.045); kick(-e.face * 0.7, -0.15, 0.9); num('弹开', e.x - e.face * 20, e.y, 142, 23, '#eaf4ff', 1); for (let i = 0; i < 12; i++) bit('spark', x, e.y + 4, e.z, e.face * (90 + random() * 330), (random() - 0.25) * 330, 0.32, 1.7 + random() * 1.6, i % 3 ? '#ffd77a' : '#ffffff', 620); dust(e.x - e.face * 70, e.y, 60, 4); },
    free() { fullT = ripeT = 9; snd('leap', { rate: 1.2 }); quakeHand([[30, 0]]); },
    chain(e) { pop[e.n - 1] = 1; snd('punb', { rate: 0.9 + e.n * 0.16, vol: 0.32 }); },
    fin() { snd('charge', { rate: 1.6, vol: 0.5 }); },
    boom(e) { pop = [1, 1, 1, 1]; fx.push({ n: 'fx_way_ring', cols: 2, rows: 2, x: e.x, y: e.y + 2, z: 0, ay: [0.664, 0.652, 0.566, 0.56], w: e.r * 2.5, d: 0.42, t: 0, under: 1, grow: 0.55 }); snd('gndb'); snd('palm', { rate: 0.85 }); quakeHand([[90, 0]]); rumble(calm() ? 3 : 8); kick(0, 1, 1.1); V.punch(0.05); dust(e.x - 60, e.y, 90, 5); dust(e.x + 60, e.y, 90, 5); num('震开', e.x, e.y, 150, 25, '#ffd58a', 1); for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; bit('rock', e.x + cos(a) * 70, e.y + sin(a) * 14, 5, cos(a) * 260, 90 + random() * 180, 0.55, 2.4 + random() * 3, i % 2 ? '#8a6a44' : '#c79a5a', 900); } },
    lost() { shakeT = 0; }, off() { },
    big(e) { gun = 0; snd('gunb', { rate: 0.72 }); snd('boom', { rate: 1.25, vol: 0.6 }); quakeHand([[60, 60], [30, 0]]); kick(-e.face * 1.2, -0.2, 1.3); V.punch(0.04); dust(e.x - e.face * 24, e.y, 90, 6); },
    small(e) { gun = 0; snd('gunb', { rate: 1.12, vol: 0.85 }); snd('clang', { rate: 0.8, vol: 0.45 }); quakeHand([[28, 0]]); kick(-e.face * 0.6, -0.1, 0.7); },
    smallHit(e) { EV.bigHit(e, 104); },
    bigHit(e, w) { if (!can()) fx.push({ n: 'fx_way_imp', cols: 4, rows: 1, x: e.x + e.dir * 6, y: e.y + 6, z: e.z, w: w || 138 /* 从怪身上往后炸，不盖住自己 */, d: 0.32, t: 0, flip: e.dir < 0, ax: [0.31, 0.07, 0.09, 0.1] }); snd('crash', { rate: 1.25, vol: 0.7 }); rumble(calm() ? 2 : 5); shards(e.x, e.y, e.z, 7, ['#ffd0a0', '#ff6a3a', '#c8281e'], 1, 0.8); },
  };
  // 火光长在画出来的枪口上：第一次画的时候才问枪口在哪儿，然后就定住（开完枪枪口往上扬，跟着走就像朝天开枪）
  const tip = () => { const h = V.g.h; const p = J?.(); return p?.tip ? { x: h.x + p.tip[0], z: h.z - p.tip[1] } : { x: h.x + h.face * 50, z: 70 }; };
  const can = () => V.g.wk?.kind === 'can'; /* 枪口的火在 rev-view.js、big-view.js，这里不再叠一层；手炮自己会炸开，也不再叠打中的爆光 */
  const rush = () => { const s = S(); return s?.k === 'sword' && s.v >= s.cap && /^s[4568]c$/.test(V.g.h.act); }; /* 正按着满势那一刀 */
  return { rush, ev: (e) => EV[e.k]?.(e), reset() { fx = []; pop = []; fullT = ripeT = 9; gun = 0; },
    step(dt, rdt) { T += rdt; fullT += rdt; ripeT += rdt; shakeT += rdt; for (const q of fx) q.t += max(dt, rdt * 0.5); fx = fx.filter((q) => q.t < q.d); pop = pop.map((v) => max(0, (v || 0) - rdt * 5)); gun = S()?.k === 'gun' && V.g.wk?.ready() ? min(1, gun + rdt * 9) : 0; },
    /* 夹在中间的：画在怪身上、人后面，光再亮也不盖住自己 */ mid() { return fx.some((q) => q.mid) ? [[V.g.h.y + 0.45, () => { for (const q of fx) if (q.mid) fxOne(q); }]] : []; },
    ground() { const s = S(); if (!s) return; for (const q of fx) if (q.under) fxOne(q); if (s.k === 'fist') dots(s, V.g.h); },
    over() { const s = S(); if (!s) return; for (const q of fx) if (!q.under && !q.mid) fxOne(q); const h = V.g.h; if (h.hp <= 0) return; const p = J?.(); if (!p?.tip) return;
      if (gun > 0 && !V.g.sn && !V.g.lz && !V.g.gt && !V.g.th) dot(sx(h.x) + p.tip[0], sy(h.y, h.z) + p.tip[1], (8 + 1.2 * sin(T * 12)) * gun, 0.9, '255,104,40'); // 端着别的家伙（狙击、激光炮、机枪、喷枪）时不画
      if (s.k === 'sword' && p.grip) { const X0 = sx(h.x) + p.grip[0]; const Y0 = sy(h.y, h.z) + p.grip[1]; const dx = p.tip[0] - p.grip[0]; const dy = p.tip[1] - p.grip[1];
        const slide = (v0, v, a, col = '110,185,255') => { if (a <= 0 || v <= v0) return; const p = (u) => [X0 + dx * u, Y0 + dy * u]; for (const [w, cc, k] of [[13, col, 0.4], [6, '226,244,255', 0.85], [3, '255,255,255', 1]]) { const q = c.createLinearGradient(...p(v0), ...p(v + 0.04)); q.addColorStop(0, `rgba(${cc},0)`); q.addColorStop(0.78, `rgba(${cc},${a * k})`); q.addColorStop(1, `rgba(${cc},0)`); c.strokeStyle = q; c.lineWidth = w; c.beginPath(); c.moveTo(...p(v0)); c.lineTo(...p(v + 0.04)); c.stroke(); } }; // 两头淡出去，不像贴了一根棍子
        c.save();
        if (rush()) { /* 按着满势那一刀：光跟着蓄力从手跑到剑尖，蓄满时剑尖一颗大星；接着按，隔一会儿再滑过一道，看得出还等着 */ const q = h.cq || 0; if (q < 1) slide(max(0.14, q - 0.6), q, 1, '255,196,70'); else { const v = ((ripeT + 0.35) % 0.75) / 0.3; if (v < 1.5) slide(max(0.14, v - 0.5), min(1, v), cl(v * 5) * (1 - cl((v - 1) / 0.5)) * 0.9, '255,196,70'); const b = ripeT < 0.05 ? 0.55 + ripeT * 9 : 1 - cl((ripeT - 0.05) / 0.26); /* 蓄满那一刻就亮，不慢慢来 */ if (b > 0.02) star(X0 + dx * 0.96, Y0 + dy * 0.96, 52 * b, b); } }
        else if (fullT >= 0 && fullT < 0.58) { /* 亮光从手边滑到剑尖（0.26 秒），到头闪一颗四角小星 */ const v = cl(fullT / 0.26); slide(max(0.14, v - 0.5), v, cl(v * 6) * (1 - cl((fullT - 0.22) / 0.16))); const b = sin(cl((fullT - 0.2) / 0.38) * PI); if (b > 0.02) star(X0 + dx * 0.96, Y0 + dy * 0.96, 36 * b, b); }
        c.restore(); } },
  };
  function dots(s, h) { if (h.hp <= 0 || V.g.st === 'win' || V.g.st === 'boss' || !(s.v > 0)) return; const n = s.cap; const gap = 11; const X = sx(h.x) - ((n - 1) * gap) / 2 + (shakeT < 0.25 ? sin(shakeT * 70) * 2 : 0); const Y = sy(h.y) + 17; const f = s.t < 0.8 ? 0.35 + 0.35 * abs(sin(T * 14)) : 0.8; for (let i = 0; i < n; i++) mark(X + i * gap, Y, 9 * (1 + (i < s.v ? (pop[i] || 0) * 0.35 : 0)), i < s.v, i < s.v ? f : i === n - 1 && s.v === n - 1 ? 0.3 + 0.35 * abs(sin(T * 7)) : 0.3); } // 一招没接的时候不画；就差最后一招时最后一格轻轻一亮一亮
  function fxOne(q) { if (q.t < 0) return; const u = cl(q.t / q.d); const n = q.cols * q.rows; const A = q.at || [0.14, 0.42, 0.72]; const f = q.one ?? min(n - 1, u < A[0] ? 0 : u < A[1] ? 1 : u < A[2] ? 2 : 3); const k = q.grow ? q.grow + (1 - q.grow) * eo(u * 1.3) : 0.92 + 0.12 * eo(u); const X = (q.f && !q.f.dead ? q.f.x : q.x) + (q.off || 0); /* 裂痕跟着大王走 */ cells(q.n, q.cols, q.rows, f, sx(X), sy(q.y, q.z) + (q.fall || 0) * u * u, q.w * (q.one != null ? 1 + 0.28 * (1 - eo(u * 6)) : k), 1 - cl((u - 0.8) / 0.2), { flip: q.flip, tint: q.tint, ax: q.ax?.[f] ?? q.ax, ay: q.ay?.[f] ?? q.ay } /* 每一格的发力点不在同一处，一格一格对准 */); }
}
