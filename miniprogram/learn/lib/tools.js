// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 教具题型（学习加强第 3 步，2026-12-08）：量角器、钟面、计数器、竖式板、方格板、拼字积木、听音排句
// 每种都是「点按钮操作 → 交答案」：TOOL_QX 里每种 { init(q) → 状态, html(q, st, shown) → 题目下面那块, click(b, q, st) }
// （和 qx.js 的 order / match 一样；qx.js 把 TOOL_QX 并进 QX，study.js 的 runQuiz 就会用）
// 小程序的迷你 DOM 只认点击：全部用 button + data-*，不拖动、不量尺寸；SVG 每次整块重画（小程序里会变成静态图）
// TOOL_GENS：单元 id → 出题器（index.js 加载时并进单元的 gens）；toolDemo / GUIDE_TOOL：难点讲解里配的静态示意图
import { GUIDES } from './guides.js';
import { ri, pick, shuffle, sayBtn } from './util.js';
import { readCN } from './math4.js';
import { ENGLISH } from './english.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pad2 = (n) => String(n).padStart(2, '0');
const r1 = (n) => Math.round(n * 10) / 10;
// 这些题型操作慢，游戏里的快问快答（index.js 的 quickFrom）不出
export const TOOL_TYPES = ['angle', 'clock', 'abacus', 'vertical', 'grid', 'build', 'listen'];

// ---------- 共用小零件 ----------
const goBtn = (on, label = '交答案') => `<button class="btn big block sun tl-go" data-tlgo="1" ${on ? '' : 'disabled'}>${label}</button>`;
// 调数字：显示一个数，下面一排 −10 −1 +1 +10
const stepper = (v, unit, steps) => `<div class="tl-stepper"><div class="tl-val">${v}<small>${unit}</small></div>
  <div class="tl-steps">${steps.map((s) => `<button class="tl-step" data-tladd="${s}">${s > 0 ? '+' : '−'}${Math.abs(s)}</button>`).join('')}</div></div>`;
// 数字键盘（自己的，不和 runQuiz 的 data-k 混）
const keys = () => `<div class="tl-keys">${'1234567890'.split('').map((k) => `<button class="tl-key" data-tlk="${k}">${k}</button>`).join('')}<button class="tl-key del" data-tlk="del">⌫</button></div>`;
const inputBox = (s) => `<div class="tl-input">${s ? esc(s) : '<i>点下面的数字</i>'}</div>`;
const keyIn = (b, st, max = 9) => {
  const k = b.dataset.tlk;
  if (k == null) return false;
  if (k === 'del') st.input = st.input.slice(0, -1);
  else if (st.input.length < max) st.input = (st.input === '0' ? '' : st.input) + k;
  return true;
};
const tip = (html, cls = '') => (html ? `<div class="tl-tip ${cls}">${html}</div>` : '');

// =====================================================================
// 1. 量角器：mode make 转动蓝边拨出指定度数；read 看角读度数（用按钮调数）。允许 ±2°
// =====================================================================
// base：固定边朝右（看内圈，0 在右）还是朝左（看外圈，0 在左）
function angleSvg(v, base = 'right', { target = null, hl = '' } = {}) {
  const cx = 150; const cy = 158; const R = 128;
  const P = (d, r) => [r1(cx + r * Math.cos((d * Math.PI) / 180)), r1(cy - r * Math.sin((d * Math.PI) / 180))];
  const dirOf = (val) => (base === 'right' ? val : 180 - val);
  const [lx, ly] = P(180, R); const [rx, ry] = P(0, R);
  let s = `<svg class="tl-svg tl-angle" viewBox="0 0 300 172" xmlns="http://www.w3.org/2000/svg">`;
  s += `<path d="M${lx} ${ly} A${R} ${R} 0 0 1 ${rx} ${ry} Z" fill="#fff6d8" stroke="#c9a86a" stroke-width="1.5"/>`;
  s += `<path d="M${P(180, R - 27).join(' ')} A${R - 27} ${R - 27} 0 0 1 ${P(0, R - 27).join(' ')}" fill="none" stroke="#eadbb4" stroke-width="1"/>`;
  for (let d = 0; d <= 180; d += 5) {
    const [x1, y1] = P(d, R); const [x2, y2] = P(d, R - (d % 10 ? 6 : 11));
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#a8875a" stroke-width="${d % 10 ? 1 : 1.4}"/>`;
  }
  // 外圈：0 在左；内圈：0 在右。要读的那一圈（和固定边上的 0 同一圈）颜色深一点
  const readOuter = base === 'left';
  for (let d = 0; d <= 180; d += 10) {
    const [ox, oy] = P(d, R - 19); const [ix, iy] = P(d, R - 36);
    const up = d === 0 || d === 180 ? 7 : 0; // 0 和 180 的字往上挪一点，别被底边和固定边压住
    s += `<text x="${ox}" y="${r1(oy + 3.5 - up)}" font-size="10" font-weight="${readOuter && hl === 'ring' ? 900 : 600}" text-anchor="middle" fill="${readOuter ? '#3a2a14' : '#b39b74'}">${180 - d}</text>`;
    s += `<text x="${ix}" y="${r1(iy + 3 - up)}" font-size="8.5" font-weight="${!readOuter && hl === 'ring' ? 900 : 600}" text-anchor="middle" fill="${readOuter ? '#c9a98a' : '#b0502a'}">${d}</text>`;
  }
  const b = base === 'right' ? 0 : 180; const m = dirOf(v);
  const [bx, by] = P(b, 146); const [mx, my] = P(m, 146); const [ax, ay] = P(b, 24); const [mx2, my2] = P(m, 24);
  if (v > 0) s += `<path d="M${cx} ${cy} L${ax} ${ay} A24 24 0 0 ${base === 'right' ? 0 : 1} ${mx2} ${my2} Z" fill="#ffcc80" fill-opacity=".75"/>`;
  if (target != null) { const [tx, ty] = P(dirOf(target), 146); s += `<line x1="${cx}" y1="${cy}" x2="${tx}" y2="${ty}" stroke="#2e7d32" stroke-width="3" stroke-dasharray="7 5"/>`; }
  s += `<line x1="${cx}" y1="${cy}" x2="${bx}" y2="${by}" stroke="${hl === 'zero' ? '#e8590c' : '#3a2a14'}" stroke-width="${hl === 'zero' ? 5 : 3.5}" stroke-linecap="round"/>`;
  s += `<line x1="${cx}" y1="${cy}" x2="${mx}" y2="${my}" stroke="#1e6fc8" stroke-width="4" stroke-linecap="round"/><circle cx="${mx}" cy="${my}" r="5" fill="#1e6fc8"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="4" fill="#3a2a14"/>`;
  if (hl === 'center') s += `<circle cx="${cx}" cy="${cy}" r="10" fill="none" stroke="#e8590c" stroke-width="3"/>`;
  if (hl === 'read') { const [px, py] = P(m, readOuter ? R - 19 : R - 36); s += `<circle cx="${px}" cy="${r1(py)}" r="11" fill="none" stroke="#e8590c" stroke-width="2.5"/>`; }
  return `${s}</svg>`;
}
const angleQ = (mode, deg, q, why) => ({ q, type: 'angle', mode, deg, base: pick(['right', 'right', 'left']), a: `${deg}°`, why });
const angleWhy = '量角器中心对准顶点，0° 线对着固定的边，看另一条边对着和 0 同一圈的数';
const genAngleMake = () => { const d = ri(2, 34) * 5; return angleQ('make', d, `转动蓝色的边，拨出一个 <b>${d}°</b> 的角`, angleWhy); };
const genAngleRead = () => { const d = ri(3, 34) * 5 + pick([0, 0, 1, -1, 2, -2]); return angleQ('read', d, '用量角器量一量，这个角是多少度？', `${angleWhy}：是 ${d}°（差 2° 以内都算对）`); };
const genTriThird = () => { const a = ri(4, 14) * 5; const b = ri(4, 30 - a / 5) * 5; const c = 180 - a - b; return angleQ('make', c, `三角形的两个角是 ${a}° 和 ${b}°，把第三个角拨出来`, `三角形内角和 180°：180 − ${a} − ${b} = ${c}`); };
const ANGLE = {
  init: (q) => ({ v: q.mode === 'make' ? pick([30, 90, 150].filter((x) => Math.abs(x - q.deg) > 15)) : 90 }),
  html(q, st, shown) {
    const show = q.mode === 'make' ? st.v : q.deg;
    const svg = angleSvg(show, q.base, { target: shown && !shown.ok && q.mode === 'make' ? q.deg : null });
    if (shown) return `<div class="tl-box">${svg}</div>${q.mode === 'make' ? tip(`你拨的是 ${st.v}°`) : ''}`;
    return `<div class="tl-box">${svg}</div>
      ${q.mode === 'make' ? `<div class="tl-steps solo">${[-10, -1, 1, 10].map((s) => `<button class="tl-step" data-tladd="${s}">${s > 0 ? '+' : '−'}${Math.abs(s)}°</button>`).join('')}</div>`
    : stepper(st.v, '°', [-10, -1, 1, 10])}${goBtn(true)}`;
  },
  click(b, q, st) {
    if (b.dataset.tladd != null) { st.v = Math.max(0, Math.min(180, st.v + Number(b.dataset.tladd))); return true; }
    if (b.dataset.tlgo) return { done: true, ok: Math.abs(st.v - q.deg) <= 2, pick: `${st.v}°` };
    return undefined;
  },
};

