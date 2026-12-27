// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园行动的答题面板（12-22 压弹）：换弹、压弹、开锁、破译、订正理赔都用它。打开时外面的世界是停住的，没有任何计时
//   算不出来有五个办法：草稿纸（数字题一直有，别的题点一下打开）、竖式格子、拆开算、换一题、先走
//   第一次错：给一句提示再试一次（和课堂一样：选项少于 3 个的不再试）；第二次错：看讲解，看完点「知道了」
//   用法：const Q = makeAsk(st, { grade })；p = Q.open({ kind, lab, q, … })；每帧 Q.tick(p, dt)、Q.draw(p)；手指交给 Q.down / move / up，键盘交给 Q.key
import { sfx } from '../../web/sound.js';
import { playVoice } from '../../web/platform.js';
import { G, LINE, GOLD, RED, DIM, clamp } from './raid-ui.js';
import { colOf, readCol, stepsOf, hintOf, needWork, workOf } from './raid-calc.js';

const eng = (q) => !q.subj; // 数学、语文的题带 subj；英语没有
export const hearQ = (q) => (q.play ? q.play() : playVoice(q.voice));

export function makeAsk(st, { grade = 3 } = {}) {
  const { ctx, tx, fitTx, box, cut, btn, hit, glyph } = st; const low = grade <= 2; let T = 0;
  const cur = (p) => (p.steps ? p.steps.list[p.steps.i] : p.q);
  const plan = (p) => {
    Object.assign(p, { got: [], used: [], off: [], bad: 0, tries: 0, hint: '', res: null, ink: [], cells: {}, steps: null, at: T, ms: 0, offer: false, pad: false, back: null });
    const c = colOf(p.q); const e = workOf(p.q); p.col = c; p.plain = !!e?.plain; p.useCol = !!c && p.plain && needWork(p.q); p.foc = c?.order[0] || null; p.can = stepsOf(p.q); p.big = !!p.q.big || needWork(p.q);
  };
  const speak = (q) => { if (q.play) { if (q.hear) q.play(); } else if (q.voice && q.mode !== 'spell') playVoice(q.voice); };
  // lab：{ t 标题, s 小字, c 颜色 }；mag：画弹匣（这一匣几发）；swap(旧题)：换一题，left() 还能换几次；manual：应急题的「慢慢压」
  // count(info) 判出对错时叫一次；part(i, n) 拆开算每对一步；shut() 关面板；done(对不对, info) 关了以后；quit() 先走
  const open = (o) => { const p = { t: 'q', lab: null, streak: () => 0, ...o }; plan(p); speak(p.q); return p; };
  const last = (p) => p.col.fill[p.col.fill.length - 1];
  const typed = (p) => (p.useCol && !p.steps ? readCol(p.col, p.cells).s : p.got.join(''));

  // ---------- 判对错 ----------
  const finish = (p, ok, first, picked) => {
    p.res = ok ? 'ok' : 'no'; p.resAt = T; p.first = first; p.picked = picked; p.until = ok ? T + 720 : Infinity;
    const info = { ok, first, picked, ms: p.ms, steps: !!p.steps, big: p.big && !p.steps, q: p.q }; p.info = info; p.count?.(info);
    if (ok) { sfx.confirm(); if (eng(p.q) && ['spell', 'sent'].includes(p.q.mode)) playVoice(p.q.voice); } else { sfx.wrong(); if (p.q.voice) playVoice(p.q.voice); }
  };
  const over = (p) => { if (p.over) return; p.over = true; p.shut?.(p); p.done?.(p.res === 'ok', p.info); };
  const answer = (p, right, picked) => {
    if (!p || p.res) return; const q = cur(p);
    if (p.steps) { // 拆开算：一小步一小步
      const s = p.steps;
      if (right) { p.part?.(s.i, s.list.length); sfx.coin(); } else if (!p.tries) { p.tries = 1; s.slip++; p.hint = hintOf(q, picked); p.got = []; sfx.wrong(); return; } else { s.fail++; sfx.wrong(); }
      s.list[s.i].ok = right; s.i++; p.tries = 0; p.got = []; p.hint = right ? '' : `${q.title.replace('？', '')}${q.a}，接着算下一步`;
      if (s.i >= s.list.length) { s.i = s.list.length - 1; finish(p, !s.fail, !s.fail && !s.slip, picked); } return;
    }
    if (right) { finish(p, true, !p.tries, picked); return; }
    const can = q.mode === 'pick' ? q.opts.length - p.off.length >= 3 : true;
    if (!p.tries && can) {
      p.tries = 1; p.hint = hintOf(q, picked, p.useCol ? p.col : null, p.useCol ? p.cells : null); if (q.mode === 'pick') p.off.push(q.opts.findIndex((o) => String(o) === String(picked)));
      p.got = []; p.used = []; p.bad = 0; if (p.col && !p.plain) p.offer = true;
      if (p.useCol) { const f = last(p); for (let i = 0; i < f.n; i++) delete p.cells[`${f.k},${f.end - i}`]; p.foc = p.col.order.find((c) => c.startsWith(`${f.k},`)); }
      sfx.wrong(); if (q.voice && q.mode === 'pick') playVoice(q.voice); return;
    }
    finish(p, false, false, picked);
  };
  const tile = (p, i) => {
    if (!p || p.res || p.used.includes(i)) return; const q = p.q; const need = q.ans[p.got.length]; const c = q.tiles[i]; const j = q.mode === 'sent' ? ' ' : '';
    if (c === need) { p.used.push(i); p.got.push(c); sfx.tap(); if (p.got.length === q.ans.length) answer(p, true, p.got.join(j)); return; }
    p.bad++; p.badI = i; p.badAt = T; sfx.wrong(); if (p.bad >= 3) answer(p, false, [...p.got, c].join(j));
  };
  const type = (p, k) => {
    if (!p || p.res || cur(p).mode !== 'num') return; const q = cur(p);
    if (p.useCol && !p.steps) {
      const { order } = p.col;
      if (k === 'ok') { const { s, gap } = readCol(p.col, p.cells); if (!s) p.hint = '一格一格填，填好最后一行再点确定'; else if (gap) p.hint = '还有空着的格子'; else answer(p, Number(s) === Number(q.a), s); return; }
      sfx.tap(); if (k === '.') return; const at = order.indexOf(p.foc);
      if (k === 'del') { if (p.cells[p.foc] != null) delete p.cells[p.foc]; else if (at > 0) { p.foc = order[at - 1]; delete p.cells[p.foc]; } else if (at < 0) p.foc = p.back || order[0]; return; }
      p.cells[p.foc] = k; p.popAt = T; if (at < 0) p.foc = p.back || order.find((c) => p.cells[c] == null) || order[order.length - 1]; else if (at < order.length - 1) p.foc = order[at + 1]; return;
    }
    const s = p.got.join(''); if (k === 'ok') { if (s && s !== '.') answer(p, Number(s) === Number(q.a), s); return; } sfx.tap();
    if (k === 'del') p.got.pop(); else if (s.length < 9 && !(k === '.' && (s.includes('.') || !s))) { p.got.push(k); p.popAt = T; }
  };
  const toSteps = (p) => { if (p.res || !p.can || p.steps) return; p.steps = { i: 0, fail: 0, slip: 0, list: p.can.map((s) => ({ subj: 'math', mode: 'num', title: s.t, a: s.a, rec: {}, item: p.q.item })) }; p.got = []; p.hint = ''; p.tries = 0; p.ink = []; sfx.confirm(); };
  const swap = (p) => { if (p.res || !p.swap || !p.left?.()) return; const q = p.swap(p.q); if (!q) return; p.q = q; plan(p); speak(q); sfx.swing(); };
  const quit = (p) => { if (p.over || p.res) return; p.over = true; p.shut?.(p); sfx.tap(); (p.manual || p.quit)?.(); };
  const tick = (p, dt) => { T += dt; if (!p) return; if (!p.res) p.ms += dt; else if (T > p.until) over(p); };

  // ---------- 手指 / 键盘 ----------
  const inPad = (p, x, y) => p.pr && x > p.pr.x && x < p.pr.x + p.pr.w && y > p.pr.y && y < p.pr.y + p.pr.h;
  const down = (p, id, x, y) => { if (!p.res && inPad(p, x, y)) { p.pen = { id, l: [[x - p.pr.x, y - p.pr.y]] }; p.ink.push(p.pen.l); } };
  const move = (p, id, x, y) => { if (p.pen?.id !== id || !inPad(p, x, y)) return; const { l } = p.pen; const [a, b] = l[l.length - 1]; const X = x - p.pr.x; const Y = y - p.pr.y; if (Math.abs(a - X) + Math.abs(b - Y) > 2.5) l.push([X, Y]); };
  const up = (p, id) => { if (p.pen?.id === id) p.pen = null; };
  const key = (p, k) => {
    if (p.res) { if (p.res === 'no' && ['enter', ' ', 'escape'].includes(k)) over(p); return; }
    const q = cur(p); if (k === 'escape') { quit(p); return; }
    if (q.mode === 'pick' && /^[1-4]$/.test(k) && q.opts[k - 1] != null && !p.off.includes(k - 1)) answer(p, q.opts[k - 1] === q.a, q.opts[k - 1]);
    else if (q.mode === 'num') { if (/^[0-9.]$/.test(k)) type(p, k); else if (k === 'backspace') type(p, 'del'); else if (k === 'enter') type(p, 'ok'); }
    else if (q.mode === 'spell' && /^[a-z]$/.test(k)) { const i = q.tiles.findIndex((c, j) => c.toLowerCase() === k && !p.used.includes(j)); if (i >= 0) tile(p, i); }
  };

  // ---------- 画 ----------
  const rect = () => { const { w, h, u } = st; let pw = Math.min(w - st.L - st.R - 12, 790 * u); let x = (w - pw) / 2; if (st.CY > 0 && x < st.TL) { x = st.TL; pw = Math.min(pw, w - st.TL - st.R - 4); } const ph = Math.min(h - 34 * u, 348 * u); return { x, y: h - ph, w: pw, h: ph }; };
  // 弹匣：按一位数压一颗，答对了一口气压满
  const drawMag = (p, x, y, mw, mh) => {
    const { u } = st; const n = Math.min(12, Math.max(4, p.mag)); const ok = p.res === 'ok'; const q = cur(p); const col = p.useCol && !p.steps; const m = p.steps?.list.length || 1;
    const base = p.steps ? (n * p.steps.list.filter((s) => s.ok).length) / m : 0; const all = col ? p.col.order.length : q.mode === 'num' ? Math.max(1, String(q.a).length) : q.ans?.length || 1; const have = col ? p.col.order.filter((c) => p.cells[c] != null).length : p.got.length;
    const f0 = Math.min(n - 1, base + ((n - 1) * Math.min(1, have / all)) / (p.steps ? m : 1.4)); const f = ok ? f0 + (n - f0) * clamp((T - p.resAt) / 260, 0, 1) : p.res ? n / 3 : f0; const gold = ok && p.gold?.();
    if (ok) y -= Math.max(0, 1 - Math.abs((T - p.resAt - 300) / 90)) * 5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + mw, y); ctx.lineTo(x + mw, y + mh - 8 * u); ctx.lineTo(x + mw - 7 * u, y + mh); ctx.lineTo(x, y + mh); ctx.closePath(); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fill(); ctx.strokeStyle = ok ? (gold ? GOLD : G) : 'rgba(235,245,240,.45)'; ctx.lineWidth = ok ? 2.4 : 1.5; ctx.stroke();
    const rh = (mh - 14 * u) / n; const pop = clamp((T - (p.popAt ?? -1e9)) / 130, 0, 1); const cnt = Math.floor(f + 0.001);
    for (let i = 0; i < cnt; i++) { const yy = y + mh - 8 * u - (i + 1) * rh - (i === cnt - 1 && !ok ? (1 - pop) * 14 * u : 0); ctx.fillStyle = gold ? GOLD : '#d8c48a'; ctx.fillRect(x + 5 * u, yy + 1, mw - 16 * u, rh - 2.5); ctx.beginPath(); ctx.arc(x + mw - 11 * u, yy + rh / 2, rh * 0.36, -1.57, 1.57); ctx.fillStyle = gold ? '#fff3c4' : '#b06a3a'; ctx.fill(); }
    if (p.big && !p.steps) tx('×2', x + mw / 2, y - 9 * u, 13 * u, GOLD, 'center', 900);
  };
  const drawInk = (p) => { ctx.save(); ctx.beginPath(); ctx.rect(p.pr.x, p.pr.y, p.pr.w, p.pr.h); ctx.clip(); ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.6 * st.u; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; for (const l of p.ink) { ctx.beginPath(); ctx.moveTo(p.pr.x + l[0][0], p.pr.y + l[0][1]); if (l.length === 1) ctx.lineTo(p.pr.x + l[0][0] + 0.5, p.pr.y + l[0][1]); for (let i = 1; i < l.length; i++) ctx.lineTo(p.pr.x + l[i][0], p.pr.y + l[i][1]); ctx.stroke(); } ctx.restore(); };
  const paper = (p, x, y, a, b, label) => { p.pr = { x, y, w: a, h: b }; box(x, y, a, b, 'rgba(255,255,255,.045)', 'rgba(210,235,225,.2)', 4); if (label && !p.ink.length) tx('草稿纸：手指在这里写', x + a / 2, y + b / 2, 13 * st.u, 'rgba(200,220,212,.42)', 'center', 700); };
  // 竖式：现成的数字 + 要填的格子；点一下格子就填它，最上面一排小格子写进位
  const drawCol = (p, x, y, a, b) => {
    const { u } = st; const c = p.col;
    const cell = (id, X, Y, cw, ch, small) => { const on = p.foc === id && !p.res; const v = p.cells[id]; box(X + 1, Y + 1, cw - 2, ch - 2, on ? 'rgba(29,242,160,.24)' : small ? 'rgba(255,255,255,.03)' : 'rgba(255,255,255,.08)', on ? G : small ? 'rgba(235,245,240,.16)' : 'rgba(235,245,240,.4)', 3); if (v != null) tx(v, X + cw / 2, Y + ch / 2 + 1, ch * (small ? 0.78 : 0.72), small ? '#ffb454' : '#fff', 'center', 800); if (!p.res) hit(X, Y, cw, ch, () => { if (small && c.order.includes(p.foc)) p.back = p.foc; p.foc = id; sfx.tap(); }); };
    if (c.op === '÷') {
      const ch = Math.min(36 * u, b * 0.24); const cw = Math.min(38 * u, (a - 30 * u) / (c.w + c.b.length * 0.7 + 0.6)); const x0 = x + (a - cw * (c.w + c.b.length * 0.6)) / 2 + cw * c.b.length * 0.6; const y0 = y + 5 * u;
      for (let i = 0; i < c.w; i++) { cell(`q,${i}`, x0 + i * cw, y0, cw, ch); tx(c.a[i], x0 + (i + 0.5) * cw, y0 + ch * 1.62, ch * 0.74, '#fff', 'center', 800); } tx(c.b, x0 - 9 * u, y0 + ch * 1.62, ch * 0.74, '#fff', 'right', 800);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 + c.w * cw + 4, y0 + ch + 4 * u); ctx.lineTo(x0 - 1, y0 + ch + 4 * u); ctx.quadraticCurveTo(x0 + 4 * u, y0 + ch * 1.7, x0 - 5 * u, y0 + ch * 2.15); ctx.stroke();
      if (!p.ink.length) tx('商写在上面的格子里，下面可以用手指写过程', x + a / 2, y + b - 13 * u, 11.5 * u, 'rgba(200,220,212,.5)', 'center', 700); return;
    }
    const kh = 0.62; const ch = Math.min(38 * u, (b - 12 * u) / (2 + c.fill.length + kh)); const cw = Math.min(40 * u, ch * 1.25, (a - 10 * u) / c.w); const x0 = x + (a - cw * c.w) / 2; let yy = y + 3 * u; const X = (i) => x0 + i * cw;
    const line = () => { ctx.fillStyle = '#fff'; ctx.fillRect(X(0) - 4, yy + 1.5 * u, cw * c.w + 8, 1.8); yy += 4.5 * u; }; const dig = (s) => [...s].forEach((d, i) => tx(d, X(c.w - s.length + i) + cw / 2, yy + ch / 2 + 1, ch * 0.74, '#fff', 'center', 800)); const dot = () => { if (!c.dot) return; ctx.beginPath(); ctx.arc(X(c.w - c.dot), yy + ch * 0.8, 2.4 * u, 0, 6.29); ctx.fillStyle = GOLD; ctx.fill(); };
    for (let i = 1; i < c.w - 1; i++) cell(`k,${i}`, X(i) + cw * 0.12, yy, cw * 0.76, ch * kh, true); yy += ch * kh; dig(c.a); dot(); yy += ch; tx(c.op, X(0) + cw / 2, yy + ch / 2, ch * 0.74, '#fff', 'center', 800); dig(c.b); dot(); yy += ch; line();
    c.fill.forEach((f, j) => { for (let i = 0; i < f.n; i++) cell(`${f.k},${f.end - i}`, X(f.end - i), yy, cw, ch); if (f.k === 's') dot(); yy += ch; if (j === c.fill.length - 2) line(); });
  };
  // 讲解：第二次还是错，看清楚再走
  const explain = (p, x, y, a, b) => {
    const { u } = st; const { q } = p; const cx = x + a / 2; let yy = y; const mine = p.picked != null && String(p.picked).trim() ? `你的答案：${String(p.picked).slice(0, 30)}` : ''; yy += st.wrapTx(eng(q) ? q.zh : q.title, cx, yy, a, 20 * u, 14 * u, 3, '#b9c9c3') + 6 * u; if (mine) { fitTx(mine, cx, yy + 9 * u, a, 14 * u, '#ff9a90', 'center', 700); yy += 24 * u; }
    yy += st.wrapTx(`正确：${eng(q) && q.mode !== 'pick' ? q.en : q.a}`, cx, yy, a, 30 * u, 17 * u, 2, G) + 8 * u; const why = eng(q) ? (q.en && q.zh ? `${q.en}　${q.zh}` : '') : q.why; if (why && why !== q.a) st.wrapTx(why, cx, yy, a - 20 * u, 19 * u, 13 * u, Math.max(1, Math.floor((y + b - yy) / (18 * u))), '#fff', 'center', 700);
  };
  const draw = (p) => {
    const { u, h } = st; const r = rect(); const q = cur(p); const inn = clamp((T - p.at) / 150, 0, 1); const y0 = r.y + (1 - inn) * 24 * u; const { res } = p; const col = res === 'ok' ? G : '#fff'; p.pr = null; const main = p.lab?.c || G;
    ctx.fillStyle = 'rgba(3,8,9,.45)'; ctx.fillRect(0, 0, st.w, h); ctx.globalAlpha = inn; ctx.fillStyle = 'rgba(9,16,17,.97)'; ctx.fillRect(r.x, y0, r.w, h - y0); ctx.fillStyle = res === 'no' ? RED : main; ctx.fillRect(r.x, y0, r.w, 3);
    // 顶上一行：在做什么、答对了得什么、连对、小喇叭
    const X0 = r.x + 14 * u; const W0 = r.w - 28 * u; const hy = y0 + 21 * u; const name = p.lab?.t || '答题'; glyph(p.mag ? 'reload' : 'lock', X0 + 8 * u, hy, 14 * u, main); tx(name, X0 + 24 * u, hy, 15.5 * u, '#fff', 'left', 900); const lx = X0 + 36 * u + st.wide(name, 15.5 * u, 900);
    const horn = q.play || (q.voice && (q.mode === 'pick' || res)); const n = p.streak(); const near = n % 5 === 2 ? '再对一题就能叫空投' : n % 5 === 4 ? '再对一题就有火力覆盖' : ''; const rx = X0 + W0 - (horn ? 48 : 2) * u; const sw = n >= 2 ? st.wide(`${n} 连对`, 13.5 * u, 900) + 12 * u : 0;
    const sub = res === 'ok' ? (p.first ? '答对了' : '改对了') + (p.gain ? `，${p.gain(p.info)}` : '') : p.steps ? '每对一步，先装一部分' : near || p.lab?.s || ''; fitTx(sub, lx, hy + 0.5, rx - sw - lx - 6 * u, 13 * u, res === 'ok' ? G : near && !p.steps ? GOLD : '#a9bbb4', 'left', 700); if (n >= 2) tx(`${n} 连对`, rx, hy, 13.5 * u, GOLD, 'right', 900);
    if (horn) { const b = 40 * u; box(X0 + W0 - b, y0 + 7 * u, b, 28 * u, 'rgba(255,255,255,.1)'); glyph('say', X0 + W0 - b / 2, y0 + 21 * u, 17 * u, G); hit(X0 + W0 - b - 6, y0, b + 14, 42 * u, () => hearQ(q)); }
    const foot = 48 * u; const by = y0 + 42 * u; const bh = h - foot - by; let bx = X0; let bw = W0; if (p.mag) { drawMag(p, X0, by + 14 * u, 40 * u, bh - 18 * u); bx += 56 * u; bw -= 56 * u; }
    if (res === 'no') { explain(p, bx, by, bw, bh); btn(r.x + r.w / 2 - 80 * u, h - foot + 4 * u, 160 * u, 38 * u, '知道了', () => { if (T - p.resAt > 350) over(p); }, { main: true, s: 16 * u }); ctx.globalAlpha = 1; return; }
    const hint = (x, y, a) => { if (!p.hint || res) return 0; const s = 14 * u; const ls = st.lines(p.hint, s, a - 24 * u, 700); const hh = ls.length * 18 * u + 8 * u; ctx.fillStyle = 'rgba(255,180,84,.14)'; ctx.fillRect(x, y, a, hh); ctx.fillStyle = '#ffb454'; ctx.fillRect(x, y, 3, hh); ls.forEach((l, i) => tx(l, x + 12 * u, y + 4 * u + (i + 0.5) * 18 * u, s, '#ffcf8f', 'left', 700)); return hh + 6 * u; };
    if (q.mode === 'num') {
      const kg = 6 * u; const kw = Math.min(68 * u, bw * 0.135); const kx = bx + bw - kw * 3 - kg * 2; const lw = kx - bx - 18 * u; const cx = bx + lw / 2; let y = by; const ah = 46 * u; const ay = by + bh - ah;
      if (p.steps) { const l = p.steps.list; const g = 6 * u; const cw = (lw - g * (l.length - 1)) / l.length; l.forEach((s, i) => { const X = bx + i * (cw + g); const on = i === p.steps.i && !res; box(X, y, cw, 24 * u, on ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.04)', on ? '#fff' : LINE); fitTx(s.ok != null ? s.title.replace('？', s.a) : on ? s.title.replace(' = ？', '') : `第 ${i + 1} 步`, X + cw / 2, y + 12.5 * u, cw - 8, 12.5 * u, s.ok ? G : s.ok === false ? '#ff8a7d' : on ? '#fff' : DIM, 'center', 800); }); y += 32 * u; }
      const small = p.useCol && !p.steps; y += st.wrapTx(q.title, cx, y, lw, (small ? 20 : 28) * u, 14 * u, small ? 1 : 4, col) + 6 * u; y += hint(bx, y, lw); const wh = ay - 8 * u - y; if (wh > 30 * u) { paper(p, bx, y, lw, wh, !small); if (small) drawCol(p, bx, y, lw, wh); drawInk(p); }
      const okw = 92 * u; const aw = lw - okw - 8 * u; const got = typed(p); box(bx, ay, aw, ah, res ? 'rgba(29,242,160,.2)' : 'rgba(255,255,255,.08)', res ? G : '#fff'); fitTx(got || (small ? (p.col?.op === '÷' ? '商填在上面' : '竖式最后一行') : ''), bx + aw / 2, ay + ah / 2 + 1, aw - 14, (got ? 28 : 14) * u, got ? '#fff' : DIM, 'center', got ? 900 : 700); if (!small && !res && Math.floor(T / 450) % 2) { const g2 = Math.min(aw - 20, st.wide(got, 28 * u, 900)); ctx.fillStyle = G; ctx.fillRect(bx + aw / 2 + g2 / 2 + 3, ay + 10 * u, 2, ah - 20 * u); }
      btn(bx + aw + 8 * u, ay, okw, ah, '确定', () => type(p, 'ok'), { main: true, s: 18 * u, off: !!res || !got }); const kh = (bh - kg * 3) / 4;
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'].forEach((k, i) => { if (k === '.' && low) return; const X = kx + (i % 3) * (kw + kg); const Y = by + Math.floor(i / 3) * (kh + kg); ctx.globalAlpha = inn * (res ? 0.3 : 1); cut(X, Y, kw, kh, 'rgba(255,255,255,.12)', 'rgba(235,245,240,.42)', 7); if (k === 'del') tx('删除', X + kw / 2, Y + kh / 2 + 1, 16 * u, '#ffb454', 'center', 800); else tx(k, X + kw / 2, Y + kh / 2 + (k === '.' ? -3 * u : 1), 27 * u, '#fff', 'center', 800); if (!res) hit(X - kg / 2, Y - kg / 2, kw + kg, kh + kg, () => type(p, k)); }); ctx.globalAlpha = inn;
    } else {
      if (p.pad) { const a = bw * 0.44; paper(p, bx, by, a, bh - 2, true); drawInk(p); bx += a + 14 * u; bw -= a + 14 * u; } const mid = bx + bw / 2;
      if (q.mode === 'pick') {
        const t = res && eng(q) ? (q.title === q.zh ? `${q.zh}　${q.en}` : `${q.en}　${q.zh}`) : q.title; let y = by + 4 * u; y += st.wrapTx(t, mid, y, bw, 28 * u, 16 * u, 4, col) + 8 * u; y += hint(bx, y, bw);
        const o = q.opts; const longest = Math.max(...o.map((v) => st.wide(String(v), 23 * u, 800))) + 24 * u; const g = 10 * u; const cols = o.length > 3 ? (longest * 2 + g > bw && bh > 220 * u ? 1 : 2) : longest * o.length + g * (o.length - 1) > bw ? 1 : o.length; const rows = Math.ceil(o.length / cols); const rest = by + bh - 4 * u - y; const oh = Math.min(74 * u, (rest - (rows - 1) * g) / rows); const ow = (bw - (cols - 1) * g) / cols; const oy = y + Math.max(0, (rest - rows * oh - (rows - 1) * g) / 2);
        o.forEach((v, i) => { const X = bx + (i % cols) * (ow + g); const Y = oy + Math.floor(i / cols) * (oh + g); const right = v === q.a; const off = p.off.includes(i); const c = res && right ? G : null; ctx.globalAlpha = inn * (off || (res && !c) ? 0.32 : 1); cut(X, Y, ow, oh, c ? 'rgba(29,242,160,.28)' : 'rgba(255,255,255,.1)', c || (off ? RED : 'rgba(235,245,240,.45)'), 9); fitTx(String(v), X + ow / 2, Y + oh / 2 + 1, ow - 18, 23 * u, '#fff', 'center', 800); if (!res && !off) hit(X, Y, ow, oh, () => answer(p, right, v)); }); ctx.globalAlpha = inn;
      } else {
        const sen = q.mode === 'sent'; let y = by + 2 * u; y += st.wrapTx(eng(q) ? q.zh : q.title, mid, y, bw, (sen ? 22 : 27) * u, 15 * u, 2, col) + 6 * u; y += hint(bx, y, bw); const sh = 44 * u;
        if (sen) { fitTx(p.got.join(' ') || '按顺序点词，连成一句话', mid, y + sh / 2, bw, 22 * u, res ? col : p.got.length ? '#fff' : DIM, 'center', 800); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(bx, y + sh - 2, bw, 1); }
        else { const m = q.ans.length; const cz = Math.min(48 * u, (bw - (m - 1) * 6) / m); const xx = mid - (m * cz + (m - 1) * 6) / 2; for (let i = 0; i < m; i++) { const X = xx + i * (cz + 6); const got = i < p.got.length; box(X, y, cz, sh, got ? 'rgba(29,242,160,.2)' : 'rgba(255,255,255,.06)', got ? G : i === p.got.length && !res ? '#fff' : LINE); if (got) fitTx(p.got[i], X + cz / 2, y + sh / 2 + 1, cz - 4, 27 * u, '#fff', 'center', 800); } } y += sh + 12 * u;
        const g = 9 * u; const m = q.tiles.length; const ts = (sen ? 20 : 26) * u; const tw0 = Math.min(62 * u, (bw - (Math.min(m, 10) - 1) * g) / Math.min(m, 10)); const rows = [[]]; let acc = 0; q.tiles.forEach((t, i) => { const tw = Math.min(bw, sen || String(t).length > 1 ? Math.max(tw0, st.wide(t, ts, 800) + 28 * u) : tw0); if (acc + tw > bw + 1) { rows.push([]); acc = 0; } rows[rows.length - 1].push({ i, t, w: tw }); acc += tw + g; });
        const rest = by + bh - 16 * u - y; const th = Math.min(56 * u, (rest - (rows.length - 1) * g) / rows.length); let ty = y + Math.max(0, (rest - rows.length * th - (rows.length - 1) * g) / 2);
        for (const row of rows) { let X = mid - row.reduce((a, t) => a + t.w + g, -g) / 2; for (const t of row) { const used = p.used.includes(t.i); const bad = p.badI === t.i && T - p.badAt < 350; const dx = bad ? Math.sin(T / 22) * 4 : 0; ctx.globalAlpha = inn * (used || res ? 0.25 : 1); cut(X + dx, ty, t.w, th, bad ? 'rgba(255,80,70,.45)' : 'rgba(255,255,255,.13)', bad ? RED : 'rgba(235,245,240,.5)', 7); fitTx(t.t, X + dx + t.w / 2, ty + th / 2 + 1, t.w - 6, ts, '#fff', 'center', 800); if (!used && !res) hit(X - g / 2, ty - g / 2, t.w + g, th + g, () => tile(p, t.i)); X += t.w + g; } ty += th + g; } ctx.globalAlpha = inn;
        if (!res && p.bad) tx(`还能错 ${3 - p.bad} 次`, mid, by + bh - 5 * u, 12 * u, '#ffb454', 'center', 700);
      }
    }
    // 底下一排：五个办法
    if (!res) {
      const fy = h - foot + 5 * u; const fh = 37 * u; const l = []; const sheet = () => { p.got = []; p.ink = []; sfx.tap(); };
      if (p.col && (p.plain || p.offer) && !p.steps) l.push([p.useCol ? '不列竖式' : '列竖式', () => { p.useCol = !p.useCol; sheet(); }]); if (p.can && !p.steps) l.push(['拆开算', () => toSteps(p)]); if (q.mode !== 'num') l.push([p.pad ? '收起草稿纸' : '草稿纸', () => { p.pad = !p.pad; p.ink = []; sfx.tap(); }]); if (p.ink.length) l.push(['擦掉草稿', () => { p.ink = []; sfx.tap(); }]); if (p.swap && !p.steps && p.left() > 0) l.push([`换一题 ×${p.left()}`, () => swap(p)]);
      let X = X0; for (const [t, fn] of l) { const a = st.wide(t, 14 * u, 800) + 26 * u; btn(X, fy, a, fh, t, fn, { s: 14 * u }); X += a + 8 * u; } const t = p.manual ? '不答，慢慢压' : p.away || '先走'; const a = st.wide(t, 14 * u, 800) + 30 * u; btn(X0 + W0 - a, fy, a, fh, t, () => quit(p), { s: 14 * u });
    }
    ctx.globalAlpha = 1;
  };
  return { open, tick, draw, down, move, up, key, answer, tile, type, over, quit, swap, toSteps, rect, get T() { return T; } };
}
