// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { posePics } from './boss-act.js';
// 小游戏大 Boss 的名单（12-26 用户点头）：每个大 Boss 都不一样。突击队的在 run-boss.js，花园飞行队的在 plane-lv.js
//   img：[平时, 出招]（/sprites/zombies/boss_<名字>.webp），foot 脚底在图高的几成；怎么打写在各自的游戏文件里，do 是它会的招
const V = (n, a, b, foot, o) => ({ n, img: [a, b], foot, ...o });
export const BOSSES = {
  // 名字跟着图走（2027-01-01）：换了图要一起换名字，cls/mk-level.js 的 kings、Wiki 里的也要一样
  // 坦克是从上往下看的，图在 tank_boss 第几格
  tank: { every: 5, list: [{ n: '灶台大王', do: ['tri', 'burst'] }, { n: '叉子大王', do: ['charge', 'tri'] }, { n: '铅笔盒大王', do: ['mortar', 'tri'] }, { n: '收音机大王', do: ['call', 'burst', 'mortar'] }, { n: '冰淇淋大王', do: ['freeze', 'cross'] }, { n: '床单大王', do: ['vanish', 'cross', 'charge'] }] },
  snow: { every: 10, list: [{ n: '大雪怪', src: 'snow_boss', do: ['jump', 'snow'] }, V('蝙蝠王', 'batking', 'batking_b', 0.85, { fly: true, do: ['drop'] }), V('鲨鱼船长', 'shark_captain_a', 'shark_captain_b', 0.979, { do: ['dash', 'snow'] }), V('石拳大王', 'stonefist', 'stonefist_b', 0.85, { do: ['rock', 'jump'], w: 150 }), V('火山双头龙', 'twin_dragon_a', 'twin_dragon_b', 0.979, { do: ['fire', 'rock', 'dash', 'jump'], w: 156 })] },
  bomb: { every: 10, list: [V('捣蛋大王', 'king', 'king_b', 0.85, { hp: 5, do: [] }), V('蝙蝠王', 'batking', 'batking_b', 0.85, { hp: 6, fly: true, do: ['rush'] }), V('铁甲大王', 'mech', 'mech_b', 0.85, { hp: 7, do: ['bomb'] }), V('海怪大王', 'kraken', 'kraken_b', 0.85, { hp: 8, do: ['cross'] }), V('星核机甲王', 'core_mech_a', 'core_mech_b', 0.979, { hp: 10, do: ['bomb', 'cross', 'rush'] })] },
  mush: { every: 10, list: [V('蜗牛大王', 'snail', 'snail_b', 0.85, { do: ['walk'] }), V('枕头大王', 'pillow', 'pillow_b', 0.85, { do: ['walk', 'jump'] }), V('弯角大王', 'curlhorn', 'curlhorn_b', 0.85, { do: ['dash', 'jump'] }), V('荆棘女王', 'thorn_queen_a', 'thorn_queen_b', 0.979, { do: ['seed', 'walk', 'call'] }), V('玉石龙', 'jade_dragon_a', 'jade_dragon_b', 0.979, { do: ['seed', 'jump', 'dash'] })] },
  // 花园摩托：图在 mboss1～5（平时、出招、披甲、打晕），第二次见面（round 1）披甲、多最后那一样招；极速赛车的车王在 race-lv.js，这里只有名字
  moto: { every: 5, list: [{ n: '南瓜压路机', do: ['roll', 'toss', 'charge'], it: 3 }, { n: '蝙蝠飞车王', do: ['dive', 'wind', 'call'] }, { n: '沙虫摩托', do: ['dig', 'swing', 'roll'] }, { n: '雪怪雪橇', do: ['balls', 'ice', 'dive'], it: 3 }, { n: '机甲车队长', do: ['call', 'charge', 'lane'], it: 1 }] },
  race: { every: 5, list: [{ n: '萝卜车王' }, { n: '冰薯车王' }, { n: '仙人掌车王' }, { n: '雪球车王' }, { n: '南瓜车王' }] },
  hill: { every: 10, list: [{ n: '滚滚大石头' }, { n: '大蜗牛' }, { n: '大雪崩' }, { n: '滚木头' }, { n: '月亮怪' }] },
  pac: { every: 10, list: [{ n: '瓢虫大王', c: 0, do: [] }, { n: '毛毛虫大王', c: 3, do: ['rush'] }, { n: '飞蛾大王', c: 1, do: ['split'] }, { n: '独角仙大王', c: 2, do: ['hide'] }, { n: '暗夜虫王', c: 0, pic: 'pc_night', do: ['rush', 'hide'] }] },
};
export const bossAt = (g, lv) => { const b = BOSSES[g]; return b && lv % b.every === 0 ? { ...b.list[(lv / b.every - 1) % b.list.length], i: (lv / b.every - 1) % b.list.length, round: Math.floor((lv / b.every - 1) / b.list.length) } : null; };
const Z = (n) => `/sprites/zombies/boss_${n}.webp`;
export const bossImg = (b, act) => Z(b.img[act ? 1 : 0]);
export const bossPics = (g, lv) => { const b = bossAt(g, lv); return b ? [...(b.img || []).map(Z), ...posePics(b), ...['bn_boss', 'bn_boss_rage', 'fx_warn_ring', 'emo_dizzy'].map((n) => `/sprites/battle/${n}.webp`)] : []; };