// =====================================================================
// 2. 钟面：mode set 拨时针 / 分针到指定时间；angle 看钟面问两针夹角（按钮调数）
// =====================================================================
function clockSvg(h, m) {
  const c = 110;
  const P = (deg, r) => [r1(c + r * Math.sin((deg * Math.PI) / 180)), r1(c - r * Math.cos((deg * Math.PI) / 180))];
  let s = `<svg class="tl-svg tl-clock" viewBox="0 0 220 220" xmlns="http://www.w3.org/2000/svg"><circle cx="${c}" cy="${c}" r="103" fill="#fffdf6" stroke="#7a4b22" stroke-width="6"/>`;
  for (let i = 0; i < 60; i++) {
    const [x1, y1] = P(i * 6, 97); const [x2, y2] = P(i * 6, i % 5 ? 92 : 86);
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${i % 5 ? '#b39b74' : '#4f2e12'}" stroke-width="${i % 5 ? 1.2 : 2.6}"/>`;
  }
  for (let n = 1; n <= 12; n++) { const [x, y] = P(n * 30, 72); s += `<text x="${x}" y="${r1(y + 7)}" font-size="20" font-weight="800" text-anchor="middle" fill="#3a2a14">${n}</text>`; }
  const [hx, hy] = P(((h % 12) + m / 60) * 30, 50); const [mx, my] = P(m * 6, 80);
  s += `<line x1="${c}" y1="${c}" x2="${hx}" y2="${hy}" stroke="#3a2a14" stroke-width="8" stroke-linecap="round"/>`;
  s += `<line x1="${c}" y1="${c}" x2="${mx}" y2="${my}" stroke="#1e6fc8" stroke-width="4.5" stroke-linecap="round"/>`;
  return `${s}<circle cx="${c}" cy="${c}" r="6" fill="#e8a200"/></svg>`;
}
const timeTxt = (h, m) => `${h}:${pad2(m)}`;
const timeCN = (h, m) => (m === 0 ? `${h} 时` : m === 30 && h < 10 ? `${h} 时半` : `${h} 时 ${m} 分`);
const clockQ = (h, m, q, why, start = [12, 0]) => ({ q, type: 'clock', mode: 'set', h, m, sh: start[0], sm: start[1], a: timeTxt(h, m), why });
// level 1：整时、半时；2：5 分一格
const genClockSet = (level) => () => {
  const h = ri(1, 12); const m = level === 1 ? pick([0, 30]) : ri(0, 11) * 5;
  return clockQ(h, m, `把钟面拨到 <b>${timeCN(h, m)}</b>（${timeTxt(h, m)}）`, m === 0 ? `整时：分针指 12，时针指 ${h}` : `分针指 ${m / 5}（${m / 5} × 5 = ${m} 分），时针走过 ${h}，还没到 ${h % 12 + 1}`);
};
const genClockAfter = () => {
  const h = ri(1, 11); const m = ri(0, 8) * 5; const d = ri(2, 9) * 5; const t = h * 60 + m + d; const H = Math.floor(t / 60); const M = t % 60;
  return clockQ(H > 12 ? H - 12 : H, M, `现在是 ${timeTxt(h, m)}，再过 ${d} 分钟是几时几分？在钟面上拨出来`, `${timeTxt(h, m)} 往后数 ${d} 分钟是 ${timeTxt(H, M)}`, [h, m]);
};
const handDeg = (h, m) => { const d = Math.abs(((h % 12) * 30 + m / 2) - m * 6); return d > 180 ? 360 - d : d; };
const genClockAngle = () => {
  const m = pick([0, 0, 0, 30]); const h = ri(1, m ? 12 : 11); const d = handDeg(h, m);
  return { q: `钟面上是 ${timeTxt(h, m)}，时针和分针组成的角是多少度？`, type: 'clock', mode: 'angle', h, m, deg: d, a: `${d}°`,
    why: m === 0 ? `一大格 30°，两针相差 ${Math.min(h % 12, 12 - (h % 12))} 大格：${d}°` : `半点时时针走到两个数中间：相差 ${d / 30} 大格，就是 ${d}°` };
};
const CLOCK = {
  init: (q) => (q.mode === 'set' ? { h: q.sh, m: q.sm } : { v: 0 }),
  html(q, st, shown) {
    if (q.mode === 'angle') {
      return `<div class="tl-box">${clockSvg(q.h, q.m)}</div>${shown ? '' : `${stepper(st.v, '°', [-30, -5, 5, 30])}${goBtn(true)}`}`;
    }
    const svg = `<div class="tl-box">${clockSvg(st.h, st.m)}</div>`;
    if (shown) return `${svg}${tip(`你拨的是 ${timeTxt(st.h, st.m)}`)}`;
    return `${svg}<div class="tl-hands">
      <div class="tl-hrow"><span class="tl-lab">时针<i class="h"></i></span><button class="tl-step" data-tlh="-1">−1 时</button><button class="tl-step" data-tlh="1">+1 时</button></div>
      <div class="tl-hrow"><span class="tl-lab">分针<i class="m"></i></span><button class="tl-step" data-tlm="-5">−5 分</button><button class="tl-step" data-tlm="5">+5 分</button></div></div>${goBtn(true)}`;
  },
  click(b, q, st) {
    const hh = (d) => { st.h = ((st.h - 1 + d + 120) % 12) + 1; };
    if (b.dataset.tlh != null) { hh(Number(b.dataset.tlh)); return true; }
    if (b.dataset.tlm != null) { // 分针转过 12，时针跟着走一格
      st.m += Number(b.dataset.tlm);
      if (st.m >= 60) { st.m -= 60; hh(1); } else if (st.m < 0) { st.m += 60; hh(-1); }
      return true;
    }
    if (b.dataset.tladd != null) { st.v = Math.max(0, Math.min(180, st.v + Number(b.dataset.tladd))); return true; }
    if (b.dataset.tlgo) {
      if (q.mode === 'angle') return { done: true, ok: st.v === q.deg, pick: `${st.v}°` };
      return { done: true, ok: st.h % 12 === q.h % 12 && st.m === q.m, pick: timeTxt(st.h, st.m) };
    }
    return undefined;
  },
};

