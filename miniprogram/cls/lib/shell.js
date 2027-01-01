// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, Image, requestAnimationFrame, cancelAnimationFrame } from '../../dom/globals.js';
// 小节课的外壳（2026-12-26）：整屏一页，一步一步走；上面能动手的画布，底下按钮、键盘或者讲解。样式是 styles.css 末尾的 .nq-*（答题页）和 .cl-*
//   一节课是一串步骤 STEPS：每步是一个函数 (K) => {}，K 里有这一步能用的东西（见 openLesson）
//   画布自己管（stage）：画面按 390 宽来画，屏幕多高就整张缩放；小程序的画布会盖住别的元素，所以按钮、讲解都排在画布下面，不叠在上面
import { ownArt } from '../../web/redraw.js';
import { worth } from '../../web/today.js';
import { gainHtml } from './gains.js';
import * as S from '../../web/store.js';
import { modal, esc } from '../../web/app.js';
import { watchImg } from '../../web/loading.js';
import { sfx } from '../../web/sound.js';
import { isMini, playVoice, playVoiceSeq } from '../../web/platform.js';
import { sunSvg, seedSvg } from '../../web/art.js';
import { lessonById } from '../../web/lessons.js';
import { progressOf, saveStep } from '../../web/class-progress.js';

const LOAD = { field: () => require.async('./field.js'), angle: () => require.async('./angle.js'), window: () => require.async('./window.js'), river: () => require.async('./river.js'), melon: () => require.async('./melon.js'),
  // 一、二、三、五年级的动手课（2026-12-28）
  ten: () => require.async('./ten.js'), pay: () => require.async('./pay.js'), ruler: () => require.async('./ruler.js'), times: () => require.async('./times.js'), walk: () => require.async('./walk.js'), cake: () => require.async('./cake.js'), hundred: () => require.async('./hundred.js'), cut: () => require.async('./cut.js') };

const F = '"PingFang SC","Microsoft YaHei",sans-serif';
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const FRUIT = (a, i) => ({ src: `play/fruit_${a}`, sx: i % 4, sy: Math.floor(i / 4), n: 4, m: 2 });

