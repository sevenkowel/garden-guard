// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 12-19 卡册和对战选卡共用一套分类（用户：卡册按植物类型、对战按元素，要统一）
// 一行「全部 + 豌豆 / 坚果 / 花 + 更多」；「更多」弹框里是全部 8 类，下面一排元素（凑「冰火两重天」「雷雨」这类羁绊时用）
// 筛选状态 st = { fam, el }，两边各存一份
import { PLANT_ART, gameIcon, uiIcon, pill3 } from './art.js';
import { ELEMENTS, elementsOf } from './traits.js';
import { PLANTS } from './data.js';
import { modal } from './app.js';
import { sfx } from './sound.js';
import { elIcon } from './kit.js';

export const FAMS = [['pea', '豌豆', '连射'], ['nut', '坚果', '守路'], ['flower', '花', '辅助'], ['mushroom', '蘑菇', '范围'], ['star', '星星', '弹射'], ['dragon', '龙', '喷火'], ['spring', '弹簧', '击退'], ['ranged', '远程', '远攻'], ['gp', '限定', '小游戏']]; // 游戏限定：不管长什么样，都算这一类
const RANGED = ['rocket', 'corn', 'cherry'];
export const famOf = (k) => { const b = PLANT_ART[k]?.body || 'pea'; return RANGED.includes(b) ? 'ranged' : FAMS.some(([f]) => f === b) ? b : 'pea'; };
export const famPass = (k, st) => (st.fam === 'all' || (st.fam === 'gp' ? !!PLANTS[k]?.gp : famOf(k) === st.fam)) && (st.el === 'all' || elementsOf(k).includes(st.el));
const famIc = (f, n = 24) => (f === 'all' ? uiIcon('cards', n) : f === 'gp' ? uiIcon('gamepad', n) : gameIcon(`skill_${f === 'ranged' ? 'rocket' : f}`, '', n));
const QUICK = ['all', 'pea', 'nut', 'flower'];

export function famRow(st) {
  const more = QUICK.includes(st.fam) ? null : FAMS.find(([f]) => f === st.fam); const on = !!more || st.el !== 'all';
  const lab = more?.[1] || (st.el !== 'all' ? ELEMENTS[st.el].name : '更多');
  return `<div class="pl-fam v3">${QUICK.map((f) => { const o = st.fam === f && (f !== 'all' || st.el === 'all'); return `<button data-ffam="${f}" class="${o ? 'on' : ''}">${pill3(o ? 'green' : 'cream')}${famIc(f)}<b>${f === 'all' ? '全部' : FAMS.find(([x]) => x === f)[1]}</b></button>`; }).join('')}
    <button data-ffmore="1" class="pl-more ${on ? 'on' : ''}">${pill3(on ? 'green' : 'cream')}${more ? famIc(more[0]) : st.el !== 'all' ? elIcon(st.el, 22) : ''}<b>${lab}</b>${more && st.el !== 'all' ? elIcon(st.el, 16, 'ff-el') : ''}<i class="pl-more-ar">▾</i></button></div>`;
}

// 筛完一张都没有时放在列表位置
export const famEmpty = () => `<div class="ff-empty">这一类还没有卡<button class="btn small" data-ffam="all">看全部</button></div>`;

// 点了分类行里的按钮：改 st 后 redraw()；不是分类按钮返回 false
export function famClick(target, st, keys, redraw) {
  const b = target.closest('[data-ffam],[data-ffmore]'); if (!b) return false;
  sfx.tap();
  const n = (f, e) => keys.filter((k) => famPass(k, { fam: f, el: e })).length;
  // 12-19 选了「弹簧」再选「火」一张都没有：选类型时这类没这个元素就把元素放开，选元素时反过来
  const setF = (f) => { st.fam = f; if (f === 'all' || !n(f, st.el)) st.el = 'all'; };
  if (b.dataset.ffam) { setF(b.dataset.ffam); redraw(); return true; }
  const els = Object.keys(ELEMENTS).filter((e) => e !== 'none' && n('all', e));
  const md = modal(`<h3 class="cfm-t">选分类</h3><div class="cfm-grid">${[['all', '全部', ''], ...FAMS].map(([f, l, r]) => `<button data-cfm="${f}" class="${st.fam === f ? 'on' : ''}">${famIc(f, 40)}<b>${l}</b><small>${r ? `${r} · ` : ''}${n(f, 'all')} 张</small></button>`).join('')}</div>
    <h3 class="cfm-t cfm-t2">按元素</h3><div class="bt-elf cfm-els">${[['all', '不限'], ...els.map((e) => [e, ELEMENTS[e].name])].map(([e, l]) => { const c = n(st.fam, e); return `<button class="${st.el === e ? 'on' : c ? '' : 'none'}" data-cfe="${e}" ${e === 'all' ? '' : `style="--elc:${ELEMENTS[e].color};--eld:${ELEMENTS[e].dark}"`}>${e === 'all' ? '' : elIcon(e, 20)}${l}${e === 'all' ? '' : `<small>${c}</small>`}</button>`; }).join('')}</div>`, { close: true, className: 'cfm-modal' });
  md.el.addEventListener('click', (e) => {
    const x = e.target.closest('[data-cfm],[data-cfe]'); if (!x) return; sfx.tap();
    if (x.dataset.cfm) setF(x.dataset.cfm); else { st.el = x.dataset.cfe; if (!n(st.fam, st.el)) st.fam = 'all'; }
    md.close(); redraw();
  });
  return true;
}