// =====================================================================
// 3. 计数器：mode make 每一位 + / − 拨珠子，拨出指定的数；read 看珠子写数
// =====================================================================
const PLACE = ['个', '十', '百', '千', '万', '十万', '百万', '千万'];
const BEAD = ['#43a047', '#1e88e5', '#f57c00', '#d84335', '#00897b', '#6d4c41', '#c2185b', '#5c6bc0'];
const digitsOf = (n, rods) => Array.from({ length: rods }, (_, k) => Math.floor(n / 10 ** k) % 10);
// d[k] 是第 k 位（0 = 个位）的珠子数
function abacusHtml(d, { btns = false, nums = false, split = false } = {}) {
  const rods = d.map((v, k) => {
    const beads = Array.from({ length: v }, (_, j) => `<i class="${j === 4 ? 'five' : ''}" style="background:${BEAD[k]}"></i>`).join(''); // 5 个一组，好数
    return `<div class="tl-rod ${split && k >= 4 ? 'wan' : ''}"><div class="tl-beads">${beads}</div><b>${PLACE[k]}</b>${nums ? `<em>${v}</em>` : ''}
      ${btns ? `<button class="tl-pm" data-tlrod="${k}" data-tlv="1">+</button><button class="tl-pm minus" data-tlrod="${k}" data-tlv="-1" ${v ? '' : 'disabled'}>−</button>` : ''}</div>`;
  }).reverse().join('');
  return `<div class="tl-abacus ${d.length > 6 ? 'many' : ''}">${rods}</div>`;
}
const abacusQ = (mode, n, rods, q, why) => ({ q, type: 'abacus', mode, n, rods, a: String(n), why });
// 出一个中间带 0 的数（读写最容易错的地方）
const zeroNum = (len) => { const d = [ri(1, 9)]; for (let i = 1; i < len; i++) d.push(Math.random() < 0.4 ? 0 : ri(1, len > 5 ? 5 : 9)); return Number(d.join('')); }; // 大数每位小一点，少点几下
const genAbacus = ({ min, max, rods, cn = false, zero = false }) => () => {
  const len = ri(String(min).length, String(max).length);
  let n = zero ? zeroNum(len) : ri(min, max); n = Math.max(min, Math.min(max, n));
  const name = cn ? readCN(n) : String(n);
  const why = `${digitsOf(n, rods).map((v, k) => (v ? `${PLACE[k]}位 ${v} 个` : '')).filter(Boolean).reverse().join('、')}，写作 ${n}${cn ? `，读作${name}` : ''}`;
  return Math.random() < 0.55 ? abacusQ('make', n, rods, `在计数器上拨出 <b>${name}</b>`, why) : abacusQ('read', n, rods, '计数器上拨的数是多少？', why);
};
const ABACUS = {
  init: (q) => ({ d: Array(q.rods).fill(0), input: '' }),
  html(q, st, shown) {
    if (q.mode === 'read') return `<div class="tl-box">${abacusHtml(digitsOf(q.n, q.rods), { nums: !!shown, split: q.rods > 5 })}</div>${shown ? '' : `${inputBox(st.input)}${keys()}${goBtn(st.input)}`}`;
    return `<div class="tl-box">${abacusHtml(st.d, { btns: !shown, nums: !!shown, split: q.rods > 5 })}</div>${shown ? '' : goBtn(st.d.some((v) => v))}`;
  },
  click(b, q, st) {
    if (b.dataset.tlrod != null) { const k = Number(b.dataset.tlrod); st.d[k] = Math.max(0, Math.min(9, st.d[k] + Number(b.dataset.tlv))); return true; }
    if (keyIn(b, st, q.rods)) return true;
    if (b.dataset.tlgo) {
      const val = q.mode === 'read' ? Number(st.input) : st.d.reduce((s, v, k) => s + v * 10 ** k, 0);
      return { done: true, ok: val === q.n, pick: String(val) };
    }
    return undefined;
  },
};

