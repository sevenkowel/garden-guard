// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 造桥的「看搭法」和「我的桥」（12-26 用户要的）：塌了以后孩子自己点，做一组题（对 3 道）看一种搭法；过了的关把自己搭的桥收进图册
//   记录：看过哪种是 rdup 事件 mg:plan:bridge { lv, n }；自己的桥跟着过关记录走（mg:end:bridge 的 b 桥、star 几颗星）。做这组题不换局数
import * as S from '../../web/store.js';
import { sfx } from '../../web/sound.js';
import { modal, openPage } from '../../web/app.js';
import { playQuiz } from '../../web/study.js';
import { dec, KINDS, key } from './bridge-core.js';
import { LEVELS } from './bridge-lv.js';
import { PLANS, PLAN_NAME } from './bridge-plan.js';

const events = () => S.derive().events.filter((e) => e.type === 'rdup'); const size = (s) => s.split(' ').length;
// 两座桥一不一样：不管先放哪根、从哪头放
const shape = (s) => dec(s).map((b) => [b.t, ...[key(b.a), key(b.b)].sort()].join('|')).sort().join(' ');
const wins = (lv, ev = events()) => ev.filter((e) => e.key === 'mg:end:bridge' && e.win && e.lv === lv && e.b);
// 点亮了哪几种：做题看的，或者自己就搭出来了（第三种：自己搭得一样省也算）
export function got(lv, ev = events()) {
  const r = new Set(ev.filter((e) => e.key === 'mg:plan:bridge' && e.lv === lv).map((e) => e.n)); const P = PLANS[lv]; if (!P) return r;
  for (const w of wins(lv, ev)) { const s = shape(w.b); P.forEach((p, i) => { if (s === shape(p[3]) || (i === 2 && size(w.b) <= size(p[3]))) r.add(i); }); } return r;
}
// 做题看过最省的那座：以后要比它更省才能抢占领
export const seen = (lv) => events().some((e) => e.key === 'mg:plan:bridge' && e.lv === lv && e.n === 2);
export const many = () => S.rankKids().length > 1; // 家里不止一个孩子才有占领
// show()：答题页真的打开了（课本要下一会儿），这时才把游戏挪开
export async function ask(lv, n, done, show = () => {}) {
  let over = false; await playQuiz((r) => { over = true; const ok = !!r && r.correct >= 3; if (ok) { S.addEvent({ type: 'rdup', key: 'mg:plan:bridge', lv, n, label: `造桥：做题看第 ${lv} 关的搭法`, sun: 0 }); sfx.levelup(); } done(ok, r); }, '做一组题，看搭法'); if (!over) show();
}
// 每关留最省的那座，一样省留最近的
export function mine(lv, ev = events()) { let b = null; for (const w of wins(lv, ev)) if (!b || size(w.b) <= size(b.b)) b = w; return b; }

const COL = ['#a0622d', '#e59a2c', '#2b86d8'];
// 小图：一根一条，按格子摆（小程序里也能画）
export function picOf(lv, sol, w, h) {
  const L = LEVELS[lv - 1]; const B = sol ? dec(sol) : []; const ys = [0, L.dy, ...B.flatMap((b) => [b.a[1], b.b[1]])]; const up = Math.max(...ys); const lo = Math.min(...ys); const G = Math.min((w - 36) / L.g, (h - 22) / Math.max(1, up - lo)); const x0 = (w - L.g * G) / 2; const y0 = (h - (up - lo) * G) / 2 + up * G; const n = (v) => v.toFixed(1);
  const land = (l, wd, y) => `<i class="bb-l" style="left:${n(l)}px;top:${n(y)}px;width:${n(wd)}px;height:${n(h - y)}px"></i>`;
  return `<span class="bb-p" style="width:${w}px;height:${h}px">${land(0, x0, y0)}${land(x0 + L.g * G, x0, y0 - L.dy * G)}${B.map((b) => { const dx = (b.b[0] - b.a[0]) * G; const dy = (b.a[1] - b.b[1]) * G; const k = KINDS.indexOf(b.t); const l = Math.sqrt(dx * dx + dy * dy); const t = k ? 4 : 6; return `<i style="left:${n(x0 + b.a[0] * G + dx / 2 - l / 2)}px;top:${n(y0 - b.a[1] * G + dy / 2 - t / 2)}px;width:${n(l)}px;height:${t}px;background:${COL[k]};transform:rotate(${n((Math.atan2(dy, dx) * 180) / Math.PI)}deg)"></i>`; }).join('')}</span>`;
}
const stars = (n) => `<span class="bb-s">${[1, 2, 3].map((i) => `<img src="/sprites/icons/ui_star_gold.webp" width="20" height="20" alt="" draggable="false" ${i > n ? 'class="no"' : ''}>`).join('')}</span>`;
export function openBook(onClose) {
  const draw = () => {
    const ev = events(); const all = LEVELS.map((_, i) => ({ lv: i + 1, m: mine(i + 1, ev), g: got(i + 1, ev) })); const n = all.filter((x) => x.m).length;
    return `<div class="bb"><p class="bb-h">${n ? `收了 <b>${n}</b> 座自己搭的桥，一共 ${LEVELS.length} 座` : '过一关，就把你搭的桥收进来'}</p><div class="bb-g">${all.map(({ lv, m, g }) => `<button class="hg-c bb-c" data-bb="${lv}" ${m || g.size ? '' : 'disabled'}>${picOf(lv, m?.b, 140, 84)}<b>第 ${lv} 关</b>${m ? `${stars(m.star || 1)}<small>用了 ${size(m.b)} 根</small>` : `<small>${g.size ? `看过 ${g.size} 种搭法` : '还没过'}</small>`}</button>`).join('')}</div></div>`;
  };
  const one = (lv) => {
    const m = mine(lv); const g = got(lv); const card = (t, sol, p) => `<div class="bb-o">${picOf(lv, sol, 230, 118)}<b>${t}<small>${size(sol)} 根</small></b>${p ? `<p>${p[1]}</p><p class="tip">${p[2]}</p>` : ''}</div>`;
    const x = modal(`<div class="ph-one"><h2>第 ${lv} 关</h2>${m ? card('我搭的桥', m.b) : ''}${(PLANS[lv] || []).map((p, i) => (g.has(i) ? card(`${PLAN_NAME[i]}：${p[0]}`, p[3], p) : '')).join('')}${PLANS[lv] && g.size < 3 ? `<p class="ph-min">还有 ${3 - g.size} 种搭法没看过，去这一关里点「看搭法」</p>` : ''}</div>`, { className: 'ph-m', close: true }); return x;
  };
  const pg = openPage('我的桥', draw, (b) => { if (!b.dataset.bb) return false; sfx.tap(); one(Number(b.dataset.bb)); return true; }); const shut = pg.m.close; pg.m.close = (...a) => { shut(...a); onClose?.(); }; return pg;
}
