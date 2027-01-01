// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园行动的价钱和规则表（12-22 总方案）：行动币、三档难度、护甲 / 子弹 / 补给、工时生产、枪的熟练度和改装。只有数，不碰记录
//   行动币只在花园行动里用，跟阳光完全隔开；改价钱要重跑 scripts/test-raid-base.mjs 里的养成模拟
import { ITEMS } from './raid-map.js';
import { art } from './raid-walk.js';

export const FIND_COIN = 2000; // 第一次发现一种空地、奇遇（raid-map.js 的 FINDS）给多少
export const START = 50000; export const BUYK = 1.5; // 第一次送多少；买东西是卖价的几倍
const IC = '/sprites/icons/';
// 难度：hq 指挥中心几级、worth 战备值、con 一张契约几个行动币、step 部门任务一步几个；ease 撤出 / 倒下以后难度怎么调（稳定在 75% / 65% / 55%）
export const LEVELS = [
  { key: 0, name: '普通', sub: '学过的单元混着出', foe: '敌人没有护甲', hq: 0, worth: 0, con: 3000, step: 20000, maps: ['town', 'snow'], c: '#3fae72', ease: [0.07, 0.21], from: 0.85 },
  { key: 1, name: '机密', sub: '多出最近学的单元', foe: '部分敌人有蓝甲', hq: 1, worth: 20000, con: 6000, step: 40000, maps: ['town', 'snow'], c: '#3f8fdc', ease: [0.09, 0.167], from: 1 },
  { key: 2, name: '绝密', sub: '加入综合题', foe: '部分敌人有紫甲', hq: 2, worth: 50000, con: 9000, step: 60000, maps: ['snow'], c: '#9a63e6', ease: [0.11, 0.134], from: 1.1 },
];
export const HQ_NEED = [3, 9, 18]; // 指挥中心每一级要完成几步部门任务
export const ST_COIN = [40000, 180000, 450000];
export const GUN_COIN = { smg: 80000, shotgun: 80000, sniper: 300000, lmg: 600000 }; export const MOD_COIN = { mag: 50000, bolt: 50000, grip: 120000, barrel: 120000, sight: 250000 };
// 会丢的装备。kind：arm 护甲、ammo 子弹、sup 补给；make：[在哪个设施做, 设施几级, 几个工时]
export const GEAR = [
  { key: 'arm1', kind: 'arm', lv: 1, name: '蓝色护甲', img: art('eq_armor_blue', `${IC}affix_shield.webp`), price: 9000, ar: 85, tip: '护甲 85', make: ['store', 1, 15] },
  { key: 'arm2', kind: 'arm', lv: 2, name: '紫色护甲', img: art('eq_armor_purple', `${IC}affix_shield.webp`), price: 24000, ar: 120, tip: '护甲 120', make: ['store', 2, 30] },
  { key: 'ammo1', kind: 'ammo', lv: 1, name: '蓝色子弹', img: art('eq_ammo_blue', '/sprites/raid/mod_mag.webp'), price: 7000, tip: '打蓝甲不减伤', make: ['bench', 1, 10] },
  { key: 'ammo2', kind: 'ammo', lv: 2, name: '紫色子弹', img: art('eq_ammo_purple', '/sprites/raid/mod_mag.webp'), price: 18000, tip: '打紫甲不减伤', make: ['bench', 2, 20] },
  { key: 'nade', kind: 'sup', lv: 1, name: '投掷物包', img: '/sprites/raid/nade.webp', price: 4000, tip: '两种各多带 1 个', make: ['range', 1, 8] },
  { key: 'med', kind: 'sup', lv: 1, name: '医疗包', img: '/sprites/raid/st_med.webp', price: 4000, tip: '多带 2 个', make: ['med', 1, 8] },
  { key: 'luck', kind: 'sup', lv: 2, name: '探宝仪', img: `${IC}ui_compass.webp`, price: 5000, tip: '箱子更容易出好货' },
];
export const GK = Object.fromEntries(GEAR.map((g) => [g.key, g]));
export const AR0 = 50; // 免费的基础护甲
export const gearWorth = (l) => l.reduce((a, k) => a + (GK[k]?.price || 0), 0);
export const HOURS_DAY = 30; export const CARDS_DAY = 2;
// 换弹：带几个满弹匣（低年级多一个）、最多攒几个
export const SPARE = (low) => (low ? 4 : 3); export const SPARE_MAX = 5;

// ---------- 枪的熟练度：带着它答对 1 题涨 1 点，撤离成功再加 5 点 ----------
export const PROF = [0, 12, 28, 50, 80, 115, 155, 205, 265, 335];
export const profLv = (n) => { let i = 0; while (i < PROF.length && n >= PROF[i]) i++; return i; };
export const modSlots = (lv) => (lv >= 7 ? 4 : lv >= 3 ? 3 : 2);
export const PROF_UP = { 3: '能装 3 个配件', 5: '专属改装，二选一', 7: '能装 4 个配件', 10: '两个改装一起用，枪口冒金光' };
export const TUNES = {
  rifle: [{ name: '大豌豆弹', tip: '每个弹匣送 1 颗，落地炸一片' }, { name: '三连点射', tip: '一次打 3 发，第 3 发一定暴击' }],
  smg: [{ name: '双持', tip: '两把一起打，更快也更散' }, { name: '弹跳弹', tip: '打中了，再弹到旁边一只身上' }],
  shotgun: [{ name: '龙息弹', tip: '喷火，打中的会一直烧' }, { name: '独头弹', tip: '变成一发重弹，把怪轰飞' }],
  sniper: [{ name: '电磁蓄力', tip: '按住越久越疼，松手打出去' }, { name: '标记弹', tip: '打中的一直看得见，再打更疼' }],
  lmg: [{ name: '架枪', tip: '站着不动更快，还有小护盾' }, { name: '越打越热', tip: '越打越疼，太热了要停一下' }],
};
for (const [g, l] of Object.entries(TUNES)) l.forEach((t, i) => { t.img = art(`tune_${g}_${i + 1}`, g === 'rifle' && !i ? '/sprites/battle/fx_pea_shot.webp' : `/sprites/raid/gun_${g}.webp`); });
export const tunesOn = (gun, lv, pick) => (!TUNES[gun] ? [] /* 特制枪没有专属改装 */ : lv >= 10 ? [1, 2] : lv >= 5 ? [pick?.[gun] === 2 ? 2 : 1] : []);
// ---------- 能扔的：一局带 2 种，每种 2 个，不花钱 ----------
export const THROWS = [
  { key: 'nade', name: '手雷', tip: '炸一片', img: '/sprites/raid/nade.webp', need: 0 },
  { key: 'smoke', name: '烟雾弹', tip: '怪看不见你，躲在里面能安心换弹', img: art('nade_smoke', '/sprites/battle/fx_smoke.webp'), need: 0 },
  { key: 'flash', name: '闪光弹', tip: '一片怪晕 3 秒', img: art('nade_flash', '/sprites/battle/fx_muzzle_flash.webp'), need: 1 },
  { key: 'ice', name: '冰冻弹', tip: '冻住，再打会碎，伤害翻倍', img: art('nade_ice', '/sprites/raid/sn_ice2_v2.webp'), need: 2 },
];