// =====================================================================
// 4. 竖式板：加、减、乘（乘数一位或两位）。孩子从个位起一格一格填，填错当场标红、说错在哪一位
// =====================================================================
const dg = (n, k) => (k < 0 || k >= String(n).length ? null : Math.floor(n / 10 ** k) % 10);
// 列出要填的格子（按填的顺序）：{ row 第几行要填的, col 从右数第几列, want 正确的数, msg 填错时的提示 }
function vplan(q) {
  const { op, x, y } = q; const cells = []; const marks = {}; // marks：进位 / 退位记号 { 列: 填完第几格后出现 }
  const addRow = (row, nums, shifts, name) => {
    const total = nums.reduce((s, n, i) => s + n * 10 ** shifts[i], 0); const len = String(total).length; let carry = 0;
    for (let col = 0; col < len; col++) {
      const ds = nums.map((n, i) => dg(n, col - shifts[i])).filter((v) => v != null);
      const s = ds.reduce((a, v) => a + v, 0) + carry;
      const parts = `${ds.join(' + ')}${carry ? ` + 进位 ${carry}` : ''}`;
      const msg = ds.length + (carry ? 1 : 0) <= 1 ? `${name}${PLACE[col]}位：没有别的数要加，照写 ${s}` : `${name}${PLACE[col]}位：${parts} = ${s}，${s >= 10 && col < len - 1 ? `写 ${s % 10}，向前一位进 ${Math.floor(s / 10)}` : `写 ${s}`}`;
      cells.push({ row, col, want: col < len - 1 ? s % 10 : s, msg });
      carry = Math.floor(s / 10);
      if (carry && op === '+') marks[col + 1] = cells.length;
    }
  };
  if (op === '+') addRow(0, [x, y], [0, 0], '');
  else if (op === '-') {
    const r = x - y; const len = String(r).length; let bin = 0;
    for (let col = 0; col < len; col++) {
      const xd = dg(x, col); const yd = dg(y, col) || 0; const top = xd - bin; const need = top < yd; const v = (need ? top + 10 : top) - yd;
      let msg = `${PLACE[col]}位：`;
      if (bin && xd === 0) msg += `0 被借走 1 不够，要先向前一位借 1 当 10，借走 1 剩 9；9 − ${yd} = ${v}`;
      else {
        if (bin) msg += `${xd} 被借走 1，剩 ${top}；`;
        msg += need ? `${top} 不够减 ${yd}，向前一位借 1 当 10：${top + 10} − ${yd} = ${v}` : `${top} − ${yd} = ${v}`;
      }
      cells.push({ row: 0, col, want: v, msg });
      bin = need ? 1 : 0;
      if (need) marks[col + 1] = cells.length;
    }
  } else {
    const ys = String(y).length === 1 ? [y] : [y % 10, Math.floor(y / 10)];
    ys.forEach((d, i) => {
      const name = ys.length > 1 ? `第${i ? '二' : '一'}行（用${i ? '十' : '个'}位上的 ${d} 乘）` : '';
      const xl = String(x).length; let carry = 0;
      for (let j = 0; j < xl; j++) {
        const xd = dg(x, j); const v = xd * d + carry; const last = j === xl - 1;
        const msg = `${name}${PLACE[i + j]}位：${xd} × ${d}${carry ? ` + 进上来的 ${carry}` : ''} = ${v}，${last ? `写 ${v}` : v >= 10 ? `写 ${v % 10}，进 ${Math.floor(v / 10)}` : `写 ${v}`}`;
        cells.push({ row: i, col: i + j, want: v % 10, msg });
        if (last && v >= 10) cells.push({ row: i, col: i + j + 1, want: Math.floor(v / 10), msg });
        carry = Math.floor(v / 10);
      }
    });
    if (ys.length > 1) addRow(2, [x * ys[0], x * ys[1]], [0, 1], '加起来：');
  }
  return { cells, marks };
}
const OPS = { '+': '+', '-': '−', '*': '×' };
// done：已经填好几格（toolDemo 用来画「做到一半」）
function verticalHtml(q, plan, st, { live = false } = {}) {
  const { cells, marks } = plan; const done = st.pos;
  const rowsN = q.op === '*' && String(q.y).length > 1 ? 3 : 1;
  const W = Math.max(String(q.x).length, String(q.y).length, ...cells.map((c) => c.col + 1)) + 1; // 左边多一列写符号
  const cellAt = (row, col) => cells.findIndex((c) => c.row === row && c.col === col);
  const line = (fn) => `<div class="tl-vrow">${Array.from({ length: W }, (_, i) => fn(W - 1 - i)).join('')}</div>`;
  const numRow = (n, sign) => line((col) => (col === W - 1 && sign ? `<span class="tl-vc op">${sign}</span>` : `<span class="tl-vc">${dg(n, col) ?? ''}</span>`));
  const fillRow = (row) => line((col) => {
    const i = cellAt(row, col);
    if (i < 0) return '<span class="tl-vc"></span>';
    if (i < done) return `<span class="tl-vc fill ok">${cells[i].want}</span>`;
    if (live && i === done) return `<span class="tl-vc fill ${st.bad != null ? 'bad' : 'cur'}">${st.bad ?? ''}</span>`;
    return '<span class="tl-vc fill"></span>';
  });
  // 进位（加法：小 1 写在上一位上面）/ 退位（减法：被借的那一位上面点一个点）
  const markRow = q.op === '*' ? '' : line((col) => (marks[col] && done >= marks[col] ? `<span class="tl-vc mark">${q.op === '+' ? '1' : '•'}</span>` : '<span class="tl-vc mark"></span>'));
  let h = `${markRow}${numRow(q.x)}${numRow(q.y, OPS[q.op])}<div class="tl-vline"></div>${fillRow(0)}`;
  if (rowsN === 3) h += `${fillRow(1)}<div class="tl-vline"></div>${fillRow(2)}`;
  return `<div class="tl-vert">${h}</div>`;
}
const vq = (op, x, y, why) => ({ q: `用竖式算：${x} ${OPS[op]} ${y} = ？<small class="tl-sub">从个位起一格一格填</small>`, type: 'vertical', op, x, y, a: String(op === '+' ? x + y : op === '-' ? x - y : x * y), why });
const genVAdd = (lo, hi, max) => () => { const x = ri(lo, hi); const y = ri(lo, Math.min(hi, max - x)); return vq('+', x, Math.max(1, y), '相同数位对齐，从个位加起，满十向前一位进 1'); };
const genVSub = (lo, hi) => () => { const x = ri(lo + 10, hi); const y = ri(lo, x - 1); return vq('-', x, y, '相同数位对齐，从个位减起，不够减向前一位借 1 当 10'); };
const genVMul = (xlo, xhi, ylo, yhi) => () => { const x = ri(xlo, xhi); let y = ri(ylo, yhi); if (y > 9 && y % 10 === 0) y += ri(1, 9); return vq('*', x, y, y > 9 ? '先用个位上的数去乘，再用十位上的数去乘（末位和十位对齐），最后加起来' : '用一位数去乘每一位，满几十向前一位进几'); };
const VERTICAL = {
  init: (q) => ({ plan: vplan(q), pos: 0, bad: null, miss: 0, msg: '' }),
  html(q, st, shown) {
    const board = `<div class="tl-box">${verticalHtml(q, st.plan, st, { live: !shown })}</div>`;
    if (shown) return `${board}${st.miss ? tip(`填错过 ${st.miss} 次`) : ''}`;
    const c = st.plan.cells[st.pos];
    return `${board}${st.msg ? tip(`<b>${PLACE[c.col]}位填错了</b>${esc(st.msg)}`, 'bad') : tip(`现在填：${c.row === 2 ? '加起来的' : st.plan.cells.some((x) => x.row === 1) ? `第${c.row ? '二' : '一'}行的` : ''}${PLACE[c.col]}位`)}${keys()}`;
  },
  click(b, q, st) {
    const k = b.dataset.tlk;
    if (k == null) return undefined;
    if (k === 'del') { st.bad = null; return true; }
    const c = st.plan.cells[st.pos];
    if (Number(k) === c.want) {
      st.pos++; st.bad = null; st.msg = '';
      if (st.pos >= st.plan.cells.length) return { done: true, ok: st.miss <= (q.op === '*' && q.y > 9 ? 1 : 0), pick: q.a };
    } else { st.bad = Number(k); st.miss++; st.msg = c.msg; }
    return true;
  },
};

