// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 万象进化顶上那排（2027-01-01，主人选的「甲」）：圆头像外面一圈金环 = 离下一次翻牌还差多少，右边「血管」血条，底下一排是剩余时间和选到的本领；大王来了再多一行。别的一概不放
//   位置按「份」写（390 宽的手机上 1 份约 1 点），窄屏不缩小（图标、字一样大，只是少露几个）；中线跟着微信胶囊走，右边不碰它
//   血的画法在主包的 blood.js，和雾海传说同一份，要改去找那一份；底牌、头像、图标都先画成小图存着，一帧只贴一次
import { makeBlood, BOSS5 } from '../../web/blood.js';
import { SECS } from './core.js'; import { BLESS, BQ } from './bless.js';
import { faceBox } from './hud-face.js';

const { min, max, abs, floor, ceil, round, sin, PI } = Math; const DARK = '#3a2a20'; const HP = ['#4fae35', '#9be07c', '#26691a', '#dcffcb']; const LOW = ['#d8392f', '#ff8f82', '#861812', '#ffd0c9']; const HOT = ['#ff5a48', '#ffb0a4', '#b52a1e', '#ffe2dc']; /* 快没血时一亮一亮 */
const RIM = { line: DARK, hi: '#fff4d6', mid: '#f3e3bd', lo: '#d9c391', bg: DARK }; /* 管子外面的奶白细边 */ const R = 25; /* 环的半径 */ const IC = 25; const GAP = 5; /* 本领图标多大、隔多开 */ const TW = 64; /* 时间牌多宽 */ const SHOW = 5; /* 最多露几个 */
export const TUBES = (g) => (g.dun ? 20 : 10); // 大王的血分几管画：副本的 20 管，路上的 10 管。总血量不变

