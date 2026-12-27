// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花盆守卫队的装备（12-26）：坦克、炮弹、守花盆的伙伴、配件。怎么得到、升级都在 gear.js，这里只有名单
//   lives 几条命，v 跑多快，armor 每条命多挨几下，p0 出场火力几级；sk 绝招。炮弹 need 过第几关送，cell 用 plane_shot 第几格
export const TANKS = [
  { id: 'p0', n: '豌豆坦克', lives: 3, v: 84, armor: 0, p0: 1, skill: 'volley', say: '什么都会一点', sk: '四面一起开炮，连打三轮', cost: 0 },
  { id: 'p1', n: '辣椒坦克', lives: 3, v: 108, armor: 0, p0: 1, skill: 'dash', say: '跑得最快', sk: '往前猛冲，砖墙坦克都撞碎', cost: 2 },
  { id: 'p2', n: '坚果坦克', lives: 3, v: 76, armor: 1, p0: 1, skill: 'dome', say: '每条命多挨一炮', sk: '自己和花盆都罩住八秒', cost: 3 },
  { id: 'p3', n: '星星坦克', lives: 3, v: 90, armor: 0, p0: 2, skill: 'rain', say: '一出场就是两级火力', sk: '下一场星星雨，全场都挨打', cost: 4 },
];
export const SHELLS = [
  { id: 'g0', n: '豌豆弹', say: '又快又直', need: 0, d: 1, cell: 0 },
  { id: 'g1', n: '火球弹', say: '炸开一小片', need: 3, d: 1, cell: 1, splash: 40 },
  { id: 'g2', n: '冰锥弹', say: '打中的都变慢', need: 8, d: 1.05, cell: 2, slow: 2000 },
  { id: 'g3', n: '穿甲火箭', say: '穿过砖墙和坦克', need: 14, d: 1.1, cell: 5, pierce: 3 },
  { id: 'g4', n: '弹弹蕉', say: '碰到墙会拐弯去找坦克', need: 22, d: 1.1, cell: 8, bounce: 2 },
  { id: 'g5', n: '闪电弹', say: '会跳到旁边那辆', need: 32, d: 1.25, cell: 3, chain: 130 },
];
export const GUARDS = [
  { id: 'w0', n: '豌豆守卫', img: 'pea', say: '守在花盆边上开火', cost: 1, cd: 1500, d: 0.5 },
  { id: 'w1', n: '冰霜守卫', img: 'ice_pea', say: '打中的都变慢', cost: 2, cd: 1700, d: 0.4, slow: 1500 },
  { id: 'w2', n: '坚果修墙工', img: 'nut', say: '隔一阵把花盆的墙补好', cost: 2, fix: 15000 },
  { id: 'w3', n: '星星守卫', img: 'star', say: '一次打两辆，打得更远', cost: 3, cd: 1500, d: 0.6, two: true },
];
export const MODS = [
  { id: 'm0', n: '备用坦克', say: '多一条命', cost: 1, img: 'play/t1' },
  { id: 'm1', n: '大弹仓', say: '出场火力高一级', cost: 2, img: 'play/p_fire' },
  { id: 'm2', n: '铁花盆', say: '花盆多挨一炮才碎', cost: 2, img: 'play/pot' },
  { id: 'm3', n: '探宝灯', say: '会掉宝贝的坦克更多', cost: 2, img: 'raid/mod_sight' },
  { id: 'm4', n: '绝招弹匣', say: '绝招多放一次', cost: 3, img: 'raid/mod_mag' },
];
export const TANK = {
  code: 'tk', name: '花盆守卫队', room: '车库', start: { p: 'p0', g: 'g0', w: '' }, get: '造', part: '零件在打坦克的时候得',
  kinds: [{ k: 'p', n: '坦克', list: TANKS, max: 8, up: (l) => 5 + l * 3 }, { k: 'g', n: '炮弹', list: SHELLS, max: 6, up: (l) => 6 + l * 3 }, { k: 'w', n: '守卫', list: GUARDS, max: 5, up: (l) => 5 + l * 4, none: true }, { k: 'm', n: '配件', list: MODS, once: true }],
  more: (o, l) => [`绝招：${o.sk}`, l >= 3 ? '绝招能放两次' : '升到 3 级，绝招能放两次'],
  std: (lv) => { const g = SHELLS.filter((x) => x.need < lv).pop(); const L = { p0: Math.min(8, 1 + Math.floor(lv / 8)), [g.id]: Math.min(6, 1 + Math.floor(lv / 10)), w0: Math.min(5, 1 + Math.floor(lv / 14)) }; return { fit: { p: 'p0', g: g.id, w: lv > 5 ? 'w0' : '' }, own: ['p0', g.id, ...(lv > 15 ? ['m0'] : [])], L }; },
};
