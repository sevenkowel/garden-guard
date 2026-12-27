// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 卡牌特性：元素、元素效果、专属绝招、卡组羁绊
// 每日对战用（battle.js）；以后地下城、自走棋也用同一套，卡片详情页、选卡面板显示的说明也从这里来（说的 = 真的生效的）
import { PLANTS, FUSIONS, HIDDEN_PLANTS, GAME_PLANTS } from './data.js';
import { PLANT_ART } from './art.js';

// ---------- 元素 ----------
// 普通卡只有元素标签（凑羁绊用），稀有以上打中怪物才有元素效果，越稀有越强（ELEMENT_POWER）
export const ELEMENTS = {
  fire: { name: '火', color: '#ff7043', dark: '#bf360c', glow: '255,140,60', desc: '打中会点燃：2 秒里接着掉血' },
  ice: { name: '冰', color: '#4fc3f7', dark: '#0277bd', glow: '150,215,255', desc: '打中会减速' },
  poison: { name: '毒', color: '#ab47bc', dark: '#6a1b9a', glow: '200,120,255', desc: '打中会中毒：3 秒里慢慢掉血，还更怕疼' },
  thunder: { name: '电', color: '#fdd835', dark: '#f57f17', glow: '255,235,90', desc: '打中会电到旁边 1 只怪物' },
  light: { name: '光', color: '#ffca28', dark: '#ff8f00', glow: '255,225,120', desc: '每 4 下有 1 下暴击，伤害翻倍' },
  earth: { name: '土', color: '#a1887f', dark: '#5d4037', glow: '230,190,140', desc: '打中有机会把怪物绊一下' },
  none: { name: '无', color: '#9ccc65', dark: '#33691e', glow: '160,255,110', desc: '' },
};
export const ELEMENT_POWER = { 普通: 0, 稀有: 1, 史诗: 1.3, 限定: 1.5, 传说: 1.6 };

// 按名字定的（配件猜不准的）；冰火双子两个元素都有
const EL_OVERRIDE = {
  steam_pea: ['fire', 'ice'], cherry: ['fire'], peace_apple: ['light'], cherry_pea: ['fire'], bomb_nut: ['fire'], popcorn: ['fire'], popcorn_dragon: ['fire'],
  rocket: ['fire'], space_rocket: ['light'], corn: ['earth'], butter_sun: ['earth'], spring: ['earth'], trampoline: ['earth'],
  calm_nut: ['ice'], puff_nut: ['ice'], giant_shroom: ['poison'], magic_shroom: ['ice'], wizard: ['ice'], archmage: ['ice'], aurora: ['ice'],
  // 唱歌、铃铛这些「声音」类算电（音波）
  polite_pea: ['thunder'], kindbell: ['thunder'], harmony_bell: ['thunder'], melody_shroom: ['thunder'], muse_star: ['thunder'],
  inventor_shroom: ['thunder'], cannon_shroom: ['thunder'], scholar_pea: ['thunder'], timer_pea: ['thunder'], clockflower: ['thunder'],
  dawn_flower: ['light'], focus_star: ['thunder'], genius_star: ['thunder'], toxic_pea: ['poison'], spore_pea: ['poison'],
  mush_nut: ['poison'], brush: ['poison'], paint_pea: ['poison'], pizza_shroom: ['fire'], chef: ['fire'], family_chef: ['fire'],
  double_pea: ['none'], triple_pea: ['none'], pea: ['none'], hug_pea: ['light'], sun_pea: ['light'], solar_pea: ['light'],
  iron_pea: ['earth'], tank_pea: ['earth'], coach_nut: ['earth'], guard_nut: ['earth'], guardian: ['earth'], fortress: ['earth'],
  // 12-19 元素归错的改掉：喷喷菇喷的是毒孢子；陪伴花、野餐菇（坐在草地上）算土
  company: ['earth'], picnic_shroom: ['earth'], twin_sun: ['light'], // 12-19 香蕉、花生换了分工，元素照旧
  wall_nut: ['earth'], tall_nut: ['earth'], golden_nut: ['light'], star_nut: ['light'], sun_nut: ['light'], meteor_nut: ['fire'],
};
for (const h of [...HIDDEN_PLANTS, ...GAME_PLANTS]) EL_OVERRIDE[h.key] = [].concat(h.el);
const elCache = {};
export function elementsOf(key) {
  if (elCache[key]) return elCache[key];
  if (EL_OVERRIDE[key]) return (elCache[key] = EL_OVERRIDE[key]);
  const a = PLANT_ART[key] || {};
  const acc = a.acc || [];
  const has = (...x) => x.some((y) => acc.includes(y));
  let el = 'none';
  if (has('flame') || a.body === 'dragon') el = 'fire';
  else if (has('ice', 'bubbles', 'steam')) el = 'ice';
  else if (has('spores')) el = 'poison';
  else if (has('lightning', 'goggles', 'clock')) el = 'thunder';
  else if (a.body === 'nut' || has('helmet', 'shield', 'leafCrown')) el = 'earth';
  else if (has('sparkle', 'glow', 'gem', 'crown', 'wizard', 'note', 'heart', 'bow') || a.body === 'star' || a.body === 'flower') el = 'light';
  return (elCache[key] = [el]);
}
export const elementOf = (key) => elementsOf(key)[0];
export const elementPower = (key) => ELEMENT_POWER[PLANTS[key]?.rarity] || 0;

