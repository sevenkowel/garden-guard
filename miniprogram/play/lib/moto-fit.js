// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园摩托的装备（12-26）：摩托、道具、配件。怎么得到、升级都在 gear.js，这里只有名单
//   hp 几颗心，v 跑多快，turn 转向多灵，jump 跳多高；道具 ammo 开局几个，img 是 moto_weapon 第几格
export const BIKES = [
  { id: 'p0', n: '番茄号', hp: 6, v: 1, turn: 1, jump: 1, say: '什么都会一点', sk: '最好上手', cost: 0 },
  { id: 'p1', n: '坚果号', hp: 8, v: 0.96, turn: 0.92, jump: 0.9, say: '最结实，多两颗心', sk: '撞到箱子不会慢下来', cost: 2, tough: 1 },
  { id: 'p2', n: '辣椒号', hp: 6, v: 1.1, turn: 1, jump: 1, say: '跑得最快', sk: '出拳更重', cost: 3, fist: 1.25 },
  { id: 'p3', n: '薄荷号', hp: 6, v: 1.02, turn: 1.32, jump: 1.05, say: '转向最灵', sk: '冰面上也不打滑', cost: 3, grip: 1 },
  { id: 'p4', n: '玉米号', hp: 6, v: 1.02, turn: 1.08, jump: 1.45, say: '跳得最高', sk: '落地时震晕旁边的车手', cost: 4, slam: 1 },
];
export const THROWS = [
  { id: 'g0', n: '水球', say: '追着前面的车手砸', need: 0, ammo: 5, d: 20, img: 0 },
  { id: 'g1', n: '香蕉皮', say: '丢在身边，旁边的都滑倒', need: 3, ammo: 5, d: 20, img: 1 },
  { id: 'g2', n: '泡泡网', say: '裹住三秒，谁也动不了', need: 8, ammo: 5, d: 16, img: 2, hold: 3000 },
  { id: 'g3', n: '冰球', say: '砸中一个，冻住一片', need: 14, ammo: 5, d: 20, img: 3, splash: 1800 },
  { id: 'g4', n: '火箭拳套', say: '飞出去，一拳打下路', need: 22, ammo: 4, d: 34, img: 4, push: 2.6 },
  { id: 'g5', n: '大喇叭', say: '一嗓子，全都吓得让开', need: 32, ammo: 4, d: 22, img: 5, all: 1 },
];
export const PARTS = [
  { id: 'm0', n: '防滑胎', say: '沙坑和水坑不怎么减速', cost: 1, img: 'battle/cskin_bomber_bomb_v2' },
  { id: 'm1', n: '护膝', say: '多一颗心', cost: 2, img: 'raid/eq_armor_purple' },
  { id: 'm2', n: '长弹簧', say: '拳套打得更远', cost: 2, img: 'battle/fx_spring_glove' },
  { id: 'm3', n: '大水箱', say: '开局多带三个道具', cost: 2, img: 'battle/fx_hero_bubble' },
  { id: 'm4', n: '磁铁', say: '零件和叶子币自己飞过来', cost: 2, img: 'raid/mod_sight' },
  { id: 'm5', n: '备胎', say: '心掉光了还能再起来一次', cost: 3, img: 'battle/fx_mf_gear_v2' },
];
export const MOTO = {
  code: 'mt', name: '花园摩托', room: '车库', start: { p: 'p0', g: 'g0' }, get: '造', part: '零件在骑车的时候得',
  kinds: [{ k: 'p', n: '摩托', list: BIKES, max: 8, up: (l) => 5 + l * 3 }, { k: 'g', n: '道具', list: THROWS, max: 6, up: (l) => 6 + l * 3 }, { k: 'm', n: '配件', list: PARTS, once: true }],
  more: (o, l) => [o.sk, l >= 5 ? '出拳更重，多一颗心' : '升到 5 级，多一颗心'],
  std: (lv) => { const g = THROWS.filter((x) => x.need < lv).pop(); return { fit: { p: 'p0', g: g.id }, own: lv > 15 ? ['m1'] : [], L: { p0: Math.min(8, 1 + Math.floor(lv / 8)), [g.id]: Math.min(6, 1 + Math.floor(lv / 10)) } }; },
};
