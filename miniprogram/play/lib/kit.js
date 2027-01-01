// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document } from '../../dom/globals.js';
// 小游戏的公共外壳（12-25）：一张竖着的整屏画布，顶栏、摇杆、按钮、特效、暂停、过关面板都画在里面，中间不弹网页弹框
//   每个游戏导出 { make(K, lv, opt) → { step(dt), draw(), down/move/up/key } }，赢了输了调 K.end({ win, score })
//   画面宽固定 400 份，高看手机（K.H）；K.y0 顶栏下面，K.y1 能用到的最底下
//   图：/sprites/play/<名字>.webp 有了就用（HAVE 登记），没有就用传进来的老图先顶着
import { stopMusic, calmFx, shakeK } from '../../web/sound.js';
import { soundsOf, playLevel } from './tune.js';
import { capsule } from '../../web/platform.js';
import { HAVE, artOf, posterOf } from './art.js';
import { FXF, fxFrame } from '../../web/art.js'; import { fx4At } from '../../web/redraw.js';

export const W = 400; const { min, max, abs, hypot, PI, sin, cos } = Math;
const BASE = { '#5fae3c': 1, '#3f9df5': 2, '#e2553a': 3 }; // 按键底座（任务单 38 的 pad_base）：别的颜色都用橙的；没炸弹的灰键还是画的
const RACE = 32; // 追赶条占的高度
export const FX = (n) => `/sprites/battle/${n}.webp`; export const PL = (n) => `/sprites/plants/${n}.webp`; const UI = (n) => `/sprites/ui/${n}.webp`;
export const INK = '#4a2c10'; export const SUB = '#74553a';
// 后加的关（12-26）：过了第 n 关以后难度慢慢爬，新鲜感靠地形和规矩，不靠越来越快
export const soft = (lv, n, k = 0.25) => (lv <= n ? lv : n + (lv - n) * k);
export const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 上右下左
export function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// def：rules.js 里那一条；game：游戏模块；lv 从第几关开始；opt：{ two, easy }；onLevel(结果) → 阳光；onClose()
export async function openGame(def, game, { lv = 1, opt = {}, onLevel, onClose }) {
  const { makeStage } = await require.async('../../learn/lib/raid-ui.js');
  const root = document.createElement('div'); root.className = `arena rd-arena da-arena pl-arena${def.wide ? ' pl-wide' : ''}`; root.innerHTML = '<canvas class="rd-cv da-cv" data-touch="1"></canvas>'; document.body.append(root); document.body.dataset.exercising = '1'; document.body.style.overflow = 'hidden';
  const st = makeStage(root.querySelector('canvas'), { turn: false }); const { ctx, rr } = st; st.start(); const sfx = soundsOf(def.tune || def.key); /* tune：借别的游戏的曲子和声音 */
  // def.wide（摩托、赛车、越野车）：平板横着拿时画面铺满，高固定 500 份、宽跟着屏幕；别的都是竖着一条 400 宽
  let W = 400; const span = () => { W = def.wide && st.w > st.h * 1.05 ? Math.round((500 * st.w) / st.h) : 400; };
  const k = () => st.w / W; let round = 0; let g = null; let pause = false; let over = null; let shut = false; let T = 0; let used = 0; let fx = []; let shake = 0; let hold = new Map(); let pads = []; let note = null; let stop = 0; let race = null; let passed = false;
  const K = { ctx, st, def, rr, sfx, opt, calm: calmFx, look: opt.look || 'boy' };
  // 局里要答题（造桥的看搭法）：游戏层级比弹出页高（kit 110，弹出页 100），不挪开答题页就被盖在下面，只听得到声音。整个移到屏幕外面，画布还在，做完移回来
  K.away = (on) => { root.style.transform = on ? 'translateX(-300vw)' : ''; };
  Object.defineProperties(K, { W: { get: () => W }, land: { get: () => W > 400 }, H: { get: () => st.h / k() || 860 }, y0: { get: () => { const c = capsule(); return (c ? c.bottom / k() + 8 : 54) + (race ? RACE : 0); } }, y1: { get: () => K.H - 14 }, T: { get: () => T }, lv: { get: () => lv }, busy: { get: () => !!over || pause } });
  // 分几格的特效（art.js 的 FXF）按进度换格；还没下好先用同名那张
  const frame = (src, u) => { const f4 = fx4At(src, u, (q) => st.ok(st.img(q))); if (f4) return f4; const n = FXF[/battle\/(fx_\w+)\.webp$/.exec(src)?.[1]]; if (!n) return src; const all = Array.from({ length: n }, (_, i) => src.replace('.webp', `_f${i}.webp`)); for (const x of all) st.img(x); const f = all[fxFrame(n, u)]; return st.ok(st.img(f)) ? f : src; };
  K.img = (src) => st.img(src); K.ok = (src) => st.ok(st.img(src)); K.has = (n) => HAVE.has(n); K.src = (n, old) => (HAVE.has(n) ? `/sprites/play/${n}.webp` : old);
  // 中心在 (x, y)、宽 w 的图；o：h 高、rot、flip、a 透明度、foot 1 表示 y 是脚底
  K.pic = (src, x, y, w, o = {}) => { const i = st.img(src); if (!st.ok(i)) return false; const h = o.h ?? (w * i.height) / i.width; ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); if (o.flip) ctx.scale(-1, 1); if (o.sx || o.sy) ctx.scale(o.sx || 1, o.sy || 1); ctx.globalAlpha *= o.a ?? 1; ctx.drawImage(i, -w / 2, o.foot ? -h * (o.foot === true ? 1 : o.foot) : -h / 2, w, h); ctx.restore(); return true; };
  // 一张图排了 cols × rows 格，画第 n 格；没有这张图返回 false，自己画老图
  K.cell = (name, n, cols, rows, x, y, w, o = {}) => { if (!HAVE.has(name)) return false; const i = st.img(`/sprites/play/${name}.webp`); if (!st.ok(i)) return true; const cw = i.width / cols; const ch = i.height / rows; const h = (w * ch) / cw; ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); if (o.flip) ctx.scale(-1, 1); if (o.sx || o.sy) ctx.scale(o.sx || 1, o.sy || 1); ctx.globalAlpha *= o.a ?? 1; ctx.drawImage(i, (n % cols) * cw, Math.floor(n / cols) * ch, cw, ch, -w / 2, o.foot ? -h * (o.foot === true ? 1 : o.foot) : -h / 2, w, h); ctx.restore(); return true; };
  K.tx = (t, x, y, s = 16, c = INK, al = 'center', o = {}) => { ctx.font = `${o.b ? 700 : 400} ${s}px ${o.b ? '"PingFang SC","Microsoft YaHei",sans-serif' : '"GG Kuaile","PingFang SC","Microsoft YaHei",sans-serif'}`; ctx.textAlign = al; ctx.textBaseline = 'middle'; if (o.line) { ctx.lineWidth = o.lw || 4; ctx.lineJoin = 'round'; ctx.strokeStyle = o.line; ctx.strokeText(t, x, y); } ctx.fillStyle = c; ctx.fillText(t, x, y); };
  K.wide = (t, s, b) => { ctx.font = `${b ? 700 : 400} ${s}px ${b ? '"PingFang SC",sans-serif' : '"GG Kuaile","PingFang SC",sans-serif'}`; return ctx.measureText(t).width; };
  K.wrap = (t, w, s, b = true) => { K.wide('', s, b); let l = ''; const out = []; for (const ch of String(t)) { if (ctx.measureText(l + ch).width > w && !/[，。！？、：]/.test(ch)) { out.push(l); l = ch; } else l += ch; } out.push(l); return out; };
  K.para = (t, x, y, w, s, c = INK, al = 'left', b = true) => { const out = K.wrap(t, w, s, b); out.forEach((q, i) => K.tx(q, x, y + i * s * 1.38, s, c, al, { b })); return out.length; };
  K.hit = (x, y, w, h, fn) => { const q = k(); st.hit(x * q, y * q, w * q, h * q, fn); };
  K.nine = (src, x, y, w, h, c, b) => { const i = st.img(src); if (!st.ok(i)) { rr(x, y, w, h, 14); ctx.fillStyle = '#feedcb'; ctx.fill(); return; } const X = [0, c, i.width - c, i.width]; const Y = [0, c, i.height - c, i.height]; const x2 = [x, x + b, x + w - b, x + w]; const y2 = [y, y + b, y + h - b, y + h]; for (let a = 0; a < 3; a++) for (let e = 0; e < 3; e++) ctx.drawImage(i, X[a], Y[e], X[a + 1] - X[a], Y[e + 1] - Y[e], x2[a] - 0.3, y2[e] - 0.3, x2[a + 1] - x2[a] + 0.6, y2[e + 1] - y2[e] + 0.6); };
  K.btn = (x, y, w, h, label, fn, kind = 'green', s = 18) => { const c = h * 0.6; const p = [`btn_${kind}_l`, `btn_${kind}_m`, `btn_${kind}_r`].map((n) => st.img(UI(n))); if (p.every((i) => st.ok(i))) { ctx.drawImage(p[1], x + c - 1, y, w - c * 2 + 2, h); ctx.drawImage(p[0], x, y, c, h); ctx.drawImage(p[2], x + w - c, y, c, h); } K.tx(label, x + w / 2, y + h * 0.44 - s * 0.02, s, kind === 'green' ? '#fff' : kind === 'yellow' ? '#5a3d00' : '#6d4320'); if (fn) K.hit(x, y, w, h, () => { sfx.tap(); fn(); }); };
  K.paper = (x, y, w, h, r = 16) => { rr(x, y, w, h, r); ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#8a5a2b'; ctx.stroke(); };
  K.pill = (x, y, w, h, c = 'rgba(28,16,8,.72)') => { rr(x, y, w, h, h / 2); ctx.fillStyle = c; ctx.fill(); };
  K.shadow = (x, y, w, a = 0.24) => { ctx.fillStyle = `rgba(40,22,6,${a})`; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.34, 0, 0, 6.29); ctx.fill(); };
  K.tile = (src, x, y, w, h, s) => { const i = st.img(src); if (!st.ok(i)) return false; for (let a = 0; a < w - 0.5; a += s) for (let b = 0; b < h - 0.5; b += s) { const p = min(s, w - a); const q = min(s, h - b); ctx.drawImage(i, 0, 0, (i.width * p) / s, (i.height * q) / s, x + a, y + b, p + 0.4, q + 0.4); } return true; };
  // 一长条：两头原样，中间一段一段接（平台、地面）。r 是图里的那一块 [x, y, 宽, 高]，e 是两头各留多宽
  K.bar = (name, r, e, x, y, w, h) => { if (!HAVE.has(name)) return false; const i = st.img(`/sprites/play/${name}.webp`); if (!st.ok(i)) return true; const z = h / r[3]; const a = min(e * z, w / 2); const mw = (r[2] - e * 2) * z; ctx.drawImage(i, r[0], r[1], a / z, r[3], x, y, a, h); for (let p = a; p < w - a - 0.3; p += mw) { const q = min(mw, w - a - p); ctx.drawImage(i, r[0] + e, r[1], q / z, r[3], x + p, y, q + 0.4, h); } ctx.drawImage(i, r[0] + r[2] - a / z, r[1], a / z, r[3], x + w - a, y, a, h); return true; };
  K.cover = (src, x, y, w, h) => { const i = st.img(src); if (!st.ok(i)) return false; const q = max(w / i.width, h / i.height); const sw = w / q; const sh = h / q; ctx.drawImage(i, (i.width - sw) / 2, (i.height - sh) / 2, sw, sh, x, y, w, h); return true; };
  K.fx = (o) => { if (fx.length < 80) fx.push({ t: 0, T: 320, s: 50, s0: 0.6, s1: 1.2, rot: 0, ...o }); }; K.num = (t, x, y, c = '#fff', s = 20) => K.fx({ num: t, x: max(8 + (String(t).length * s) / 2, min(W - 8 - (String(t).length * s) / 2, x)), y, c, s, T: 800 });
  K.boom = (x, y, s = 70) => { K.fx({ i: FX('fx_explosion'), x, y, s, T: 340 }); sfx.boom(); K.shake(5); }; K.shake = (n) => { shake = max(shake, n * shakeK()); }; K.stop = (ms) => { stop = max(stop, ms); }; K.say = (t, ms = 1600) => { note = { t, ms }; };
  // 高兴光（捡到东西、拿到装备、过关）：一圈柔光 + 金色小星星往外散，不用火爆炸。游戏在画主角之前叫一声 K.glads()，光就在主角背后，脸一直看得见；没叫的画在最上面
  let glads = []; let gladOn = false; const STAR = '/sprites/icons/ui_star_gold.webp'; K.glad = (x, y, s = 60, T0 = 600) => { if (glads.length < 24) glads.push({ x, y, s, T: T0, t: 0 }); };
  K.glads = () => { if (gladOn) return; gladOn = true; for (const f of glads) { const u = f.t / f.T; const a = min(1, u * 9, (1 - u) / 0.4); const e = 1 - (1 - u) ** 3; const R = f.s * (0.5 + 0.16 * e); ctx.save(); ctx.translate(f.x, f.y); ctx.globalAlpha *= a; const c = ctx.createRadialGradient(0, 0, 0, 0, 0, R); c.addColorStop(0, 'rgba(255,244,186,.95)'); c.addColorStop(0.5, 'rgba(255,221,110,.6)'); c.addColorStop(1, 'rgba(255,206,80,0)'); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.29); ctx.fill(); const n = f.s > 80 ? 9 : 6; for (let i = 0; i < n; i++) { const w = (i / n) * 6.283 - 1.57; const big = i % 2 ? 0.72 : 1; const d = f.s * (0.2 + (big > 0.9 ? 0.5 : 0.36) * e); K.pic(STAR, Math.cos(w) * d, Math.sin(w) * d + f.s * 0.12 * u * u, f.s * 0.2 * big * (0.5 + 0.5 * min(1, u * 5)), { rot: (i % 2 ? 1 : -1) * u * 1.4 }); } ctx.restore(); } };
  // 摇杆：左半边按哪儿哪儿就是；K.joy = [x, y]（没推就是 0），K.d4 推的是哪个方向（-1 没推），K.d4b 斜着推时偏的另一个方向
  //   手指推远了，摇杆中心跟着走（12-26 用户说拐弯不灵）：换方向只要从手指现在的位置再挪 20 左右，不用一路拖回中间
  let stick = null; K.joy = [0, 0]; const drag = (o, x, y, r) => { const dx = x - o[0]; const dy = y - o[1]; const d = hypot(dx, dy); if (d > r) { o[0] = x - (dx / d) * r; o[1] = y - (dy / d) * r; } return [x - o[0], y - o[1]]; }; const side = (x, on) => (on ? (x > 0 ? 1 : 3) : x > 0 ? 2 : 0); K.d4b = () => { const [x, y] = stick ? stick.v : K.joy; const l = min(abs(x), abs(y)); return l < 0.3 * max(abs(x), abs(y)) || !l ? -1 : abs(x) > abs(y) ? side(y, false) : side(x, true); }; K.d4 = () => { if (stick) return stick.d; const [x, y] = K.joy; return hypot(x, y) < 0.3 ? -1 : abs(x) > abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0; };
  // 右边的圆按钮：[{ id, label, r, x, y }]，按着没有用 K.on(id)，刚按下会调 g.press(id)
  K.pads = (l) => { pads = l; }; K.on = (id) => [...hold.values()].includes(id) || keyOn.has(id); const keyOn = new Set();
  K.padY = (bottom) => max(bottom + 80, min(K.H - 118, bottom + 170)); // 场地底边 → 摇杆放多高
  // 按键上一律画图标，不写汉字（12-26 用户定）：icon 是 pad_icon 里的第几格（任务单 38），图没到先用 img / cell 顶着；rot 斜着放
  K.stickAt = null; // 画一个淡淡的摇杆在这儿：[x, y]
  const drawPads = () => {
    if (K.stickAt) { const [x, y] = stick ? [stick.x, stick.y] : K.stickAt; const a = stick ? 1 : 0.62; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, 50, 0, 6.29); ctx.fillStyle = 'rgba(255,246,220,.3)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,250,236,.85)'; ctx.stroke(); ctx.beginPath(); ctx.arc(x + K.joy[0] * 30, y + K.joy[1] * 30, 23, 0, 6.29); ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.strokeStyle = '#8a5a2b'; ctx.stroke(); ctx.globalAlpha = 1; }
    for (const p of pads) { const on = K.on(p.id); const r = p.r * (on ? 0.93 : 1); if (K.has('pad_base') && p.c !== '#b9a78a') K.cell('pad_base', BASE[p.c] ?? 0, 2, 2, p.x, p.y + (on ? 3 : 0), r * 2.24); else { ctx.beginPath(); ctx.arc(p.x, p.y + 4, r, 0, 6.29); ctx.fillStyle = '#7a4a1c'; ctx.fill(); ctx.beginPath(); ctx.arc(p.x, p.y + (on ? 3 : 0), r, 0, 6.29); ctx.fillStyle = p.c || '#f29a2e'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#fff3d6'; ctx.stroke(); } if (p.icon >= 10 && K.has('pad_icon2')) K.cell('pad_icon2', p.icon - 10, 4, 2, p.x, p.y + (on ? 3 : 0), r * 1.42); else if (p.icon < 10 && K.has('pad_icon')) K.cell('pad_icon', p.icon, 3, 2, p.x, p.y + (on ? 3 : 0), r * 1.5); else if (p.cell && K.has(p.cell[0])) K.cell(p.cell[0], p.cell[1], p.cell[2], p.cell[3] || 1, p.x, p.y + (on ? 3 : 0), r * (p.z || 1.35)); else if (p.img) K.pic(p.img, p.x, p.y + (on ? 3 : 0), r * (p.z || 1.15), { rot: p.rot || 0 }); if (p.n != null) { const a = p.x - p.r * 0.72; const b = p.y - p.r * 0.72; ctx.beginPath(); ctx.arc(a, b, 12, 0, 6.29); ctx.fillStyle = '#5a3414'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff3d6'; ctx.stroke(); K.tx(String(p.n), a, b + 1, 14, '#fff'); } }
  };
  for (const c of ['green', 'yellow', 'cream']) for (const p of 'lmr') st.img(UI(`btn_${c}_${p}`)); (game.IMGS || []).forEach((s) => st.img(s)); artOf(def.key).forEach((s) => st.img(s));
  const close = () => { if (shut) return; shut = true; st.stop(); stopMusic(); root.remove(); delete document.body.dataset.exercising; document.body.style.overflow = ''; onClose?.(); };
  const begin = () => { fx = []; glads = []; K.wait = false; K.away(false); hold.clear(); stick = null; K.joy = [0, 0]; pads = []; K.stickAt = null; K.noteY = 0; note = null; over = null; T = 0; used = 0; race = opt.raceOf?.(lv) || null; passed = false; for (const u of game.need?.(lv, opt) || []) K.img(u); g = game.make(K, lv, opt); playLevel(def.tune || def.key, lv); };
  // win：过关没有；text：面板上那句话；next：不许接着下一关
  K.end = (o) => { if (over) return; const r = onLevel?.({ lv, ...o, t: used / 1000 }) || {}; over = { ...o, sun: r.sun || 0, own: r.own, t: 0 }; hold.clear(); stick = null; K.joy = [0, 0]; stopMusic(); if (o.win) { sfx.win(); st.confetti(60); } else sfx.lose(); };
  const panel = (y, h, title) => { ctx.fillStyle = 'rgba(30,16,6,.5)'; ctx.fillRect(0, 0, W, K.H); K.nine(UI('panel9'), W / 2 - 164, y, 328, h, 110, 28); K.tx(title, W / 2, y + 46, 27, '#7a4416'); };
  const drawOver = () => {
    const more = over.win && round + 1 < def.per && lv < def.levels; const say = over.text || (over.win ? `第 ${lv} 关过了` : '下次一定行');
    const ex = Math.round((K.wrap(say, 270, 15).length - 1) * 15 * 1.38); // 说明折成两三行时，下面的阳光、占领条、按钮跟着往下让，框也加高（12-27：两行字压在「+2」上）
    const y = K.H / 2 - 150 - ex / 2; const h = (over.own ? 330 : 288) + ex; ctx.globalAlpha = min(1, over.t / 220); panel(y, h, over.title || (over.win ? '过关！' : '差一点点'));
    if (over.art) over.art(W / 2, y + 116); else K.pic(over.win ? '/sprites/ui/ui_trophy.webp' : UI('empty_sprout'), W / 2, y + 116, over.win ? 84 : 58); K.para(say, W / 2, y + 178, 270, 15, SUB, 'center');
    if (over.sun) { K.pic('/sprites/icons/res_sun.webp', W / 2 - 24, y + 200 + ex, 24); K.tx(`+${over.sun}`, W / 2 + 12, y + 201 + ex, 20, '#b26a00'); } const by = y + h - 74; if (over.own) { const ow = over.own; K.pill(W / 2 - 144, y + 218 + ex, 288, 32, ow.mine ? '#ffe08a' : '#ecdcb8'); K.pic('/sprites/ui/lv_flag.webp', W / 2 - 124, y + 233 + ex, 26); K.tx(ow.text, W / 2 + 10, y + 235 + ex, ow.text.length > 17 ? 13 : 15, '#6b3a12'); } if (over.t < 350) { ctx.globalAlpha = 1; return; }
    if (more) { K.btn(W / 2 - 140, by, 130, 48, '不玩了', close, 'cream'); K.btn(W / 2 + 8, by, 132, 48, '下一关', () => { round++; lv++; begin(); st.fresh('play', { title: `第 ${lv} 关`, sub: def.sub, art: posterOf(def.key), need: game.need?.(lv, opt) || [] }); }, 'yellow'); } else K.btn(W / 2 - 90, by, 180, 48, '好的', close, 'yellow'); ctx.globalAlpha = 1;
  };
  // 追赶条（12-26 用户要的）：这一关被别的孩子占着时，顶上木板加高一截，横着一条。自己的头像往右跑，他在终点
  //   游戏交 now()：数字 = 现在几分；{ time } = 分数人人一样，比谁快；{ less, of } = 越少越好（推箱子）
  const drawRace = (h) => {
    const n = g?.now?.(); if (n == null) return; const y = h - 19; const x0 = 24; const x1 = W - 24; const num = typeof n === 'number'; const lim = num ? race.s : n.time ? race.t || n.of?.(race) || 0 : n.of(race); const v = num ? n : n.time ? used / 1000 : n.less; const ahead = num ? v > lim : v <= lim; const full = max(v, lim, 1); const at = (q) => x0 + 26 + (x1 - x0 - 26) * min(1, q / full); const mx = at(v) - 26; const hx = num && v > lim ? at(lim) : x1;
    const say = num ? (ahead ? '超过了，过关就抢下' : `离${race.name}还差 ${max(1, lim - v)} 分`) : n.time ? (!lim ? '过关就能抢下' : lim - v > 0 ? `${Math.ceil(lim - v)} 秒内过关就抢下` : `比${race.name}慢了 ${Math.floor(v - lim) || 1} 秒`) : lim - v > 0 ? `再${n.act || '推'} ${lim - v} ${n.unit || '下'}内过关就抢下` : lim === v ? '一样多，比谁快' : `比${race.name}多${n.act || '推'}了 ${v - lim} ${n.unit || '下'}`;
    K.rr(x0 - 12, y - 9, x1 - x0 + 24, 18, 9); ctx.fillStyle = '#4a2a10'; ctx.fill(); K.rr(x0 - 10, y - 7, max(14, min(mx, x1) - x0 + 10), 14, 7); ctx.fillStyle = num ? (ahead ? '#ff9d1e' : '#6fae35') : ahead ? '#6fae35' : '#c9502f'; ctx.fill();
    const head = (img, x, ring) => { ctx.beginPath(); ctx.arc(x, y, 14, 0, 6.29); ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = ring; ctx.stroke(); K.pic(img, x, y, 24); }; head(race.img, hx, '#d99a2b'); if (hx > x0 + 20) K.pic('/sprites/ui/lv_flag.webp', hx + 11, y - 11, 13); head(race.me, mx, '#5a9a2c');
    const a = mx + 16; const b = hx - 16; const left = mx - 16 - (x0 - 8); const right = (hx > mx ? b : x1 + 8) - a; const mid = right >= left ? a + right / 2 : x0 - 8 + left / 2; K.raceSay = say; K.tx(say, mid, y + 1, min(14, max(right, left) / max(1, K.wide(say, 1) * 1.02)), '#fff', 'center', { line: 'rgba(50,24,6,.85)', lw: 3 });
    if (num && ahead && !passed && !over) { passed = true; sfx.levelup(); K.say(`超过${race.name}了！`, 1500); }
  };
  const drawTop = () => {
    const h = K.y0 - 4; const i = st.img(UI('topwood')); if (st.ok(i)) { const s = min(i.width, (W * i.height) / h); ctx.drawImage(i, (i.width - s) / 2, 0, s, i.height, 0, 0, W, h); } else { ctx.fillStyle = '#8a5426'; ctx.fillRect(0, 0, W, h); }
    const c = capsule(); const cy = c ? (c.top + c.bottom) / 2 / k() : (h - (race ? RACE : 0)) / 2 - 1; if (race) drawRace(h); K.pic('/sprites/icons/ui_back.webp', 27, cy, 36); K.hit(0, cy - 24, 56, 48, () => { sfx.tap(); if (over) close(); else pause = true; });
    if (st.w <= 0) return; const t = g?.title || (def.cat === 'chess' ? def.name : `${def.name} ${lv}`); K.tx(t, c ? 58 : W / 2, cy, 20, '#fff', c ? 'left' : 'center', { line: 'rgba(60,30,8,.7)', lw: 4 }); if (!c && g?.right) K.tx(g.right, W - 14, cy, 16, '#ffe9a8', 'right', { line: 'rgba(60,30,8,.7)', lw: 3 });
  };
  st.scene = {
    draw(dt) {
      span(); T += dt; const q = k(); if (st.w && !g) begin(); if (!pause && !over && note) { note.ms -= dt; if (note.ms <= 0) note = null; }
      if (stop > 0) stop -= dt; else if (!pause && !over && !K.wait) { used += dt; g.step?.(dt); } /* K.wait：盖着答题页，先停住、不算时间 */ if (over) over.t += dt; if (shut) return;
      const sx = shake > 0.3 ? (Math.random() - 0.5) * shake : 0; const sy = shake > 0.3 ? (Math.random() - 0.5) * shake : 0; shake *= 0.86 ** (dt / 16); st.at(q, sx * q, sy * q); st.back('#e9d9b0', -10, -10, W + 20, K.H + 20); glads = glads.filter((f) => (f.t += dt) < f.T); gladOn = false; g.draw(dt); K.glads();
      fx = fx.filter((f) => (f.t += dt) < f.T); for (const f of fx) { const u = f.t / f.T; if (f.draw) f.draw(u); else if (f.num) { ctx.globalAlpha = min(1, (1 - u) * 2.5); K.tx(f.num, f.x, f.y - 26 * u, f.s, f.c, 'center', { line: 'rgba(50,24,6,.85)' }); ctx.globalAlpha = 1; } else K.pic(frame(f.i, u), f.x, f.y, f.s * (f.s0 + (f.s1 - f.s0) * u), { rot: f.rot, a: u > 0.6 ? (1 - u) / 0.4 : 1 }); }
      drawPads(); if (note) { const w = min(W - 30, K.wide(note.t, 17) + 34); ctx.globalAlpha = min(1, note.ms / 250); K.pill((W - w) / 2, K.y0 + (K.noteY || 12), w, 34, 'rgba(255,250,236,.96)'); K.tx(note.t, W / 2, K.y0 + (K.noteY || 12) + 18, 17, '#7a4416'); ctx.globalAlpha = 1; }
      st.at(q); drawTop(); if (over) { st.hits.length = 0; drawOver(); } else if (pause) { st.hits.length = 0; const y = K.H / 2 - 110; panel(y, 220, '先歇一下'); K.btn(W / 2 - 100, y + 74, 200, 50, '接着玩', () => { pause = false; }, 'yellow'); K.btn(W / 2 - 100, y + 136, 200, 50, '不玩了', () => { onLevel?.({ lv, win: false, quit: true }); close(); }, 'cream'); }
    },
    down(id, x, y) { x /= k(); y /= k(); if (over || pause) return; for (const p of pads) if (hypot(x - p.x, y - p.y) < p.r + 12) { hold.set(id, p.id); g.press?.(p.id); return; } if (K.stickAt && !stick && x < W * (pads.length ? 0.6 : 1) && y > K.stickAt[1] - 130) { const [ax, ay] = K.stickAt; const near = hypot(x - ax, y - ay) < 60; stick = { id, x: near ? ax : x, y: near ? ay : y, o: near ? [ax, ay] : [x, y], v: [0, 0], d: -1 }; this.move(id, x * k(), y * k()); return; } g.down?.(x, y, id); },
    move(id, x, y) { x /= k(); y /= k(); if (stick?.id === id) { const c = [stick.x, stick.y]; drag(c, x, y, 44); [stick.x, stick.y] = c; const v = stick.v = drag(stick.o, x, y, 24); const a = abs(v[0]); const b = abs(v[1]); if (max(a, b) > 9) { const was = stick.d < 0 ? null : stick.d % 2 === 1; if (was === null ? a >= b : was ? b <= a * 1.15 : a > b * 1.15) stick.d = side(v[0], true); else stick.d = side(v[1], false); } const dx = x - stick.x; const dy = y - stick.y; const d = max(1, hypot(dx, dy)); const m = min(1, d / 34); K.joy = [(dx / d) * m, (dy / d) * m]; return; } g?.move?.(x, y, id); },
    up(id) { hold.delete(id); if (stick?.id === id) { stick = null; K.joy = [0, 0]; } else g?.up?.(id); },
    key(c) { if (over || pause) { if (c === 'escape' && pause) pause = false; return; } if (c === 'escape') { pause = true; return; } const id = { ' ': 'a', j: 'a', k: 'b' }[c]; if (id) g.press?.(id); g.key?.(c); },
  };
  // 电脑上用键盘：方向键 / WASD、空格（J）、K
  const keys = () => { if (shut) return; const q = (...a) => a.some((c) => st.keys.has(c)); if (!stick) K.joy = [(q('arrowright', 'd') ? 1 : 0) - (q('arrowleft', 'a') ? 1 : 0), (q('arrowdown', 's') ? 1 : 0) - (q('arrowup', 'w') ? 1 : 0)]; for (const [id, l] of [['a', [' ', 'j']], ['b', ['k']], ...Object.entries(g?.keys || {})]) if (q(...l)) keyOn.add(id); else keyOn.delete(id); };
  const tick = setInterval(keys, 16); const stop0 = st.stop; st.stop = () => { clearInterval(tick); stop0(); }; 
  return { K, st, close, get g() { return g; }, get over() { return over; }, get lv() { return lv; }, sin, cos, PI };
}