// =====================================================================
// 5. 方格板：mode paint 点格子涂出长方形（面积 / 周长）；figure 看方格上的图形填数（面积、周长、高）
// =====================================================================
const GC = 8; const GR = 6; // 涂色板 8 列 6 行
function figureSvg(fig, { labels = false } = {}) {
  const u = 26; const { cols, rows, pts } = fig; const w = cols * u; const h = rows * u;
  let s = `<svg class="tl-svg tl-gridsvg" viewBox="-3 -3 ${w + (labels ? 56 : 6)} ${h + 6}" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="0" width="${w}" height="${h}" fill="#fffdf6"/>`;
  for (let i = 0; i <= cols; i++) s += `<line x1="${i * u}" y1="0" x2="${i * u}" y2="${h}" stroke="#e3d6b6" stroke-width="1"/>`;
  for (let j = 0; j <= rows; j++) s += `<line x1="0" y1="${j * u}" x2="${w}" y2="${j * u}" stroke="#e3d6b6" stroke-width="1"/>`;
  s += `<polygon points="${pts.map(([x, y]) => `${x * u},${y * u}`).join(' ')}" fill="#ffd54f" fill-opacity=".8" stroke="#c77800" stroke-width="2.5" stroke-linejoin="round"/>`;
  if (labels && fig.w) {
    const [x0, y0] = pts[0];
    s += `<text x="${(x0 + fig.w / 2) * u}" y="${(y0 + fig.h) * u + 18}" font-size="13" font-weight="800" text-anchor="middle" fill="#8a5d00">${fig.w} 厘米</text>`;
    s += `<text x="${(x0 + fig.w) * u + 6}" y="${(y0 + fig.h / 2) * u + 4}" font-size="13" font-weight="800" fill="#8a5d00">${fig.h} 厘米</text>`;
  }
  return `${s}</svg>`;
}
// 图形：rect 长方形、L 缺一角的长方形、para 平行四边形、trap 梯形、tri 三角形（坐标是格点）
function makeFig(kind) {
  const cols = 10; const rows = 7;
  if (kind === 'rect' || kind === 'L') {
    const w = ri(3, 8); const h = ri(2, 5); const x = ri(0, cols - w); const y = ri(0, rows - h);
    if (kind === 'rect' || w < 4 || h < 3) return { kind: 'rect', cols, rows, w, h, pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], area: w * h, peri: 2 * (w + h) };
    const cw = ri(1, w - 2); const ch = ri(1, h - 2);
    return { kind, cols, rows, pts: [[x, y], [x + w - cw, y], [x + w - cw, y + ch], [x + w, y + ch], [x + w, y + h], [x, y + h]], area: w * h - cw * ch, peri: 2 * (w + h) };
  }
  if (kind === 'para') { const b = ri(3, 6); const h = ri(2, 5); const sx = ri(1, 3); const x = ri(0, cols - b - sx); const y = ri(0, rows - h); return { kind, cols, rows, pts: [[x, y + h], [x + b, y + h], [x + b + sx, y], [x + sx, y]], b, h, area: b * h }; }
  if (kind === 'trap') {
    let b1; let b2; let h;
    do { b1 = ri(4, 8); b2 = ri(2, b1 - 1); h = ri(2, 5); } while (((b1 + b2) * h) % 2);
    const sx = ri(0, b1 - b2); const x = ri(0, cols - b1); const y = ri(0, rows - h);
    return { kind, cols, rows, pts: [[x, y + h], [x + b1, y + h], [x + sx + b2, y], [x + sx, y]], b: b1, b2, h, area: ((b1 + b2) * h) / 2 };
  }
  let b; let h; do { b = ri(3, 8); h = ri(2, 5); } while ((b * h) % 2);
  const x = ri(0, cols - b); const y = ri(0, rows - h); const ax = x + ri(0, b);
  return { kind: 'tri', cols, rows, pts: [[x, y + h], [x + b, y + h], [ax, y]], b, h, area: (b * h) / 2 };
}
const FIG_NAME = { rect: '长方形', L: '图形', para: '平行四边形', trap: '梯形', tri: '三角形' };
const genGridFig = (kinds, ask) => () => {
  const f = makeFig(pick(kinds)); const nm = FIG_NAME[f.kind];
  if (ask === 'peri') return { q: `每个小方格边长 1 厘米。这个${nm}的周长是多少厘米？`, type: 'grid', mode: 'fig', fig: f, ans: f.peri, a: String(f.peri), why: f.kind === 'L' ? `缺一个角的长方形，把缺口的边移出去正好补成长方形：周长 ${f.peri} 厘米` : `沿着边数一圈：(长 + 宽) × 2 = ${f.peri} 厘米` };
  if (ask === 'h') return { q: `以最下面的边为底，这个${nm}的高是几格？`, type: 'grid', mode: 'fig', fig: f, ans: f.h, a: String(f.h), why: '高是从上面的边到底的垂直距离：竖着数格子' };
  const why = { rect: `长 × 宽，或者一格一格数：${f.area} 平方厘米`, L: `可以数格子，也可以用大长方形减去缺的那块：${f.area} 平方厘米`,
    para: `平行四边形面积 = 底 × 高 = ${f.b} × ${f.h} = ${f.area}`, trap: `梯形面积 = (上底 + 下底) × 高 ÷ 2 = (${f.b2} + ${f.b}) × ${f.h} ÷ 2 = ${f.area}`, tri: `三角形面积 = 底 × 高 ÷ 2 = ${f.b} × ${f.h} ÷ 2 = ${f.area}` }[f.kind];
  return { q: `每个小方格是 1 平方厘米。这个${nm}的面积是多少平方厘米？`, type: 'grid', mode: 'fig', fig: f, ans: f.area, a: String(f.area), why };
};
// 涂色：area 面积是几的长方形（square 正方形）；peri 周长是几的长方形
const genGridPaint = (what) => () => {
  if (what === 'square') { const s = ri(2, 5); return { q: `在方格上涂出一个面积是 <b>${s * s}</b> 格的正方形`, type: 'grid', mode: 'paint', area: s * s, sq: true, a: `${s} × ${s} 的正方形`, why: `正方形四条边一样长：${s} × ${s} = ${s * s}` }; }
  if (what === 'peri') { const p = ri(4, 6) * 2 + 2; return { q: `在方格上涂出一个周长是 <b>${p}</b> 厘米的长方形（每格边长 1 厘米）`, type: 'grid', mode: 'paint', peri: p, a: `长 + 宽 = ${p / 2} 的长方形`, why: `周长 ${p}，一条长加一条宽是 ${p} ÷ 2 = ${p / 2}，比如长 ${p / 2 - 2}、宽 2` }; }
  const A = pick([6, 8, 10, 12, 12, 15, 16, 18, 20, 24]); const [a, b] = pick([[2, 3], [2, 4], [2, 5], [3, 4], [3, 4], [3, 5], [4, 4], [3, 6], [4, 5], [4, 6]].filter(([x, y]) => x * y === A));
  return { q: `在方格上涂出一个面积是 <b>${A}</b> 格的长方形`, type: 'grid', mode: 'paint', area: A, a: `长 × 宽 = ${A}（比如 ${b} × ${a}）`, why: `长方形面积 = 长 × 宽：${b} 列 × ${a} 行 = ${A}` };
};
// 涂的格子是不是一整块长方形；返回 { ok, msg }
function checkPaint(q, on) {
  const cells = on.map((i) => [i % GC, Math.floor(i / GC)]);
  if (!cells.length) return { ok: false, msg: '还没涂' };
  const xs = cells.map((c) => c[0]); const ys = cells.map((c) => c[1]);
  const w = Math.max(...xs) - Math.min(...xs) + 1; const h = Math.max(...ys) - Math.min(...ys) + 1;
  if (w * h !== cells.length) return { ok: false, msg: `涂了 ${cells.length} 格，但不是一整块长方形` };
  if (q.sq && w !== h) return { ok: false, msg: `涂的是 ${w} × ${h} 的长方形，不是正方形` };
  if (q.area && w * h !== q.area) return { ok: false, msg: `涂了 ${w} × ${h} = ${w * h} 格，要 ${q.area} 格` };
  if (q.peri && 2 * (w + h) !== q.peri) return { ok: false, msg: `涂的长方形周长是 (${w} + ${h}) × 2 = ${2 * (w + h)}` };
  return { ok: true, msg: `${w} × ${h}，对了` };
}
const GRID = {
  init: () => ({ on: [], input: '', res: null }),
  html(q, st, shown) {
    if (q.mode === 'fig') return `<div class="tl-box">${figureSvg(q.fig)}</div>${shown ? '' : `${inputBox(st.input)}${keys()}${goBtn(st.input)}`}`;
    const board = `<div class="tl-grid">${Array.from({ length: GC * GR }, (_, i) => `<button class="tl-gc ${st.on.includes(i) ? 'on' : ''}" data-tlg="${i}" ${shown ? 'disabled' : ''}></button>`).join('')}</div>`;
    if (shown) return `${board}${st.res ? tip(esc(st.res.msg), st.res.ok ? '' : 'bad') : ''}`;
    return `${board}<div class="tl-gbar"><span>已涂 <b>${st.on.length}</b> 格</span><button class="tl-mini" data-tlclr="1" ${st.on.length ? '' : 'disabled'}>全部擦掉</button></div>${goBtn(st.on.length)}`;
  },
  click(b, q, st) {
    if (b.dataset.tlg != null) { const i = Number(b.dataset.tlg); const j = st.on.indexOf(i); if (j >= 0) st.on.splice(j, 1); else st.on.push(i); return true; }
    if (b.dataset.tlclr) { st.on = []; return true; }
    if (keyIn(b, st, 4)) return true;
    if (b.dataset.tlgo) {
      if (q.mode === 'fig') return { done: true, ok: Number(st.input) === q.ans, pick: st.input };
      st.res = checkPaint(q, st.on); return { done: true, ok: st.res.ok, pick: `${st.on.length} 格` };
    }
    return undefined;
  },
};

