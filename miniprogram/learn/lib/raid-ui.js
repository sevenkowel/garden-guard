// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, Image, requestAnimationFrame, cancelAnimationFrame, performance } from '../../dom/globals.js';
// 花园行动（12-22）的画布舞台：横屏、手指、画界面的小工具。大厅、对局、结算都画在同一张画布上
//   小程序：进来时手机真的转成横屏（12-26，platform.js 的 setLand），状态栏没了、胶囊在右上角；转不了的手机、竖着的网页才把整张画面转 90°
//   触摸：网页用 pointer 事件；小程序用画布发来的 mtouch（pages/web/web.js，支持几根手指一起按）
import { ownArt } from '../../web/redraw.js';
import { isMini, isDev, capsule, setLand, landEdges } from '../../web/platform.js';
import { covered, imgBusy, loadBg, onBad, startLoad, waitOn } from '../../web/loading.js';

export const G = '#1df2a0'; export const INK = 'rgba(8,14,15,.78)'; export const LINE = 'rgba(210,235,225,.26)'; export const GOLD = '#ffd257'; export const RED = '#ff5a4e'; export const DIM = '#93a69e';
const F = '"PingFang SC","Microsoft YaHei",sans-serif';
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const money = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ',');

// turn：竖着拿时把画面转 90°（花园行动横着玩）；地下城竖着玩，传 false
let canLand = isMini; // 试过一次转不了，以后就不等了
//   keep：这些图不跟着全站换新图（redraw.js），照旧用老的
export function makeStage(cv, { turn = true, keep = null } = {}) {
  const ctx = cv.getContext('2d'); let cw = 0; let ch = 0; let dpr = 1; let raf = 0; let last = 0; let dead = false; const offs = []; const IMG = new Map(); const keys = new Set();
  const S = { ctx, w: 0, h: 0, L: 14, R: 14, TL: 14, TR: 14, CY: 0, land: false, u: 1, rot: false, hits: [], scene: null, keys };
  let asking = null; let gate = null; let queue = [];
  S.img = (src) => { let i = IMG.get(src); if (!i) { i = onBad(new Image()); i.src = keep?.has(src) ? src : ownArt(src); IMG.set(src, i); } if (asking && imgBusy(i)) asking.add(i); return i; };
  // 用完的大图放掉：下次要用再要一次（浏览器、手机存着文件，不会重新下载）
  S.drop = (l) => { for (const s of l) { const i = IMG.get(s); if (!i) continue; IMG.delete(s); if (isMini && i._img) { i._img.onload = i._img.onerror = null; i._img.src = ''; } } };
  S.ok = (i) => i.complete !== false && i.width > 0;
  // 换到新的一屏（12-27）：先画一帧看它要哪些图，缺的话盖上加载页、游戏停住，都到了再接着走（最多等 8 秒，loading.js 的 LIMIT）
  //   打开时加载页已经盖着的，S.start 自己会这样做；局外 → 开打、下一关这种在里面换的，换完叫一声 S.fresh('evo', { need: [马上要用的] })
  //   after：缺的图多半马上就到（换一页差一两张）时写几毫秒，先停在原来的画面上等，到了直接换过去；过了这么久还没到才盖加载页
  //   S.later(图)：后面才用的，等这一屏露出来再下，不和它抢网
  const leftOf = (g) => { let n = 0; for (const i of g.ask) if (imgBusy(i)) n++; else g.ask.delete(i); return n; };
  S.fresh = (kind, { need = [], after = 0, ...o } = {}) => { const g = gate = { kind, o, till: performance.now() + after, ask: new Set(need.map(S.img)), n: 0, clean: false, cov: false }; if (covered()) hook(g); };
  const hook = (g) => { g.cov = true; waitOn(() => (dead || gate !== g || g.clean ? 0 : Math.max(1, leftOf(g)))); };
  S.later = (l) => { if (gate || covered()) queue.push(...l); else l.forEach(S.img); };
  let owe = null; const free = (left) => { owe = left ? gate : null; gate = null; S.late = left > 0; const l = queue; queue = []; l.forEach(S.img); };
  // 这一帧要不要停着：true = 停
  const held = () => {
    const g = gate; if (owe && !leftOf(owe)) { owe = null; S.late = false; } if (!g) return false; const n = leftOf(g); if (g.cov && !covered()) { free(n); return false; } if (n && g.cov) return true;
    if (!n && !g.clean) { asking = g.ask; try { if (tr) { ctx.save(); S.at(); S.scene?.draw?.(1); S.peek?.(); ctx.restore(); } S.render(1); } finally { asking = null; } if (!leftOf(g) || ++g.n > 8) g.clean = true; }
    if (g.clean) { if (covered()) return true; free(0); return false; }
    if (!g.cov && performance.now() < g.till) return true; if (!g.cov) { const ld = startLoad(g.kind, g.o); hook(g); ld.done(); } return true;
  };
  // 垫底：图没等到就放行时，先垫加载页那张花园，不露白板
  S.back = (c, x, y, a, b) => { ctx.fillStyle = c; ctx.fillRect(x, y, a, b); if (S.late) S.cover(loadBg(), x, y, a, b); };
  // k：放大几倍；(ox, oy)：原点在画面哪里
  S.at = (k = 1, ox = 0, oy = 0) => {
    if (mv) { const c = mv.c * mv.k; const n = mv.s * mv.k; const x = ox - S.w / 2; const y = oy - S.h / 2; ctx.setTransform(c * k * dpr, n * k * dpr, -n * k * dpr, c * k * dpr, (mv.x + c * x - n * y) * dpr, (mv.y + n * x + c * y) * dpr); return; }
    if (S.rot) ctx.setTransform(0, k * dpr, -k * dpr, 0, (cw - oy) * dpr, ox * dpr); else ctx.setTransform(k * dpr, 0, 0, k * dpr, ox * dpr, oy * dpr);
  };
  // 横竖屏过渡（12-25 第五版，用户定）：点到的那张卡片自己长大、转 90°，变成横屏；离开时收缩、转回来，落回那张卡片
  //   卡片里先是海报，长大时换成大厅的背景，快停稳了按钮和字才出来（两边的字不同时出现，没有重影）
  //   from()：卡片在屏幕上的位置 { left, top, width, height }，拿不到就从屏幕中间长；pic：海报；back()：画大厅的背景；ready()：图到了没有
  let tr = null; let asked = false; let mv = null; // mv：这一帧整张画面摆在哪、转多少、缩多少（中心 x y，cos sin，k）
  S.swing = ({ out = false, from = null, pic = '', back = null, ready = null, done = null, solid = null } = {}) => { if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) { tr = null; done?.(); return; } tr = { out, from, pic, back, ready, done, solid, t: 0, wait: 0, s: 0, step: '', flat: false }; if (out && S.land) tr.step = 'hide'; else if (!out && turn && canLand) { tr.flat = true; S.resize(); } };
  // 真横屏（tr.flat）：卡片先直着长大、铺满 → 手机转过去（这时只有大厅的背景）→ 按钮和字出来；离开时反过来。solid(true)：后面不透明，转的时候不露出页面
  const goLand = (on) => { const me = tr; me.step = 'turn'; if (on) me.solid?.(true); asked = true; setLand(on).then((yes) => { if (dead || tr !== me) return; S.land = on && yes; asked = S.land; if (on && !yes) canLand = false; me.flat = !on; me.step = on ? 'ui' : ''; me.s = 0; if (!on) me.solid?.(false); S.resize(); }); };
  const drawTurn = (dt) => { tr.s += dt; const a = tr.step === 'ui' ? clamp(tr.s / 240, 0, 1) : tr.step === 'hide' ? 1 - clamp(tr.s / 140, 0, 1) : 0; S.at(); ctx.fillStyle = '#0a1213'; ctx.fillRect(0, 0, S.w, S.h); if (a > 0) S.scene?.draw?.(dt); S.at(); ctx.globalAlpha = 1 - a; if (a < 1) tr.back?.(); ctx.globalAlpha = 1; if (tr.step === 'ui' && a >= 1) { const { done } = tr; tr = null; done?.(); } else if (tr.step === 'hide' && a <= 0) goLand(false); };
  const drawSwing = (dt) => {
    if (tr.step) { drawTurn(dt); return; } const T = tr.flat ? (tr.out ? 330 : 300) : tr.out ? 430 : 480; if (tr.ready && tr.wait < 600 && !tr.ready()) tr.wait += dt; else tr.t = Math.min(T, tr.t + dt); // 图还没到先等一下，最多 0.6 秒
    let r = tr.r; if (!r) { r = tr.from?.(); if (!r || !(r.width > 40 && r.height > 40) || r.left > cw - 20 || r.top > ch - 20 || r.left + r.width < 20 || r.top + r.height < 20) r = { left: cw * 0.3, top: ch / 2 - cw * 0.2, width: cw * 0.4, height: cw * 0.4 }; tr.r = r; }
    const t = tr.out ? 1 - tr.t / T : tr.t / T; const part = (a, b) => clamp((t - a) / (b - a), 0, 1); const mix = (a, b) => a + (b - a) * e; // t：0 卡片，1 横屏
    const q = tr.out ? 1 - t : t; const c = q ** 1.2; const e0 = c * c * (3 - 2 * c); const e = tr.out ? 1 - e0 : e0; // 先慢后快，最后收稳
    const lw = mix(r.width, S.w); const lh = mix(r.height, S.h); const ang = S.rot ? (e * Math.PI) / 2 : 0; const k = Math.max(lw / S.w, lh / S.h); const poster = 1 - part(0.3, 0.5); const ui = tr.flat ? 0 : part(0.62, 1) ** 1.3;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, cv.width, cv.height); ctx.fillStyle = `rgba(10,18,19,${0.55 * e})`; ctx.fillRect(0, 0, cv.width, cv.height);
    mv = { x: mix(r.left + r.width / 2, cw / 2), y: mix(r.top + r.height / 2, ch / 2), c: Math.cos(ang), s: Math.sin(ang), k }; const w = lw / k; const h = lh / k; const x = (S.w - w) / 2; const y = (S.h - h) / 2;
    ctx.save(); S.at(); S.rr(x, y, w, h, (18 * (1 - e)) / k); ctx.clip(); if (ui > 0 || !tr.back) S.scene?.draw?.(dt); S.at(); if (ui < 1 && tr.back) { ctx.globalAlpha = 1 - ui; tr.back(); } ctx.globalAlpha = poster; if (poster > 0 && tr.pic) S.cover(tr.pic, x, y, w, h); ctx.restore(); mv = null; ctx.globalAlpha = 1;
    const a = part(0, 0.12); if (a < 1) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalCompositeOperation = 'source-over'; } // 和页面上那张卡片（上面有字）接上
    if (tr.t >= T && tr.flat && !tr.out) { goLand(true); return; }
    if (tr.t >= T) { const { done } = tr; tr = null; done?.(); if (!dead) S.render(0); } // 收尾时画布要是改了尺寸会被清空，马上补画一帧，不留空白
  };
  S.resize = () => {
    const r = cv.getBoundingClientRect(); if (r.width < 50 || r.height < 50) return; cw = r.width; ch = r.height; dpr = Math.min(2, window.devicePixelRatio || 1); const W = Math.round(cw * dpr); const H = Math.round(ch * dpr); if (cv.width !== W) cv.width = W; if (cv.height !== H) cv.height = H;
    S.rot = turn && cw < ch && !tr?.flat; S.w = S.rot ? ch : cw; S.h = S.rot ? cw : ch; S.u = clamp(S.h / 390, 0.86, 1.7);
    // 小程序：转过来以后状态栏在最左边一条，胶囊按钮在左上角。L：最左能放到哪；TL：胶囊右边；CY：胶囊下面（比它低的内容可以一直贴到 L）
    const c = capsule(); if (c && S.rot) { S.L = Math.max(28, c.bar) + 2; S.TL = c.bottom + 8; S.CY = cw - c.left + 8; S.R = S.TR = 22; } else { S.L = 16; S.TL = 16; S.CY = 0; S.R = S.TR = 16; }
    // 真横屏：左边让开刘海（挖孔），右上角是胶囊。TR：最上面一排右边让多少；胶囊以下的可以一直贴到 R
    const g = turn && cw > ch ? landEdges(cw) : null; if (g) { S.L = S.TL = Math.max(16, g.l); S.R = Math.max(16, g.r, cw - g.right); S.TR = Math.max(S.R, cw - g.left + 10); }
    S.X0 = (y) => (S.CY > y + 2 ? S.TL : S.L + 4); // 从 y 往下铺的一页，左边从哪开始才不被胶囊压住
  };
  const xy = (cx, cy) => { const r = cv.getBoundingClientRect(); const x = cx - r.left; const y = cy - r.top; return S.rot ? [y, r.width - x] : [x, y]; };
  const down = (id, x, y) => { for (let i = S.hits.length - 1; i >= 0; i--) { const q = S.hits[i]; if (x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h) { q.fn?.(); return; } } S.scene?.down?.(id, x, y); };
  S.down = down; const tap = (id, x, y) => { if (!tr && !stuck) down(id, x, y); }; // 转的时候、画面停着等图的时候，看到的和点到的对不上，手指先不算
  const on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); offs.push(() => el.removeEventListener(ev, fn, o)); };
  if (isMini) on(cv, 'mtouch', (e) => { const { id, phase } = e.detail; const [x, y] = xy(e.clientX, e.clientY); if (phase === 'down') tap(id, x, y); else if (phase === 'move') S.scene?.move?.(id, x, y); else S.scene?.up?.(id); });
  else {
    on(cv, 'pointerdown', (e) => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* 旧浏览器 */ } tap(e.pointerId, ...xy(e.clientX, e.clientY)); });
    on(cv, 'pointermove', (e) => S.scene?.move?.(e.pointerId, ...xy(e.clientX, e.clientY)));
    for (const n of ['pointerup', 'pointercancel']) on(cv, n, (e) => S.scene?.up?.(e.pointerId));
    on(cv, 'contextmenu', (e) => e.preventDefault());
    on(window, 'keydown', (e) => { const k = String(e.key).toLowerCase(); if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k)) e.preventDefault(); if (e.repeat || tr) return; keys.add(k); S.scene?.key?.(k); });
    on(window, 'keyup', (e) => keys.delete(String(e.key).toLowerCase())); on(window, 'blur', () => keys.clear());
  }
  on(window, 'resize', S.resize);
  // 撒彩带（12-23）：画在这张画布上，跟着画面一起横过来。fx.js 那套是网页元素，永远按竖屏往下落，行动里别用
  let bits = []; const BC = ['#ff5252', '#ffd23f', '#43a047', '#29b6f6', '#ab47bc', '#ff8a65', '#fff59d'];
  S.confetti = (n = 70) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return; const R = Math.random;
    for (let i = 0; i < n; i++) bits.push({ x: R(), dx: (R() - 0.5) * 0.3, a: R() * 6.28, va: (R() - 0.5) * 0.012, c: BC[i % BC.length], k: i % 3, t: -R() * 400, T: 1700 + R() * 1300 });
  };
  const drawBits = (dt) => {
    S.at(); bits = bits.filter((b) => (b.t += dt) < b.T);
    for (const b of bits) {
      if (b.t < 0) continue; const p = b.t / b.T; ctx.save(); ctx.globalAlpha = p > 0.85 ? (1 - p) / 0.15 : 1; ctx.fillStyle = b.c; ctx.translate((b.x + b.dx * p) * S.w, -20 + (S.h + 40) * p); ctx.rotate(b.a + b.va * b.t);
      if (b.k === 1) { ctx.beginPath(); ctx.arc(0, 0, 4 * S.u, 0, 6.29); ctx.fill(); } else if (b.k) ctx.fillRect(-7 * S.u, -3 * S.u, 14 * S.u, 6 * S.u); else ctx.fillRect(-5 * S.u, -7 * S.u, 10 * S.u, 14 * S.u); ctx.restore();
    }
    ctx.globalAlpha = 1;
  };
  S.render = (dt) => { if (!S.w) S.resize(); if (!S.w) return; S.hits = []; ctx.globalAlpha = 1; if (tr) { drawSwing(dt); return; } S.at(); S.back('#0a1213', 0, 0, S.w, S.h); S.scene?.draw?.(dt); if (bits.length) drawBits(dt); };
  // 一帧画到一半出错：后面的东西都画不出来，孩子只看见背景。开发版把原因写在屏幕底下，截图发来就知道是哪儿
  let stuck = false; let told = ''; const oops = (e) => { const w = String(e?.message || e); if (w !== told) { told = w; console.error(e); } if (!isDev) return; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = '#7a1010'; ctx.fillRect(0, ch - 96, cw, 96); ctx.fillStyle = '#fff'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const n = Math.floor(cw / 8); for (let i = 0; i < 4; i++) ctx.fillText(`${i ? '' : '画面出错，截图发给 Claude：'}${`${w} ${String(e?.stack || '').split('\n')[1] || ''}`.slice(i ? n * i - 14 : 0, n * (i + 1) - 14)}`, 10, ch - 82 + i * 19); };
  const frame = (t) => { if (dead) return; raf = requestAnimationFrame(frame); const dt = last ? Math.min(50, t - last) : 16; last = t; if (S.hold) return; try { stuck = held(); if (!stuck) S.render(dt); else S.lost = (S.lost || 0) + dt / 1000; } catch (e) { oops(e); } };
  S.start = () => { S.resize(); if (covered() && !gate) S.fresh('page'); raf = requestAnimationFrame(frame); };
  S.stop = () => { dead = true; if (asked) setLand(false); cancelAnimationFrame(raf); offs.forEach((f) => f()); };

  // ---------- 画界面的小工具 ----------
  const rr = S.rr = (x, y, a, b, r) => { r = Math.min(r, a / 2, b / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + a, y, x + a, y + b, r); ctx.arcTo(x + a, y + b, x, y + b, r); ctx.arcTo(x, y + b, x, y, r); ctx.arcTo(x, y, x + a, y, r); ctx.closePath(); };
  S.box = (x, y, a, b, fill = INK, line = LINE, r = 2) => { rr(x, y, a, b, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (line) { ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.stroke(); } };
  // 切一个角的方块（按钮、卡片都用它）
  S.cut = (x, y, a, b, fill, line = null, c = 9) => { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + a - c, y); ctx.lineTo(x + a, y + c); ctx.lineTo(x + a, y + b); ctx.lineTo(x + c, y + b); ctx.lineTo(x, y + b - c); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (line) { ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.stroke(); } };
  const W = (t) => (S.word ? S.word(t) : t); // 低年级把大人词换掉（raid-words.js），平时不动
  const tx = S.tx = (t, x, y, s = 13, c = '#fff', al = 'left', wt = 700, sh = false) => { t = W(t); ctx.font = `${wt} ${s}px ${F}`; ctx.textAlign = al; ctx.textBaseline = 'middle'; if (sh) { ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.72)'; ctx.lineJoin = 'round'; ctx.strokeText(t, x, y); } ctx.fillStyle = c; ctx.fillText(t, x, y); };
  S.wide = (t, s, wt = 700) => { t = W(t); ctx.font = `${wt} ${s}px ${F}`; return ctx.measureText(t).width; };
  S.fitTx = (t, x, y, max, s, c, al = 'center', wt = 700) => { const m = S.wide(t, s, wt); tx(t, x, y, m > max ? Math.max(9, (s * max) / m) : s, c, al, wt); };
  // 长题目折行：先缩小字，最多 max 行；数字、拼音、英文不从中间断开，标点不放行首。返回占多高
  S.lines = (t, s, wide, wt = 800) => { t = W(t); const out = ['']; ctx.font = `${wt} ${s}px ${F}`; for (const c of String(t).match(/[A-Za-z0-9.\u00c0-\u024f]+|[^]/g) || []) { const l = out[out.length - 1]; if (l && ctx.measureText(l + c).width > wide && !/^[，。？！、；：」』）》,.?!)]$/.test(c)) out.push(c === ' ' || c === '　' ? '' : c); else out[out.length - 1] = l + c; } return out; };
  S.wrapTx = (t, x, y, wide, s, min, max, c, al = 'center', wt = 800) => { let ls = S.lines(t, s, wide, wt); while ((ls.length > max || (ls.length > 1 && ls[ls.length - 1].length <= 3)) && s > min) { /* 最后一行别只剩一两个字 */ s = Math.max(min, s - 1); ls = S.lines(t, s, wide, wt); } const lh = s * 1.32; ls.forEach((l, i) => tx(l, x, y + lh * (i + 0.5), s, c, al, wt)); return ls.length * lh; };
  S.dotTx = (t, x, y, wide, s, c, al = 'left', wt = 700) => { t = W(String(t)); if (S.wide(t, s, wt) > wide) { while (t.length > 1 && S.wide(`${t}…`, s, wt) > wide) t = t.slice(0, -1); t += '…'; } tx(t, x, y, s, c, al, wt); };
  S.hit = (x, y, w, h, fn) => S.hits.push({ x, y, w, h, fn });
  S.btn = (x, y, a, b, label, fn, { main = false, s = 14, off = false } = {}) => { S.cut(x, y, a, b, main ? G : 'rgba(255,255,255,.09)', main ? null : LINE, Math.min(9, b / 4)); ctx.globalAlpha = off ? 0.4 : 1; tx(label, x + a / 2, y + b / 2 + 0.5, s, main ? '#06231a' : '#e8f2ee', 'center', 800); ctx.globalAlpha = 1; if (fn && !off) S.hit(x - 3, y - 3, a + 6, b + 6, fn); };
  S.fit = (src, x, y, bw, bh, flip = false) => { const i = S.img(src); if (!S.ok(i)) return; const k = Math.min(bw / i.width, bh / i.height); const iw = i.width * k; const ih = i.height * k; const X = x + (bw - iw) / 2; const Y = y + (bh - ih) / 2; if (!flip) { ctx.drawImage(i, X, Y, iw, ih); return; } ctx.save(); ctx.translate(X + iw, Y); ctx.scale(-1, 1); ctx.drawImage(i, 0, 0, iw, ih); ctx.restore(); };
  S.cover = (src, x, y, bw, bh, py = 0.5) => { const i = S.img(src); if (!S.ok(i)) return; const k = Math.max(bw / i.width, bh / i.height); const sw = bw / k; const sh = bh / k; ctx.drawImage(i, (i.width - sw) / 2, (i.height - sh) * py, sw, sh, x, y, bw, bh); };
  // 细线小图标
  S.glyph = (k, x, y, s, c) => {
    ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = Math.max(1.6, s * 0.13); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; const L = (...p) => { ctx.beginPath(); p.forEach(([a, b], i) => (i ? ctx.lineTo(x + a * s, y + b * s) : ctx.moveTo(x + a * s, y + b * s))); ctx.stroke(); };
    if (k === 'fire') for (const dx of [-0.42, 0, 0.42]) { const bx = x + dx * s; ctx.beginPath(); ctx.moveTo(bx - s * 0.13, y + s * 0.5); ctx.lineTo(bx - s * 0.13, y - s * 0.12); ctx.quadraticCurveTo(bx - s * 0.12, y - s * 0.45, bx, y - s * 0.58); ctx.quadraticCurveTo(bx + s * 0.12, y - s * 0.45, bx + s * 0.13, y - s * 0.12); ctx.lineTo(bx + s * 0.13, y + s * 0.5); ctx.closePath(); ctx.fill(); }
    else if (k === 'reload') { ctx.beginPath(); ctx.arc(x, y, s * 0.5, -0.4, 4.4); ctx.stroke(); L([0.24, -0.3], [0.52, -0.16], [0.62, -0.48]); }
    else if (k === 'med') { ctx.fillRect(x - s * 0.16, y - s * 0.5, s * 0.32, s); ctx.fillRect(x - s * 0.5, y - s * 0.16, s, s * 0.32); }
    else if (k === 'bag') { rr(x - s * 0.42, y - s * 0.3, s * 0.84, s * 0.82, s * 0.16); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y - s * 0.32, s * 0.22, Math.PI, 0); ctx.stroke(); L([-0.24, 0.12], [0.24, 0.12]); }
    else if (k === 'look') { ctx.beginPath(); ctx.arc(x - s * 0.08, y - s * 0.08, s * 0.34, 0, 6.29); ctx.stroke(); L([0.18, 0.18], [0.5, 0.5]); }
    else if (k === 'lock') { rr(x - s * 0.36, y - s * 0.06, s * 0.72, s * 0.56, s * 0.08); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y - s * 0.1, s * 0.24, Math.PI, 0); ctx.stroke(); }
    else if (k === 'x') { L([-0.35, -0.35], [0.35, 0.35]); L([0.35, -0.35], [-0.35, 0.35]); }
    else if (k === 'say') { ctx.beginPath(); ctx.moveTo(x - s * 0.5, y - s * 0.16); ctx.lineTo(x - s * 0.24, y - s * 0.16); ctx.lineTo(x + s * 0.04, y - s * 0.42); ctx.lineTo(x + s * 0.04, y + s * 0.42); ctx.lineTo(x - s * 0.24, y + s * 0.16); ctx.lineTo(x - s * 0.5, y + s * 0.16); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(x + s * 0.08, y, s * 0.34, -0.9, 0.9); ctx.stroke(); }
    else if (k === 'nade') { ctx.beginPath(); ctx.arc(x, y + s * 0.14, s * 0.36, 0, 6.29); ctx.fill(); ctx.fillRect(x - s * 0.13, y - s * 0.42, s * 0.26, s * 0.24); L([0.12, -0.4], [0.42, -0.3], [0.44, 0.02]); }
    else if (k === 'roll') { ctx.beginPath(); ctx.arc(x, y, s * 0.4, 0.5, 5.2); ctx.stroke(); L([0.02, -0.52], [0.24, -0.34], [0.06, -0.12]); ctx.beginPath(); ctx.arc(x, y, s * 0.12, 0, 6.29); ctx.fill(); }
    else if (k === 'air') { ctx.beginPath(); ctx.arc(x, y - s * 0.08, s * 0.5, Math.PI, 0); ctx.closePath(); ctx.fill(); L([-0.48, -0.04], [0, 0.4], [0.48, -0.04]); ctx.fillRect(x - s * 0.15, y + s * 0.3, s * 0.3, s * 0.26); }
    else if (k === 'ult') { ctx.beginPath(); ctx.moveTo(x + s * 0.12, y - s * 0.58); ctx.lineTo(x - s * 0.36, y + s * 0.1); ctx.lineTo(x - s * 0.04, y + s * 0.1); ctx.lineTo(x - s * 0.12, y + s * 0.58); ctx.lineTo(x + s * 0.36, y - s * 0.12); ctx.lineTo(x + s * 0.04, y - s * 0.12); ctx.closePath(); ctx.fill(); }
    else if (k === 'ok') L([-0.4, 0], [-0.1, 0.3], [0.45, -0.35]);
  };
  // 一件东西的格子：底色是品质色
  S.cell = (x, y, a, b, it, { on: act = false, QC }) => { rr(x, y, a, b, 2); ctx.fillStyle = 'rgba(14,22,22,.92)'; ctx.fill(); ctx.globalAlpha *= 0.42; ctx.fillStyle = QC[it.q]; ctx.fill(); ctx.globalAlpha /= 0.42; ctx.fillRect(x, y + b - 3, a, 3); if (act) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); } S.fit(it.img, x + 4, y + 4, a - 8, b - 10); };
  return S;
}
