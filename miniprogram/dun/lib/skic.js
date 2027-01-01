// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 技能图标：主动是金色、被动是绿色（12-31 主人定）。这张表写新图每一格是从哪张老图的哪一格来的，图由 python3 scripts/skill-icons.py 照这张表出（改了表要重跑）
//   加新图标：在对应那一行末尾加一个名字（<表>_<格>，和 SKILLS / PASSIVE 里写的 sheet、cic 一样），黑底白图放 scripts/skill-art/<名字>.webp。末尾带「=」的是照原来的颜色搬过来（普攻不算技能）
export const SK_ART = {
  sk_sword: ['btn_3', 'btn_8', 'btn_9', 'btn_10', 'btn_11', 'btn_12', 'btn_13', 'btn_14', 'ic_skill_0', 'ic_skill_1', 'ic_skill_2', 'sword_icon2_0'],
  sk_gun: ['gun_icon_0=', 'gun_icon_1', 'gun_icon_2', 'gun_icon_3', 'gun_icon_4', 'gun_icon_5', 'gun_icon_6', 'gun_icon_7', 'gun_icon_8', 'gun_icon_9', 'gun_icon_10', 'gun_icon_11', 'gun_icon2_0', 'gun_icon2_1', 'gun_icon3_0', 'gun_icon3_1'],
  sk_fist: ['fist_icon2_0=', 'fist_icon2_1', 'fist_icon2_2', 'fist_icon2_3', 'fist_icon2_4', 'fist_icon2_5', 'fist_icon2_6', 'fist_icon2_7', 'fist_icon2_8', 'fist_icon2_9', 'fist_icon2_10', 'fist_icon2_11', 'fist_icon2_12', 'flash_icon_0'],
  // 被动，一个职业一张，一格一个（代号、顺序都照 pas.js 的 PASSIVE）
  sk_pas2_s: ['pas_whet', 'pas_crit', 'pas_wave', 'pas_leech', 'pas_rage', 'pas_scar', 'pas_shade', 'pas_swords'],
  sk_pas2_f: ['pas_iron', 'pas_crack', 'pas_combo', 'pas_godstep', 'pas_stand', 'pas_blast', 'pas_chain', 'pas_wargod'],
  sk_pas2_g: ['pas_quick', 'pas_pierce', 'pas_hop', 'pas_shield', 'pas_bull', 'pas_missile', 'pas_elem', 'pas_arsenal'],
};
const AT = {}; for (const n in SK_ART) SK_ART[n].forEach((q, i) => { AT[q.replace('=', '')] = [n, i, 168, q.endsWith('=')]; });
export const artAt = (n, k) => AT[`${n}_${k}`] || null; // 老图的一格 → 新图的 [哪张, 第几格, 一格多大, 是不是原来的颜色]；没有就是还用老图
export const artOf = (S) => artAt(...(S.cic != null ? [S.sheet, S.cic] : S.btn != null ? ['btn', S.btn] : ['ic_skill', S.sk ?? 0])); // 一个技能（主动、被动都行）的图标
export const ACT_C = { c: '#ffc83c', bg: '#4a2606' }; export const PAS_C = { c: '#62cf83', bg: '#0b3321', off: '#a8d9b4' }; // 字、小牌、光用的颜色
