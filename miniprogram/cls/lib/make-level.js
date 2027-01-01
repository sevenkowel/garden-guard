// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 我的创作里的「游戏关卡」（2026-12-29，第二次）：选游戏 → 选一张底图 → 画布上一格一格画 → 设一设（大王、几个怪、名字）。格子和检查在 mk-level.js
//   做好以后要自己先过一次，才能请爸妈看：过不去的关不会发出去
import { esc, posterHtml, confirmBox } from '../../web/app.js';
import { sfx } from '../../web/sound.js';
import { ownArt, playPoster } from '../../web/redraw.js';
import * as R from './mk-rule.js';
import * as L from './mk-level.js';
import { stage, clamp } from './shell.js';

const M = (n) => `make/t${n === 'e3' || n === 'e4' ? 3 : 2}_${n}`; /* 保险柜车、扫把车又画过一版，换了图要换名字 */ const img = (n, s = 44) => `<img src="/sprites/${M(n)}.webp" width="${s}" height="${s}" alt="" draggable="false">`;
const HI = { box: 420, pac: 440, tank: 388, mush: 300 }; const KN = { pac: 'bp', mush: 'bk', tank: 'bt' }; const VIEW = 10; // 蘑菇跑跑一屏看 10 格

// 画一张地图，返回怎么把手指换成格子。o：{ off 蘑菇跑跑往右翻了几格 }
export function drawMap(g, w, o = {}) {
  const { c } = g; const { game, rows } = w; const G = L.LG[game]; const pic = new Map(G.cells.map(([k, n]) => [k, n])); const put = (n, x, y, s) => g.pic(M(n), x, y, s, s);
  if (game === 'mush') {
    const W = rows[0].length; const s = 39; const top = 6; const off = clamp(o.off || 0, 0, W - VIEW); const X = (x) => (x - off) * s; const Y = (y) => top + y * s; c.fillStyle = '#a9dcf5'; c.fillRect(0, 0, 390, top + 5 * s); c.strokeStyle = 'rgba(40,90,130,.16)'; c.lineWidth = 1; for (let y = 0; y < 5; y++) { c.beginPath(); c.moveTo(0, Y(y)); c.lineTo(390, Y(y)); c.stroke(); }
    const lo = Math.floor(off); const hi = Math.min(W - 1, Math.ceil(off + VIEW)); for (let x = lo; x <= hi; x++) { c.beginPath(); c.moveTo(X(x), top); c.lineTo(X(x), Y(5)); c.stroke(); const pit = rows[5][x] === '~'; c.fillStyle = pit ? '#2b1e14' : '#8a5128'; c.fillRect(X(x), Y(5), s + 0.5, s); if (!pit) { c.fillStyle = '#6fb23e'; c.fillRect(X(x), Y(5), s + 0.5, 10); } }
    put('mush', X(1.6), Y(4) + 2, s); put('flag', X(W - 1), Y(4) - 34, s * 1.9); for (let x = Math.max(0, lo - 1); x <= hi; x++) for (let y = 0; y < 5; y++) { const k = rows[y][x]; if (k === '_') continue; if (k === 'p' || k === 'q') { const h = 5 - y; if (k === 'q') put('k3', X(x) + 14, Y(y) - s + 6, s * 1.25); const i = g.img(M('stump')); if (i.width) c.drawImage(i, X(x) - 2, Y(y), s * 2, h * s); } else put(pic.get(k), X(x) + 1, Y(y) + 1, s - 2); }
    // 底下一条：整关缩小了看，拖着翻
    const by = Y(6) + 8; const bw = 390 - 96; const u = bw / W; g.box(48, by, bw, 40, 8, '#d9ecf5', '#8a5a2b', 2); for (let x = 0; x < W; x++) for (let y = 0; y < 6; y++) { const k = rows[y][x]; if (k === '_' ) continue; c.fillStyle = k === '~' ? '#2b1e14' : k === '=' ? '#6fb23e' : 'bml'.includes(k) ? '#a8662c' : k === 's' ? '#f0a020' : 'pq'.includes(k) ? '#7a4a1c' : '#7b3fa0'; c.fillRect(48 + x * u, by + 2 + y * 6, u * ('pq'.includes(k) ? 2 : 1), 'pq'.includes(k) ? (5 - y) * 6 : 6); }
    g.box(48 + off * u, by, VIEW * u, 40, 6, null, '#d9480f', 3); for (const [x, t, on] of [[4, '‹', off > 0], [346, '›', off < W - VIEW]]) { g.box(x, by, 40, 40, 12, on ? '#ffd23f' : '#d8cdb4', '#8a5a2b', 2); g.txt(t, x + 20, by + 18, 28, on ? '#5a3412' : '#8f8064'); }
    return { cell: (x, y) => (y >= top && y < Y(6) ? [Math.floor(x / s + off), clamp(Math.floor((y - top) / s), 0, 5)] : null), bar: (x, y) => (y >= by - 6 ? (x < 46 ? 'l' : x > 344 ? 'r' : clamp((x - 48) / u - VIEW / 2, 0, W - VIEW)) : null) };
  }
  const [nx, ny, pad] = game === 'pac' ? [15, 17, 6] : game === 'tank' ? [12, 12, 6] : [8, 9, 10]; const s = Math.min((390 - pad * 2) / nx, (g.H - pad * 2) / ny); const x0 = (390 - s * nx) / 2; const y0 = (g.H - s * ny) / 2; const at = (x, y) => [x0 + x * s, y0 + y * s];
  c.fillStyle = game === 'pac' ? '#7fb45a' : game === 'tank' ? '#6b7f45' : '#8b6b45'; c.fillRect(0, 0, 390, g.H); g.box(x0 - 4, y0 - 4, s * nx + 8, s * ny + 8, 10, game === 'pac' ? '#e7cf97' : game === 'tank' ? '#d3b078' : '#ecd3a0', '#6d4320', 3);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const [a, b] = at(x, y); const k = rows[y][game === 'pac' && x > 7 ? 14 - x : x]; if (game === 'box' && (x + y) % 2) { c.fillStyle = 'rgba(120,80,30,.1)'; c.fillRect(a, b, s, s); } if (game === 'tank') { if (L.lock('tank', x, y)) { c.fillStyle = 'rgba(255,248,230,.5)'; c.fillRect(a, b, s, s); } c.strokeStyle = 'rgba(90,60,20,.16)'; c.lineWidth = 1; c.strokeRect(a, b, s, s); }
    if (k === '_') continue; if (game === 'pac' && k === '.' && ((y === 7 && x > 4 && x < 10) || (y === 7 && (x === 0 || x === 14)) || (x === 7 && y === 13))) continue; if (k === '+') { put('goal', a, b, s); put('nut', a, b, s); } else if (k === '@') put('nut', a + 1, b, s - 2); else if ('#igw'.includes(k)) put(pic.get(k), a - s * 0.02, b - s * 0.02, s * 1.04); else put(pic.get(k), a + 1, b + 1, s - 2);
  }
  if (game === 'pac') { for (let i = 0; i < w.n; i++) put('bug', ...at(7 + [0, -1, 1, 2][i], 7), s * 1.15); put('pac', ...at(7, 13), s * 1.1); if (w.king) { let x = 7; while (x > 0 && rows[1][x] === '#') x--; const [a, b] = at(x, 1); put(`bp${w.king}`, a - s * 0.3, b - s * 0.4, s * 1.7); } }
  if (game === 'tank') { for (const x of [0, 5.5, 11]) put(w.kinds[0] || 'e1', ...at(x, 0), s); put('pot', ...at(5.5, 11), s); put('tank', ...at(4, 11), s); }
  return { cell: (x, y) => { const a = Math.floor((x - x0) / s); const b = Math.floor((y - y0) / s); return a >= 0 && b >= 0 && a < nx && b < ny ? [a, b] : null; }, bar: () => null };
}

