// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园行动（12-22）的地图「花园小镇」和战利品表。坐标是世界里的点，(x, y) = 图片底边中间

export const W = 2080; export const H = 2600;
const B = '/sprites/base/'; const D = '/sprites/hall1/'; const IC = '/sprites/icons/'; const SN = '/sprites/raid/sn_'; // sn_：雪夜基地专用（松树、雪屋、冰块从自家雪景底图抠的，其余是盖了雪的）
// 建筑：w 画多宽，hit [半宽, 往上多高]（碰撞和挡视线用的方块，贴着图片底边）
const BUILDINGS = [
  { key: 'house', name: '红顶屋', img: `${B}b_house.webp`, x: 490, y: 1850, w: 230, hit: [88, 74] },
  { key: 'green', name: '玻璃温室', img: `${B}b_greenhouse.webp`, x: 1600, y: 2030, w: 220, hit: [84, 72] },
  { key: 'shop', name: '集市', img: '/sprites/hall1/b_shop.webp', x: 1070, y: 1570, w: 210, hit: [86, 60] },
  { key: 'tower', name: '瞭望塔', img: `${B}b_tower.webp`, x: 1810, y: 1310, w: 130, hit: [48, 54] },
  { key: 'fort', name: '木头堡', img: '/sprites/hall1/b_fence_v2.webp', x: 430, y: 1120, w: 230, hit: [94, 70] },
  { key: 'plot', name: '菜圃', img: `${B}b_plot.webp`, x: 1070, y: 2200, w: 200, hit: [84, 56] },
  { key: 'book', name: '书屋', img: '/sprites/hall1/b_diary.webp', x: 1560, y: 730, w: 220, hit: [84, 66] },
  { key: 'gate', name: '石门禁区', img: '/sprites/hall1/b_boss.webp', x: 860, y: 550, w: 230, hit: [92, 66] },
  { key: 'board', name: '布告栏', img: '/sprites/hall1/b_tasks.webp', x: 1310, y: 1120, w: 150, hit: [60, 40] },
];
// 树、石头、灌木：r 碰撞半径（0 = 能穿过去）
const deco = (img, w, r, list) => list.map(([x, y]) => ({ img: img.startsWith('deco_') ? `${D}${img}.webp` : `${SN}${img}_v2.webp`, x, y, w, r }));
const DECO = [
  ...deco('deco_tree', 108, 15, [[200, 2140], [730, 2030], [1880, 2210], [780, 1500], [730, 1170], [1120, 1270], [1570, 1210], [1920, 990], [1240, 810], [550, 730], [220, 700], [1140, 340], [1870, 620], [1380, 2340], [1730, 2420], [160, 210], [1570, 440], [1380, 2240], [460, 680], [1270, 240], [1210, 430], [230, 1590], [1560, 1700], [1850, 830], [250, 300], [1240, 2390], [1520, 2380], [780, 980], [370, 320], [1570, 230], [680, 780]]),
  ...deco('deco_rock', 74, 24, [[830, 1860], [1470, 1600], [1730, 1600], [650, 910], [1300, 550], [390, 2240], [1530, 2210], [1070, 730], [1670, 2240], [350, 740], [350, 1600], [980, 2440], [1050, 230], [1730, 1720], [1670, 1130]]),
  ...deco('deco_bush', 88, 26, [[320, 1990], [1270, 2140], [1790, 1910], [910, 1730], [1240, 1420], [580, 1350], [1470, 1310], [810, 830], [1360, 390], [430, 520], [1820, 1430], [940, 2030], [120, 1170], [1980, 2030], [790, 2410], [160, 870], [480, 2400], [160, 980], [220, 1720], [1350, 1600], [880, 2130], [760, 670], [600, 1590], [910, 2330], [1200, 600], [260, 2240]]),
  ...deco('deco_flower', 46, 0, [[430, 2070], [1430, 1430], [650, 1690], [1660, 1780], [910, 1300], [320, 910], [700, 620], [1170, 2310], [1850, 2050], [210, 1820], [570, 2020], [1040, 1910], [1030, 2290], [520, 2070], [430, 1930], [440, 1290], [180, 1950], [1630, 1620], [1210, 1200], [1690, 210], [1920, 1830], [1470, 370], [670, 210], [690, 1750], [1050, 2360], [1310, 680]]),
  ...deco('deco_lantern', 58, 9, [[730, 1850], [1400, 2050], [910, 1600], [1650, 1340], [620, 1140], [1380, 770], [1080, 570], [310, 2340], [580, 510], [510, 1980], [320, 210]]),
  ...deco('deco_tomb', 62, 18, [[680, 430], [730, 320], [1040, 430], [990, 310]]),
];
// 四周一圈树墙
const ring = (img = `${D}deco_tree.webp`, k = 1) => {
  const out = []; const t = (x, y, w) => out.push({ img, x, y, w: w * k, r: 0 });
  for (let i = 0; i <= 26; i++) { const x = (i * W) / 26; const j = (i * 37) % 23; t(x, 70 + j, 130); t(x + 14, H + 24 - j, 130); }
  for (let i = 1; i < 31; i++) { const y = 70 + (i * H) / 31; const j = (i * 29) % 19; t(14 + j, y, 126); t(W - 14 - j, y, 126); }
  return out;
};
// 小路（底图上画）
const PATHS = [
  [[310, 2440], [550, 2160], [830, 1950], [1070, 1770], [1040, 1620], [780, 1350], [610, 1250], [440, 1170]],
  [[1740, 2440], [1560, 2290], [1600, 2080]], [[830, 1950], [1220, 2030], [1600, 2080], [1850, 1850], [1810, 1380]],
  [[1070, 1770], [650, 1900], [490, 1880]], [[1040, 1620], [1310, 1500], [1310, 1160], [1400, 910], [1560, 780]], [[1560, 780], [1730, 550], [1820, 390]],
  [[1400, 910], [1070, 810], [860, 600]], [[440, 1170], [260, 990], [220, 550]], [[860, 600], [550, 610], [220, 550]],
];
const SPAWNS = [[310, 2420], [1740, 2420]];
// 撤离点：balloon 一直开着，要守 10 秒；lever 的要先拉闸（答一题）
const EXITS = [
  { key: 'balloon', name: '热气球', img: '/sprites/hall1/b_balloon.webp', x: 1820, y: 380, w: 130, r: 78, open: true },
  { key: 'west', name: '西侧小门', img: '/sprites/hall1/flag.webp', x: 210, y: 520, w: 62, r: 74, open: false, lever: true },
];
// 箱子能放的位置 [哪栋建筑旁边, x, y]；每局挑 22 个，每个地方至少 1 个（layBoxes）；首领的大红箱固定在石门后面
const SPOTS = [
  ['house', 680, 1880], ['house', 300, 1860], ['house', 490, 1690], ['house', 390, 2070], ['plot', 910, 2210], ['plot', 1240, 2240], ['plot', 1090, 2020], ['green', 1430, 2070], ['green', 1610, 1860], ['green', 1780, 2090],
  ['shop', 910, 1530], ['shop', 1240, 1600], ['shop', 1090, 1420], ['tower', 1920, 1350], ['tower', 1810, 1170], ['tower', 1650, 1470], ['fort', 260, 1140], ['fort', 430, 960], ['fort', 620, 1040], ['fort', 430, 1420],
  ['board', 1330, 1220], ['board', 1170, 1040], ['book', 1400, 700], ['book', 1740, 750], ['book', 1560, 570], ['gate', 680, 570], ['gate', 1040, 610],
    ['house', 520, 1560], ['green', 1400, 1910], ['shop', 1020, 1710], ['tower', 1830, 1050], ['fort', 390, 830], ['plot', 1140, 2380],
];
// 敌人站的位置；种类按远近三圈打乱（越往里越凶）
const FOE_AT = [
  ['normal', 680, 2000], ['normal', 430, 1980], ['cone', 830, 2240], ['normal', 1170, 2030], ['bat', 1400, 1900], ['cone', 1510, 2130], ['normal', 1730, 2130],
  ['pole', 990, 1680], ['squirrel', 1170, 1460], ['normal', 810, 1400], ['cone', 1740, 1420], ['bucket', 1870, 1220], ['bat', 1530, 1480],
  ['cone', 360, 1220], ['bucket', 520, 1010], ['squirrel', 230, 940], ['normal', 1250, 1010], ['pole', 1460, 860], ['cone', 1650, 830], ['squirrel', 1790, 620], ['bucket', 680, 680], ['cone', 1070, 620], ['knight', 860, 680],
    ['normal', 1750, 1710], ['cone', 880, 940], ['bat', 1870, 820], ['squirrel', 550, 1470], ['pole', 1280, 660],
];
export const BOX = {
  wood: { name: '木箱', img: `${IC}chest_wood_closed.webp`, open: `${IC}chest_wood_open.webp`, w: 46, n: [1, 2], q: [40, 35, 18, 6, 1, 0] },
  tool: { name: '工具箱', img: `${IC}chest_silver_closed.webp`, open: `${IC}chest_silver_open_v2.webp`, w: 48, n: [2, 3], q: [15, 34, 31, 15, 4.5, 0.5] },
  // 保险箱：开之前自己选难度（TIERS），题越难东西越好
  safe: { name: '保险箱', img: '/sprites/battle/ui_chest_orange.webp', open: '/sprites/battle/ui_chest_orange.webp', w: 58, n: [2, 3], q: [0, 10, 34, 36, 17, 3], lock: 'tier' },
  safe0: { n: [2, 2], q: [6, 34, 40, 17, 3, 0] }, safe2: { n: [3, 3], q: [0, 0, 22, 41, 30, 7] },
  red: { name: '首领大红箱', img: '/sprites/battle/ui_chest_red.webp', open: '/sprites/battle/ui_chest_red.webp', w: 66, n: [4, 4], q: [0, 0, 18, 40, 30, 12], lock: 'hard' },
  lost: { name: '上次丢的背包', img: `${IC}node_chest.webp`, open: `${IC}node_chest.webp`, w: 54, n: [0, 0], q: [], lock: 'lost' },
  mate: { name: '兄弟的背包', img: `${IC}node_chest.webp`, open: `${IC}node_chest.webp`, w: 54, n: [0, 0], q: [], lock: 'lock' },
  air: { name: '空投箱', img: '/sprites/raid/air_box.webp', open: `${IC}chest_gold_open_v2.webp`, w: 60, n: [3, 4], q: [0, 14, 38, 31, 14, 3] },
  aid: { name: '补给包', img: '/sprites/raid/air_box.webp', open: '/sprites/skins/re_drop_bag.webp', w: 44, n: [1, 1], q: [0, 0, 62, 32, 6, 0] },
  vault: { name: '花园密匣', img: '/sprites/raid/vault.webp', open: '/sprites/raid/vault.webp', w: 80, n: [4, 4], q: [0, 0, 24, 42, 27, 7] },
  elite: { name: '精英战利品', img: '/sprites/skins/re_drop_bag.webp', open: '/sprites/skins/re_drop_bag.webp', w: 40, n: [2, 2], q: [0, 30, 42, 22, 6, 0] },
  card: { name: '机房箱', img: `${IC}chest_gold_closed.webp`, open: `${IC}chest_gold_open_v2.webp`, w: 54, n: [2, 3], q: [0, 4, 30, 42, 21, 3] },
  // 12-24 局里的学习：对讲机点名的箱子（word 牌子上的字）、岔路口走对了出口旁边的宝箱
  word: { name: '补给箱', img: `${IC}chest_wood_closed.webp`, open: `${IC}chest_wood_open.webp`, w: 48, n: [1, 1], q: [34, 38, 21, 6, 1, 0] },
  short: { name: '近路宝箱', img: `${IC}chest_gold_closed.webp`, open: `${IC}chest_gold_open_v2.webp`, w: 54, n: [2, 2], q: [0, 6, 36, 42, 14, 2] },
  // 12-25 随机探索：空地和奇遇给的箱子（raid-spots.js）
  find: { name: '藏着的宝箱', img: `${IC}chest_gold_closed.webp`, open: `${IC}chest_gold_open_v2.webp`, w: 54, n: [2, 2], q: [0, 14, 40, 34, 11, 1] },
  basket: { name: '野餐篮', img: '/sprites/battle/fx_picnic_basket.webp', open: '/sprites/battle/fx_picnic_basket.webp', w: 48, n: [2, 2], q: [46, 36, 14, 4, 0, 0] },
  watch: { name: '守夜宝箱', img: `${IC}chest_gold_closed.webp`, open: `${IC}chest_gold_open_v2.webp`, w: 56, n: [3, 3], q: [0, 12, 38, 35, 13, 2] }, // 守住一夜给的（raid-camp.js）
  sack: { name: '背包怪的包', img: `${IC}task_bag.webp`, open: `${IC}task_bag.webp`, w: 44, n: [3, 3], q: [0, 26, 40, 27, 6.5, 0.5] },
  star: { name: '流星石', img: '/sprites/raid/star_rock_v2.webp', open: '/sprites/raid/star_rock_v2.webp', w: 64, n: [2, 2], q: [0, 0, 28, 50, 20, 2] },
  body: { name: '战利品袋', img: '/sprites/skins/re_drop_bag.webp', open: '/sprites/skins/re_drop_bag.webp', w: 34, n: [1, 1], q: [46, 34, 15, 4, 1, 0] },
};
// 保险箱三档：第几个就花几张密码卡，用哪张掉落表（12-23 起进图不答题，n / kind 不再用）
export const TIERS = [
  { name: '普通档', sub: '1 张密码卡', n: 1, kind: 'easy', roll: 'safe0', q: 2 },
  { name: '好档', sub: '2 张密码卡', n: 1, kind: 'lock', roll: 'safe', q: 3 },
  { name: '最好档', sub: '3 张密码卡', n: 2, kind: 'hard', roll: 'safe2', q: 5 },
];
// 品质：白绿蓝紫金红
export const QC = ['#8d9a96', '#3fae72', '#3f8fdc', '#9a63e6', '#e2a531', '#ee4246'];
export const QN = ['普通', '优良', '精良', '稀有', '珍品', '大红'];
// [编号, 名字, 图, 品质, 价值, 占几格宽, 几格高]
const I = (k, n, img, q, v, w = 1, h = 1) => [k, { k, n, img: img.startsWith('/') ? img : `${IC}${img}.webp`, q, v, w, h }];
export const ITEMS = Object.fromEntries([
  I('sticker', '贴纸', 'reward_sticker', 0, 120), I('drink', '汽水', 'reward_drink', 0, 150), I('snack', '小零食', 'reward_snack', 0, 180), I('rope', '跳绳', 'sport_rope', 0, 260, 2, 1),
  I('pencil', '文具盒', 'reward_stationery', 1, 420), I('burger', '大汉堡', 'reward_burger', 1, 480), I('shard', '旧铜片', 'res_shard', 1, 560), I('bear', '旧玩具', 'reward_toy', 1, 900, 1, 2),
  I('compass', '指南针', 'ui_compass', 2, 1600), I('book', '绝版图书', 'reward_book', 2, 1900), I('radio', '老收音机', 'reward_music', 2, 2600, 2, 1), I('ball', '签名篮球', 'sport_basketball', 2, 4200, 2, 2),
  I('map', '藏宝图', 'ui_map', 3, 6200, 2, 1), I('key', '学习金钥匙', 'ui_key_study_v2', 3, 5600), I('seed', '星星种子', 'seed_star', 3, 5200), I('lego', '积木城堡', 'reward_lego', 3, 11800, 2, 2), I('hoe', '冰霜锄头', 'ex_weapon_frost_hoe_v2', 3, 7600, 1, 2),
  I('ring', '四叶草戒指', 'set_clover_ring', 4, 18000), I('hat', '博士帽', 'ui_gradcap', 4, 22000, 2, 1), I('staff', '太阳法杖', 'ex_weapon_sun_staff_v2', 4, 26000, 1, 2), I('pig', '装满的存钱罐', 'piggy_full_v2', 4, 36000, 2, 2),
  I('star', '花园之心', 'ui_star_gold', 5, 120000), I('egg', '神秘巨蛋', '/sprites/lab/lab_egg_v2.webp', 5, 150000, 2, 2), I('cup', '冠军奖杯', '/sprites/ui/ui_trophy.webp', 5, 180000, 2, 2),
]);
// lv：普通 / 机密 / 绝密。up 每件有几成机会升一档（最多升到珍品），red 大红的几率乘几
// 特制枪的样枪（12-25）：局里捡到、带出来，进花园工坊再学一个本领就归自己。占 2×2；不参加开箱抽取、图鉴和契约（所以不让列出来），用编号查得到
for (const [k, n] of [['fire', '火焰霰弹枪'], ['ice', '冰霜冲锋枪'], ['bolt', '闪电步枪']]) Object.defineProperty(ITEMS, `g_${k}`, { enumerable: false, value: { k: `g_${k}`, n: `样枪·${n}`, img: `/sprites/raid/gun_${k}.webp`, q: 4, v: 9000, w: 2, h: 2, gun: k } });
const DROP = [{ up: 0, red: 0.5 }, { up: 0.7, red: 0.8 }, { up: 1.6, red: 1.2 }];
export function rollItems(kind, luck = 0, lv = 0) {
  const { up, red } = DROP[lv] || DROP[0]; const b = BOX[kind]; const t = b.q.map((x, i) => (i === 5 ? x * red : x)); const all = t.reduce((a, x) => a + x, 0); const n = b.n[0] + Math.floor(Math.random() * (b.n[1] - b.n[0] + 1)); const out = [];
  for (let i = 0; i < n; i++) {
    let r = Math.random() * all; let q = 0;
    for (q = 0; q < 5; q++) { r -= t[q]; if (r <= 0) break; }
    if (q < 4 && Math.random() < up) q++; if (q < 4 && up > 1 && Math.random() < up - 1) q++; q = Math.min(5, q + (luck && Math.random() < luck ? 1 : 0));
    const l = Object.values(ITEMS).filter((x) => x.q === q); out.push(l[Math.floor(Math.random() * l.length)].k);
  }
  return out.sort((a, b2) => ITEMS[a].q - ITEMS[b2].q);
}
// 敌人：hp 要打几发，sp 每秒走多远，see 看多远
export const REDS = ['star', 'egg', 'cup'];
export const FOES = {
  normal: { name: '乱头怪', img: '/sprites/battle/zombie_normal.webp', hp: 7, sp: 52, dmg: 13, see: 215, w: 62 },
  cone: { name: '尖帽怪', img: '/sprites/battle/zombie_cone.webp', hp: 10, sp: 48, dmg: 15, see: 215, w: 64 },
  bucket: { name: '铁头怪', img: '/sprites/battle/zombie_bucket.webp', hp: 17, sp: 44, dmg: 20, see: 205, w: 66 },
  pole: { name: '飞毛腿怪', img: '/sprites/battle/zombie_pole.webp', hp: 8, sp: 96, dmg: 13, see: 250, w: 64 },
  bat: { name: '扑翅怪', img: '/sprites/battle/zombie_bat.webp', hp: 6, sp: 104, dmg: 11, see: 270, w: 64, fly: true },
  squirrel: { name: '松鼠射手', img: '/sprites/dungeon/mob_meadow_squirrel.webp', hp: 9, sp: 54, dmg: 13, see: 290, w: 60, range: 235, left: true },
  snowman: { name: '坏雪人', img: '/sprites/dungeon/mob_ice_snowman.webp', hp: 8, sp: 50, dmg: 13, see: 215, w: 64 },
  hedgehog: { name: '冰刺猬', img: '/sprites/dungeon/mob_ice_hedgehog.webp', hp: 11, sp: 56, dmg: 15, see: 215, w: 66 },
  walrus: { name: '海象卫兵', img: '/sprites/dungeon/mob_ice_walrus.webp', hp: 19, sp: 42, dmg: 20, see: 205, w: 74 },
  husky: { name: '雪原狼', img: '/sprites/dungeon/mob_snow_husky.webp', hp: 9, sp: 100, dmg: 14, see: 260, w: 66 },
  sprite: { name: '冰精灵', img: '/sprites/dungeon/mob_ice_sprite.webp', hp: 7, sp: 100, dmg: 12, see: 270, w: 62, fly: true },
  yeti: { name: '投雪怪', img: '/sprites/dungeon/mob_snow_yeti.webp', hp: 12, sp: 50, dmg: 15, see: 290, w: 72, range: 235, snow: true },
  thief: { name: '背包怪', img: '/sprites/dungeon/mob_farm_mole.webp', hp: 13, sp: 114, dmg: 0, see: 0, w: 72, thief: true, left: true }, // 不打人，见人就跑
  knight: { name: '黑甲队长', img: '/sprites/dungeon/mob_castle_knight.webp', hp: 85, sp: 58, dmg: 28, see: 250, w: 112, boss: true, left: true },
  icelord: { name: '冰霜守卫', img: '/sprites/dungeon/boss_ice.webp', hp: 110, sp: 54, dmg: 30, see: 250, w: 124, boss: true },
};