// =====================================================================
// 6. 拼字积木（语文）：给 4～6 个部件，点两个拼成目标字（左右结构，先左后右）
// =====================================================================
// [字, 左, 右, 拼音, 组词, 年级]：一到四年级常见的左右结构字（部件按书写习惯，形旁在左）
const BUILD = [
  ['明', '日', '月', 'míng', '明天、光明', 1], ['好', '女', '子', 'hǎo', '你好、好人', 1], ['你', '亻', '尔', 'nǐ', '你们、你好', 1],
  ['他', '亻', '也', 'tā', '他们、其他', 1], ['地', '土', '也', 'dì', '土地、地方', 1], ['江', '氵', '工', 'jiāng', '长江、江水', 1],
  ['河', '氵', '可', 'hé', '小河、河水', 1], ['妈', '女', '马', 'mā', '妈妈', 1], ['红', '纟', '工', 'hóng', '红花、红色', 1],
  ['打', '扌', '丁', 'dǎ', '打开、打球', 1], ['吹', '口', '欠', 'chuī', '吹风', 1], ['吃', '口', '乞', 'chī', '吃饭、好吃', 1],
  ['校', '木', '交', 'xiào', '学校、校园', 1], ['晴', '日', '青', 'qíng', '晴天、晴朗', 1], ['请', '讠', '青', 'qǐng', '请问、请坐', 1],
  ['清', '氵', '青', 'qīng', '清水、清早', 1], ['情', '忄', '青', 'qíng', '心情、事情', 1], ['村', '木', '寸', 'cūn', '村子、农村', 2],
  ['休', '亻', '木', 'xiū', '休息', 2], ['眼', '目', '艮', 'yǎn', '眼睛、眼泪', 2], ['睛', '目', '青', 'jīng', '眼睛', 2],
  ['海', '氵', '每', 'hǎi', '大海、海洋', 2], ['桃', '木', '兆', 'táo', '桃花、桃子', 2], ['饭', '饣', '反', 'fàn', '吃饭、米饭', 2],
  ['狗', '犭', '句', 'gǒu', '小狗', 2], ['抱', '扌', '包', 'bào', '拥抱、抱住', 2], ['泡', '氵', '包', 'pào', '泡泡、水泡', 2],
  ['饱', '饣', '包', 'bǎo', '吃饱、饱满', 2], ['纹', '纟', '文', 'wén', '花纹、波纹', 2], ['湖', '氵', '胡', 'hú', '湖水、湖边', 2],
  ['被', '衤', '皮', 'bèi', '被子', 3], ['祖', '礻', '且', 'zǔ', '祖国、祖先', 3], ['猜', '犭', '青', 'cāi', '猜想、猜谜', 3],
  ['惜', '忄', '昔', 'xī', '可惜、珍惜', 3], ['铃', '钅', '令', 'líng', '铃声、门铃', 3], ['潮', '氵', '朝', 'cháo', '潮水、潮湿', 4],
  ['堤', '土', '是', 'dī', '河堤、堤岸', 4], ['稻', '禾', '舀', 'dào', '水稻、稻田', 4], ['堵', '土', '者', 'dǔ', '堵车、堵住', 4],
  ['洼', '氵', '圭', 'wā', '水洼', 4], ['稼', '禾', '家', 'jià', '庄稼', 4], ['蚊', '虫', '文', 'wén', '蚊子', 4], ['坑', '土', '亢', 'kēng', '水坑', 4],
];
const LEFTS = [...new Set(BUILD.map((x) => x[1]))]; const RIGHTS = [...new Set(BUILD.map((x) => x[2]))];
const genBuild = (grade) => () => {
  const own = BUILD.filter((x) => x[5] === grade); const pool = own.length >= 5 ? own : BUILD.filter((x) => x[5] <= grade);
  const [ch, L, R, py, words] = pick(pool);
  // 干扰部件：左边的、右边的各挑几个（去重，不和答案重复）
  const n = ri(4, 6); const extra = [];
  for (const x of [...shuffle(LEFTS).slice(0, 6), ...shuffle(RIGHTS)]) {
    if (extra.length >= n - 2) break;
    if (x !== L && x !== R && !extra.includes(x) && (extra.length < Math.floor((n - 2) / 2) || RIGHTS.includes(x))) extra.push(x);
  }
  const parts = shuffle([L, R, ...extra]);
  // 低年级直接给字；高年级给拼音和词（字藏起来，考的是会不会写）
  const w1 = words.split('、')[0];
  const q = grade <= 2 ? `拼一拼：把两个部件拼成「<b>${ch}</b>」字（${py}）` : `拼一拼：「${w1.replace(ch, `（${py}）`)}」里读 ${py} 的字`;
  return { q, type: 'build', ch, L, R, py, words, parts, a: ch, why: `${L} + ${R} = ${ch}，组词：${words}` };
};
const BUILDQ = {
  init: () => ({ s: [null, null] }),
  html(q, st, shown) {
    const slot = (i) => `<button class="tl-bslot ${st.s[i] != null ? 'on' : ''}" data-tlbs="${i}" ${shown || st.s[i] == null ? 'disabled' : ''}>${st.s[i] != null ? esc(q.parts[st.s[i]]) : i ? '右' : '左'}</button>`;
    const res = shown ? (shown.ok ? `<span class="tl-bres ok">${esc(q.ch)}</span>` : `<span class="tl-bres no">?</span>`) : '<span class="tl-bres">?</span>';
    const head = `<div class="tl-build ${shown ? (shown.ok ? 'ok' : 'no') : ''}">${slot(0)}<span class="tl-bop">+</span>${slot(1)}<span class="tl-bop">=</span>${res}</div>`;
    if (shown) return `${head}${shown.ok ? `<div class="tl-words"><small>${esc(q.py)}</small>组词：${esc(q.words)}</div>` : ''}`;
    const used = new Set(st.s);
    return `${head}<div class="tl-parts">${q.parts.map((p, i) => `<button class="tl-part" data-tlpart="${i}" ${used.has(i) ? 'disabled' : ''}>${esc(p)}</button>`).join('')}</div>
      <div class="tl-hint">先点左边的部件，再点右边的；点上面的格子可以拿下来</div>${goBtn(st.s[0] != null && st.s[1] != null)}`;
  },
  click(b, q, st) {
    if (b.dataset.tlpart != null) { const i = st.s.indexOf(null); if (i >= 0) st.s[i] = Number(b.dataset.tlpart); return true; }
    if (b.dataset.tlbs != null) { st.s[Number(b.dataset.tlbs)] = null; return true; }
    if (b.dataset.tlgo) return { done: true, ok: q.parts[st.s[0]] === q.L && q.parts[st.s[1]] === q.R, pick: `${q.parts[st.s[0]]} + ${q.parts[st.s[1]]}` };
    return undefined;
  },
};

