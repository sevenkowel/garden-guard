// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 数学小节课：量一个角。转炮口 → 叠起来比 → 小角铺满 → 摆量角器 → 从 0 数过去 → 自己量 → 当小老师
import { clamp } from './shell.js';

const rad = (d) => (d * Math.PI) / 180; const pt = (x, y, d, r) => [x + r * Math.cos(rad(d)), y - r * Math.sin(rad(d))];
const wedge = (g, x, y, a, b, r, col, o = 0.78) => { const { c } = g; c.save(); c.globalAlpha = o; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, -rad(a), -rad(b), true); c.closePath(); c.fillStyle = col; c.fill(); c.restore(); };
const ray = (g, x, y, d, r, col, w = 6) => { const [a, b] = pt(x, y, d, r); g.line(x, y, a, b, col, w); };
const angOf = (x, y, cx, cy) => { const a = (Math.atan2(cy - y, x - cx) * 180) / Math.PI; return a < -90 ? a + 360 : a; };
// 量角器：中心在 x、y，转了 rot 度；hi 数到多少度的那一圈亮起来，side 'r' 里圈（0 在右边）/ 'l' 外圈（0 在左边）
const pro = (g, x, y, { rot = 0, hi = -1, side = 'r', R = 150 } = {}) => {
  const { c } = g; c.save(); c.translate(x, y); c.rotate(-rad(rot)); c.beginPath(); c.moveTo(-R, 0); c.arc(0, 0, R, Math.PI, 0); c.lineTo(R, 12); c.lineTo(-R, 12); c.closePath(); c.fillStyle = 'rgba(255,246,216,.45)'; c.fill(); c.strokeStyle = '#b98645'; c.lineWidth = 2.5; c.stroke();
  for (let d = 0; d <= 180; d += 5) { const [a, b] = pt(0, 0, d, R); const [p, q] = pt(0, 0, d, R - (d % 10 ? 7 : 13)); g.line(a, b, p, q, '#8a5a2b', d % 10 ? 1 : 1.8); }
  for (let d = 0; d <= 180; d += 10) {
    const on = (v) => hi >= 0 && v <= hi; const dy = d % 180 ? 0 : -7; const [ox, oy] = pt(0, 0, d, R - 23); const [ix, iy] = pt(0, 0, d, R - 46); const ov = 180 - d; const o1 = side === 'l' && on(ov); const i1 = side === 'r' && on(d);
    g.txt(ov, ox, oy + dy, o1 ? 15 : 12, o1 ? '#c23f05' : '#7a6240', 'center', 800, '#fff6d8'); g.txt(d, ix, iy + dy, i1 ? 15 : 12, i1 ? '#c23f05' : '#7a6240', 'center', 800, '#fff6d8');
  }
  g.dot(0, 0, 5, '#d1480a'); c.restore();
};
const RED = '#d1480a'; const BLUE = '#1d5f8d'; const WOOD = '#5a3414'; const SUN = '#ffb02e';