// ---------- 第二张图「雪夜基地」：特勤处 3 级解锁。地是雪，房子和树都有自己的雪天图（sn_ 开头），冰面上会打滑 ----------
const SNOW = {
  buildings: [
    { key: 'cabin', name: '值班木屋', img: `${SN}cabin.webp`, x: 1600, y: 1920, w: 230, hit: [88, 74] },
    { key: 'lab', name: '温室实验室', img: `${SN}green_v2.webp`, x: 550, y: 1950, w: 220, hit: [84, 72] },
    { key: 'depot', name: '补给站', img: `${SN}store_v2.webp`, x: 1050, y: 1680, w: 205, hit: [86, 60] },
    { key: 'radar', name: '雷达塔', img: `${SN}tower_v2.webp`, x: 320, y: 1420, w: 130, hit: [48, 54] },
    { key: 'post', name: '射击场', img: `${SN}range_v2.webp`, x: 1650, y: 1170, w: 200, hit: [86, 64] },
    { key: 'mail', name: '医疗帐篷', img: `${SN}med_v2.webp`, x: 1040, y: 2250, w: 180, hit: [72, 52] },
    { key: 'files', name: '维修间', img: `${SN}bench_v2.webp`, x: 510, y: 830, w: 205, hit: [84, 66] },
    { key: 'gate', name: '冰封石门', img: `${SN}gate_v2.webp`, x: 1300, y: 560, w: 230, hit: [92, 66] },
    { key: 'board', name: '布告栏', img: `${SN}board_v2.webp`, x: 940, y: 1140, w: 150, hit: [60, 40] },
  ],
  deco: [
    ...deco('pine', 92, 15, [[210, 2210], [780, 2110], [1880, 2130], [1870, 1610], [750, 1600], [1920, 1340], [810, 730], [230, 620], [1870, 830], [1400, 2390], [650, 2390], [910, 1400], [1280, 2390], [890, 2450], [710, 290], [820, 370], [250, 1840], [180, 2310], [460, 950], [1830, 2230], [900, 230], [550, 1620], [1370, 210], [790, 2320], [1880, 1960], [1560, 2420], [1820, 960], [1730, 1670], [1820, 1090], [510, 1110]]),
    ...deco('dead', 100, 13, [[1470, 1680], [1940, 1120], [620, 1120], [1210, 1010], [780, 490], [1730, 570], [1270, 1870], [1150, 220], [670, 570], [630, 2230], [1840, 320], [180, 2030], [440, 590]]),
    ...deco('rock', 74, 24, [[840, 1880], [1470, 990], [990, 620], [1790, 1460], [510, 2300], [1440, 890], [1050, 2390], [1020, 270], [530, 240], [1190, 660]]), ...deco('ice2', 58, 22, [[680, 940], [1100, 1350], [640, 1380], [490, 2130], [610, 470], [1600, 1460], [790, 830]]),
    ...deco('sled', 84, 26, [[1350, 1770], [490, 1270]]), ...deco('sled2', 88, 26, [[390, 2180], [1570, 2210]]),
    ...deco('lantern', 58, 9, [[730, 1950], [1400, 1960], [900, 1730], [430, 1470], [1460, 1210], [680, 830], [1090, 600], [310, 2340], [1680, 2340], [1820, 1840], [1380, 1140], [420, 1170]]),
    ...deco('ice', 60, 22, [[1140, 430], [1460, 420], [1400, 320], [1200, 310]]),
  ],
  paths: [
    [[310, 2440], [490, 2210], [830, 2030], [1070, 1820], [1070, 1730]], [[1740, 2440], [1610, 2210], [1400, 2030], [1070, 1820]], [[830, 2030], [560, 2000]], [[1400, 2030], [1590, 1980]],
    [[1070, 1730], [860, 1510], [570, 1470], [340, 1460]], [[1070, 1730], [1360, 1560], [1530, 1350], [1650, 1220]], [[860, 1510], [910, 1200], [730, 990], [520, 880]], [[910, 1200], [1170, 910], [1300, 620]], [[1650, 1220], [1730, 910], [1850, 730], [1850, 550]], [[520, 880], [360, 680], [260, 420]], [[1300, 620], [1560, 610], [1850, 550]],
  ],
  spawns: [[310, 2420], [1740, 2420]],
  exits: [
    { key: 'balloon', name: '热气球', img: '/sprites/hall1/b_balloon.webp', x: 260, y: 380, w: 130, r: 78, open: true },
    { key: 'east', name: '东侧小门', img: '/sprites/hall1/flag.webp', x: 1870, y: 520, w: 62, r: 74, open: false, lever: true },
  ],
  spots: [
    ['cabin', 1780, 1960], ['cabin', 1400, 1910], ['cabin', 1600, 1770], ['cabin', 1730, 2130], ['mail', 910, 2280], ['mail', 1170, 2290], ['mail', 1040, 2090], ['lab', 350, 1980], ['lab', 730, 1830], ['lab', 550, 1790],
    ['depot', 1240, 1690], ['depot', 900, 1610], ['depot', 1080, 1520], ['radar', 180, 1440], ['radar', 320, 1270], ['radar', 520, 1400], ['post', 1470, 1120], ['post', 1830, 1180], ['post', 1650, 1030], ['post', 1650, 1380],
    ['board', 1080, 1170], ['board', 790, 1120], ['files', 320, 810], ['files', 690, 810], ['files', 510, 680], ['gate', 1120, 610], ['gate', 1500, 570],
    ['cabin', 1530, 2070], ['lab', 370, 1870], ['depot', 1200, 1790], ['radar', 160, 1220], ['post', 1550, 930], ['mail', 1040, 1990],
  ],
  foes: [
    ['snowman', 680, 2080], ['snowman', 440, 2080], ['hedgehog', 910, 2160], ['snowman', 1210, 2080], ['sprite', 1300, 1950], ['hedgehog', 1510, 2110], ['husky', 1770, 2050],
    ['husky', 990, 1850], ['yeti', 1210, 1510], ['snowman', 780, 1430], ['hedgehog', 430, 1560], ['walrus', 230, 1330], ['sprite', 610, 1500], ['hedgehog', 1500, 1470],
    ['walrus', 1530, 1240], ['yeti', 1820, 1040], ['snowman', 1010, 1040], ['husky', 810, 910], ['hedgehog', 390, 940], ['yeti', 340, 620], ['walrus', 1460, 730], ['hedgehog', 1070, 700], ['icelord', 1300, 690],
    ['snowman', 1840, 1280], ['hedgehog', 210, 1890], ['sprite', 700, 2290], ['yeti', 1350, 1080], ['husky', 1870, 1870],
  ],
  ice: [[830, 1730, 109], [1470, 1820, 103], [1170, 1070, 115], [1740, 1550, 92], [620, 1200, 98], [840, 620, 103]],
  red: [1300, 350], room: [1610, 340, `${SN}bench_v2.webp`], drops: [[730, 1950], [1270, 1610], [1350, 1140], [780, 1510], [1010, 1300], [1300, 910]], vaults: [[1210, 1170], [730, 1010], [1520, 1600]],
  sites: [[1350, 2170], [250, 1650], [1350, 1370], [1570, 750], [250, 1000]], mids: [[810, 1350], [1890, 1720], [1100, 860]], guard: 'yeti',
  crew: ['snowman', 'hedgehog', 'husky', 'sprite'], floor: '/sprites/raid/snow_ground.webp', dusk: 'rgba(24,42,84,.3)', far: '#c9d9ea', road: [[74, 'rgba(120,150,190,.35)'], [62, '#a9bdd4'], [50, '#bccde0']],
  route: [[1300, 700], [1170, 910], [910, 1170], [1080, 1430], [1530, 1350], [1650, 940]],
};
SNOW.deco.push(...ring(`${SN}pine_v2.webp`, 0.84));
DECO.push(...ring());
export const MAPS = {
  town: { key: 'town', name: '花园小镇', cover: '/sprites/hall1/home_day_wide_v2.webp', need: 0, buildings: BUILDINGS, deco: DECO, paths: PATHS, spawns: SPAWNS, exits: EXITS, spots: SPOTS, foes: FOE_AT, ice: [], red: [860, 350], room: [560, 340, '/sprites/hall1/b_diary.webp'], 
    drops: [[830, 1790], [1400, 1730], [1250, 1360], [810, 1270], [1460, 1040], [990, 830]], vaults: [[1380, 1300], [830, 1680], [1170, 860]], crew: ['normal', 'cone', 'pole', 'bat'], guard: 'bucket', far: '#22361f', dusk: 'rgba(12,34,34,.34)', road: [[74, 'rgba(120,110,60,.35)'], [62, '#b79a68'], [50, '#cbb07e']],
    route: [[860, 700], [1010, 910], [1310, 1170], [1070, 1350], [730, 1310], [550, 910]],
    sites: [[630, 2270], [1210, 1800], [250, 1350], [990, 1110], [1640, 950]], mids: [[1530, 1490], [690, 1450], [1900, 1640]] },
  snow: { key: 'snow', name: '雪夜基地', cover: '/sprites/raid/cover_snow.webp', need: 3, ...SNOW },
};
// 随机探索的 14 格（12-25）：8 种空地 + 6 种奇遇。tip 是收集册里的一句话；玩法在 raid-spots.js
const FD = (k, n, img, tip, site = false) => ({ k, n, img, tip, site });
export const FINDS = [
  FD('pond', '池塘', `${D}deco_lilypad.webp`, '小鸭子游开的那片荷叶，底下有箱子', true), FD('camp', '营地', `${IC}node_camp_v2.webp`, '站在火堆边，血会慢慢回满', true), FD('mole', '鼹鼠窝', '/sprites/battle/fx_dirt_mound.webp', '从这头钻进去，从那头出来', true), FD('tomb', '旧墓园', `${D}deco_tomb.webp`, '打退钻出来的怪，露出箱子', true),
  FD('cannon', '旧炮台', '/sprites/ui/btn_cannon_water_v2.webp', '8 发水炮，把一群怪冲开', true), FD('fount', '许愿喷泉', `${B}b_fountain.webp`, '丢一件不要的，血和护甲全满', true), FD('stall', '流动小摊', `${IC}node_shop_v2.webp`, '2 件同颜色的，换 1 件更好的', true), FD('egg', '神秘巨蛋', '/sprites/lab/lab_egg_v2.webp', '守在旁边，会孵出小伙伴', true),
  FD('map', '藏宝图', `${IC}ui_map.webp`, '走到红叉那里，挖出宝箱'), FD('thief', '背包怪', '/sprites/dungeon/mob_farm_mole.webp', '背着包就跑，追上它'), FD('lamps', '灯笼阵', `${D}deco_lantern.webp`, '照着亮的顺序走一遍'), FD('bunny', '迷路的小兔', '/sprites/plants/bunny_grass.webp', '带它一起撤离，会送谢礼'), FD('meteor', '流星', '/sprites/battle/fx_ult_meteor.webp', '石头里有稀有的东西'), FD('fly', '萤火虫', '/sprites/battle/fx_firefly.webp', '跟着它，找到藏起来的箱子'),
];
export const SIGN = '/sprites/hall1/ui_sign.webp'; export const DOOR = '/sprites/hall1/b_boss.webp'; // 牌子、岔路口的门
export const mapImages = (m) => [...m.buildings, ...m.deco, ...m.exits].map((x) => x.img).concat(m.room[2]);
const shuf = (l) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 这一局的箱子：每个地方先放一个，再随便加到 22 个；4 个是保险箱（不放在出生点那一圈）
export function layBoxes(m) {
  const sp = shuf(m.spots); const got = []; for (const p of new Set(sp.map((s) => s[0]))) got.push(sp.find((s) => s[0] === p)); for (const s of sp) if (got.length < 22 && !got.includes(s)) got.push(s);
  const safe = new Set(shuf(got.filter((s) => s[2] < 1920)).slice(0, 4)); let tool = 6;
  return [...shuf(got).map((s) => ({ place: s[0], x: s[1], y: s[2], kind: safe.has(s) ? 'safe' : tool-- > 0 ? 'tool' : 'wood' })), { place: 'gate', x: m.red[0], y: m.red[1], kind: 'red' }];
}
// 这一局的敌人：首领不动，别的在同一圈里换着站、挪开一点
export function layFoes(m) {
  const zone = (y) => (y > 1820 ? 0 : y > 1100 ? 1 : 2); const boss = m.foes.filter(([k]) => FOES[k].boss); const out = [...boss];
  for (const z of [0, 1, 2]) { const l = m.foes.filter(([k, , y]) => !FOES[k].boss && zone(y) === z); const ks = shuf(l.map((f) => f[0])); l.forEach((f, i) => out.push([ks[i], f[1] + (Math.random() - 0.5) * 130, f[2] + (Math.random() - 0.5) * 110])); }
  return out;
}
