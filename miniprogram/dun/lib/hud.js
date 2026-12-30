// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 打副本时右手那一圈键、药水、摇杆、暂停键和「歇一会儿」的样子（12-30 主人定：和局外的页面一样素）。只管画：位置、大小、点哪儿、冷却都在 view.js
//   每个键先画好存成一张小图，一帧只贴一次，比原来一圈一圈现画还省。换了屏幕大小、换了职业就重做
import { makeUI, CREAM, GOLD } from './ui.js'; import { makePlain, DARK, GO, LIT, DIM } from './plain.js'; import { CLS } from './cls.js'; import { cvs } from './rig.js';
const { min, max, PI, cos, sin, hypot, ceil } = Math; // 图标是哪一张大图的第几格：和 SKILLS 里的 btn、cic 对应
const SHEET = [[1100, 'sword_icon2'], [1000, 'gun_icon3'], [900, 'gun_icon2'], [800, 'flash_icon']];
export function makeHud(K) {
  const { c, img, ok } = K; const ui = makeUI(K); const pl = makePlain(K, ui); let BAG = new Map(); let was = '';
  const disc = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }; const ring = (g, x, y, r, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
  // 存着的小图：half 是半边多宽（画面单位），画的时候 (0,0) 在正中
  const stamp = (id, half, draw) => { const px = min(2, globalThis.devicePixelRatio || 1) * K.view().U; const now = `${px.toFixed(3)}${K.cls()}`; if (now !== was) { was = now; BAG = new Map(); } let s = BAG.get(id); if (!s) { const n = ceil(half * 2 * px); const [cv, g] = cvs(n, n); g.translate(n / 2, n / 2); g.scale(px, px); draw(g); s = { cv, w: n / px }; BAG.set(id, s); } return s; };
  const put = (s, x, y, k = 1) => { const w = s.w * k; c.drawImage(s.cv, x - w / 2, y - w / 2, w, w); };
  // 外圈：最外面一道深色（雪地上看得清边），里面一道浅色细线（黑的地方看得清边）；大招好了是金的
  const rim = (g, r, gold) => { ring(g, 0, 0, r * 0.965, 'rgba(10,12,18,.78)', max(2, r * 0.07)); ring(g, 0, 0, r * 0.915, gold ? '#ffd76a' : 'rgba(255,255,255,.72)', gold ? max(2.6, r * 0.09) : 1.7); };
  const base = (g, r) => { disc(g, 0, 2, r, 'rgba(8,9,14,.32)'); disc(g, 0, 0, r * 0.95, `rgb(${DARK})`); };
  // 图标原来自带一圈雕花金边：只取中间的画，放大一点铺满，边上压暗收干净
  const cellOf = (cell) => { if (cell < 0) return ['ic_skill', -1 - cell, 148]; const s = SHEET.find((q) => cell >= q[0]); return s ? [s[1], cell - s[0], 168] : cell >= 100 ? [CLS[K.cls()].sheet || `${K.cls()}_icon`, cell - 100, 168] : ['btn', cell, 168]; };
  const face = (g, i, n, k, z, r) => { const f = n === 'btn' && k === 10 ? 0.63 : 0.675; /* 大招那格的叶子花边宽一些 */ const w = z * f; const q = r * 0.9; g.save(); g.beginPath(); g.arc(0, 0, q, 0, 7); g.clip(); g.drawImage(i, k * z + (z - w) / 2, (z - w) / 2, w, w, -q, -q, q * 2, q * 2); const e = g.createRadialGradient(0, 0, q * 0.8, 0, 0, q); e.addColorStop(0, `rgba(${DARK},0)`); e.addColorStop(0.7, `rgba(${DARK},.55)`); e.addColorStop(1, `rgb(${DARK})`); g.fillStyle = e; g.fillRect(-q, -q, q * 2, q * 2); g.restore(); };
  let t0 = 0;
  return { ui, get size() { return BAG.size; },
    // k：按下去缩一点。图还没到先画个空圆，不留一个洞
    icon(cell, x, y, r, a = 1, k = 1, gold = false) { const [n, at, z] = cellOf(cell); const i = img(n); const got = ok(i); const s = stamp(got ? `${cell}|${r.toFixed(1)}|${gold ? 1 : 0}` : `空${r.toFixed(1)}`, r + 4, (g) => { base(g, r); if (got) face(g, i, n, at, z, r); rim(g, r, gold); }); c.globalAlpha = a; put(s, x, y, k); c.globalAlpha = 1; },
    potion(x, y, n) { const i = img('ic_mat'); const got = ok(i); const s = stamp(`药${got ? 1 : 0}${n ? 1 : 0}`, 29, (g) => { base(g, 24.5); if (got) { g.globalAlpha = n ? 1 : 0.38; g.drawImage(i, 3 * 148, 0, 148, 148, -18, -19, 36, 36); g.globalAlpha = 1; } rim(g, 24.5); }); c.globalAlpha = n ? 1 : 0.62; put(s, x, y); c.globalAlpha = 1; pl.tag(`${n}`, x + 17, y + 17, { h: 18, z: 14, w: 20, line: 'rgba(255,255,255,.35)', col: n ? CREAM : DIM }); },
    joy(x, y, joy, on) { const s = stamp('摇杆', 56, (g) => { disc(g, 0, 0, 52, `rgba(${DARK},.46)`); ring(g, 0, 0, 52.5, 'rgba(10,12,18,.5)', 3); ring(g, 0, 0, 51, 'rgba(255,255,255,.62)', 1.6); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2.4; g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < 4; i++) { const a = (i * PI) / 2; g.save(); g.translate(cos(a) * 40, sin(a) * 40); g.rotate(a); g.beginPath(); g.moveTo(-2.4, -4.6); g.lineTo(2.6, 0); g.lineTo(-2.4, 4.6); g.stroke(); g.restore(); } }); const b = stamp('摇杆头', 26, (g) => { disc(g, 0, 2, 22.5, 'rgba(8,9,14,.4)'); disc(g, 0, 0, 22, '#d9d2c0'); disc(g, 0, -1, 20, '#f3ecd9'); }); const l = hypot(joy.dx, joy.dy); const k = l > 34 ? 34 / l : 1; c.globalAlpha = on ? 0.95 : 0.8; put(s, x, y); put(b, x + joy.dx * k, y + joy.dy * k); c.globalAlpha = 1; },
    pauseBtn(x, y) { put(stamp('暂停', 22, (g) => { base(g, 18.5); rim(g, 18.5); g.fillStyle = CREAM; g.fillRect(-6, -7, 4, 14); g.fillRect(2, -7, 4, 14); }), x, y); },
    // 歇一会儿：战场压暗停着，左边大字写在哪儿、打到第几间、现在走会怎样；按钮照老规矩竖着一列贴最右
    pause(T, o) { const dt = max(0, min(0.05, T - t0)); if (T - t0 > 0.3) { ui.drop(); ui.pop(); } /* 刚按下暂停：上一次按着的不算 */ t0 = T; ui.flat = true; ui.begin(dt, 0); const { ax } = pl.col(); ui.hit(0, 0, ui.W, ui.H, () => {}, 'pbg'); c.fillStyle = 'rgba(13,15,23,.74)'; c.fillRect(0, 0, ui.W, ui.H); const x = ui.L + 40; const w = ax - 24 - x; const y = ui.H / 2 - 62; ui.fit(o.place, x, y - 44, w, 18, GOLD, 'left', 900); ui.tx('歇一会儿', x, y, min(50, w / 4.2), '#ffffff', 'left', 900);
      const n = o.n; if (n) { const Y = y + 54; const st = min(30, (w - 150) / n); for (let i = 0; i < n; i++) { const X = x + 8 + i * st; if (i < n - 1) { c.fillStyle = i < o.room ? GO : 'rgba(255,255,255,.22)'; c.fillRect(X + 9, Y - 1, st - 18, 2); } const R = i === o.room ? 8 : 6; disc(c, X, Y, R, i < o.room ? GO : i === o.room ? '#ffffff' : 'rgba(255,255,255,.28)'); } ui.tx(o.dark ? '找到了暗室' : o.room === n - 1 ? '最后一间' : `第 ${o.room + 1} 间，一共 ${n} 间`, x + n * st + 6, Y + 0.5, 15, LIT, 'left', 700); }
      ui.fit(o.note, x, y + (n ? 90 : 54), w, 15, LIT, 'left', 700); pl.ops([['继续', o.go, { main: 1 }], ...(o.look ? [['看图鉴', o.look]] : []), ['回大厅', o.hall], ['回镇上', o.town]]); ui.end(); ui.flat = false; } };
}
