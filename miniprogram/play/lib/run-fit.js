// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园突击队的装备（12-26）：带出发的枪、跟着打的伙伴、配件。怎么得到、升级都在 gear.js，这里只有名单
//   带出发的枪子弹不限，比局里救伙伴换到的弱一点；cd 几毫秒一发，d 多疼，v 子弹多快，t 飞多久
export const GUNS = [
  { id: 'g0', n: '豆豆枪', img: 'gun_smg', say: '子弹不限，又稳又准', need: 0, cd: 150, d: 1, v: 520, t: 900, snd: '' },
  { id: 'g1', n: '连发枪', img: 'gun_rifle', say: '打得最快', need: 3, cd: 112, d: 1, v: 520, t: 900, snd: 'rifle' },
  { id: 'g2', n: '散弹枪', img: 'gun_shotgun', say: '近了打一大片', need: 6, cd: 440, d: 0.9, v: 460, t: 380, spread: 5, snd: 'shotgun' },
  { id: 'g3', n: '喷火枪', img: 'gun_fire', say: '一下烧两只', need: 10, cd: 140, d: 1.15, v: 380, t: 620, fire: 1, pierce: 2, snd: 'fire' },
  { id: 'g4', n: '冰冻枪', img: 'gun_ice', say: '打中的都变慢', need: 16, cd: 165, d: 1.25, v: 500, t: 900, slow: 1400, shot: 'fx_el_ice_shot', snd: '' },
  { id: 'g5', n: '闪电枪', img: 'gun_bolt', say: '会跳到旁边那只', need: 24, cd: 200, d: 1.5, v: 560, t: 900, chain: 120, shot: 'fx_el_electric_shot', snd: '' },
  { id: 'g6', n: '狙击枪', img: 'gun_sniper', say: '一枪很疼，能打穿', need: 32, cd: 430, d: 3.9, v: 820, t: 900, pierce: 4, snd: 'shotgun' },
  { id: 'g7', n: '重机枪', img: 'gun_lmg', say: '子弹像下雨', need: 40, cd: 82, d: 0.85, v: 560, t: 900, shake: 0.09, snd: 'rifle' },
];
export const PALS = [
  { id: 'w0', n: '弹弓小豆', img: 'pea', say: '跟在后面一起开火', cost: 1, cd: 650, d: 0.7, shot: 'fx_pea_shot' },
  { id: 'w1', n: '玉米', img: 'corn', say: '打中的都变慢', cost: 2, cd: 1100, d: 0.8, slow: 1500, shot: 'fx_el_ice_shot' },
  { id: 'w2', n: '火爆豌豆', img: 'fire_pea', say: '打中了炸开一小片', cost: 2, cd: 1150, d: 1.1, splash: 60, shot: 'fx_el_fire_shot' },
  { id: 'w3', n: '坚果', img: 'nut', say: '隔一阵帮你挡一下', cost: 3, guard: 14000 },
  { id: 'w4', n: '阳光花', img: 'sunflower', say: '隔一阵送一颗心', cost: 3, heal: 38000 },
];
export const MODS = [
  { id: 'm0', n: '厚背心', say: '多一颗心', cost: 1, img: 'raid/eq_armor_purple' },
  { id: 'm1', n: '炸弹包', say: '一开始多两个炸弹', cost: 1, img: 'play/p_bomb' },
  { id: 'm2', n: '大弹匣', say: '救伙伴换到的枪，子弹多一半', cost: 2, img: 'raid/mod_mag' },
  { id: 'm3', n: '快跑鞋', say: '跑得更快', cost: 2, img: 'icons/eq_shoe_sneaker' },
  { id: 'm4', n: '开局护盾', say: '每条命先挡一下', cost: 3, img: 'play/p_shield' },
];
export const RUN = {
  code: 'rn', name: '花园突击队', room: '装备室', start: { g: 'g0', w: '' }, get: '请来', part: '零件在路上打怪、开箱子的时候捡',
  kinds: [{ k: 'g', n: '枪', list: GUNS, max: 6, up: (l) => 6 + l * 4 }, { k: 'w', n: '伙伴', list: PALS, max: 5, up: (l) => 5 + l * 4, none: true }, { k: 'm', n: '配件', list: MODS, once: true }],
  std: (lv) => { const g = GUNS.filter((x) => x.need < lv).pop(); const L = { [g.id]: Math.min(6, 1 + Math.floor(lv / 9)), w0: Math.min(5, 1 + Math.floor(lv / 12)) }; return { fit: { g: g.id, w: lv > 5 ? 'w0' : '' }, own: [g.id, ...(lv > 20 ? ['m0'] : [])], L }; },
};