// ---------- 专属绝招 ----------
// mod：直接加进对战里这种植物的强化（battle.js 的 addMod，和升级里程碑同一套字段）
// 新加的字段：burst 豌豆打中炸开一小团 / freeze 每 N 下冻住 / execute 残血直接打倒 / wallHp 小坚果的血量倍数 / thorn 被小坚果拦住的怪物被扎（每秒按伤害的几倍）
//            regen 派小坚果快几倍 / iceWall 被拦住的怪物被冻慢 / bounceWall 小坚果把怪物撞回去 / wallBoom 小坚果倒下时炸一圈（名字还是以前藤蔓墙的叫法）
export const SPECIALS = {
  // 豌豆类
  double_pea: { name: '双发', desc: '每次多发 1 枚豌豆', mod: { multi: 1 } },
  iron_pea: { name: '铁头豆', desc: '豌豆能打穿 1 只怪物', mod: { pierce: 1 } },
  star_pea: { name: '星星豆', desc: '豌豆打中会再弹 1 只', mod: { bounce: 1 } },
  triple_pea: { name: '三连发', desc: '每次多发 2 枚豌豆', mod: { multi: 2 } },
  tank_pea: { name: '穿甲弹', desc: '豌豆能打穿 2 只怪物', mod: { pierce: 2 } },
  solar_pea: { name: '太阳炮', desc: '打 Boss 伤害 +50%', mod: { boss: 1.5 } },
  toxic_pea: { name: '毒雾弹', desc: '豌豆打中炸开一小团毒雾', mod: { burst: 1 } },
  galaxy_pea: { name: '银河弹射', desc: '豌豆打中会再弹 2 只', mod: { bounce: 2 } },
  comet: { name: '彗星一击', desc: '打中血不多的怪物，直接打倒（Boss 不算）', mod: { execute: 0.15 } },
  blaze_pea: { name: '烈焰双胞', desc: '每次多发 1 枚火豌豆', mod: { multi: 1 } },
  ice_pea: { name: '冰封', desc: '每打 5 下，把怪物冻住 1.2 秒', mod: { freeze: 5 } },
  cosmic_gatling: { name: '宇宙连珠', desc: '每次多发 3 枚豌豆', mod: { multi: 3 } },
  steam_pea: { name: '冰火蒸汽', desc: '豌豆打中炸开一团蒸汽，又烫又冻', mod: { burst: 1 } },
  cherry_pea: { name: '樱桃炸豆', desc: '豌豆打中就爆炸，伤害更大', mod: { burst: 1.6 } },
  // 坚果类：都会派小坚果上路打怪物
  tall_nut: { name: '大个子', desc: '小坚果血量 +50%', mod: { wallHp: 1.5 } },
  wall_nut: { name: '铁盔兵', desc: '小坚果血量翻倍', mod: { wallHp: 2 } },
  golden_nut: { name: '金刚刺', desc: '被小坚果拦住的怪物会被扎疼', mod: { thorn: 0.6 } },
  puff_nut: { name: '泡泡陷阱', desc: '身边的怪物走得更慢', mod: { slowK: 0.15 } },
  meteor_nut: { name: '流星火拳', desc: '被小坚果拦住的怪物会被烫，扎得更疼', mod: { thorn: 1 } },
  bounce_nut: { name: '弹弹兵', desc: '小坚果会把怪物撞回去一段', mod: { bounceWall: 1 } },
  frost_nut: { name: '冰霜兵', desc: '被小坚果拦住的怪物冻得很慢', mod: { iceWall: 1 } },
  fortress: { name: '要塞', desc: '小坚果血量多一倍半，还会扎疼拦住的怪物', mod: { wallHp: 2.5, thorn: 0.5 } },
  bomb_nut: { name: '爆炸兵', desc: '小坚果倒下时炸一大圈', mod: { wallBoom: 4 } },
  guardian: { name: '守护', desc: '小坚果更结实，派得快一倍', mod: { wallHp: 1.5, regen: 2 } },
  // 花类（辅助）
  family_sun: { name: '全家光环', desc: '身边的植物打得更快 +15%', mod: { haste: 0.15 } },
  rainbow_flower: { name: '彩虹', desc: '打倒怪物的经验 +20%', mod: { xp: 1.2 } },
  growth_flower: { name: '成长', desc: '光环范围 +30%', mod: { range: 1.3 } },
  sun_king: { name: '芒果王威', desc: '身边的植物打得更快 +20%', mod: { haste: 0.2 } },
  aurora: { name: '极光', desc: '光环里的植物伤害 +20%', mod: { auraDmg: 1.2 } },
  love_flower: { name: '爱心', desc: '打倒怪物的经验 +15%', mod: { xp: 1.15 } },
  crown: { name: '王者光环', desc: '光环里的植物伤害 +25%、加速再 +10%', mod: { auraDmg: 1.25, haste: 0.1 } },
  sun_god: { name: '太阳神', desc: '身边的植物打得更快 +30%', mod: { haste: 0.3 } },
  happy_home: { name: '幸福之家', desc: '经验 +30%，光环里伤害 +10%', mod: { xp: 1.3, auraDmg: 1.1 } },
  masterpiece: { name: '杰作', desc: '光环里的植物伤害 +30%', mod: { auraDmg: 1.3 } },
  butter_sun: { name: '黄油光环', desc: '光环里的怪物被黄油粘住，走得很慢', mod: { auraSlow: 0.3 } },
  midas: { name: '点金', desc: '打倒怪物的经验 +50%', mod: { xp: 1.5 } },
  // 蘑菇类（范围）
  harmony_bell: { name: '和声', desc: '范围 +20%', mod: { range: 1.2 } },
  inventor_shroom: { name: '发明', desc: '打得更快 +25%', mod: { rate: 1.25 } },
  family_chef: { name: '大餐', desc: '伤害 +20%', mod: { dmg: 1.2 } },
  lantern: { name: '灯笼', desc: '范围 +30%', mod: { range: 1.3 } },
  cannon_shroom: { name: '加农', desc: '打 Boss 伤害 +60%', mod: { boss: 1.6 } },
  wizard: { name: '冰冻法阵', desc: '每打 5 下，把范围里的怪物冻住', mod: { freeze: 5 } },
  pizza_shroom: { name: '披萨', desc: '伤害 +25%', mod: { dmg: 1.25 } },
  archmage: { name: '大法师', desc: '每打 4 下冻住范围里的怪物，范围 +20%', mod: { freeze: 4, range: 1.2 } },
  // 星类（弹射）
  wish_star: { name: '心愿', desc: '多弹 1 只', mod: { bounce: 1 } },
  angel_star: { name: '天使', desc: '每弹一次伤害 +20%', mod: { ramp: 0.2 } },
  muse_star: { name: '灵感', desc: '多弹 1 只', mod: { bounce: 1 } },
  genius_star: { name: '天才', desc: '打得更快 +25%', mod: { rate: 1.25 } },
  focus_star: { name: '专注', desc: '打 Boss 伤害 +40%', mod: { boss: 1.4 } },
  wisdom_star: { name: '智慧', desc: '多弹 2 只，每弹一次伤害 +20%', mod: { bounce: 2, ramp: 0.2 } },
  super_star: { name: '超新星', desc: '多弹 1 只', mod: { bounce: 1 } },
  // 其他
  trampoline: { name: '蹦床', desc: '把怪物弹得更远', mod: { knock: 1.5 } },
  rocket: { name: '大火箭', desc: '爆炸范围 +30%', mod: { splash: 1.3 } },
  space_rocket: { name: '双子火箭', desc: '每次多发 1 枚火箭', mod: { multi: 1 } },
  corn: { name: '大玉米', desc: '爆炸范围 +30%', mod: { splash: 1.3 } },
  fruit_cannon: { name: '西瓜连发', desc: '每次多发 1 发', mod: { multi: 1 } },
  popcorn: { name: '连环爆', desc: '炸完 0.5 秒后原地再炸一次', mod: { after: 0.5 } },
  dragon: { name: '长火', desc: '喷火范围 +20%', mod: { range: 1.2 } },
  popcorn_dragon: { name: '爆米花火', desc: '烧到的怪物烧得更久更疼', mod: { dot: 1 } },
  phoenix: { name: '凤凰火', desc: '伤害 +30%，烧到的怪物接着掉血', mod: { dmg: 1.3, dot: 0.8 } },
  dragon_fire: { name: '龙息', desc: '喷火范围 +30%、伤害 +20%', mod: { range: 1.3, dmg: 1.2 } },
  cherry: { name: '大樱桃', desc: '爆炸范围 +30%', mod: { splash: 1.3 } },
};
for (const h of [...HIDDEN_PLANTS, ...GAME_PLANTS]) SPECIALS[h.key] = h.sp;
export const specialOf = (key) => SPECIALS[key] || null;

