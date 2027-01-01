// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 极速赛车的车和改装（12-26）：怎么得到、升级都在 gear.js，这里只有名单
//   v 最快多快，acc 起步，turn 转向，drift 漂移攒氮气多快，boost 氮气多猛
export const CARS = [
  { id: 'p0', n: '樱桃号', v: 1, acc: 1, turn: 1, drift: 1, boost: 1, say: '什么都会一点', sk: '最好上手', cost: 0 },
  { id: 'p1', n: '榴莲号', v: 0.99, acc: 0.95, turn: 0.95, drift: 1, boost: 1.05, bump: 1, say: '又重又稳', sk: '撞到别人自己不减速', cost: 2 },
  { id: 'p2', n: '香蕉号', v: 1, acc: 1.05, turn: 1.08, drift: 1.35, boost: 1, say: '最会漂移', sk: '漂移攒氮气特别快', cost: 3 },
  { id: 'p3', n: '蓝莓号', v: 0.995, acc: 1.3, turn: 1.15, drift: 1.1, boost: 1, say: '起步快、转得灵', sk: '撞了东西马上又跑起来', cost: 3 },
  { id: 'p4', n: '南瓜号', v: 1.025, acc: 0.9, turn: 0.95, drift: 1, boost: 1.12, say: '直道上谁也追不上', sk: '氮气喷得最猛', cost: 4 },
];
export const MODS = [
  { id: 'm0', n: '发动机', say: '跑得更快一点', cost: 2, img: 'battle/fx_mf_gear_v2' },
  { id: 'm1', n: '轮胎', say: '过弯抓得更牢', cost: 1, img: 'battle/cskin_bomber_bomb_v2' },
  { id: 'm2', n: '尾翼', say: '跟在别人后面借到的风更大', cost: 2, img: 'raid/mod_sight' },
  { id: 'm3', n: '氮气瓶', say: '开局就有一格氮气', cost: 2, img: 'icons/skill_rocket' },
  { id: 'm4', n: '保险杠', say: '撞了箱子只慢一点点', cost: 2, img: 'raid/eq_armor_purple' },
  { id: 'm5', n: '近道地图', say: '近道提前亮箭头，走近道更快', cost: 3, img: 'icons/reward_book' },
];
export const RACE = {
  code: 'rc', name: '极速赛车', room: '车库', start: { p: 'p0' }, get: '造', part: '零件在比赛里捡',
  kinds: [{ k: 'p', n: '赛车', list: CARS, max: 8, up: (l) => 5 + l * 3 }, { k: 'm', n: '改装', list: MODS, once: true }],
  more: (o, l) => [o.sk, l >= 4 ? '氮气能存 4 格' : '升到 4 级，氮气能存 4 格'],
  std: (lv) => ({ fit: { p: 'p0' }, own: lv > 15 ? ['m1'] : [], L: { p0: Math.min(8, 1 + Math.floor(lv / 8)) } }),
};