// 画布：W 固定 390，H 由这一步定；scene.max 有的话，屏幕高就长高到 max（draw 里一律用 g.H）；draw(g) 里用 g 的小工具画
export function stage(cv, H, scene) {
  const c = cv.getContext('2d'); const IMG = new Map(); let raf = 0; let dead = false; let dirty = true; let k = 1; let ox = 0; let oy = 0; let dpr = 1; let hold = null; let framed = false; const run = [];
  const img = (n) => { let i = IMG.get(n); if (!i) { i = watchImg(new Image()); i.onload = () => { dirty = true; }; i.src = ownArt(`/sprites/${n}.webp`); IMG.set(n, i); } return i; };
  const ok = (i) => i.complete !== false && i.width > 0;
  const g = { c, W: 390, H, img,
    rr(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); },
    box(x, y, w, h, r, fill, line, lw = 2) { g.rr(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw; c.stroke(); } },
    // 图：n 是名字，或者 { src, sx, sy, n, m }（一张图里的第几格）
    pic(n, x, y, w, h, { flip = false, a = 1, rot = 0 } = {}) {
      const cell = typeof n === 'object' ? n : null; const i = img(cell ? cell.src : n); if (!ok(i)) return; const sw = cell ? i.width / cell.n : i.width; const sh = cell ? i.height / cell.m : i.height; const s = Math.min(w / sw, h / sh); const dw = sw * s; const dh = sh * s;
      c.save(); c.globalAlpha = a; c.translate(x + w / 2, y + h / 2); if (rot) c.rotate(rot); if (flip) c.scale(-1, 1); c.drawImage(i, cell ? cell.sx * sw : 0, cell ? cell.sy * sh : 0, sw, sh, -dw / 2, -dh / 2, dw, dh); c.restore();
    },
    cover(n, x, y, w, h, py = 0.5) { if (!x && !y && h >= g.H - 1) framed = true; const i = img(n); if (!ok(i)) return; const s = Math.max(w / i.width, h / i.height); const sw = w / s; const sh = h / s; c.drawImage(i, (i.width - sw) / 2, (i.height - sh) * py, sw, sh, x, y, w, h); },
    part(n, [a, b, p, q], [x, y, w, h]) { const i = img(n); if (ok(i)) c.drawImage(i, a * i.width, b * i.height, p * i.width, q * i.height, x, y, w, h); },
    tile(n, x, y, w, h, s) { const i = img(n); if (!ok(i)) return; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); for (let b = y; b < y + h; b += s) for (let a = x; a < x + w; a += s) c.drawImage(i, a, b, s, s); c.restore(); },
    txt(t, x, y, s = 18, col = '#3d2817', al = 'center', wt = 800, halo = '') { c.font = `${wt} ${s}px ${F}`; c.textAlign = al; c.textBaseline = 'middle'; if (halo) { c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = halo; c.strokeText(t, x, y); } c.fillStyle = col; c.fillText(t, x, y); },
    wide(t, s = 18, wt = 800) { c.font = `${wt} ${s}px ${F}`; return c.measureText(t).width; },
    // 奶白小牌子：图上的字都垫一块，看得清
    tag(t, x, y, s = 17, al = 'center') { const w = g.wide(t, s) + 22; const l = al === 'left' ? x : al === 'right' ? x - w : x - w / 2; g.box(l, y - s, w, s * 2, 12, '#fff8e6', '#d9bd84', 1.5); g.txt(t, l + w / 2, y + 0.5, s); },
    line(x, y, a, b, col, w = 5) { c.beginPath(); c.moveTo(x, y); c.lineTo(a, b); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); },
    dot(x, y, r, fill, line, lw = 4) { c.beginPath(); c.arc(x, y, r, 0, 6.2832); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw; c.stroke(); } },
  };
  const fit = () => {
    const r = cv.getBoundingClientRect(); if (r.width < 50 || r.height < 40) return; dpr = Math.min(2, window.devicePixelRatio || 1); const w = Math.round(r.width * dpr); const h = Math.round(r.height * dpr); if (cv.width !== w) cv.width = w; if (cv.height !== h) cv.height = h;
    g.H = Math.max(H, Math.min(scene.max || H, Math.floor((390 * r.height) / r.width))); k = Math.min(r.width / 390, r.height / g.H); ox = (r.width - 390 * k) / 2; oy = (r.height - g.H * k) * 0.4; dirty = true;
  };
  const frame = () => {
    if (dead) return; raf = requestAnimationFrame(frame); const t = Date.now();
    for (let i = run.length - 1; i >= 0; i--) { const a = run[i]; const p = Math.min(1, (t - a.t) / a.ms); a.fn(p); dirty = true; if (p >= 1) { run.splice(i, 1); a.done?.(); } }
    if (!dirty && !scene.live) return; dirty = false; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(k * dpr, 0, 0, k * dpr, ox * dpr, oy * dpr);
    framed = false; c.save(); g.rr(0, 0, 390, g.H, 18); c.clip(); scene.draw(g); c.restore();
    if (framed) { g.box(1.5, 1.5, 387, g.H - 3, 17, null, '#7a4a22', 3); g.box(4.5, 4.5, 381, g.H - 9, 14, null, 'rgba(255,244,214,.9)', 3); } // 整张是图的：深棕细边 + 奶油薄边，和别处的图片卡一样
  };
  const xy = (x, y) => { const r = cv.getBoundingClientRect(); return [(x - r.left - ox) / k, (y - r.top - oy) / k]; };
  const hand = (ph, id, x, y) => {
    if (ph === 'down') { if (hold != null) return; hold = id; } else if (id !== hold) return;
    scene.hand?.(ph, ...xy(x, y)); dirty = true; if (ph === 'up') hold = null;
  };
  if (isMini) cv.addEventListener('mtouch', (e) => hand(e.detail.phase, e.detail.id, e.clientX, e.clientY));
  else {
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* 旧浏览器 */ } hand('down', e.pointerId, e.clientX, e.clientY); });
    cv.addEventListener('pointermove', (e) => hand('move', e.pointerId, e.clientX, e.clientY));
    for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, (e) => hand('up', e.pointerId, e.clientX, e.clientY));
  }
  const rs = () => fit(); window.addEventListener('resize', rs); fit(); raf = requestAnimationFrame(frame);
  return { g, scene, draw: () => { dirty = true; }, fit, anim: (ms, fn, done) => run.push({ t: Date.now(), ms, fn, done }), stop: () => { dead = true; cancelAnimationFrame(raf); window.removeEventListener('resize', rs); } };
}

