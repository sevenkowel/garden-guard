// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 孩子自己做的皮肤（2026-12-29，方案第 5 步第二次）：一株植物 + 换颜色 + 最多 4 样配件 + 一圈特效。只有数据，art.js 照着画（页面叠图、画布叠图是同一份位置）
//   没有本事、不加数字，只换样子。规矩在 cls/mk-rule.js（那里在 Node 里也跑，所以这个文件不碰页面）
const S = (k) => `/sprites/skins/${k}.webp`; const I = (k) => `/sprites/icons/${k}.webp`; const B = (k) => `/sprites/battle/${k}.webp`;
// 配件：名字、图、高 ÷ 宽、刚拿出来放哪儿 [中心 x, 中心 y, 宽]（占方图的比例），back 垫在身后
export const PARTS = {
  straw: ['草帽', I('eq_hat_straw'), 1, [0.5, 0.2, 0.44]], crown: ['王冠', S('re_mini_crown'), 0.78, [0.5, 0.16, 0.32]], pirate: ['海盗帽', S('re_pirate'), 0.68, [0.5, 0.17, 0.46]], santa: ['圣诞帽', S('re_santa'), 0.73, [0.52, 0.16, 0.42]], flowers: ['花环', S('re_flower_crown'), 0.66, [0.5, 0.22, 0.44]], cone: ['斗笠', S('re_bamboo_hat'), 0.8, [0.5, 0.17, 0.52]],
  tophat: ['礼帽', S('re_bowtie'), 1.11, [0.5, 0.16, 0.34]], helmet: ['头盔', I('eq_hat_helmet'), 1, [0.5, 0.2, 0.42]], frost: ['毛线帽', I('set_frost_hat'), 1, [0.5, 0.18, 0.42]], flame: ['火焰帽', I('set_flame_hat'), 1, [0.5, 0.13, 0.36]], patch: ['补丁帽', I('set_scarecrow_hat'), 1, [0.5, 0.17, 0.44]], band: ['头带', S('re_ninja'), 0.5, [0.52, 0.25, 0.48]],
  shades: ['墨镜', S('re_shades'), 0.59, [0.5, 0.42, 0.38]], phones: ['耳机', S('re_headphones'), 0.94, [0.5, 0.34, 0.58], 1], cape: ['红披风', S('re_cape'), 0.67, [0.5, 0.62, 0.7], 1], cloak: ['叶子披风', I('eq_cloth_cloak'), 1, [0.5, 0.62, 0.68], 1], pack: ['太空背包', S('astronaut'), 0.94, [0.5, 0.5, 0.78], 1],
  acorn: ['橡果项链', I('eq_neck_acorn'), 1, [0.5, 0.68, 0.26]], clover: ['四叶草', I('eq_neck_clover'), 1, [0.5, 0.68, 0.26]], sword: ['长剑', I('eq_weapon_knight'), 1, [0.8, 0.6, 0.36]], blade: ['红鞘剑', S('re_swordsman'), 1.07, [0.5, 0.48, 0.8], 1], bow: ['弓箭', I('eq_weapon_bow'), 1, [0.8, 0.6, 0.36]], hammer: ['锤子', I('eq_weapon_hammer'), 1, [0.8, 0.6, 0.36]],
  staff: ['法杖', I('eq_weapon_staff'), 1, [0.8, 0.58, 0.4]], can: ['水壶', I('eq_weapon_can'), 1, [0.8, 0.68, 0.34]], shovel: ['铲子', I('eq_weapon_shovel'), 1, [0.8, 0.62, 0.34]], boots: ['雨靴', I('eq_shoe_boots'), 1, [0.5, 0.82, 0.32]], shoes: ['球鞋', I('eq_shoe_sneaker'), 1, [0.5, 0.82, 0.32]],
  star: ['星星', I('ui_star_gold'), 1, [0.72, 0.62, 0.18]], sun: ['太阳', I('res_sun'), 1, [0.72, 0.62, 0.2]],
};
// 一圈特效，垫在最后面：名字、图、宽
export const GLOWS = { fire: ['火圈', B('fx_rage_v2'), 1], shine: ['亮晶晶', B('fx_regen_v2'), 1.02], petal: ['花瓣', B('fx_petal_whirl'), 1], light: ['星光', B('fx_el_light_hit'), 1.08], ice: ['冰花', B('fx_el_ice_hit'), 1], stars: ['小星星', B('fx_star_hit'), 1] };
// 换颜色：[名字, 色相转几度, 鲜艳几倍, 亮几倍]。白的、黑的（眼睛、描边）怎么转都不变
export const TINTS = { t0: ['原来的', 0, 1, 1], t1: ['转 45 度', 45, 1, 1], t2: ['转 90 度', 90, 1, 1], t3: ['转 135 度', 135, 1, 1], t4: ['转 180 度', 180, 1, 1], t5: ['转 225 度', 225, 1, 1], t6: ['转 270 度', 270, 1, 1], t7: ['转 315 度', 315, 1, 1], pale: ['雪白', 0, 0.15, 1.18], dark: ['暗夜', 200, 0.8, 0.6] };
export const PART_MAX = 4; export const PART_LIM = { x: [0, 1], y: [0, 1], s: [0.1, 0.95], r: [-180, 180] };
export const tintCss = (k) => { const t = TINTS[k]; return !t || k === 't0' ? '' : `hue-rotate(${t[1]}deg) saturate(${t[2]}) brightness(${t[3]})`; };
// 样子 → 怎么叠：植物缩到 0.86 给帽子让地方（脚的位置不变），配件按中心、宽、转几度放
export const BASE = 0.86; const FOOT = 326 / 384;
export function madeLayout(w) {
  const one = (p) => { const [, url, ar] = PARTS[p.p]; return { url, x: p.x - p.s / 2, y: p.y - (p.s * ar) / 2, w: p.s, ar, r: p.r || 0, f: !!p.f }; }; const l = (w.parts || []).filter((p) => PARTS[p.p]);
  const g = GLOWS[w.glow]; const glow = g ? [{ url: g[1], x: 0.5 - g[2] / 2, y: 0.5 - g[2] / 2, w: g[2], ar: 1, r: 0, f: false }] : [];
  return { base: { s: BASE, x: (1 - BASE) / 2, y: FOOT * (1 - BASE), w: BASE }, paint: null, tint: w.tint && w.tint !== 't0' && TINTS[w.tint] ? w.tint : '', back: [...glow, ...l.filter((p) => p.b).map(one)], front: l.filter((p) => !p.b).map(one) };
}