// ---------- 小坚果（坚果，12-12 晚改：以前是藤蔓墙，太强、Boss 要啃半天，也不好看） ----------
// 坚果自己不打，每隔 every 毫秒（跟着攻速、regen 变快）从身边的路上派一个跟它一样的小坚果，朝怪物走过去：
// 碰上了就停下来打（每 hitMs 打一下），怪物被拦住、啃它（每秒 chew，Boss bossChew）；同时最多 max 个（多发 +1）；
// 血量 hp × 卡牌战力 × wallHp × 波次；走了 life 毫秒或走到出兵口就散掉；speed 是普通怪物走路速度的几倍；
// reach 碰上的距离（按画面上的距离算，不按哪条路算：两条路会合成一段，走另一条路的怪物也要被拦住）
export const NUT_KID = { every: 3800, max: 2, hp: 32, speed: 0.6, life: 16000, hitMs: 700, chew: 9, bossChew: 45, reach: 0.07 };

// ---------- 卡组羁绊 ----------
// need(info)：info 是卡组的统计；返回 [已经有几, 一共要几]，够了就生效。效果在 battle.js 里按 key 生效
const roleKey = (k) => PLANT_ART[k]?.body || 'pea';
const famOf = (deck) => FUSIONS.filter((f) => deck.includes(f.result) && f.need.every((n) => deck.includes(n)));
export const BONDS = [
  { key: 'wall', name: '铜墙铁壁', icon: 'shield', desc: '被小坚果拦住的怪物受到的伤害 +30%', how: '派兵（坚果）+ 范围（蘑菇）', need: (i) => [Math.min(1, i.body.nut) + Math.min(1, i.body.mushroom), 2] },
  { key: 'icefire', name: '冰火两重天', icon: 'spark', desc: '被冰冻慢的怪物，挨火打时多掉 40% 的血', how: '火 + 冰', need: (i) => [Math.min(1, i.el.fire) + Math.min(1, i.el.ice), 2] },
  { key: 'storm', name: '雷雨', icon: 'spark', desc: '电每次多连到 1 只怪物', how: '电 + 冰', need: (i) => [Math.min(1, i.el.thunder) + Math.min(1, i.el.ice), 2] },
  { key: 'poison', name: '剧毒森林', icon: 'zombie', desc: '中了毒的怪物掉血快 60%', how: '2 张毒', need: (i) => [Math.min(2, i.el.poison), 2] },
  { key: 'sunlight', name: '阳光普照', icon: 'star', desc: '光属性的卡每打 3 下，必出一次暴击', how: '2 张光 + 1 朵花', need: (i) => [Math.min(2, i.el.light) + Math.min(1, i.body.flower), 3] },
  { key: 'earth', name: '大地之力', icon: 'brick', desc: '小坚果血量 +40%，绊倒的机会翻倍', how: '3 张土', need: (i) => [Math.min(3, i.el.earth), 3] },
  { key: 'artillery', name: '远程炮兵', icon: 'target', desc: '爆炸的范围大 25%', how: '2 张远程（火箭、玉米）', need: (i) => [Math.min(2, i.body.rocket + i.body.corn), 2] },
  { key: 'bounce', name: '弹射连击', icon: 'spark', desc: '星星镖多弹到 1 只怪物', how: '2 张星', need: (i) => [Math.min(2, i.body.star), 2] },
  { key: 'family', name: '融合家族', icon: 'heart', desc: '这一家（两张材料 + 融合出来的）伤害 +20%', how: '融合配方的两张材料卡 + 融合出来的卡', need: (i) => [i.familyBest, 3] },
  { key: 'grass', name: '草根小队', icon: 'plants', desc: '经验 +25%，普通、稀有卡伤害 +20%', how: '3 张普通或稀有卡', need: (i) => [Math.min(3, i.low), 3] },
];
export function deckInfo(deck) {
  const el = { fire: 0, ice: 0, poison: 0, thunder: 0, light: 0, earth: 0, none: 0 };
  const body = { pea: 0, nut: 0, flower: 0, mushroom: 0, star: 0, spring: 0, rocket: 0, corn: 0, dragon: 0, cherry: 0 };
  for (const k of deck) {
    for (const e of elementsOf(k)) el[e]++;
    body[roleKey(k)] = (body[roleKey(k)] || 0) + 1;
  }
  // 融合家族：凑得最全的那一家有几张（材料 2 + 结果 1）
  let familyBest = 0;
  for (const f of FUSIONS) {
    if (!deck.includes(f.result) && !f.need.some((n) => deck.includes(n))) continue;
    familyBest = Math.max(familyBest, [f.result, ...f.need].filter((k) => deck.includes(k)).length);
  }
  const low = deck.filter((k) => ['普通', '稀有'].includes(PLANTS[k]?.rarity)).length;
  return { el, body, familyBest, low, families: famOf(deck) };
}
// 卡组的羁绊：每个都带 have / need / on
export function deckBonds(deck) {
  const info = deckInfo(deck);
  return BONDS.map((b) => { const [have, need] = b.need(info); return { ...b, have, need: need, on: have >= need, info }; });
}