// 打开一节：onDone() 学完或走开都会叫。test：自测用，能直接跳到第几步
export async function openLesson(id, { onDone, step = null, hot = false, read, canRead } = {}) {
  const info = lessonById(id); if (!info) return null;
  const kid = S.currentKid();
  const { STEPS, L = info } = LOAD[id] ? await LOAD[id]() : (await require.async('./workshop.js')).lessonPlan(info); const N = STEPS.length; const me = S.profile()?.avatar || 'pea';
  if (kid !== S.currentKid()) return null;
  const low = (L.subj === 'curio' ? S.gradeNum() || 4 : L.grade) <= 2; // 一、二年级（好奇屋看孩子的年级）：题目、选项、提示、讲解都自动读
  const saved = step == null ? progressOf(kid)[id] : null;
  let i = step ?? saved?.i ?? 0;
  if (!Number.isInteger(i) || i < 0 || i >= N) i = 0;
  const G = saved?.G || {};
  const mistakes = saved?.mistakes || {};
  let miss = 0; let closed = false; let version = 0;
  const save = () => {
    if (!closed && !ended && step == null) saveStep(kid, id, i || miss || G.readMode ? { i, G, mistakes } : null);
  };
  let st = null; let click = null; let ended = false; let challenge = false; let hook = {}; // hook：这一步交出来的自测入口（solve 做对、wrong 做错一次、demo 摆到半路）
  const m = modal('', { className: `cp-page nq cl ${low ? 'low' : ''}`, onClose: () => { save(); closed = true; clearTimeout(rd); if (low) playVoiceSeq([], true); st?.stop(); st = null; onDone?.(ended ? { id, challenge } : null); } });
  m.el.parentElement.classList.add('cp-bg'); m.el.insertAdjacentHTML('beforebegin', '<img class="cp-paper" src="/sprites/ui/page_paper.webp" alt="" data-fill draggable="false">');
  const q = (s) => m.el.querySelector(s); const live = () => !closed && !ended && kid === S.currentKid() && m.el.isConnected !== false;
  // 自动读：等一下再读（题目和选项一起出来，只读一遍）；K.quiet 是这一步先放英语录音，不抢着读
  let rd = null; const can = (t) => !!t && !!canRead?.(t);
  const later = (ms = 350, t = null) => { if (!low || (K.quiet && !t)) return; clearTimeout(rd); const v = version; rd = setTimeout(() => { if (live() && v === version && can(t || K.text)) read?.(t || K.text); }, ms); };
  const K = {
    low, later, readItem: (t) => later(250, t),
    L, G, me, sfx, esc, get st() { return st; }, img: (n) => ownArt(`/sprites/${n}.webp`),
    // say：读出来的话和写着的不一样时用（低年级把伙伴说的话也读进去）
    head(small, big, say = null) {
      K.text = K.said = say || big; later();
      const btn = (low || !/[a-z]/i.test(big.replace(/<[^>]*>/g, ''))) && can(K.text) ? '<button class="cw-read" data-read="1" aria-label="读题"><img src="/sprites/icons/ui_say.webp" alt=""></button>' : '';
      q('.cl-hd').innerHTML = `${btn}<small>${small}</small><b>${big}</b>`; },
    // 能动手的画布：H 是画面多高（宽固定 390），scene = { draw(g), hand(阶段, x, y) }
    canvas(H, scene, ground = false) { const h = q('.cl-st'); h.innerHTML = '<canvas class="cl-cv" data-touch="1"></canvas>'; h.classList.remove('off'); q('.cl-b').classList.toggle('gr', ground); st = stage(q('.cl-cv'), H, scene); return st; },
    ex(html) { q('.cl-ex').innerHTML = html; },
    foot(html) { q('.cl-foot').innerHTML = html; st?.fit(); },
    btn(label, key = 'ok') { K.foot(`<button class="btn big block sun" data-l="${key}">${label}</button>`); },
    onClick(fn) { click = fn; },
    note(t) { sfx.wrong?.(); mistakes[i] = ++miss; save(); q('.cl-note').innerHTML = `<p class="nq-tip">${t}</p>`; later(300, t); st?.fit(); }, // 差一点：说清差在哪，可以接着试
    tip(t) { q('.cl-note').innerHTML = t ? `<p class="nq-tip">${t}</p>` : ''; st?.fit(); },
    voice(text) { playVoice(`/sprites/voice/en/${text.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 60)}.m4a`); },
    // 由孩子自己标记是否开口，不能据此推断发音或口语成绩。
    speak(then) {
      K.foot('<div class="cl-two"><button class="btn big block ghost" data-l="skip">先看选项</button><button class="btn big block sun" data-l="said">我说过了</button></div>');
      K.onClick(k => {
        if (k !== 'said' && k !== 'skip') return;
        G.spoke = k === 'said'; save(); click = null; then();
      });
    },
    // 数字键盘：交了叫 fn(数)；不对就 K.note，键盘自己清空
    pad(fn) {
      let v = ''; const show = () => { const submit = q('[data-lk=\"好\"]'); if (submit) submit.disabled = !v; const x = q('.nq-in'); if (x) x.innerHTML = esc(v) || '<i>点下面的数字</i>'; };
      K.foot(`<div class="nq-in"></div><div class="nq-keys cl-keys">${['1', '2', '3', '4', '5', '⌫', '6', '7', '8', '9', '0', '好'].map((k) => (k === '好' ? '<i></i>' : `<button data-lk="${k}">${k}</button>`)).join('')}</div><button class="btn big block sun" data-lk="好">交答案</button>`); show();
      K.key = (k) => { if (k === '⌫') v = v.slice(0, -1); else if (k === '好') { if (v) { const x = Number(v); v = ''; show(); fn(x); } return; } else if (v.length < 6) v += k; K.tip(''); sfx.tap(); show(); };
    },
    // 讲明白：底下出讲解，点了走下一步（go 可以换成别的）
    say(h, p, { b = '下一步', go = null, owl = 'happy', parts = null } = {}) {
      if (!live()) return;
      K.explain = p;
      later(400, `${h}。${p}`);
      const listen = (low || !/[a-z]/i.test(p.replace(/<[^>]*>/g, ''))) && can(p) ? '<button class="cw-read" data-read="2">听讲解</button>' : '';
      K.tip(''); q('.cl-foot').innerHTML = ''; sfx.coin?.(); q('.cl-dr').innerHTML = `<section class="nq-dr ms-fb ok"><img class="nq-owl" src="/sprites/study/owl_teacher_${owl}.webp" alt="" draggable="false"><h3>${h}</h3>${parts ? `<div class="nq-parts">${parts.map(([w, z, hi]) => `<span class="${hi ? 'hi' : ''}">${esc(w)}<small>${esc(z)}</small></span>`).join('')}</div>` : ''}<p>${p}</p>${listen}<button class="btn big block sun" data-l="dr">${b}</button></section>`;
      K.after = go || K.next; st?.fit(); const b2 = q('.cl-b'); b2.scrollTop = 9999;
    },
    // 选一选：list = [[字, 对不对, 选错时说的话], …]，选对了叫 fn
    pick(list, fn, two = false) {
      K.list = list; if (low) { K.text = [K.said, ...list.map((x) => x[0])].join('。'); later(); }
      K.foot(`<div class="nq-ops ${two ? 'tf' : ''}">${list.map(([t], n) => `<button class="nq-op" data-lo="${n}">${t}</button>`).join('')}</div>`);
      K.opt = (n, b) => { const o = list[n]; if (o[1]) { b.classList.add('ok'); K.opt = null; sfx.coin?.(); K.delay(() => fn(n), 420); } else { b.classList.add('no'); b.disabled = true; K.note(o[2]); } };
    },
    delay(fn, ms) { const v = version; setTimeout(() => { if (live() && v === version) fn(); }, ms); },
    save,
    next() { if (!live()) return; i++; if (i >= N) finish(); else show(); },
    get misses() { return miss; },
  };
  const show = () => {
    st?.stop(); st = null; click = null; K.key = null; K.opt = null; K.after = null; K.quiet = false; K.list = null; clearTimeout(rd); miss = mistakes[i] || 0; version++; save();
    m.el.innerHTML = `<header class="cp-top nq-top"><img class="tp-bg" src="/sprites/ui/topwood.webp" alt="" data-fill draggable="false"><button class="cp-back ic" data-quit="1" aria-label="关闭"><img src="/sprites/icons/ui_close.webp" width="40" height="40" alt="" draggable="false"></button>${i ? '<button class="cl-restart" data-restart="1">从头学</button>' : ''}<div class="nq-prog"><i style="width:${Math.round((i / N) * 100)}%"></i></div><b class="nq-n">${i + 1} / ${N}</b></header>
      <div class="cl-b"><div class="cl-hd"></div><div class="cl-st off"></div><div class="cl-ex"></div></div><div class="cl-note"></div><footer class="nq-foot cl-foot"></footer><div class="cl-dr"></div>`;
    hook = STEPS[i](K) || {}; st?.fit();
  };
  const finish = () => {
    if (!live()) return;
    ended = true; if (step == null) saveStep(kid, id, null);
    st?.stop(); st = null; const cur = L.unit === 'curio';
    // 沿用按组的奖励和门票规则。独立完成、提示后完成和隔天复习另记。
    const total = 5; const correct = Math.max(3, total - Object.values(mistakes).filter(n => n > 1).length);
    const help = Object.keys(mistakes).map(Number);
    const independent = !mistakes[N - 2] && !mistakes[N - 1];
    const was = worth(); const ev = cur ? S.recordCurio({ id: L.id, name: L.name, correct, total }) : S.recordLesson({ unit: L.unit, name: L.name, subj: { math: '数学', eng: '英语', chn: '语文' }[L.subj], correct, total, extra: { cls: L.id, help, independent, ...(typeof G.spoke === 'boolean' ? { spoke: G.spoke } : {}), ...(G.readMode ? { readMode: true } : {}) }, hot });
    clearTimeout(rd); if (low && can(L.ask)) setTimeout(() => { if (!closed) read?.(`回家考考爸爸妈妈。${L.ask}`); }, 900);
    const got = [ev.sun ? `<span>${sunSvg(24)}<b>+${ev.sun}</b></span>` : '', ev.insp ? `<span><img src="/sprites/lab/lab_spark.webp" width="24" height="24" alt="" draggable="false"><b>+${ev.insp}</b></span>` : '', ...Object.entries(ev.seeds || {}).map(([k, n]) => `<span>${seedSvg(k, 24)}<b>+${n}</b></span>`)].join('');
    if (ev.sun || ev.insp) sfx.win(); else sfx.coin?.();
    m.el.innerHTML = `<div class="cl-end"><div class="cl-end1"><img class="cl-flower" src="${ownArt(`/sprites/plants/${{ math: 'pea', eng: 'star', chn: 'sunflower' }[L.subj] || 'big_sun'}.webp`)}" alt="" draggable="false"><h2>完成了「${L.name}」</h2>
      <p class="cw-summary">${independent ? '最后两步，你都独立完成了。' : '看过提示，你把最后的挑战做完了。'}${G.readMode ? '下次可以只听声音再试。' : ''}</p>
      <section class="cl-card"><b>今天弄明白了</b>${L.got.map(([a, z]) => `<p>${esc(a)}<small>${esc(z)}</small></p>`).join('')}</section>
      <section class="cl-card home"><b>回家考考爸爸妈妈</b><p>${esc(L.ask)}</p></section>
      ${got ? `<div class="cl-got">${got}</div>` : `<p class="cl-none">${cur ? '今天的灵感已经拿过了' : '今天的奖励领完了，这节是多学的'}</p>`}${gainHtml(was)}</div></div><footer class="nq-foot cl-two"><button class="btn big block ${cur ? 'sun' : 'ghost'}" data-l="end">今天到这里</button>${cur ? '' : '<button class="btn big block sun" data-l="challenge">自己试一道</button>'}</footer>`;
  };
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.read) { read?.(d.read === '2' ? K.explain : K.text); return; }
    if (d.restart && live()) {
      for (const obj of [G, mistakes]) for (const k of Object.keys(obj)) delete obj[k];
      i = 0; show(); return;
    }
    if (d.quit) { sfx.tap(); m.close(); return; }
    if (d.l === 'end' || d.l === 'challenge') { sfx.tap(); challenge = d.l === 'challenge'; m.close(); return; }
    if (d.l === 'dr') { sfx.tap(); q('.cl-dr').innerHTML = ''; const f = K.after; K.after = null; st?.fit(); f?.(); return; }
    if (K.after || !live()) return;
    if (d.lk) { K.key?.(d.lk); return; }
    if (d.lo) { K.opt?.(Number(d.lo), b); return; }
    click?.(d.l || '', b);
  });
  show();
  return { m, K, go: (n) => { i = n; show(); }, get i() { return i; }, get h() { return hook; }, get end() { return ended; }, n: N };
}
