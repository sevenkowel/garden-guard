// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 地下城装备小方块（12-12 从 dgequip.js 拆出来留在主包）：掉落、商店、结算里直接画；
// 点开详情、装备页、强化页这些在 learn/dgequip.js，第一次用到时才加载（小程序主包快满 2MB 了）
import { esc, toast } from './app.js';
import { sfx } from './sound.js';
import { RARITY, itemName } from './gear.js';
import { itemIcon } from './dungeon.js';

export const rarStyle = (it) => `--rc:${RARITY[it.rar].color}`;
export const DGI = '/sprites/dungeon/';
export const slotBg = (rar) => `${rar >= 4 ? `<img class="dg-glow" data-fill="" src="${DGI}slot_glow.webp" alt="" draggable="false">` : ''}<img class="dg-sbg" data-fill="" src="${DGI}slot_r${rar}.webp" alt="" draggable="false">`;
export const plusBadge = (p) => (p ? `<i class="dg-plus"><img data-fill="" src="/sprites/od/ui_badge_plus.webp" alt="" draggable="false"><b>+${p}</b></i>` : '');
export const wearTag = `<em class="dg-wtag"><img data-fill="" src="/sprites/od/ui_tag_wear.webp" alt="" draggable="false"><b>穿着</b></em>`;
export const selMark = `<u class="dg-selm"><img data-fill="" src="/sprites/od/ui_mark_sel.webp" alt="" draggable="false"></u>`;

// 装备页那些：eq('openEquip', after) —— 先加载 learn/dgequip.js 再调
let EQ = null;
export function eq(fn, ...args) {
  if (EQ) return EQ[fn](...args);
  return require.async('../learn/lib/dgequip.js').then((m) => { EQ = m; return m[fn](...args); }, () => toast('装备没加载出来，看看网络再试一次'));
}

export function itemTile(it, plus = 0, { cur = false, sel = false, attr = `data-item="${it.id}"`, beam = false, cls = '', style = '' } = {}) {
  return `<button class="dg-tile r${it.rar} ${cur ? 'cur' : ''} ${sel ? 'sel' : ''} ${cls}" style="${rarStyle(it)};${style}" ${attr}>
    ${beam && it.rar >= 2 ? `<span class="dg-beam r${it.rar}"></span>` : ''}
    <span class="dg-tic">${slotBg(it.rar)}${itemIcon(it, 46)}${plusBadge(plus)}${cur ? wearTag : ''}${sel ? selMark : ''}</span>
    <b>${esc(itemName(it))}</b></button>`;
}
export function bindTiles(root, items) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-view]');
    if (!b) return;
    const it = items[Number(b.dataset.view)];
    if (it) { sfx.tap(); eq('openItemSheet', it, { view: true }); }
  });
}
