// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园工坊的页面（12-25）：点首页的工坊打开。规则在 wk.js。最上面一张大卡是正在做的，下面是别的作品，点一下换着做；做好的排最后
import * as S from '../../web/store.js';
import { openPage, toast, esc } from '../../web/app.js';
import { artBtn } from '../../web/kit.js';
import { confetti } from '../../web/fx.js';
import { sfx } from '../../web/sound.js';
import { goLearn } from '../../web/study.js';
import { ITEMS } from './raid-map.js';
import { base, gunOf } from './raid-base.js';
import { WORKS, WK, SKILL, lackOf, canBuild, build, pickWork, startWorks, stepOf } from './wk.js';

const SUB = '#74553a'; const OK = '#2f7d32';
const img = (src, s, x = '') => `<img src="${src}" alt="" data-fill="contain" draggable="false" style="flex:none;width:${s}px;height:${s}px;object-fit:contain;${x}">`;
const picOf = (w) => (w.gun ? gunOf(w.gun).img : w.img);
const tick = (ok) => (ok ? '<img src="/sprites/ui/lv_check_v2.webp" alt="" data-fill="contain" style="width:20px;height:20px;object-fit:contain">' : '');
const bar = (n, m) => `<i style="display:block;height:10px;margin-top:6px;border-radius:9px;background:#ead9b8;overflow:hidden"><i style="display:block;height:10px;width:${Math.round((n / m) * 100)}%;border-radius:9px;background:#5cb338"></i></i>`;
const head = (t, ok) => `<div style="display:flex;align-items:center;gap:6px;margin:12px 0 6px;font-weight:800;font-size:16px;color:${ok ? OK : '#5a3a1c'}"><span style="flex:1">${t}</span>${ok ? `<span style="display:flex;align-items:center;gap:3px;font-size:14px">${tick(true)}齐了</span>` : ''}</div>`;