export function levelPages(U) {
  const { q, qa, page, btn, two, hd, tip } = U; const D = () => U.draft.w; let pen = ''; let off = 0; const dbg = { st: null, map: null, get off() { return off; } };
  const kindsOf = (w) => (w.kinds || []).map((k) => L.LG.tank.foes[k]).join('、');
  const line = (w) => { const G = L.LG[w.game]; return [G.name, w.king ? `大王是${G.kings[w.king - 1]}` : '', w.game === 'pac' ? `${w.n} 只小虫` : w.game === 'tank' ? `${w.n} 辆怪物坦克` : ''].filter(Boolean).join('，'); };
  // 看作品：一张不能画的地图
  const show = (w) => { const cv = q('.mk-cv canvas'); if (!cv) return; let o = 0; let hold = null; const st = stage(cv, HI[w.game], { draw(g) { dbg.map = drawMap(g, w, { off: o }); }, hand(ph, x) { if (w.game !== 'mush') return; if (ph === 'down') hold = [x, o]; else if (ph === 'move' && hold) o = clamp(hold[1] - (x - hold[0]) / 39, 0, w.rows[0].length - VIEW); else hold = null; } }); U.stopper(() => st.stop()); dbg.st = st; };
  const info = (w) => ({ bg: '<img class="pd-bg" data-fill="cover" src="/sprites/ui/ob_bg_v2.webp" alt="" draggable="false">', art: `<div class="mk-cv see ${w.game}"><canvas class="cl-cv" data-touch="1"></canvas></div>`, rows: [[`<img src="${ownArt(`/sprites/play/${w.game}.webp`)}" width="40" height="40" data-fill="cover" class="mk-gi" alt="" draggable="false">`, esc(line(w).split('，')[0]), esc(line(w).split('，').slice(1).join('，'))]] });

  function games() { page({ title: '做关卡', back: U.home, body: `${hd('地图你来画，画完先自己闯一遍', '做哪个游戏的？')}<div class="mk-ps mk-gs">${Object.entries(L.LG).map(([k, G]) => `<div class="mk-p">${posterHtml('', ownArt(playPoster(k)), `data-k="g" data-v="${k}"`, G.name, G.sub)}</div>`).join('')}</div>`, on: { g: (k) => { sfx.tap(); starts(k); } } }); }
  function starts(k, i = 1) {
    let w = L.blank(k, i); const chips = () => qa('.mk-chips button').forEach((b) => b.classList.toggle('on', b.dataset.v === String(i)));
    page({ title: L.LG[k].name, back: games, body: `${hd('照着改比从空的开始容易', '从哪张开始？')}<div class="mk-cv ${k}"><canvas class="cl-cv" data-touch="1"></canvas></div><div class="mk-chips">${L.START[k].map(([n], j) => `<button data-k="s" data-v="${j}">${n}</button>`).join('')}</div>`, foot: two(btn('请 AI 画一张', 'ai', 'ghost'), btn('从这张开始', 'go')), on: { s: (v) => { i = +v; w = L.blank(k, i); chips(); st.draw(); }, go: () => { sfx.tap(); U.begin(w); }, ai: () => U.begin(w, true) } });
    const st = stage(q('.cl-cv'), HI[k], { draw(g) { drawMap(g, w); } }); chips(); U.stopper(() => st.stop());
  }

  // 画地图
  function draw() {
    const w = D(); const G = L.LG[w.game]; const undo = []; if (!G.cells.some((c) => c[0] === pen)) pen = G.cells[1][0]; let start = null; let bar = false; off = clamp(off, 0, Math.max(0, w.rows[0].length - VIEW)); if (w.game !== 'mush') off = 0;
    const cells = [...G.cells.map(([c, n, t]) => `<button class="${c === pen ? 'on' : ''}" data-k="pen" data-v="${c}">${n ? img(n, 36) : '<i class="mk-era"></i>'}<small>${t}</small></button>`), '<button data-k="undo"><i class="mk-un">↶</i><small>退一步</small></button>', '<button data-k="clear"><i class="mk-un">×</i><small>全擦掉</small></button>']; const col = cells.length <= 6 ? cells.length : Math.ceil(cells.length / 2);
    page({ title: G.name, back: U.home, body: `<div class="mk-cv ${w.game}"><canvas class="cl-cv" data-touch="1"></canvas></div><div class="mk-pal" style="grid-template-columns:repeat(${col},1fr)">${cells.join('')}</div>`, foot: two(btn('试玩', 'try', 'ghost'), btn('下一步', 'next')),
      on: { pen: (v) => { pen = v; sfx.tap(); qa('.mk-pal button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); }, undo: () => { const r = undo.pop(); if (!r) return; w.rows = JSON.parse(r); sfx.tap(); keep(); }, clear: async () => { sfx.tap(); if (!await confirmBox({ title: '全擦掉？', body: '画好的都会擦掉。擦了还能点「退一步」找回来。', ok: '全擦掉', danger: true })) return; undo.push(JSON.stringify(w.rows)); const n = w.rows[0].length; w.rows = w.game === 'pac' ? L.START.pac[0][1].map((r) => '.'.repeat(r.length)) : w.rows.map((_, y) => (w.game === 'mush' && y === 5 ? '=' : '_').repeat(n)); L.fix(w); keep(); }, try: () => tryIt(draw), next: () => { sfx.tap(); set(); } } });
    const keep = () => { tip(''); U.keep(); st.draw(); }; let last = '';
    const st = stage(q('.cl-cv'), HI[w.game], { draw(g) { dbg.map = drawMap(g, w, { off }); }, hand(ph, x, y) {
      if (ph === 'up') { if (start && start !== JSON.stringify(w.rows)) { undo.push(start); if (undo.length > 40) undo.shift(); keep(); } start = null; bar = false; last = ''; return; } const b = dbg.map.bar(x, y); if (ph === 'down') { start = JSON.stringify(w.rows); if (b !== null) { bar = true; const W = w.rows[0].length; off = b === 'l' ? Math.max(0, off - 5) : b === 'r' ? Math.min(W - VIEW, off + 5) : b; return; } } if (bar) { if (typeof b === 'number') off = b; return; } if (!start) return; const c = dbg.map.cell(x, y); if (!c || String(c) === last) return; last = String(c); if (L.paint(w, c[0], c[1], pen)) sfx.tap();
    } }); dbg.st = st; U.stopper(() => st.stop());
  }

  // 设一设：名字、大王、几个怪、多长
  function set() {
    const w = D(); const G = L.LG[w.game]; const F = L.FOE_N[w.game]; const W = w.rows[0].length; const grab = () => { w.name = R.str(q('.mk-name').value, L.LV_NAME); }; const again = () => { grab(); U.keep(); const y = q('.cl-b').scrollTop; set(); q('.cl-b').scrollTop = y; };
    page({ title: G.name, back: () => { grab(); draw(); }, get: grab, body: `<label class="mk-f"><small>这一关叫什么</small><input class="mk-in mk-name" maxlength="${L.LV_NAME}" placeholder="最多 ${L.LV_NAME} 个字" value="${esc(w.name)}"></label>
      ${G.wide ? `<h3 class="mk-h">多长</h3><div class="mk-chips">${G.wide.map((n, i) => `<button class="${n === W ? 'on' : ''}" data-k="wide" data-v="${n}">${['短', '中', '长'][i]}</button>`).join('')}</div>` : ''}
      ${F ? `<h3 class="mk-h">${w.game === 'pac' ? '几只小虫' : '几辆怪物坦克'}</h3><div class="mk-step mk-cnt"><button data-k="n" data-v="-1" aria-label="少一个" ${w.n <= F[0] ? 'disabled' : ''}>−</button><b>${w.n}</b><button data-k="n" data-v="1" aria-label="多一个" ${w.n >= F[1] ? 'disabled' : ''}>+</button></div>` : ''}
      ${G.foes ? `<h3 class="mk-h">哪几种，可以多选</h3><div class="mk-kg k4">${Object.entries(G.foes).map(([k, n]) => `<button class="${w.kinds.includes(k) ? 'on' : ''}" data-k="kd" data-v="${k}">${img(k)}<small>${n}</small></button>`).join('')}</div>` : ''}
      ${G.kings ? `<h3 class="mk-h">最后的大王</h3><div class="mk-kg ${G.kings.length > 5 ? 'k4" data-long="' : ''}">${['没有', ...G.kings].map((n, i) => `<button class="${w.king === i ? 'on' : ''}" data-k="king" data-v="${i}">${i ? img(KN[w.game] + i, 50) : ''}<small>${n}</small></button>`).join('')}</div>` : ''}${U.sub('spark', '请 AI 改一改', 'ai', 'mk-ai')}`, foot: two(btn('试玩', 'try', 'ghost'), btn('做好了', 'save')),
      on: { king: (v) => { w.king = +v; sfx.tap(); again(); }, n: (v) => { w.n += +v; sfx.tap(); again(); }, kd: (k) => { w.kinds = w.kinds.includes(k) ? w.kinds.filter((x) => x !== k) : [...w.kinds, k]; sfx.tap(); again(); }, wide: (v) => { const n = +v; w.rows = w.rows.map((r, y) => (r + (y === 5 ? '=' : '_').repeat(60)).slice(0, n)); L.fix(w); sfx.tap(); again(); }, ai: () => { grab(); U.ai(); }, save: U.save, try: () => { grab(); tryIt(set); } } });
  }
  function tryIt(then) { const w = D(); const r = R.check('level', { ...w, name: w.name || '试玩' }); if (r.bad) { sfx.wrong?.(); tip(r.bad[0] + (r.bad.length > 1 ? `（还有 ${r.bad.length - 1} 处）` : '')); return; } U.play(r.w, { onWin: (s) => { U.draft.won = [mark(w), s]; U.keep(); }, onClose: then }); }
  const mark = (w) => JSON.stringify({ ...w, name: '' }); // 试玩过了、没再改过：存的时候就算自己过关了
  return { games, draw, set, info, show, line, mark, dbg };
}