export function makeHud(U, { lite = () => false } = {}) {
  const { c, st, VW, top, img, ok, tx, board, dens, k } = U; const s = () => max(1, min(1.25, 0.975 / k())); /* 窄屏上放大回来，和 390 宽的一样大 */ const B = makeBlood({ c, px: () => dens() * s(), lite });
  let art = new Map(); let key = 0; const bake = (id, w, h, f) => { const q = dens() * s(); if (q !== key) { key = q; art = new Map(); } let v = art.get(id); if (!v) { const [cv, d] = board(ceil(w * q), ceil(h * q)); d.scale(q, q); f(d); v = { cv, w, h }; art.set(id, v); } return v; };
  const put = (v, x, y, z = 1) => c.drawImage(v.cv, x - (v.w * z) / 2, y - (v.h * z) / 2, v.w * z, v.h * z); const disc = (d, x, y, r, col) => { d.beginPath(); d.arc(x, y, r, 0, 6.2832); d.fillStyle = col; d.fill(); };
  const tag = (d, w, h) => { const r = h / 2; d.beginPath(); d.arc(r, r, r, PI / 2, PI * 1.5); d.arc(w - r, r, r, -PI / 2, PI / 2); d.closePath(); d.fillStyle = DARK; d.fill(); };
  // 圆头像：从整身图里裁头那一块
  const face = (src, r, bg, line) => { const i = img(src); if (!ok(i)) return null; return bake(`脸${src}|${r}`, r * 2 + 4, r * 2 + 4, (d) => { const o = r + 2; d.save(); d.beginPath(); d.arc(o, o, r, 0, 6.2832); d.clip(); d.fillStyle = bg; d.fillRect(0, 0, o * 2, o * 2); const [x, y, w] = faceBox(src); const a = w * i.width; d.drawImage(i, x * i.width - a / 2, y * i.height - a / 2, a, a, o - r, o - r, r * 2, r * 2); d.restore(); if (line) { d.beginPath(); d.arc(o, o, r, 0, 6.2832); d.lineWidth = 3; d.strokeStyle = line; d.stroke(); } }); };
  const icon = (n, v) => { const i = img(BLESS[n].img); const col = BQ[BLESS[n].q]; const f = (d) => { disc(d, 15, 15, 11, '#fffaf0'); d.beginPath(); d.arc(15, 15, 11, 0, 6.2832); d.lineWidth = 3; d.strokeStyle = col; d.stroke(); if (ok(i)) { const w = 18; const h = (w * i.height) / i.width; d.drawImage(i, 15 - w / 2, 15 - h / 2, w, h); } if (v > 1) disc(d, 24.5, 24.5, 7.5, DARK); }; return bake(`本领${n}|${v > 1}|${ok(i)}`, 32, 32, f); };
  const clockBg = (w) => bake(`时间${w}`, w, 23, (d) => { tag(d, w, 23); d.beginPath(); d.arc(13, 11.5, 6, 0, 6.2832); d.moveTo(13, 8); d.lineTo(13, 11.7); d.lineTo(15.6, 13.2); d.lineWidth = 1.7; d.lineCap = 'round'; d.lineJoin = 'round'; d.strokeStyle = '#ffe9b8'; d.stroke(); });

  let q; const reset = () => { q = { hp: {}, v: 0, pct: -1, nx: null, shut: 0, flash: 0, low: 0, src: '', f: null, pop: 0, seen: new Map(), more: 0, boss: null, kings: 0, old: new WeakMap(), y: 0, T: 0, warm: false }; area = null; pend = null; }; let area = null; let pend = null; reset();
  // ---------- 环：离下一次翻牌还差多少。到了先合上、闪一圈亮，翻完牌从头来 ----------
  const ringStep = (g, dt) => {
    if (q.nx == null) q.nx = g.nx; if (g.nx !== q.nx) { if (g.kills >= q.nx) q.shut = 1; q.nx = g.nx; } const from = g.nx <= 50 ? 0 : g.nx <= 100 ? 50 : g.nx <= 500 ? 100 : g.nx - 500; const to = max(0, min(1, (g.kills - from) / (g.nx - from)));
    if (q.flash > 0) q.flash = max(0, q.flash - dt / 0.6); if (q.shut === 1) { q.v = min(1, q.v + dt * 2.6); if (q.v >= 1) { q.shut = 2; q.flash = 1; } } else if (q.shut === 2) { if (q.flash < 0.45 && !g.offer) { q.shut = 0; q.v = 0; } } else { const d = to - q.v; q.v += max(-abs(d), min(abs(d), d * min(1, dt * 5) + Math.sign(d) * dt * 0.01)); }
  };
  // ---------- 大王那一行：一次只显示一个（新来一个时看谁血多），别的头上照旧有小条；倒下了先把血流完再收 ----------
  const bossStep = (g, dt) => {
    let n = 0; let best = null; let here = false; for (const m of g.mobs) if (m.D?.boss && !m.fake && m.hp > 0) { n++; if (!best || m.hp > best.hp) best = m; if (m === q.boss?.m) here = true; }
    const open = (m) => { let r = q.old.get(m); if (!r) { r = {}; q.old.set(m, r); } q.boss = { m, q: r, n: TUBES(g), a: 0, out: 0, src: m.D.img }; };
    if (q.boss && !here && !q.boss.end) { if (q.boss.m.hp <= 0) q.boss.end = true; else q.boss = null; /* 换地方了，不是打倒的 */ } if (best && (!q.boss || (n > q.kings && !q.boss.end && best !== q.boss.m))) open(best); q.kings = n;
    const b = q.boss; if (!b) return; b.a = min(1, b.a + dt / 0.3); B.flow(b.q, max(0, b.m.hp) / b.m.m, dt, b.n, !!b.end); if (b.end && b.q.v <= 0.0001 && (b.out += dt) > 0.7) q.boss = null;
  };
  const timeOf = (g) => { const f = (t) => { t = max(0, t); return `${floor(t / 60)}:${String(floor(t % 60)).padStart(2, '0')}`; }; if (g.mode === 'gate') return '选门'; if (g.dun) return g.dun.met ? '决战' : f(ceil(28 - g.dun.t)); if (g.endless) return f(g.t); return g.t >= SECS ? '决战' : f(SECS - g.t); };
  const draw = (g, dt, live) => {
    dt = min(0.1, dt); q.T += dt; const z = s(); const t = top(); const W = VW() / z; const m = t.mid / z; const Rx = t.R / z; ringStep(g, dt); bossStep(g, dt); q.y = m; c.save(); c.scale(z, z); if (!q.warm && q.T > 1) q.warm = bossWarm(W);
    // 血条：接在头像右边，到胶囊左边为止
    const v = g.hp / g.hpm; const u = max(0, min(1, (0.36 - v) / 0.1)); q.low += max(-dt * 3, min(dt * 3, u - q.low)); const cx = 80; const cy = m + 12; const hw = round(min(230, Rx - 3 - 92)); const hid = 19 / hw; /* 管子最左边这一截压在头像底下，看不见：血从头像边上算起，剩一点点也看得到 */ B.flow(q.hp, v <= 0 ? 0 : hid + (1 - hid) * min(1, v), dt, 1, g.hp <= 0); B.draw(92, m - 10, hw, 19, q.hp, { col: q.low < 1 ? HP : LOW, rim: RIM, glow: q.low < 1 ? { col: LOW, a: q.low } : { col: HOT, a: v < 0.25 ? 0.3 - 0.3 * Math.cos(q.T * 6) : 0 } });
    // 头像和环
    put(bake('环', 66, 66, (d) => { d.beginPath(); d.arc(33, 33, R, 0, 6.2832); d.fillStyle = '#8fae6a'; d.fill(); d.lineWidth = 10; d.strokeStyle = DARK; d.stroke(); d.lineWidth = 6; d.strokeStyle = '#a79d8c'; d.stroke(); }), cx, cy); const src = g.hero.img; if (src !== q.src || !q.f) { const f = face(src, 22, '#8fae6a'); if (f) { if (q.src) q.pop = 1; q.src = src; q.f = src; } } const f = q.f && face(q.f, 22, '#8fae6a'); if (q.pop > 0) q.pop = max(0, q.pop - dt / 0.35); if (f) put(f, cx, cy, 1 + 0.12 * sin(q.pop * PI));
    const fight = !g.dun && g.mode !== 'gate'; if (fight && q.v > 0.004) { c.beginPath(); c.arc(cx, cy, R, -PI / 2, -PI / 2 + q.v * 6.2832); c.lineWidth = 6; c.lineCap = q.v < 0.995 ? 'round' : 'butt'; c.strokeStyle = '#ffc62e'; c.stroke(); } if (q.flash > 0) { const e = 1 - q.flash; c.globalAlpha = q.flash; c.beginPath(); c.arc(cx, cy, R, 0, 6.2832); c.lineWidth = 6; c.strokeStyle = '#fffbe0'; c.stroke(); c.beginPath(); c.arc(cx, cy, R + 3 + e * 9, 0, 6.2832); c.lineWidth = 4 * q.flash + 0.5; c.strokeStyle = '#ffdf6a'; c.stroke(); c.globalAlpha = 1; }
    if (fight) { put(bake('百分', 42, 17, (d) => tag(d, 42, 17)), cx, cy + 31); tx(`${floor(q.v * 100 + 1e-6)}%`, cx, cy + 32, 13, '#ffd75a'); }
    // 第二排：时间在最左，一直都在；选到的本领接在后面
    const y = max(m + 30, (t.b / z - 10) + 14.5); put(clockBg(TW), 112 + TW / 2, y); tx(timeOf(g), 112 + 22 + (TW - 28) / 2, y + 0.5, 15, '#fff'); const list = Object.keys(g.bless); const x0 = 112 + TW + 7; const room = floor((W - 8 - x0 + GAP) / (IC + GAP)); const n = list.length <= min(SHOW, room) ? list.length : min(SHOW, room - 1); let x = x0 + IC / 2;
    for (let i = 0; i < list.length; i++) { const id = list[i]; const a = g.bless[id]; let e = q.seen.get(id); if (!e) q.seen.set(id, (e = { t: 0, n: a, up: 0 })); if (e.n !== a) { e.n = a; e.up = 1; } e.t = min(1, e.t + dt / 0.38); if (e.up > 0) e.up = max(0, e.up - dt / 0.35); if (i >= n) continue; const w = 1 - (1 - e.t) ** 3; if (w < 1) c.globalAlpha = w; const Y = y - (1 - w) * 22; put(icon(id, a), x + 1, Y + 1, 1 + 0.2 * sin(e.up * PI)); if (a > 1) tx(String(a), x + 9.5, Y + 10, 12, '#fff'); if (w < 1) c.globalAlpha = 1; x += IC + GAP; }
    const rest = list.length - n; if (rest !== q.rest) { q.more = rest > (q.rest || 0) ? 1 : 0; q.rest = rest; } if (q.more > 0) q.more = max(0, q.more - dt / 0.35); if (rest > 0) { const r = 1 + 0.16 * sin(q.more * PI); put(bake('还有', 25, 25, (d) => disc(d, 12.5, 12.5, 12, DARK)), x, y, r); tx(`+${rest}`, x, y + 0.5, 13, '#fff'); x += IC + GAP; }
    area = list.length && live ? [(x0 - 3) * z * k(), y * z * k() - max(22, 15 * z * k()), (x - IC / 2 - x0 + 3) * z * k(), max(44, 30 * z * k())] : null;
    // 大王
    const b = q.boss; if (b) { const w = min(W, 560); const l = (W - w) / 2; const by = m + 73 - (1 - b.a) * 12; const al = b.a * (b.out > 0.35 ? max(0, 1 - (b.out - 0.35) / 0.35) : 1); c.globalAlpha = al; const N = B.draw(l + 38, by - 10, w - 96, 20, b.q, { cols: BOSS5, n: b.n, rim: RIM }); c.globalAlpha = al; const p = face(b.src, 19, '#d9cdb4', DARK); if (p) put(p, l + 28, by); tx(`×${N}`, l + w - 10, by + 1, 22, '#fff', 'right', { line: DARK, lw: 5 }); c.globalAlpha = 1; }
    c.restore();
  };
  const bossWarm = (W) => B.warm(BOSS5, min(W, 560) - 96, 20);
  return {
    draw, reset, B, /** 顶上这排到哪儿为止（画面的份） */ bottom: () => s() * (q.y + (q.boss ? 97 : 53)), /** 这只大王是不是正显示在顶上（不是的，头上画小条） */ on: (m) => q.boss?.m === m, get area() { return area; }, get state() { return q; },
    // 点那几个本领图标才打开；按住往外拖是走路，不算点。x、y 是屏幕上的点
    down: (id, x, y) => { pend = area && x >= area[0] && x <= area[0] + area[2] && y >= area[1] && y <= area[1] + area[3] ? { id, x, y } : null; }, move: (id, x, y) => { if (pend?.id === id && Math.hypot(x - pend.x, y - pend.y) > 10) pend = null; }, up: (id) => { const yes = pend?.id === id; if (yes) pend = null; return yes && !!area; }, get pend() { return pend; },
  };
}