// 正在做的那件：材料一格格摆出来，本领一条进度，缺哪样就给哪样的按钮
function bigCard(k, w, have) {
  const l = lackOf(k, w, have); const n = Math.min(k.prog[w.key], w.skill.n); const st = l.skill ? stepOf(k, w) : null; const can = canBuild(k, w, have);
  const mats = Object.entries(w.cost).map(([i, m]) => { const h = have[i] || 0; const ok = h >= m; return `<span style="flex:1;min-width:0;display:flex;align-items:center;gap:8px;padding:8px;border-radius:14px;background:${ok ? '#e6f4d8' : '#f6ead0'}">${img(ITEMS[i].img, 40)}<span style="min-width:0;text-align:left"><b style="display:block;font-size:14px;color:#5a3a1c">${ITEMS[i].n}</b><b style="font-size:16px;color:${ok ? OK : '#b3541e'}">${Math.min(h, m)}/${m}</b></span></span>`; }).join('');
  return `<div class="wk-card" style="padding:14px 14px 16px">
    <div style="display:flex;align-items:center;gap:12px">${img(picOf(w), 92)}<span style="flex:1;min-width:0;text-align:left"><b style="display:block;font-family:var(--game-font);font-weight:400;font-size:22px;color:#5a3a1c">${w.name}</b><span style="display:block;margin-top:4px;font-size:15px;line-height:1.45;color:${SUB}">${w.gift}</span></span></div>
    ${head('材料：花园行动里带出来', !l.mats.length)}<div style="display:flex;gap:8px">${mats}</div>
    ${head(`本领：${SKILL[w.skill.k].name} ${n}/${w.skill.n} ${SKILL[w.skill.k].unit}`, !l.skill)}${bar(n, w.skill.n)}
    ${st ? `<p style="margin:7px 0 0;text-align:left;font-size:14px;line-height:1.45;color:${SUB}">${esc(st.s)}</p>` : ''}
    <div style="display:flex;gap:10px;margin-top:14px;justify-content:center">${can ? artBtn('yellow', '动手做出来', `data-wkb="${w.key}"`) : `${l.mats.length ? artBtn(l.skill && st?.go ? 'green' : 'yellow', '去行动里找', 'data-wkraid="1"') : ''}${st ? (st.go ? artBtn('yellow', st.t, `data-wkgo="${st.go}"`) : `<span style="align-self:center;font-size:15px;font-weight:700;color:${SUB}">${st.t}</span>`) : ''}`}</div>
  </div>`;
}
const row = (k, w, have) => {
  const l = lackOf(k, w, have); const done = k.done.has(w.key); const all = Object.values(w.cost).reduce((a, b) => a + b, 0); const got = all - l.mats.reduce((a, b) => a + b.n, 0); const can = canBuild(k, w, have); const pill = (t, ok) => `<span style="padding:2px 8px;border-radius:9px;background:${ok ? '#dcefc8' : '#f1e2c3'};color:${ok ? '#2a6b22' : '#6b4a26'};font-size:13px;font-weight:700;white-space:nowrap">${t}</span>`;
  return `<div class="wk-card" style="display:flex;align-items:center;gap:10px;margin-top:8px">${img(picOf(w), 52)}<span style="flex:1;min-width:0;text-align:left"><b style="display:block;font-size:16px;color:#5a3a1c">${w.name}</b><span style="display:block;margin:2px 0 5px;font-size:13px;line-height:1.4;color:${SUB}">${w.gift}</span>${done ? '' : `<span style="display:flex;gap:6px;flex-wrap:wrap">${pill(`材料 ${got}/${all}`, got === all)}${pill(`${SKILL[w.skill.k].name} ${Math.min(k.prog[w.key], w.skill.n)}/${w.skill.n}`, !l.skill)}</span>`}</span>${done ? `<span style="flex:none;display:flex;align-items:center;gap:3px;font-size:14px;font-weight:800;color:${OK}">${tick(true)}做好了</span>` : artBtn(can ? 'yellow' : 'green', can ? '做出来' : '先做它', can ? `data-wkb="${w.key}"` : `data-wkp="${w.key}"`)}</div>`;
};

export function openWorkshop({ after, raid } = {}) {
  let b = base(); if (startWorks(b.wk)) b = base();
  const draw = () => {
    b = base(); const k = b.wk; const t = k.target; const rest = WORKS.filter((w) => w !== t).sort((x, y) => Number(k.done.has(x.key)) - Number(k.done.has(y.key)));
    return `<div style="max-width:560px;margin:0 auto">${t ? bigCard(k, t, b.have) : `<div class="wk-card" style="padding:18px;text-align:center;font-size:17px;font-weight:800;color:#5a3a1c">六件作品全做好了！</div>`}
      ${rest.length ? `<div style="margin:16px 4px 2px;text-align:left;font-weight:800;font-size:16px;color:#5a3a1c">${t ? '别的作品' : '做好的作品'}</div>` : ''}${rest.map((w) => row(k, w, b.have)).join('')}</div>`;
  };
  const { m } = openPage('花园工坊', draw, (el, redraw) => {
    const d = el.dataset;
    if (d.wkp) { pickWork(b.wk, d.wkp); sfx.confirm(); redraw(); const body = m.el.querySelector('.cp-body'); if (body) body.scrollTop = 0; return true; }
    if (d.wkb) { const w = WK[d.wkb]; if (build(b.wk, w, b.have)) { sfx.levelup(); confetti(70); toast(w.gun ? `${w.name}归你了，去行动仓库的「特制」里带上` : `${w.name}做好了！${w.gift}`, 'badge'); after?.(); } redraw(); return true; }
    if (d.wkraid) { sfx.tap(); m.close(); raid?.(); return true; }
    if (d.wkgo) { sfx.tap(); goLearn(d.wkgo, () => { after?.(); redraw(); }); return true; }
    return false;
  });
  return { redraw: draw };
}