// =====================================================================
// 7. 听音排句（英语）：题目一出来自动读一遍（runQuiz 认题目开头的 lq-say 按钮），再把单词排好
// 画法和判分直接用 qx.js 的 order（qx.js 里 QX.listen = QX.order），这里只出题
// =====================================================================
const genListen = (u) => {
  const sents = u.sents.filter(([e]) => { const n = e.split(' ').length; return n >= 2 && n <= 8; });
  if (!sents.length) return null;
  const words = u.words.map(([e]) => e).filter((w) => /^[a-z]+$/.test(w));
  return () => {
    const [e, z] = pick(sents); const parts = e.split(' ');
    const extra = shuffle(words.filter((w) => !parts.some((p) => p.toLowerCase().replace(/[^a-z]/g, '') === w))).slice(0, 1);
    let tokens = shuffle([...parts, ...extra]);
    for (let t = 0; t < 5 && tokens.slice(0, parts.length).join(' ') === e; t++) tokens = shuffle(tokens);
    return { q: `${sayBtn(e, '再听一遍')} 听一听，把单词按听到的顺序排好`, type: 'listen', tokens, n: parts.length, sep: ' ', a: e, why: `${e}（${z}）` };
  };
};

// ---------- 并进 QX 的画法 ----------
export const TOOL_QX = { angle: ANGLE, clock: CLOCK, abacus: ABACUS, vertical: VERTICAL, grid: GRID, build: BUILDQ };