export const STEPS = [
  (K) => { // 1 转炮口
    let a = 0; let hit = false; let ball = 0; let grab = false; const cx = 96; const cy = 350; const T = 60; const [mx, my] = pt(cx, cy, T, 262);
    K.head('先打一炮', '手指拖着炮口转，对准那只怪');
    K.canvas(430, { draw: (g) => {
      g.line(0, cy, 390, cy, '#8a5a2b', 5); wedge(g, cx, cy, 0, a, 118, SUN); ray(g, cx, cy, a, 330, 'rgba(120,70,20,.35)', 3);
      if (hit && ball >= 1) g.pic('battle/fx_cannon_boom', mx - 75, my - 75, 150, 150); else g.pic('zombies/mon_rocketbug_a', mx - 60, my - 60, 120, 120);
      g.c.save(); g.c.translate(cx, cy); g.c.rotate(-rad(a)); g.pic('battle/skill_cannon_barrel_v2', -44, -38, 152, 76); g.c.restore(); g.pic('battle/skill_cannon_base_v2', cx - 62, cy - 28, 124, 93);
      if (ball > 0 && ball < 1) { const [bx, by] = pt(cx, cy, a, 90 + ball * 170); g.pic('battle/skill_cannon_ball', bx - 22, by - 22, 44, 44); }
      g.tag(a < 3 ? '炮口现在贴着地面' : a < T - 4 ? '再抬高一点' : a > T + 4 ? '抬过头了' : '对准了，松手', 265, 392);
    }, hand: (p, x, y) => { if (hit) return; if (p === 'down') grab = true; if (grab) a = clamp(angOf(x, y, cx, cy), 0, 170); if (p === 'up') { grab = false; if (Math.abs(a - T) <= 5) fire(); } } }, true);
    const fire = () => { if (hit) return; hit = true; a = T; K.sfx.tap(); K.st.anim(260, (p) => { ball = p; }, () => K.delay(() => K.say('橙色这一片，就是角', '炮口从地面转开了多大，角就有多大。转得越开，角越大。', { b: '比一比' }), 350)); };
    return { demo: () => { a = 44; K.st.draw(); }, solve: fire };
  },
  (K) => { // 2 叠起来比
    let guess = ''; let ok = false; let bx = 240; let by = 372; let o = null; const X = 40; const Y = 190;
    K.head('先猜', '哪个角张得更大？点一个');
    K.canvas(420, { draw: (g) => {
      wedge(g, X, Y, 0, 40, 74, '#e2583e', 0.7); ray(g, X, Y, 0, 290, '#a8311c'); ray(g, X, Y, 40, 240, '#a8311c');
      wedge(g, bx, by, 0, 62, 62, '#3d93c9', 0.74); ray(g, bx, by, 0, 104, BLUE); ray(g, bx, by, 62, 104, BLUE); g.tag('红角', 200, 162); if (!ok) g.tag('蓝角', bx + 86, by - 30);
    }, hand: (p, x, y) => {
      if (ok) return; if (!guess) { if (p === 'down') { guess = y > 250 ? 'b' : 'r'; K.sfx.tap(); K.head(`你猜${guess === 'b' ? '蓝' : '红'}角大`, '把蓝角拖过去，或点红角的尖'); } return; }
      if (p === 'down' && Math.hypot(x - X, y - Y) < 30) { lay(); return; }
      if (p === 'down') o = Math.hypot(x - bx - 50, y - by + 40) < 95 ? [x - bx, y - by] : null; if (!o) return; bx = x - o[0]; by = y - o[1]; if (Math.hypot(bx - X, by - Y) < 26) lay();
    } }, true);
    const lay = () => { ok = true; bx = X; by = Y; K.sfx.coin?.(); K.st.draw(); K.delay(() => K.say(guess === 'b' ? '你猜对了，蓝角大' : '蓝角更大，没想到吧', '红角只是<b>边画得长</b>。尖对尖叠起来，蓝角张得更开。比角的大小，不看边有多长。', { b: '那到底有多大？' }), 300); };
    return { solve: () => { guess = 'r'; lay(); } };
  },
  (K) => { // 3 小角铺满
    let n = 0; const A = 60; const cx = 90; const cy = 262;
    K.head('用一样大的小角去铺', '每片小角是 10°。要几片才刚好铺满？');
    K.canvas(330, { draw: (g) => { for (let i = 0; i < n; i++) wedge(g, cx, cy, i * 10, i * 10 + 10, 190, i >= A / 10 ? '#e2583e' : i % 2 ? '#ffd463' : SUN, 0.92); ray(g, cx, cy, 0, 270, WOOD); ray(g, cx, cy, A, 250, WOOD); g.tag(n ? `${n} 片，${n * 10}°` : '还没有放', 195, 304, 20); } }, true);
    K.foot('<div class="cl-two"><button class="nq-op" data-l="less">拿走一片</button><button class="nq-op" data-l="more">放一片</button></div><button class="btn big block sun" data-l="ok">刚好铺满</button>');
    K.onClick((k) => { K.tip(''); K.sfx.tap(); if (k === 'more' && n < 9) n++; else if (k === 'less' && n) n--; else if (k === 'ok') { if (n * 10 === A) { K.say('6 片，就是 60°', '量角器没什么神秘的：它就是把 <b>18 片小角先排好、写上数</b>，不用你一片片铺。', { b: '拿量角器来' }); return; } K.note(n * 10 < A ? '还空着一块，再放' : '铺出去了，红色的多了'); } K.st.draw(); });
    return { wrong: () => { n = 8; K.st.draw(); K.note('铺出去了，红色的多了'); }, solve: () => { n = 6; K.st.draw(); K.say('6 片，就是 60°', '', {}); } };
  },
  (K) => { // 4 摆量角器
    const cx = 190; const cy = 232; const B = 24; const A = 60; let px = 200; let py = 384; let r = 0; let st = 0; let o = null;
    K.head('第一步', '拖红点对准角的尖，或点一下角的尖');
    K.canvas(420, { draw: (g) => {
      wedge(g, cx, cy, B, B + A, 60, SUN); ray(g, cx, cy, B, 195, st >= 2 ? RED : WOOD); ray(g, cx, cy, B + A, 195, BLUE); if (!st) g.dot(cx, cy, 14, null, RED, 3); pro(g, px, py, { rot: r });
      if (st === 1) { g.c.save(); g.c.setLineDash([2, 10]); g.c.beginPath(); g.c.arc(cx, cy, 178, -rad(r - 4), -rad(r + 20), true); g.c.strokeStyle = RED; g.c.lineWidth = 5; g.c.lineCap = 'round'; g.c.stroke(); g.c.restore(); }
    }, hand: (p, x, y) => {
      if (st === 2) return;
      if (!st) { if (p === 'down' && Math.hypot(x - cx, y - cy) < 28) { snap(); return; } if (p === 'down') o = [x - px, y - py]; if (!o) return; px = x - o[0]; py = y - o[1]; if (Math.hypot(px - cx, py - cy) < 18) snap(); return; }
      if (p === 'down') o = angOf(x, y, cx, cy) - r; if (typeof o !== 'number') return; r = clamp(angOf(x, y, cx, cy) - o, -60, 80); if (Math.abs(r - B) < 2.5) lock();
    } }, true);
    const snap = () => { st = 1; o = null; px = cx; py = cy; K.sfx.tap(); K.st.draw(); K.head('第二步', '转一转，让底边的 0 和一条边重合'); };
    const lock = () => { st = 2; r = B; K.sfx.coin?.(); K.st.draw(); K.delay(() => K.say('摆好了', '<b>红点对尖，0 对边。</b>这两样都对准了，量出来才准。角歪着也不怕，跟着它转就行。', { b: '开始读数' }), 250); };
    return { demo: () => { snap(); r = 10; K.st.draw(); }, solve: () => { snap(); lock(); } };
  },
  (K) => { // 5 从 0 数过去
    const cx = 195; const cy = 226; const A = 60; let v = 0; let ok = false;
    K.head('从 0 数过去', '按住黄色圆点，从红边慢慢转到蓝边');
    K.canvas(300, { draw: (g) => { wedge(g, cx, cy, 0, Math.max(0.1, v), 88, SUN); ray(g, cx, cy, 0, 178, RED); ray(g, cx, cy, A, 186, BLUE); ray(g, cx, cy, v, 172, '#e07b2a', 3); pro(g, cx, cy, { hi: v }); const [kx, ky] = pt(cx, cy, v, 172); g.dot(kx, ky, 17, '#ffd95a', '#fff', 4); g.tag(v < 5 ? '从 0 开始' : `${Math.round(v / 10) * 10}°`, 195, 270, 22); },
      hand: (p, x, y) => { if (ok) return; if (p === 'down') K.tip(''); v = clamp(angOf(x, y, cx, cy), 0, 180); if (p === 'up') { if (Math.abs(v - A) < 6) end(); else K.note(v > A ? '转过头了，回到蓝边那里' : '还没到蓝边，接着转'); } } }, true);
    const end = () => { ok = true; v = A; K.st.draw(); K.delay(() => K.say('60°，和铺出来的一样', '有两圈数，不用背看哪圈：<b>从 0 那头数起</b>，一路数过去就不会错。', { b: '自己量一个' }), 300); };
    return { demo: () => { v = 40; K.st.draw(); }, solve: end };
  },
  (K) => { // 6 自己量：开口朝左的钝角
    const cx = 195; const cy = 206; let h = -1; let zoom = false;
    K.head('先估一估', '这个角比直角大，还是比直角小？');
    K.canvas(236, { draw: (g) => { wedge(g, cx, cy, 50, 180, 70, SUN); ray(g, cx, cy, 180, 182, RED); ray(g, cx, cy, 50, 182, BLUE); pro(g, cx, cy, { hi: h, side: 'l' });
      if (zoom) {
        g.box(40, 1, 310, 51, 10, '#fff8e6', WOOD);
        g.box(188, 3, 54, 47, 6, '#ffe3a0');
        for (const [i, text] of ['外圈', 120, 130, 140].entries()) {
          g.txt(text, 85 + i * 65, 14, 19, h >= 0 ? RED : WOOD);
          g.txt(i ? 70 - i * 10 : '内圈', 85 + i * 65, 38, 19, BLUE);
        }
      } else g.tag('点刻度放大', 86, 33, 15);
    }, hand: p => { if (p === 'down') zoom = !zoom; } }, true);
    const ask = () => { K.head('你估的：比直角大', '那它是多少度？'); K.pad((v) => { if (v === 130) { K.say('130°，量对了', '这次 0 在左边，你从左边数过来，用的是外面那圈。', { b: '去当小老师' }); return; } K.note(v === 50 ? '50° 比直角还小，和你估的对不上。0 在哪一头？' : '从红边的 0 开始，一格一格数到蓝边'); zoom = true; K.st.anim(800, p => { h = p * 130; }); }); };
    K.pick([['比直角小', false, '直角是 90°，像书本的一个角。这个张得比它还开'], ['比直角大', true]], ask, true);
    return { wrong: () => { ask(); for (const c of ['5', '0', '好']) K.key(c); }, solve: () => { ask(); for (const c of ['1', '3', '0', '好']) K.key(c); } };
  },
  (K) => { // 7 小老师：拿直角去比
    const cx = 110; const cy = 236; const A = 60; let x0 = 290; let y0 = cy; let ok = false; let o = null;
    K.head('你的伙伴量这个角，说是 120°', '拖直角比一比，或点一下角的尖');
    K.canvas(370, { draw: (g) => {
      wedge(g, cx, cy, 0, A, 74, SUN); ray(g, cx, cy, 0, 250, WOOD); ray(g, cx, cy, A, 210, WOOD); g.c.save(); g.c.globalAlpha = 0.5; g.box(x0, y0 - 76, 76, 76, 3, '#3d93c9'); g.c.restore(); g.box(x0, y0 - 76, 76, 76, 3, null, BLUE, 4); g.txt('直角', x0 + 38, y0 - 38, 18, '#12425f', 'center', 800, '#dff0fb');
      g.pic(`plants/${K.me}`, 10, 262, 104, 104); g.box(126, 280, 250, 66, 16, '#fff', '#e3cfa6'); g.txt('我读的是 120°，对吗？', 251, 313, 18);
    }, hand: (p, x, y) => { if (ok) return; if (p === 'down' && Math.hypot(x - cx, y - cy) < 28) { lay(); return; } if (p === 'down') o = x > x0 - 20 && x < x0 + 96 && y > y0 - 96 && y < y0 + 20 ? [x - x0, y - y0] : null; if (!o) return; x0 = x - o[0]; y0 = y - o[1]; if (Math.hypot(x0 - cx, y0 - cy) < 22) lay(); } }, true);
    const lay = () => { ok = true; x0 = cx; y0 = cy; K.sfx.tap(); K.st.draw(); K.head('角比直角小，不可能是 120°', 'TA 错在哪？'); K.pick([['没从 0 那头数，看成了另一圈', true], ['角的边画得太短了', false, '刚才叠过了，边长边短不影响角的大小']], () => K.say('你把 TA 教会了', '以后量完先想一想：<b>比直角大还是小？</b>对不上，就是看错圈了。', { b: '看看今天学会了什么' })); };
    return { demo: lay, solve: () => { lay(); K.say('你把 TA 教会了', '', {}); } };
  },
];
