// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 雾海传说：大王连战的出发页（rush.js 是规则）。会长屋里挂着十五张大王像，挑三张，再挑第几格雾级
//   全用现成的底板、字和怪物卡上的画，没有新图。像框的颜色是这个大王最高打到第几格：3 铜、6 银、9 金
//   选了谁、第几格记在 mem.rush，打完回来还在
import { DUN, BOSS } from './data.js'; import { rushPower } from './meta.js'; import { TIER_MAX, TAB, guess } from './rush.js'; import { cl, CREAM, GOLD, SOFT } from './ui.js'; import { makePlain, DARK } from './plain.js'; import { imgBusy } from '../../web/loading.js';
const { min, floor, random } = Math; const KUANG = [[9, '#f0c552', '金框'], [6, '#cfd8e6', '银框'], [3, '#c98a5a', '铜框']];
export const frameOf = (n) => KUANG.find((q) => (n || 0) >= q[0]) || null;
export function makeRushPage({ K, ui, c, img, host, head, foePic, cardOf, mem, close, state }) {
  const { tx, fit, box, hit } = ui; const pl = makePlain(K, ui); const sfx = () => K.snd?.('tap');
  const init = () => { const { m } = state(); const g = guess(rushPower(m.stat), TAB); mem.rush = mem.rush || { ids: [], tier: g }; const l = DUN.map((d) => cardOf(d.boss)).filter((n) => imgBusy(img(n))); if (l.length) K.st.fresh('dun', { title: '大王连战', sub: '十五个大王都到齐了', after: 500, need: l.map((n) => `/sprites/dun/${n}.webp`) }); };
  const toss = () => { const l = DUN.map((d) => d.id); const o = []; while (o.length < 3) o.push(l.splice(floor(random() * l.length), 1)[0]); mem.rush.ids = o; };
  const tap = (id) => { const R = mem.rush; const i = R.ids.indexOf(id); if (i >= 0) R.ids.splice(i, 1); else { if (R.ids.length > 2) R.ids.shift(); R.ids.push(id); } };
  const draw = () => {
    const { m, inT } = state(); const R = mem.rush; const nw = cl(ui.W * 0.195, 140, 176); const x0 = ui.L + nw + 8; const u = 1 - (1 - cl(inT / 0.22)) ** 3; ui.cover('pg_guild', 0.16);
    { const g = c.createLinearGradient(x0 - 70, 0, x0 + 4, 0); g.addColorStop(0, `rgba(${DARK},0)`); g.addColorStop(0.55, `rgba(${DARK},.62)`); g.addColorStop(1, `rgb(${DARK})`); c.fillStyle = g; c.fillRect(x0 - 70, 0, 74.5, ui.H); c.fillStyle = `rgb(${DARK})`; c.fillRect(x0 + 4, 0, ui.W, ui.H); }
    const n = R.ids.length; host('chief', nw, ui.H - 98, n < 3 ? `再挑 ${3 - n} 个大王` : '这三个，一口气打完', u); ui.flat = false; head('大王连战', null, true); ui.flat = true;
    const { ax } = pl.col(); const B = { x: x0 + 6, w: ax - 12 - x0 - 6 }; const y0 = 10; const y1 = ui.H - 92; const cw = B.w / 5; const rh = (y1 - y0) / 3; const z = min(cw - 12, rh - 26);
    DUN.forEach((d, i) => {
      const b = d.boss; const X = B.x + cw * (i % 5); const Y = y0 + rh * floor(i / 5); const x = X + (cw - z) / 2; const k = R.ids.indexOf(d.id); const on = k >= 0; const f = frameOf(m.rush?.[b]); const dn = hit(X + 1, Y, cw - 2, rh, () => { sfx(); tap(d.id); }, `rb${d.id}`);
      box(x - 3, Y, z + 6, z + 6, 8, on ? 'rgba(220,171,76,.22)' : dn ? '#3a4050' : '#1d2029', f ? f[1] : 'rgba(255,255,255,.16)', f ? 2.5 : 1); foePic(b, x, Y + 3, z);
      if (on) { ui.rr(x - 5, Y - 2, z + 10, z + 10, 10); c.strokeStyle = GOLD; c.lineWidth = 2.5; c.stroke(); c.beginPath(); c.arc(x + 7, Y + 10, 11, 0, 7); c.fillStyle = GOLD; c.fill(); tx(`${k + 1}`, x + 7, Y + 10.5, 15, '#4a2206', 'center', 900); }
      if (m.rush?.[b]) pl.tag(`${m.rush[b]} 级`, x + z - 12, Y + z - 5, { z: 12, h: 17, col: f ? f[1] : CREAM });
      fit(BOSS[b].n, X + cw / 2, Y + z + 16, cw - 4, 13, on ? GOLD : CREAM, 'center', 800);
    });
    // 十格雾级：越往后雾越浓，大王血越多、打人越疼
    const ty = ui.H - 54; const g = guess(rushPower(m.stat), TAB); tx('雾级', B.x, ty - 15, 15, '#d9b56a', 'left', 800); fit(`你现在大约能打到第 ${g} 级`, B.x + 40, ty - 15, B.w - 40, 13, SOFT, 'left', 700); const tw = (B.w - 9 * 4) / 10;
    for (let t = 1; t <= TIER_MAX; t++) { const X = B.x + (t - 1) * (tw + 4); const on = R.tier === t; const dn = hit(X - 2, ty - 2, tw + 4, 48, () => { sfx(); R.tier = t; }, `rt${t}`); box(X, ty, tw, 44, 7, on ? 'rgba(220,171,76,.2)' : dn ? '#3a4050' : '#2c313e', on ? GOLD : 'rgba(255,255,255,.16)', on ? 1.5 : 1); tx(`${t}`, X + tw / 2, ty + 22.5, 17, on ? GOLD : t <= g ? CREAM : '#8d95a8', 'center', 900); }
    pl.ops([['开打', () => { if (R.ids.length < 3) { ui.toast(`再挑 ${3 - R.ids.length} 个大王`); return; } K.startRush([...R.ids], R.tier); }, { main: n === 3 }], ['随便挑', () => toss()], ['关闭', () => close()]]);
  };
  return { init, draw, toss };
}
