// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 技能图标：主动是金色、被动是绿色（12-31 主人定）。这张表写新图每一格是从哪张老图的哪一格来的，图由 python3 scripts/skill-icons.py 照这张表出（改了表要重跑）
//   加新图标：在对应那一行末尾加一个名字（<表>_<格>，和 SKILLS / PASSIVE 里写的 sheet、cic 一样），黑底白图放 scripts/skill-art/<名字>.webp。末尾带「=」的是照原来的颜色搬过来（普攻不算技能）
export const SK_ART = {
  sk_sword: ['btn_3', 'btn_8', 'btn_9', 'btn_10', 'btn_11', 'btn_12', 'btn_13', 'btn_14', 'ic_skill_0', 'ic_skill_1', 'ic_skill_2', 'sword_icon2_0'],
  sk_gun: ['gun_icon_0=', 'gun_icon_1', 'gun_icon_2', 'gun_icon_3', 'gun_icon_4', 'gun_icon_5', 'gun_icon_6', 'gun_icon_7', 'gun_icon_8', 'gun_icon_9', 'gun_icon_10', 'gun_icon_11', 'gun_icon2_0', 'gun_icon2_1', 'gun_icon3_0', 'gun_icon3_1'],
  sk_fist: ['fist_icon2_0=', 'fist_icon2_1', 'fist_icon2_2', 'fist_icon2_3', 'fist_icon2_4', 'fist_icon2_5', 'fist_icon2_6', 'fist_icon2_7', 'fist_icon2_8', 'fist_icon2_9', 'fist_icon2_10', 'fist_icon2_11', 'fist_icon2_12', 'flash_icon_0'],
  sk_pas: ['ic_skill_4', 'ic_skill_5', 'ic_skill_6', 'ic_skill_7', 'ic_skill_8', 'ic_skill_9', 'ic_skill_11', 'ic_skill_12', 'wu_icon_0'],
  // 三套新被动（pas2.js，还没放出来），一个职业一张
  sk_pas_s: ['pa_sword_0', 'pa_sword_1', 'pa_sword_2', 'pa_sword_3', 'pa_sword_4', 'pa_sword_5', 'pa_sword_6', 'pa_sword_7'],
  sk_pas_f: ['pa_fist_0', 'pa_fist_1', 'pa_fist_2', 'pa_fist_3', 'pa_fist_4', 'pa_fist_5', 'pa_fist_6', 'pa_fist_7'],
  sk_pas_g: ['pa_gun_0', 'pa_gun_1', 'pa_gun_2', 'pa_gun_3', 'pa_gun_4', 'pa_gun_5', 'pa_gun_6', 'pa_gun_7'],
};
const AT = {}; for (const n in SK_ART) SK_ART[n].forEach((q, i) => { AT[q.replace('=', '')] = [n, i, 168, q.endsWith('=')]; });
export const artAt = (n, k) => AT[`${n}_${k}`] || null; // 老图的一格 → 新图的 [哪张, 第几格, 一格多大, 是不是原来的颜色]；没有就是还用老图
export const artOf = (S) => artAt(...(S.cic != null ? [S.sheet, S.cic] : S.btn != null ? ['btn', S.btn] : ['ic_skill', S.sk ?? 0])); // 一个技能（主动、被动都行）的图标
export const ACT_C = { c: '#ffc83c', bg: '#4a2606' }; export const PAS_C = { c: '#62cf83', bg: '#0b3321', off: '#a8d9b4' }; // 字、小牌、光用的颜色
