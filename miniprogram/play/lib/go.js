// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 围棋（12-25）：9 路小棋盘，孩子执黑。第 1、2 档是吃子棋（先吃到几颗就赢），第 3 档起围地盘；两边都不下了，一块一块数给孩子看
import { G, group, put, legalAt, eatMove, thinker, owner, settled, count } from './go-ai.js';
import { W } from './kit.js'; import { felt, talker, twoTop, twoSides, TWO, RIVAL } from './board.js';
const { min, max, floor, round, abs } = Math; const EAT = { 1: 3, 2: 5 }; const KOMI = { 3: 0.5, 4: 2.5, 5: 5.5 }; const OWL = '/sprites/plants/scholar_pea.webp';
export const IMGS = [OWL];
export function make(K, lv, { two = false } = {}) {
  let b = new Array(G * G).fill(0); let turn = 1; let ko = -1; let ghost = -1; let last = -1; let eat = [0, 0, 0]; const hist = []; let undoN = two ? 99 : 3; let pass = 0; let wait = 0; let think = null; let over = null; let sum = null; const goal = two ? 0 : EAT[lv] || 0; const komi = two ? 5.5 : KOMI[lv] || 0; let own = null; let gone = []; let say = two ? '' : goal ? `先吃到 ${goal} 颗就赢` : '围的地方大就赢，你先下'; let sayT = 4200; let asked = 0;
  const geo = () => { const s = min(W - 8, K.y1 - K.y0 - (two ? TWO * 2 : 210)); const c = (s * 0.82) / 8; return [c, W / 2 - c * 4, two ? twoTop(K, s) + s * 0.09 : K.y0 + 84 + s * 0.09 + max(0, (K.y1 - K.y0 - 210 - s) / 2.2), s]; };
  const talk = (t, ms = 2400) => { say = t; sayT = ms; };
  const next = () => { turn = 3 - turn; ghost = -1; if (two) sayT = 0; if (!two && turn === 2) { wait = 420; think = null; } };
  const place = (i) => { if (over || sum || b[i]) return false; const t = b.slice(); const cap = put(t, i, turn, ko); if (cap < 0) { K.sfx.wrong(); talk(i === ko ? '刚被吃的地方，隔一手再下' : '下在这里没有气', 1800); ghost = -1; return false; } hist.push({ b, ko, last, eat: eat.slice(), pass }); gone = b.map((v, j) => (v && !t[j] && j !== i ? { j, v, t: 0 } : null)).filter(Boolean); b = t; ko = put.ko; last = i; pass = 0; eat[turn] += cap; if (cap) { K.sfx.coin(); K.shake(3); K.num(`吃 ${cap} 颗`, ...px(i), '#ffe27a', 22); } else K.sfx.plant(); if (goal && eat[turn] >= goal) { over = { w: turn, t: 1100 }; return true; } next(); return true; };
  const px = (i) => { const [c, X, Y] = geo(); return [X + (i % G) * c, Y + floor(i / G) * c]; };
  const doPass = () => { if (over || sum) return; hist.push({ b, ko, last, eat: eat.slice(), pass }); pass++; ko = -1; last = -1; K.sfx.tap(); if (pass >= 2) { tally(); return; } next(); };
  const tally = () => { const o = owner(b, turn, 120); const r = count(b, o); sum = { ...r, t: 0, n: 0, order: r.own.map((v, i) => [v, i]).filter((q) => q[0]).sort((p, q) => p[0] - q[0] || p[1] - q[1]) }; };
  const undo = () => { if (over || sum || undoN <= 0 || (!two && turn === 2)) return; const n = two ? 1 : 2; if (hist.length < n) return; let h; for (let i = 0; i < n; i++) h = hist.pop(); b = h.b; ko = h.ko; last = h.last; eat = h.eat; pass = h.pass; if (two) turn = 3 - turn; undoN--; ghost = -1; gone = []; K.sfx.tap(); };
  const finish = () => { const s = sum.black - sum.white - komi; const win = s > 0; K.end(two ? { win: true, two: true, title: win ? '黑棋赢了' : '白棋赢了', text: `黑 ${sum.black}，白 ${sum.white}（后走的白棋多算 5 个半）` } : { win, title: win ? '你赢了！' : '这盘输了', score: win ? 100 : 0, text: `你 ${sum.black}，对手 ${sum.white}${komi > 0.5 ? `（对手后走，多算 ${floor(komi)} 个半）` : ''}${win ? '' : '。先占角，再占边'}` }); };
  return {
    now: () => ({ time: 1 }), dbg: { get b() { return b; }, place, doPass, get turn() { return turn; }, get sum() { return sum; }, geo, eat: () => eat }, title: two ? '围棋 两个人下' : undefined,
    step(dt) {
      sayT -= dt; gone = gone.filter((g) => (g.t += dt) < 300);
      if (over) { over.t -= dt; if (over.t <= 0) K.end({ win: over.w === 1, title: over.w === 1 ? '你赢了！' : '这盘输了', score: over.w === 1 ? 100 : 0, text: over.w === 1 ? `先吃到 ${goal} 颗` : '看见红圈就是只剩一口气了，先跑或者先吃它' }); return; }
      if (sum) { sum.t += dt; const n = min(sum.order.length, floor(max(0, sum.t - 500) / 32)); if (n !== sum.n) { sum.n = n; if (n % 4 === 0) K.sfx.tick?.(); } if (n >= sum.order.length && sum.t > 500 + sum.order.length * 32 + 1500) finish(); return; }
      if (!two && turn === 2) {
        if (wait > 0) { wait -= dt; return; } if (goal) { const i = eatMove(b, ko, lv === 1 ? 0.45 : 0.12); if (i < 0) doPass(); else place(i); return; }
        if (pass) { own = owner(b, 2, 50); if (settled(own) || hist.length > 150) { doPass(); return; } } think ||= thinker(b, ko, lv, komi); const r = think(14); if (!r) return; think = null;
        if (r.i < 0 || (hist.length > 44 && settled(owner(b, 2, 40)))) { doPass(); if (!sum) talk('我不下了。你也不下，就数地盘', 5000); return; } place(r.i); if (hist.length > 40 && ++asked % 6 === 0 && settled(owner(b, 1, 40))) talk('都围好了，可以不下了', 4000);
      }
    },
    draw() {
      const { ctx } = K; const [c, X, Y, s] = geo(); felt(K); const p = X - s * 0.09; const q = Y - s * 0.09; if (!K.has('board_go') || !K.pic(K.src('board_go'), p + s / 2, q + s / 2, s, { h: s })) { K.rr(p, q, s, s, 14); ctx.fillStyle = '#edc583'; ctx.fill(); }
      ctx.strokeStyle = '#7a4a1c'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let i = 0; i < G; i++) { ctx.moveTo(X, Y + i * c); ctx.lineTo(X + 8 * c, Y + i * c); ctx.moveTo(X + i * c, Y); ctx.lineTo(X + i * c, Y + 8 * c); } ctx.stroke(); for (const [x, y] of [[2, 2], [6, 2], [4, 4], [2, 6], [6, 6]]) { ctx.beginPath(); ctx.arc(X + x * c, Y + y * c, 4, 0, 6.29); ctx.fillStyle = '#7a4a1c'; ctx.fill(); }
      const stone = (v, i, a = 1, k = 1) => { const [x, y] = px(i); if (a === 1) K.shadow(x + 1, y + c * 0.3, c * 0.42, 0.3); K.pic(K.src(v === 1 ? 'go_black' : 'go_white'), x, y, c * 0.95 * k, { a }); };
      b.forEach((v, i) => { if (v) stone(v, i, sum?.dead[i] ? 0.4 : 1); }); for (const g of gone) stone(g.v, g.j, 1 - g.t / 300, 1 + g.t / 500);
      if (!sum) { const seen = new Set(); b.forEach((v, i) => { if (!v || seen.has(i)) return; const g = group(b, i); g.s.forEach((k) => seen.add(k)); if (g.libs.length !== 1) return; for (const k of g.s) { const [x, y] = px(k); ctx.beginPath(); ctx.arc(x, y, c * 0.46, 0, 6.29); ctx.lineWidth = 3; ctx.strokeStyle = floor(K.T / 260) % 2 ? '#ff5a36' : 'rgba(255,90,54,.45)'; ctx.stroke(); } }); if (last >= 0) { const [x, y] = px(last); ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 6.29); ctx.fillStyle = '#e2442b'; ctx.fill(); } }
      if (ghost >= 0) { const [x, y] = px(ghost); stone(turn, ghost, 0.65); ctx.beginPath(); ctx.arc(x, y, c * 0.54 + Math.sin(K.T / 160) * 1.5, 0, 6.29); ctx.strokeStyle = '#3f9d2a'; ctx.lineWidth = 3; ctx.stroke(); }
      if (sum) for (let k = 0; k < sum.n; k++) { const [v, i] = sum.order[k]; const [x, y] = px(i); K.rr(x - c * 0.19, y - c * 0.19, c * 0.38, c * 0.38, 4); ctx.fillStyle = v === 1 ? '#23242b' : '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = v === 1 ? '#ffd23f' : '#8a5a2b'; ctx.stroke(); }
      const nb = sum ? sum.order.slice(0, sum.n).filter((o) => o[0] === 1).length : 0; const nw = sum ? sum.n - nb : 0;
      if (two && !sum) { twoSides(K, q, q + s, (z) => { const on = turn === z + 1; return [on ? (sayT > 0 && say) || (pass ? '对方不下了，你也不下就数地盘' : ghost >= 0 ? '再点一下就落子' : z ? '轮到白棋' : '轮到黑棋') : z ? '等黑棋下' : '等白棋下', on]; }, (z) => { const on = turn === z + 1; return [{ t: '悔一步', on: hist.length > 0 && !on, fn: undo }, { t: '不下了', on, fn: doPass }, { t: '落子', kind: on && ghost >= 0 ? 'green' : 'cream', on: on && ghost >= 0, fn: () => place(ghost) }]; }); return; } talker(K, OWL, sum ? `数一数：黑 ${nb}，白 ${nw}` : turn === 2 && !over && !two ? `在想${'.'.repeat(1 + (floor(K.T / 300) % 3))}` : sayT > 0 ? say : ghost >= 0 ? '再点一下就落子' : goal ? `你吃了 ${eat[1]} 颗，它吃了 ${eat[2]} 颗` : '该你下了', two || goal ? '' : RIVAL[lv - 1]);
      const by = min(q + s + 16, K.y1 - 50); if (!sum) { K.btn(goal ? 78 : 22, by, 112, 46, `悔棋（${undoN}）`, undo, 'cream', 16); if (!goal) K.btn(144, by, 112, 46, '不下了', doPass, 'cream', 16); K.btn(goal ? 210 : 266, by, 112, 46, '落子', () => { if (ghost >= 0) place(ghost); }, ghost >= 0 ? 'green' : 'cream', 17); }
    },
    down(x, y) { if (over || sum || (!two && turn === 2)) return; const [c, X, Y] = geo(); const a = round((x - X) / c); const e = round((y - Y) / c); if (a < 0 || e < 0 || a >= G || e >= G || abs(x - X - a * c) > c * 0.6) return; const i = e * G + a; if (b[i]) return; if (ghost === i) { place(i); return; } if (!legalAt(b, i, turn, ko)) { K.sfx.wrong(); talk(i === ko ? '刚被吃的地方，隔一手再下' : '下在这里没有气', 1800); return; } ghost = i; K.sfx.tap(); },
    press(id) { if (id === 'a' && ghost >= 0) place(ghost); },
  };
}
