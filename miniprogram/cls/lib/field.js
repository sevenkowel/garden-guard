// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 数学小节课：切菜地（145 × 23）。先猜 → 自己切一刀 → 小块 → 大块 → 拼回去看竖式 → 自己来 → 当小老师
import { clamp } from './shell.js';

const X = 40; const RW = 296; // 菜地左边、每行多宽
const GREEN = 'play/bush';
// 一块菜地：n 行，h 行高，yel(i) 这一行是不是黄色那块
const field = (g, y, n, h, yel = () => false) => {
  g.box(X - 6, y - 6, RW + 12, n * h + 12, 12, '#7a4a22');
  for (let i = 0; i < n; i++) { g.box(X, y + i * h, RW, h - 2, 3, '#8f5a2c'); g.tile(GREEN, X, y + i * h, RW, h - 2, Math.max(14, h)); if (yel(i)) g.box(X, y + i * h, RW, h - 2, 3, 'rgba(255,205,50,.72)'); }
};
// 竖式：一位一格，右边对齐在 x；字符串里空格是空位
const vline = (g, s, x, y, col = '#3d2817') => String(s).split('').reverse().forEach((ch, i) => ch !== ' ' && g.txt(ch, x - i * 38 - 19, y, 30, col, 'center', 900));

export const STEPS = [
  (K) => { // 1 先猜
    let v = 0; const MAX = 6000; const x0 = 45; const x1 = 345; const ty = 372;
    K.head('先猜，不用算', '每行 145 棵，共 23 行。伙伴猜 725 棵。想想前 10 行，猜个总数。'); K.btn('就猜这么多');
    const set = (x) => { v = clamp(Math.round(((x - x0) / (x1 - x0)) * 60) * 100, 100, MAX); K.tip(''); };
    K.canvas(420, { draw: (g) => {
      field(g, 14, 23, 11.5); g.tag('一行 145 棵', 150, 34); g.tag('23 行', 340, 150);
      g.txt(v ? `大约 ${v} 棵` : '点刻度，或拖动圆点', 195, 318, v ? 32 : 20, v ? '#1f4f8a' : '#74553a');
      g.box(x0, ty - 5, x1 - x0, 10, 5, '#e2cda0'); const kx = v ? x0 + (v / MAX) * (x1 - x0) : x0; g.box(x0, ty - 5, kx - x0, 10, 5, '#f6b62c'); g.dot(kx, ty, 21, '#ffd95a', '#fff', 5);
      for (let k = 0; k <= 6; k++) g.txt(k ? k * 1000 : 0, x0 + (k / 6) * (x1 - x0), ty + 36, 14, '#74553a', 'center', 700);
    }, hand: (p, x, y) => { if (y > 330 || p !== 'down') set(x); } });
    K.onClick(() => { if (!v) { K.tip('先拖一下圆点，猜一个数。猜错了没关系'); return; } K.G.guess = v; K.next(); });
    return { solve: () => { K.G.guess = v = 3000; K.next(); } };
  },
  (K) => { // 2 自己切
    let cut = 11; const h = 16.5; const y0 = 20; const N = 23;
    K.head('23 行一起算太难', '点一行或拖动切线，分成好算的两块'); K.btn('就切这里');
    K.canvas(420, { draw: (g) => {
      field(g, y0, N, h, (i) => i >= cut); const y = y0 + cut * h - 1;
      g.c.setLineDash([10, 7]); g.line(14, y, 350, y, '#40210a', 9); g.line(14, y, 350, y, '#fff', 5); g.c.setLineDash([]);
      g.dot(360, y, 23, '#ffd95a', '#fff', 5); g.txt('↕', 360, y, 24, '#7a4a18', 'center', 900);
      g.tag(`上面 ${cut} 行`, 180, Math.max(22, y0 + (cut * h) / 2)); g.tag(`下面 ${N - cut} 行`, 180, Math.min(398, y + ((N - cut) * h) / 2));
    }, hand: (p, x, y) => { cut = clamp(Math.round((y - y0) / h), 1, N - 1); if (p === 'down') K.tip(''); } });
    const go = () => {
      if (cut === 20 || cut === 3) { K.say('这一刀切得好', '20 行是整十，好算；3 行很少，也好算。<b>23 = 20 + 3</b>，地没变多也没变少。', { b: '先算小的那块' }); return; }
      const t = [cut, N - cut].find((x) => x > 9 && x % 10) || cut;
      K.note(cut % 10 === 0 ? `${cut} 行好算，另外 ${N - cut} 行还是两位数。再挪一挪？` : K.misses < 1 ? `这样切也能算。${t} 行还是两位数，试试整十行加几行。` : '数一数：23 行里最多能切出几个 10 行？');
    };
    K.onClick(go); return { wrong: () => { cut = 12; go(); }, solve: () => { cut = 20; go(); } };
  },
  (K) => { // 3 小块：3 行
    let n = 0;
    K.head('黄色的小块', '3 行，每行 145 棵，一共多少？');
    K.canvas(210, { draw: (g) => {
      field(g, 14, 3, 32, () => true); for (let i = 0; i < 3; i++) g.tag('145', 300, 30 + i * 32, 13);
      if (n) [['3 个 100', 300], ['3 个 40', 120], ['3 个 5', 15]].forEach(([a, v], i) => { const x = 20 + i * 120; g.box(x, 130, 110, 66, 14, '#fff', '#e3cfa6'); g.txt(a, x + 55, 148, 15, '#74553a', 'center', 700); g.txt(n > 1 ? v : '?', x + 55, 176, 24, '#1f4f8a'); });
    } });
    K.pad((v) => { if (v === 435) { K.say('小块有 435 棵', '3 个 100、3 个 40、3 个 5，合起来 435。', { b: '再算大的那块' }); return; } n++; K.note(v === 325 || v === 315 ? '像是忘了加进位。把 145 拆开，一样一样算' : '把 145 拆成 100、40、5，每样都要 3 个'); K.st.draw(); });
    return { wrong: () => { K.key('9'); K.key('好'); }, solve: () => { for (const c of '435') K.key(c); K.key('好'); } };
  },
  (K) => { // 4 大块：两行两行搬
    let n = 1; let done = false; const h = 16;
    K.head('绿色的大块有 20 行', '2 行是 290 棵。两行两行地搬，搬满 20 行'); K.btn('再搬 2 行');
    K.canvas(420, { draw: (g) => { g.box(X - 6, 8, RW + 12, 20 * h + 12, 12, '#b98249'); field(g, 14, n * 2, h); g.tag(`${n * 2} 行`, 195, 14 + n * h); g.txt(`${n} 个 290 = ${n * 290}`, 195, 385, 32, '#1f4f8a'); } });
    const end = () => { if (done) return; done = true; K.say('10 个 290，就是 2900', '所以算 20 行有个快办法：<b>先算 2 行，再在后面添一个 0。</b>', { b: '把两块合起来' }); };
    K.onClick(() => { if (n < 10) { n++; K.sfx.tap(); K.st.draw(); } if (n === 10) K.delay(end, 350); });
    return { solve: () => { n = 10; K.st.draw(); end(); } };
  },
  (K) => { // 5 拼回去，看竖式
    let bx = 70; let by = 300; let o = null; let on = false; let hot = ''; const TX = 40; const TY = 160;
    let selected = false;
    K.head('把两块地拼回去', '拖黄色块，或点它再点虚线框');
    const patch = (g, x, y, w, h, yel, t) => { g.box(x, y, w, h, 10, '#7a4a22'); g.tile(GREEN, x + 5, y + 5, w - 10, h - 10, 22); if (yel) g.box(x + 5, y + 5, w - 10, h - 10, 6, 'rgba(255,205,50,.74)'); g.tag(t, x + w / 2, y + h / 2); };
    K.canvas(430, { draw: (g) => {
      patch(g, TX, 10, 300, 150, false, '20 行　2900 棵'); if (!on) { g.c.setLineDash([8, 6]); g.box(TX, TY, 300, 50, 10, null, '#a5793f', 3); g.c.setLineDash([]); }
      patch(g, bx, by, 300, 50, true, '3 行　435 棵'); if (!on) return;
      const vy = 222; g.box(85, vy, 220, 204, 16, '#fff', '#e3cfa6'); if (hot) g.box(92, vy + (hot === 's' ? 84 : 122), 206, 36, 9, '#ffe9a8');
      vline(g, '145', 285, vy + 22); vline(g, '23', 285, vy + 60); g.txt('×', 125, vy + 60, 28); g.line(97, vy + 81, 293, vy + 81, '#3d2817', 3); vline(g, '435', 285, vy + 102); vline(g, '290 ', 285, vy + 140); g.line(97, vy + 161, 293, vy + 161, '#3d2817', 3); vline(g, '3335', 285, vy + 184);
    }, hand: (p, x, y) => {
      if (on) {
        if (p === 'down' && x >= TX && x <= TX + 300 && y >= 10 && y <= 210) {
          hot = y < TY ? 'b' : 's'; K.st.draw();
          K.tip(hot === 'b' ? '这一行的 2 在十位，表示几排？再点点对应的竖式。' : '黄色的 3 排，对应竖式里的 435。'); return;
        }
        if (p === 'down' && x > 85 && x < 305) row(y > 304 && y < 344 ? 's' : y >= 344 && y < 384 ? 'b' : ''); return; }
      if (p === 'down' && selected && x >= TX && x <= TX + 300 && y >= TY && y <= TY + 50) { join(); return; }
      if (p === 'down') o = x > bx - 10 && x < bx + 310 && y > by - 14 && y < by + 64 ? [x - bx, y - by] : null; if (!o) return; selected = true; if (p === 'up') K.tip('再点一下上面的虚线框'); bx = x - o[0]; by = y - o[1]; if (Math.abs(bx - TX) < 34 && Math.abs(by - TY) < 22) join();
    } });
    const join = () => { K.tip(''); on = true; bx = TX; by = TY; o = null; K.sfx.coin?.(); K.head('地拼好了，再看竖式', '竖式里，哪一行是绿色的大块？点它'); K.st.draw(); };
    const row = (r) => {
      if (!r) return; hot = r; K.st.draw(); if (r === 's') { K.note('这一行是 435，是黄色的 3 行。绿色的呢？'); return; }
      const gs = K.G.guess; const d = Math.abs((gs || 0) - 3335); K.say('竖式就是切菜地', `这一行写着 290，其实是 <b>290 个十，2900 棵</b>，所以要往左挪一位。${gs ? `你一开始猜 ${gs}，${d <= 600 ? '很接近' : `差了 ${d}`}。` : ''}`, { b: '自己来一道' });
    };
    return { wrong: () => { join(); row('s'); }, solve: () => { join(); row('b'); } };
  },
  (K) => { // 6 自己来
    const Q = [['先算 2 行：213 × 2', 426, '2 个 200、2 个 10、2 个 3'], ['再算 10 行：213 × 10', 2130, '10 行，就是 213 后面添一个 0'], ['两块合起来', 2556, '426 加 2130，个位对个位']]; const got = [];
    let active = -1;
    let cut = 0; let ready = false;
    K.head('独立挑战 · 213 × 12', '每行 213 棵，点一下，把 12 行切成整十行和几行');
    K.btn('就这样分');
    K.canvas(250, { draw: (g) => {
      if (!ready) {
        field(g, 14, 12, 18, i => cut && i >= cut);
        if (cut) g.tag(`${cut} 行 + ${12 - cut} 行`, 190, 120);
        return;
      }
      const split = cut === 10 ? 10 : 2;
      field(g, 14, 12, 15, i => cut === 10 ? i >= split : i < split);
      for (const j of [0, 1]) {
        const top = cut === (j ? 10 : 2);
        const y = 14 + (top ? 0 : split * 15);
        const h = (j ? 10 : 2) * 15;
        if (active === j) g.box(X - 2, y, RW + 4, h, 6, null, '#155998', 4);
        g.tag(`${j ? 10 : 2} 行${got[j] ? '　' + got[j] : ''}`, 188, y + h / 2, j ? 18 : 14);
      }
      g.txt(active < 0 ? '先点一块地' : Q[active][0], 195, 228, 23, '#1f4f8a'); },
      hand: (p, x, y) => {
        if (p !== 'down' && ready) return;
        if (!ready && y >= 14 && y <= 230) { cut = clamp(Math.round((y - 14) / 18), 1, 11); K.tip(''); }
        else if (ready && active < 0 && x >= X && x <= X + RW && y >= 14 && y <= 194) choose((y < 14 + cut * 15) === (cut === 10) ? 1 : 0);
      },
    });
    const choose = j => {
      active = j; K.st.draw(); K.head('自己算一算', '213 × 12，分别算出两块再相加');
      K.pad(v => {
        const q = Q[active];
        if (v !== q[1]) { K.note(v === 213 && active === 1 ? '213 只有 1 行，这里是 10 行' : `看图想一想：${q[2]}`); return; }
        got[active] = v; K.sfx.coin?.(); K.st.draw();
        if (active === 2) K.say('213 × 12 = 2556', '这次是你自己切、自己算、自己合起来的。', { b: '去当小老师' });
        else active = got[0] && got[1] ? 2 : 1 - active;
      });
    };
    const start = () => {
      if (!cut) { K.tip('先在想切的位置点一下'); return; }
      if (cut !== 10 && cut !== 2) { K.note('两块加起来正好 12 行。让其中一块是 10 行，再试一次。'); return; }
      ready = true; K.tip(''); K.st.draw(); K.head('你自己分好了', '点一块地，选你想先算的部分');
      K.foot('<div class="cl-two"><button class="cw-replay" data-l="small">先算小块</button><button class="cw-replay" data-l="big">先算大块</button></div>');
      K.onClick(k => choose(k === 'big' ? 1 : 0));
    };
    K.onClick(start);
    return { wrong: () => { cut = 6; start(); }, solve: () => { cut = 10; start(); choose(0); for (const q of Q) { for (const c of String(q[1])) K.key(c); K.key('好'); } } };
  },
  (K) => { // 7 小老师：把写错位的那行拖回去
    let found = false; let s = 0; let ok = false; let x0 = 0; let s0 = 0; const T = ['230 棵是 2 行，可这里要算 20 行', '230 个十，2300 棵，正好是 20 行', '23000 棵，比整块地还多'];
    K.head('伙伴算出 690 棵', '找出写错位置的那一行，点一下它');
    const select = () => {
      found = true; K.tip(''); K.head('230 表示多少个十？', '拖动这一行，或点按钮挪一位');
      K.foot('<div class="cl-two"><button class="cw-replay" data-l="left">左移一位</button><button class="cw-replay" data-l="right">右移一位</button></div>');
      K.onClick(k => { if (ok) return; if (k === 'left' && s === 0 || k === 'right' && s === 2) end(); else K.note('往右移会变小，想想 20 行应该比 2 行多还是少？'); });
    };
    K.canvas(410, { draw: (g) => {
      g.cover('ui/ob_bg_v2', 0, 0, 390, 140, 0.8); g.pic(`plants/${K.me}`, 125, 6, 140, 132); const vy = 158; const cx = 318;
      g.box(70, vy, 262, 212, 16, '#fff', '#e3cfa6'); if (found) g.box(76, vy + 124, 250, 38, 9, '#ffe9a8', '#f0b429', 3);
      vline(g, '115', cx, vy + 24); vline(g, '24', cx, vy + 62); g.txt('×', 160, vy + 62, 28); g.line(82, vy + 83, 320, vy + 83, '#3d2817', 3); vline(g, '460', cx, vy + 104); g.txt('4 行', 104, vy + 104, 15, '#74553a', 'center', 700); vline(g, `230${' '.repeat(s)}`, cx, vy + 143); g.txt('20 行', 104, vy + 143, 15, '#74553a', 'center', 700); g.line(82, vy + 166, 320, vy + 166, '#3d2817', 3); vline(g, String(460 + 230 * 10 ** s), cx, vy + 190);
      if (found) g.txt(T[s], 195, 392, 17, '#3d2817', 'center', 700);
    }, hand: (p, x, y) => { if (ok) return; if (p === 'down') {
        if (!found && y >= 240 && y < 281) { K.note('460 是 4 行，个位已经对齐。再看另一行。'); return; }
        if (!found && y >= 281 && y < 340) select();
        x0 = found && y >= 281 && y < 340 ? x : null; s0 = s; return; } if (x0 == null) return; s = clamp(s0 + Math.round((x0 - x) / 38), 0, 2); if (p === 'up') { if (s === 1) end(); else if (s === 2) K.note('23000 棵，比整块地还多。往右回一位'); } } });
    const end = () => { ok = true; s = 1; K.st.draw(); K.say('你把 TA 教会了', '算十位的那一行，要<b>从十位写起</b>。230 个十就是 2300。690 变成了 2760。', { b: '看看今天学会了什么' }); };
    return { solve: end };
  },
];