// ---------- 单元 → 出题器 ----------
const G = {
  // 数学
  '1a5': [genAbacus({ min: 11, max: 20, rods: 2 })],
  '1b3': [genAbacus({ min: 21, max: 100, rods: 3 })],
  '1b6': [genVAdd(12, 68, 99), genVSub(11, 98)],
  '2a2': [genVAdd(15, 79, 99), genVSub(15, 98)],
  '2a7': [genClockSet(1), genClockSet(2), genClockSet(2)],
  '2b7': [genAbacus({ min: 101, max: 9999, rods: 4, cn: true, zero: true })],
  '3a1': [genClockSet(2), genClockAfter],
  '3a4': [genVAdd(105, 789, 999), genVSub(110, 999)],
  '3a6': [genVMul(102, 489, 2, 9)],
  '3a7': [genGridFig(['rect', 'L', 'L'], 'peri'), genGridPaint('peri')],
  '3b4': [genVMul(12, 49, 11, 39)],
  '3b5': [genGridFig(['rect', 'L'], 'area'), genGridPaint('area'), genGridPaint('square')],
  '4a1': [genAbacus({ min: 100000, max: 99999999, rods: 8, cn: true, zero: true })],
  '4a3': [genAngleMake, genAngleRead, genClockAngle],
  '4a4': [genVMul(102, 489, 12, 48)],
  '4a5': [genGridFig(['para', 'trap'], 'h')],
  '4b5': [genTriThird, genAngleRead],
  '5a6': [genGridFig(['para', 'trap', 'tri'], 'area')],
};
// 语文：每册生字（一）～（四）单元：c{年级}{a/b}{3～6}
for (let g = 1; g <= 5; g++) for (const bk of ['a', 'b']) for (let n = 3; n <= 6; n++) G[`c${g}${bk}${n}`] = [genBuild(Math.min(g, 4))];
// 英语：有句子的单元
for (const u of ENGLISH) { const f = u.sents?.length && genListen(u); if (f) G[u.id] = [f]; }
export const TOOL_GENS = G;

// ---------- 难点讲解的示意图（静态，不能点） ----------
export function toolDemo(kind, p = {}) {
  let body = '';
  if (kind === 'angle') body = angleSvg(p.deg ?? 60, p.base || 'right', { hl: p.hl || '' });
  else if (kind === 'clock') body = clockSvg(p.h ?? 3, p.m ?? 0);
  else if (kind === 'abacus') { const n = p.n ?? 0; body = abacusHtml(digitsOf(n, p.rods || Math.max(2, String(n).length)), { nums: true, split: !!p.split }); }
  else if (kind === 'vertical') {
    const q = { op: p.op || '+', x: p.x, y: p.y }; const plan = vplan(q);
    // upto：画到第几行（1 只填第一行、2 填到第二行、3 或不填 = 全部）
    const pos = p.upto ? plan.cells.filter((c) => c.row < p.upto).length : plan.cells.length;
    body = verticalHtml(q, plan, { pos });
  } else if (kind === 'grid') {
    const f = p.fig || (p.w ? { kind: 'rect', cols: p.cols || 10, rows: p.rows || 7, w: p.w, h: p.h, pts: [[1, 1], [1 + p.w, 1], [1 + p.w, 1 + p.h], [1, 1 + p.h]] } : makeFig(p.shape || 'rect'));
    body = figureSvg(f, { labels: !!p.labels });
  }
  return `<div class="tl-demo">${body}${p.cap ? `<div class="tl-cap">${esc(p.cap)}</div>` : ''}</div>`;
}
// 单元 id → { 第几步（steps.items 的下标）: [kind, params] }
export const GUIDE_TOOL = {
  '4a1': { 0: ['abacus', { n: 30060500, rods: 8, split: true, cap: '绿框里是万级：3006；右边是个级：0500' }], 3: ['abacus', { n: 30060500, rods: 8, cap: '三千零六万零五百' }] },
  '4a3': {
    0: ['angle', { deg: 60, hl: 'center', cap: '中心点对准顶点' }],
    1: ['angle', { deg: 60, hl: 'zero', cap: '0° 刻度线和一条边重合' }],
    2: ['angle', { deg: 60, hl: 'ring', cap: '0 在右边，就看内圈（红色）的数' }],
    3: ['angle', { deg: 60, hl: 'read', cap: '蓝边对着 60，这个角是 60°' }],
  },
  '4a4': { 0: ['vertical', { op: '*', x: 145, y: 23, upto: 1 }], 1: ['vertical', { op: '*', x: 145, y: 23, upto: 2 }], 2: ['vertical', { op: '*', x: 145, y: 23 }] },
  '3b4': { 0: ['vertical', { op: '*', x: 23, y: 14, upto: 1 }], 1: ['vertical', { op: '*', x: 23, y: 14, upto: 2 }], 2: ['vertical', { op: '*', x: 23, y: 14 }] },
  '3a7': { 0: ['grid', { w: 8, h: 5, labels: true, cap: '每格边长 1 厘米：长 8 格、宽 5 格' }] },
  '4a5': { 2: ['grid', { fig: { kind: 'para', cols: 10, rows: 6, pts: [[1, 5], [6, 5], [8, 1], [3, 1]] }, cap: '上下两条边永远不相交：互相平行' }] },
};
for (const [id, g] of Object.entries(GUIDES)) if (g[3]) GUIDE_TOOL[id] = g[3]; // 一、二、三、五年级的写在 guides.js
