// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 万象进化的数据（12-27 第二版，方案 docs/design/2026-12-26-万象进化第二版方案.md）：九条线、怪的大池子、光环、难度、副本、套装。只有数，不碰画面
import { PS, MOB } from './pose-art.js';
export const SECS = 600; export const EL = ['普通', '史诗', '传说', '觉醒', '变异', '终极'];
export const MAIN = { str: '力量', agi: '敏捷', int: '智慧' };

// ---------- 九条线：h 三个角色，main 认哪个主属性，mut 两种变异 [打法, 变异名, 说明, 终极名]，cost 解锁要几颗进化果 ----------
export const LINES = {
  pea: { n: '豆豆', main: 'agi', say: '朝最近的扫射', tag: '一直扫射', h: [['pea', '弹弓小豆'], ['triple_pea', '三胞豆'], ['cosmic_gatling', '宇宙连珠豆']], ult: '巨豆天降', mut: [['home', '追踪连珠豆', '子弹会拐弯，自己追怪', '星际猎手'], ['rage', '过热连珠豆', '不停地打，越打越快', '永动机炮']], full: ['go', 1] },
  nut: { n: '坚果', main: 'str', say: '坚果围着转', tag: '最耐打', h: [['nut', '坚果卫士'], ['wall_nut', '松果城墙'], ['guardian', '守护者']], ult: '铁壁大转', mut: [['throw', '飞盾守护者', '坚果飞出去，再飞回来', '万盾之王'], ['quake', '反震守护者', '挨打的时候震开一大圈', '大地之心']], full: ['def', 0.05] },
  fire: { n: '火焰', main: 'str', say: '火球炸一片', tag: '一炸一片', h: [['fire_pea', '火焰豆'], ['meteor_nut', '流星番茄'], ['phoenix', '凤凰果']], ult: '火鸟过境', mut: [['ring', '双生凤凰', '两只火鸟一直绕着你飞', '百鸟之王'], ['trail', '熔岩凤凰', '走过的地方都着火', '熔岩之主']], full: ['area', 0.1] },
  mush: { n: '蘑菇', main: 'int', cost: 60, say: '闪电一只跳一只', tag: '闪电会跳', h: [['broom', '扫帚菇'], ['lantern', '灯笼菇'], ['archmage', '大法师菇']], ult: '满天雷', mut: [['cloud', '雷云法师', '打中的地方留下一朵雷云', '风暴君王'], ['over', '过载法师', '闪电跳到最后会炸开', '雷爆君王']], full: ['chase', 0.05] },
  star: { n: '星星', main: 'agi', cost: 60, say: '星星甩出去，会飞回来', tag: '来回都打', h: [['star', '星光果'], ['wish_star', '许愿蓝莓'], ['wisdom_star', '智慧之星']], ult: '星星雨', mut: [['stay', '星环使者', '星星飞到头，停住转一会儿', '银河之主'], ['split', '碎星使者', '星星飞回来时裂成小星星', '流星之主']], full: ['num', 1] },
  sun: { n: '太阳', main: 'int', cost: 90, say: '光柱横扫，还能回血', tag: '边打边回血', h: [['sunflower', '阳光花'], ['solar_pea', '太阳炮'], ['sun_god', '太阳神花']], ult: '太阳升起', mut: [['tri', '三光太阳花', '多一道光柱，转得更快', '烈日战神'], ['flare', '日冕太阳花', '每 4 秒亮一次，烤一大圈', '日冕之主']], full: ['leech', 0.001] },
  ice: { n: '冰霜', main: 'agi', cost: 90, say: '冻住，再敲碎', tag: '冻住再敲碎', h: [['calm_nut', '冷静黄瓜'], ['moon_rabbit', '雪萝卜兔'], ['ice_dragon', '冰晶龙']], ult: '冰封全场', mut: [['field', '寒潮冰龙', '身边一直下雪，怪走不快', '极夜冰龙'], ['spike', '冰刺冰龙', '敲碎的冰会飞出冰刺', '万年冰王']], full: ['last', 0.15] },
  blade: { n: '刀剑', main: 'str', cost: 120, say: '贴近了一刀砍一片', tag: '近身猛砍', h: [['spring', '弹簧草'], ['sakura', '樱花武士'], ['pumpkin_knight', '南瓜骑士']], ult: '烈焰旋风', mut: [['wave', '剑气骑士', '每一刀都飞出一道剑气', '斩月剑王'], ['whirl', '旋风骑士', '每砍三刀转一大圈', '无双剑王']], full: ['crit', 0.06] },
  fam: { n: '家人', main: 'int', cost: 120, say: '小帮手替你打', tag: '一群小帮手', h: [['company', '陪伴花生'], ['family_sun', '全家福石榴'], ['happy_home', '草莓小屋']], ult: '全家总动员', mut: [['giant', '大力小屋', '小帮手变大，一拳一片', '巨人管家'], ['gun', '弹弓小屋', '小帮手站得远远的扔石子', '欢乐军团']], full: ['shield', 1] },
};
export const LINE_KEYS = Object.keys(LINES); export const FREE = ['pea', 'nut', 'fire'];
// 一条线 8 个形态：0～3 普通到觉醒，40 / 41 两种变异，50 / 51 两种终极
export const FORMS = ['0', '1', '2', '3', '40', '41', '50', '51'];
export const formId = (l, q, mu = 0) => `${l}:${q > 3 ? `${q}${mu}` : q}`;
// 已经换成「零件 + 关节」的线（rig.js 现算动作）：普通、史诗、传说、觉醒各一套零件，变异和终极是觉醒那套换颜色（a / b）
// 换成「整张画的姿势」的线（12-31，pose.js）：八个样子各画一套，变异和终极不再只换颜色；5 剑气 6 斩月 7 旋风 8 无双
export const POSED = { blade: 1, seed: 1, pea: 1, nut: 1, fire: 1, mush: 1, star: 1, sun: 1, ice: 1, fam: 1 }; export const poseNo = (q, mu) => (q < 4 ? q + 1 : (mu ? 7 : 5) + q - 4);
export const RIGS = ['pea', 'blade', 'star', 'fire', 'ice', 'mush', 'nut', 'sun', 'fam']; /* 缺图的样子整个用老图（豆豆 5 号的跑步没画出来，新旧动作不混着用） */ export const NOPOSE = ['pea5']; const rigOf = (l, q, mu) => { if (POSED[l] && !NOPOSE.includes(`${l}${poseNo(q, mu)}`)) { const id = `${l}${poseNo(q, mu)}`; return { rig: id, ps: 1, img: `evo/st_${id}`, b: `evo/st_${id}` }; } if (!RIGS.includes(l)) return {}; const id = `${l}${Math.min(4, q + 1)}${q > 3 ? 'ab'[mu] : ''}`; return { rig: id, img: `evo/${id}`, b: `evo/${id}` }; };
export const faceOf = (l) => `evo/${POSED[l] ? 'hd2' : 'hd'}_${l}`; // 小图标用哪张
export const heroOf = (l, q, mu = 0) => {
  if (!l) return { l: null, q: -1, mu: 0, n: '小芽', key: 'sprout', rig: 'seed1', ...(POSED.seed ? { ps: 1, img: 'evo/st_seed1', b: 'evo/st_seed1' } : { img: 'evo/seed1', b: 'evo/seed1' }) };
  const [key, n] = LINES[l].h[Math.min(2, q)]; if (q < 3) return { l, q, mu: 0, n, key, img: `plants/${key}`, b: `plants/${key}_b`, ...rigOf(l, q) };
  const m = LINES[l].mut[mu]; return { l, q, mu, n: q === 3 ? `觉醒·${n}` : q === 4 ? m[1] : m[3], key, mk: q > 3 ? m[0] : '', img: `awaken/${key}_a`, b: `awaken/${key}_b`, ...rigOf(l, q, mu) };
};
export const HP0 = { sprout: 100, pea: 100, nut: 165, fire: 100, mush: 100, star: 104, sun: 112, ice: 106, blade: 150, fam: 112 };

// ---------- 每一级打多疼：普通、史诗、传说、觉醒（变异、终极在觉醒上再乘，见 core.js 的 pw）----------
// cd 隔几秒；n 几颗；d 一下多疼；go 穿几只；r 多大；w 转多快；wave 隔几秒震一圈；burn 着火；bird 隔几秒一只火鸟；len 光柱多长；heal 每秒回几成血
export const POW = {
  sprout: { cd: 0.42, n: 1, d: 11, go: 0 },
  pea: [{ cd: 0.3, n: 1, d: 15, go: 0 }, { cd: 0.32, n: 3, d: 17, go: 0 }, { cd: 0.14, n: 2, d: 20, go: 1 }, { cd: 0.11, n: 3, d: 27, go: 2 }],
  nut: [{ n: 3, r: 54, d: 19, w: 3.6 }, { n: 4, r: 64, d: 30, w: 3.9, wave: 4 }, { n: 6, r: 78, d: 46, w: 4.2, wave: 3 }, { n: 8, r: 92, d: 66, w: 4.5, wave: 2.2 }],
  fire: [{ cd: 0.72, n: 1, d: 20, r: 46 }, { cd: 0.95, n: 2, d: 36, r: 60, burn: 10 }, { cd: 0.85, n: 3, d: 46, r: 64, burn: 16, bird: 3.2 }, { cd: 0.7, n: 4, d: 60, r: 70, burn: 24, bird: 2.1 }],
  mush: [{ cd: 0.6, n: 3, d: 17 }, { cd: 0.58, n: 5, d: 27 }, { cd: 0.5, n: 7, d: 42 }, { cd: 0.42, n: 9, d: 58 }],
  star: [{ cd: 0.85, n: 2, d: 14, r: 13 }, { cd: 0.85, n: 3, d: 22, r: 14 }, { cd: 0.72, n: 5, d: 30, r: 15 }, { cd: 0.6, n: 6, d: 42, r: 17 }],
  sun: [{ n: 1, d: 7, len: 130, w: 2.2, heal: 0.002 }, { n: 1, d: 13, len: 160, w: 2.5, heal: 0.003 }, { n: 2, d: 17, len: 180, w: 2.6, heal: 0.004 }, { n: 2, d: 28, len: 205, w: 2.9, heal: 0.005 }],
  ice: [{ cd: 0.5, n: 1, d: 17, go: 1 }, { cd: 0.48, n: 2, d: 23, go: 2 }, { cd: 0.4, n: 3, d: 31, go: 2 }, { cd: 0.34, n: 4, d: 42, go: 3 }],
  blade: [{ cd: 0.42, n: 1, d: 24, r: 74 }, { cd: 0.38, n: 1, d: 40, r: 86 }, { cd: 0.34, n: 1, d: 62, r: 98 }, { cd: 0.3, n: 1, d: 88, r: 110 }],
  fam: [{ cd: 0.55, n: 2, d: 17, r: 34 }, { cd: 0.52, n: 3, d: 25, r: 36 }, { cd: 0.46, n: 4, d: 38, r: 40 }, { cd: 0.4, n: 5, d: 54, r: 42 }],
};

// ---------- 小怪：一个大池子，每局抽 8 种 ----------
// 八个位置，越往后来的越结实：h 血几倍、v 走多快、at 第几秒开始、p 多常见、t 要哪种身手
export const SLOTS = [
  { h: 1, v: 33, at: 0, p: 10, t: 'walk' }, { h: 0.7, v: 60, at: 45, p: 5, t: 'run' }, { h: 1.7, v: 34, at: 80, p: 7, t: 'walk' }, { h: 0.9, v: 54, at: 150, p: 5, t: 'fly' },
  { h: 1.3, v: 42, at: 210, p: 5, t: 'soft' }, { h: 1.5, v: 46, at: 260, p: 5, t: 'walk' }, { h: 3, v: 31, at: 310, p: 6, t: 'hard' }, { h: 1.6, v: 56, at: 420, p: 4, t: 'run' },
];
const Z = (n, t, img, s = 52) => ({ n, t, img: `raid/walk_${img}`, sheet: 1, s, fly: t === 'fly' ? 1 : 0 }); const M = (n, t, k, s = 54) => ({ n, t, img: `dungeon/mob_${k}`, s, fly: t === 'fly' ? 1 : 0 });
const F = (n, t, k, s = 52) => ({ n, t, img: `battle/zombie_${k}`, s, fly: t === 'fly' ? 1 : 0 }); // 花园怪：走路的样子由 mob-rig 摆出来
const W = (n, t, k, s, z = 1) => ({ n, t, img: `evo/m_${k}`, ps: 9, s, z, fly: 0 }); /* s 规则里也用（算打没打中），别改；画多大调 z */ // 重画的怪（12-31）：一排 9 格，走 6 格、转身 2 格、挨打 1 格
export const POOL = {
  zombie: W('乱头怪', 'walk', 'tuft', 50, 0.88), cone: F('尖帽怪', 'walk', 'cone'), pole: F('蹦高怪', 'walk', 'pole', 54), bucket: F('铁头怪', 'hard', 'bucket', 54), batz: F('扑翅怪', 'fly', 'bat', 50), squirrel: Z('松鼠怪', 'run', 'mob_meadow_squirrel', 40),
  potato: M('土豆怪', 'walk', 'cellar_potato'), rat: W('偷萝卜鼠', 'run', 'rat', 48, 0.92), pumpkin: M('南瓜灯怪', 'walk', 'cellar_pumpkin'), worm: M('钻地蚯蚓', 'soft', 'cellar_worm'), scarecrow: M('稻草人怪', 'walk', 'cellar_scarecrow', 56), crow: M('地窖乌鸦', 'fly', 'cellar_crow', 50),
  spore: M('瞌睡孢子球', 'soft', 'mush_spore', 48), cavebat: M('洞穴蝙蝠', 'fly', 'mush_bat', 50), jelly: M('发光水母菇', 'fly', 'mush_jelly', 50), snail: M('苔藓蜗牛', 'soft', 'mush_snail'), toad: M('毒菇蛤蟆', 'soft', 'mush_toad'), shaman: M('蘑菇小巫师', 'walk', 'mush_shaman'),
  penguin: M('滑冰企鹅', 'soft', 'ice_penguin'), snowman: M('雪人怪', 'hard', 'ice_snowman', 56), hedgehog: M('冰刺猬', 'run', 'ice_hedgehog', 48), snowball: M('雪球滚滚', 'soft', 'ice_snowball', 50), sprite: M('冰晶精灵', 'fly', 'ice_sprite', 50), walrus: M('海象守卫', 'hard', 'ice_walrus', 58),
  cactus: M('仙人掌怪', 'walk', 'lava_cactus', 56), chili: M('辣椒怪', 'run', 'lava_chili', 52), slime: M('熔岩史莱姆', 'soft', 'lava_slime', 50), lizard: M('喷火蜥蜴', 'run', 'lava_lizard', 54), golem: M('火山石头人', 'hard', 'lava_golem', 58), moth: M('火星蛾', 'fly', 'lava_moth', 50),
  knight: M('黑甲骑士', 'hard', 'castle_knight', 58), jester: M('小丑怪', 'walk', 'castle_jester'), hound: M('王城猎犬', 'run', 'castle_hound', 54), mage: M('魔法学徒', 'walk', 'castle_mage'), gargoyle: M('石像鬼', 'hard', 'castle_gargoyle', 58), drummer: M('鼓手怪', 'walk', 'castle_drummer', 56),
  crab: M('沙滩螃蟹', 'walk', 'beach_crab', 52), gull: M('海鸥怪', 'fly', 'beach_gull', 50), cabbage: M('卷心菜怪', 'hard', 'farm_cabbage'), mole: M('鼹鼠怪', 'walk', 'farm_mole', 50), stump: M('树桩怪', 'hard', 'meadow_stump', 56), lamp: M('灯笼怪', 'walk', 'moon_lantern'), owl: M('猫头鹰怪', 'walk', 'moon_owl', 52),
  hornet: M('大马蜂', 'fly', 'orchard_hornet', 48), appleworm: M('苹果虫', 'soft', 'orchard_worm', 48), husky: M('雪地哈士奇', 'run', 'snow_husky', 54), yeti: M('小雪怪', 'hard', 'snow_yeti', 58), ember: M('小火苗怪', 'soft', 'volcano_ember', 48), turtle: M('火山龟', 'hard', 'volcano_turtle', 56),
};

// ---------- 强力怪、大王：每局抽 5 种强力怪、3 只大王。mv 会哪几样招，a 撞一下多疼 ----------
const B = (n, tip, img, o) => ({ n, tip, img: `zombies/${img}_a`, b: `zombies/${img}_b`, a: 20, ...o }); const G = (n, tip, img, o) => ({ n, tip, img: `dungeon/${img}`, b: `dungeon/${img}_b`, a: 24, ...o });
export const BIG = {
  dash: B('割草机怪', '躲开它，它会撞晕', 'mon_mower', { h: 26, v: 46, s: 84, r: 24, mv: ['dash'], cd: 2.6 }),
  guard: { n: '盾牌骑士', tip: '盾挡得住，绕到背后打', h: 24, v: 36, s: 84, r: 22, a: 20, walk: 'raid/walk_mob_castle_knight', mv: ['swing'], cd: 3.2 },
  caller: B('守夜灯笼怪', '它会叫帮手，先打它', 'mon_lantern', { h: 20, v: 30, s: 80, r: 20, mv: ['call'], cd: 4.6, far: 150 }),
  goo: B('泥巴大蜗牛', '红圈会变成泥潭，别站着不动', 'mon_mudsnail', { h: 28, v: 24, s: 88, r: 24, mv: ['goo'], cd: 2.2, far: 120 }),
  twin: { n: '小钳怪', tip: '有影子的那只才是真的', h: 24, v: 48, s: 78, r: 21, a: 18, img: 'zombies/zombie_clone', b: 'zombies/zombie_clone_b', mv: ['split'], cd: 7 },
  mummy: B('木乃伊', '它会吐一圈球，从缝里钻', 'mon_mummy', { h: 24, v: 32, s: 82, r: 21, mv: ['ring'], cd: 3.4 }),
  mantis: B('螳螂刀客', '举刀的时候往旁边走', 'mon_mantis', { h: 22, v: 52, s: 82, r: 21, mv: ['swing', 'dash'], cd: 2.6 }),
  rain: B('下雨怪', '乌云下面先亮红圈', 'mon_rain', { h: 22, v: 30, s: 82, r: 21, mv: ['bolt'], cd: 3.4, far: 140 }),
  stone: B('石头守卫', '走得慢，砸得疼', 'mon_stone_guard', { h: 36, v: 26, s: 90, r: 25, a: 28, mv: ['swing', 'ring'], cd: 3 }),
  drill: B('钻头怪', '钻进地里，从你脚下出来', 'mon_drill', { h: 24, v: 40, s: 84, r: 22, mv: ['dive'], cd: 3.4 }),
  king1: B('雷公稻草王', '雷要劈下来的地方先亮红圈', 'boss_scarecrow_king', { img: 'evo/st_king', b: '', ps: 'king', h: 135, v: 34, s: 128, r: 34, boss: 1, a: 24, mv: ['bolt', 'call', 'bolt'], cd: 2.1 }),
  king1b: G('泡菜坛大王', '它一跳起来，就离开红圈', 'boss_cellar', { h: 140, v: 32, s: 126, r: 34, boss: 1, mv: ['goo', 'swing', 'call'], cd: 2.2 }),
  king1c: G('大蘑菇巫师', '孢子一圈一圈飞，从缝里钻', 'boss_mush', { h: 128, v: 32, s: 126, r: 33, boss: 1, mv: ['ring', 'call', 'bolt'], cd: 2.2 }),
  king2: B('荆棘女王', '种子一圈一圈飞，从缝里钻过去', 'boss_thorn_queen', { h: 215, v: 34, s: 136, r: 36, boss: 1, a: 26, mv: ['ring', 'goo', 'ring', 'call'], cd: 2 }),
  king2b: G('雪怪王', '它冲完会晕，那时候猛打', 'boss_ice', { h: 220, v: 36, s: 136, r: 36, boss: 1, a: 26, mv: ['dash', 'ring', 'swing'], cd: 2 }),
  king2c: G('花盆巨人', '砸地的红圈很大，早点走', 'boss_lava', { h: 230, v: 32, s: 138, r: 37, boss: 1, a: 28, mv: ['swing', 'bolt', 'goo'], cd: 2 }),
  king3: B('钻头大王', '最后一个！冲完会晕，快打', 'boss_mech', { h: 330, v: 42, s: 150, r: 40, boss: 2, a: 30, mv: ['dash', 'ring', 'bolt', 'dash', 'call'], cd: 1.8 }),
  king3b: G('怪物皇帝', '最后一个！先躲招，再还手', 'boss_castle', { h: 330, v: 38, s: 148, r: 39, boss: 2, a: 30, mv: ['swing', 'call', 'ring', 'bolt'], cd: 1.8 }),
};
export const ELITES = Object.keys(BIG).filter((k) => !BIG[k].boss); export const KINGS = [['king1', 'king1b', 'king1c'], ['king2', 'king2b', 'king2c'], ['king3', 'king3b']];
// 第几秒来谁：e0～e4 是这一局抽到的五种强力怪，k0～k2 是三只大王
export const PLAN = [[60, 'e0'], [120, 'e1'], [180, 'k0'], [240, 'e2'], [300, 'e3'], [360, 'k1'], [420, 'e4'], [480, 'e0', 'e1'], [540, 'e2', 'e3'], [600, 'k2']];

// ---------- 光环 ----------
export const AURAS = {
  atk: { n: '攻击光环', say: '它在给大家加攻击', col: '#ff4a3c', img: 'icons/bskill_enrage' }, haste: { n: '攻速光环', say: '它让大家出手更快', col: '#ff9d2e', img: 'icons/perk_double' }, run: { n: '疾跑光环', say: '它让大家跑得更快', col: '#ffd23f', img: 'icons/affix_fast' }, armor: { n: '铁甲光环', say: '它让大家更耐打', col: '#9fb4c8', img: 'icons/affix_armor' },
  regen: { n: '回血光环', say: '它在给大家回血', col: '#5fd068', img: 'icons/affix_regen' }, thorn: { n: '荆棘光环', say: '贴身打会扎手', col: '#b86bd6', img: 'icons/mskill_thorns' }, chill: { n: '寒气光环', say: '走进圈里会变慢', col: '#6fd0ff', img: 'icons/mskill_freeze' }, undead: { n: '不倒光环', say: '圈里的怪会站起来一次', col: '#f28ad0', img: 'icons/affix_shield' },
};
export const AK = Object.keys(AURAS); export const AR = 112; // 光环多大

// ---------- 难度：血几倍、攻击几倍、几种光环 ----------
export const DIFF = [null, [1, 1.3, 0], [1.2, 1.42, 1], [1.45, 1.55, 1], [1.75, 1.75, 2], [2.1, 1.95, 2], [2.55, 2.2, 2], [3.1, 2.5, 3], [3.8, 2.85, 3], [4.7, 3.3, 3], [6, 3.8, 4]];
export const LV_MAX = DIFF.length - 1;

// ---------- 六个副本：小怪用哪几种、大王、掉哪一套 ----------
export const DUNS = {
  tomb: { n: '沙漠金字塔', set: 'pharaoh', mobs: ['scarecrow', 'lizard', 'worm'], tint: ['#e8c37a', 0.62], big: B('沙漠法老', '流沙往中间吸，往外走', 'boss_sand_pharaoh', { h: 300, v: 32, s: 146, r: 38, boss: 3, a: 26, mv: ['pull', 'ring', 'call'], cd: 2 }) },
  wreck: { n: '沉船湾', set: 'captain', mobs: ['crab', 'gull', 'penguin'], tint: ['#4fa6c9', 0.6], big: B('鲨鱼船长', '它钻下去了，土堆到哪就躲开哪', 'boss_shark_captain', { h: 290, v: 40, s: 146, r: 38, boss: 3, a: 28, mv: ['dive', 'swing', 'dive', 'call'], cd: 1.9 }) },
  stable: { n: '噩梦马场', set: 'night', mobs: ['hound', 'pumpkin', 'moth'], tint: ['#5a3f7c', 0.62], big: B('噩梦马', '它来回冲，跑过的地方着火', 'boss_nightmare_horse', { h: 280, v: 50, s: 150, r: 38, boss: 3, a: 28, mv: ['charge', 'charge', 'ring'], cd: 1.7 }) },
  jade: { n: '玉龙山', set: 'jade', mobs: ['sprite', 'stump', 'husky'], tint: ['#7fc9a8', 0.55], big: B('玉龙', '它围成圈了，从缺口出去', 'boss_jade_dragon', { h: 300, v: 36, s: 156, r: 38, boss: 3, a: 26, mv: ['coil', 'bolt', 'coil', 'ring'], cd: 2 }) },
  moon: { n: '月光森林', set: 'wolf', mobs: ['hound', 'owl', 'hedgehog'], tint: ['#3c5a86', 0.62], big: B('狼王', '先打带头的那只狼', 'boss_wolf_king', { h: 280, v: 48, s: 146, r: 37, boss: 3, a: 28, mv: ['pack', 'dash', 'swing'], cd: 2 }) },
  deep: { n: '深海灯塔', set: 'beacon', mobs: ['jelly', 'crab', 'slime'], tint: ['#173a63', 0.66], big: B('灯笼鱼王', '灯灭了！看它的灯笼在哪', 'boss_angler_king', { h: 300, v: 38, s: 150, r: 39, boss: 3, a: 27, mv: ['dark', 'ring', 'dash'], cd: 2 }) },
};
export const DUN_KEYS = Object.keys(DUNS);
// 重画好的怪自动换上自己的图（12-31）：切图脚本把切好的写进 pose-art.js——小怪在 MOB（一排几格），强力怪、大王在 PS。这里只换图，别的数一个都不动
const MY = { king3: 'mech', king2: 'thorn', tomb: 'pharaoh', wreck: 'shark', stable: 'horse', jade: 'dragon', moon: 'wolf', deep: 'angler' }; const own = (D, k) => { if (PS[k]) Object.assign(D, { img: `evo/st_${k}`, b: '', walk: '', ps: k }); };
const MZ = { worm: 0.7, snail: 0.82, slime: 0.76, lizard: 0.82, toad: 0.86, crab: 0.86, penguin: 0.92, hound: 0.9, husky: 0.9, hedgehog: 0.92 }; /* 图里身子特别胖、特别矮的画小一点 */ const NAME = { zombie: 'tuft', batz: 'bat' }; /* 图的名字和规则里的名字不一样的 */ for (const k in POOL) { const n = NAME[k] || k; if (MOB[n]) { Object.assign(POOL[k], { img: `evo/m_${n}`, ps: MOB[n], z: MZ[n] || POOL[k].z || 1 }); delete POOL[k].sheet; } } for (const k in BIG) if (!BIG[k].ps) own(BIG[k], MY[k] || k); for (const k in DUNS) own(DUNS[k].big, MY[k]);
// 五个从旧地下城借的大王（2027-01-01）：和旧地下城用同一套重画的图 od/b_*，一格一样大、一行 7 格。这里记一格的宽、高、身子中线、脚底线，和那边的 learn/od-map.js 一样（test-evo.mjs 会比）
export const OD = { king1b: ['cellar', 400, 378, 214, 373], king1c: ['mush', 437, 400, 228, 396], king2b: ['ice', 367, 348, 185, 344], king2c: ['lava', 373, 398, 191, 393], king3b: ['castle', 413, 359, 217, 354] };
// 第几格是什么姿势：站、走 4 格、挨打、举起来、砸下去、收回来、发怒、大吼、倒下、正脸。攒劲的第一下借走路里蹲得最低的那一格；冲过去用往前扑着吼的那一格
const ODF = { i0: 0, w0: 1, w1: 2, w2: 3, w3: 4, hurt: 5, bolt0: 2, bolt1: 6, bolt2: 7, rec: 8, mad: 9, call: 10, dash: 10, dizzy: 11, die: 11, t2: 12 };
for (const k in OD) { const [n, w, h, ax, ay] = OD[k]; const f = {}; for (const q in ODF) f[q] = [(ODF[q] % 7) * w, Math.floor(ODF[q] / 7) * h, w, h, ax, ay]; PS[`od_${n}`] = { H: 330, f }; Object.assign(BIG[k], { img: `od/bs_${n}`, b: '', ps: `od_${n}`, sh: `od/b_${n}${n === 'ice' ? '_v2' : ''}` }); }

// ---------- 装备：6 套 × 4 件，一件加一个主属性，再从三个副属性里挑两个 ----------
export const PARTS = { cap: '叶冠', shell: '外壳', boot: '根靴', badge: '徽章' }; export const PART_KEYS = Object.keys(PARTS);
export const SETS = {
  pharaoh: { n: '法老', main: 'int', two: ['area', 0.1], four: '每打倒 100 只，刮一道沙尘暴', sub: { cap: ['area', 'crit', 'last'], shell: ['def', 'last', 'shield'], boot: ['spd', 'pick', 'area'], badge: ['pier', 'boss', 'area'] } },
  captain: { n: '船长', main: 'str', two: ['ultP', 0.1], four: '放绝招时开来一条船，沿路开炮', sub: { cap: ['critD', 'boss', 'chase'], shell: ['def', 'leech', 'shield'], boot: ['spd', 'dash', 'dodge'], badge: ['boss', 'pier', 'critD'] } },
  night: { n: '夜行', main: 'agi', two: ['spd', 0.05], four: '闪避过的地方留下一条火路', sub: { cap: ['dodge', 'crit', 'chase'], shell: ['dodge', 'def', 'leech'], boot: ['dash', 'spd', 'dodge'], badge: ['chase', 'crit', 'pick'] } },
  jade: { n: '玉龙', main: 'int', two: ['shieldT', 5], four: '护盾碎的时候，玉龙绕身飞一圈', sub: { cap: ['shield', 'last', 'area'], shell: ['shield', 'def', 'leech'], boot: ['spd', 'def', 'pick'], badge: ['leech', 'pier', 'last'] } },
  wolf: { n: '狼牙', main: 'agi', two: ['crit', 0.08], four: '暴击会叫出一只小狼扑上去', sub: { cap: ['crit', 'critD', 'chase'], shell: ['leech', 'def', 'dodge'], boot: ['spd', 'dash', 'crit'], badge: ['critD', 'crit', 'boss'] } },
  beacon: { n: '灯塔', main: 'str', two: ['grow', 1], four: '每次进化，照到的怪定住 3 秒', sub: { cap: ['luck', 'crit', 'grow'], shell: ['def', 'shield', 'last'], boot: ['pick', 'spd', 'dash'], badge: ['grow', 'luck', 'pier'] } },
};
export const SET_KEYS = Object.keys(SETS); export const pieceName = (s, p) => `${SETS[s].n}${PARTS[p]}`;

// ---------- 副属性：名字、归哪一类、最多加到多少、怎么写、有什么用、装备上一条给多少 ----------
const p = (v) => `${Math.round(v * 1000) / 10}%`; const num = (v) => `${Math.round(v * 10) / 10}`;
export const STATS = {
  crit: ['暴击', '进攻', 0.25, p, '有机会打出大数字', 0.03], critD: ['暴击伤害', '进攻', 1, p, '暴击的时候更疼', 0.12], pier: ['破甲', '进攻', 0.5, p, '铁甲和盾牌挡掉的变少', 0.06], boss: ['对大王伤害', '进攻', 0.3, p, '打强力怪和大王更疼', 0.04], chase: ['追击', '进攻', 0.15, p, '出手后有机会白打一次', 0.02],
  num: ['数量', '打法', 2, num, '多一颗子弹、坚果、火球或帮手', 0], area: ['范围', '打法', 0.3, p, '爆炸、光柱、转圈都更大', 0.04], go: ['穿透和弹跳', '打法', 2, num, '多打中几只', 0], last: ['持续', '打法', 0.4, p, '着火、冰冻留得更久', 0.05],
  def: ['防御', '保命', 0.3, p, '每次少挨一点', 0.03], shield: ['护盾', '保命', 1, num, '隔 30 秒挡一下，不掉血', 1], dodge: ['躲开', '保命', 0.12, p, '有机会不挨这一下', 0.015], leech: ['吸血', '保命', 0.003, p, '打倒怪回一点血', 0.0004], revive: ['站起来', '保命', 1, num, '倒下后再来一次', 0],
  spd: ['走路速度', '走位', 0.12, p, '走得更快', 0.02], pick: ['拾取范围', '走位', 1, p, '东西自己飞过来', 0.15], dash: ['闪避变快', '走位', 2, (v) => `${num(v)} 秒`, '闪避键少等一会儿', 0.3],
  grow: ['杀敌成长', '进化', 3, num, '锁定后每打倒 100 只，主属性多涨一点', 0.4], start: ['开局打倒数', '进化', 40, num, '一开始就算打倒了几只', 0], luck: ['传说牌机会', '进化', 0.08, p, '翻牌更容易出传说', 0.012], reroll: ['重翻', '进化', 2, num, '不满意，整排重新翻', 0], ult2: ['绝招存两次', '进化', 1, num, '攒满了还能接着攒', 0],
};
export const KINDS = ['进攻', '打法', '保命', '走位', '进化'];
// 每只怪的图朝哪边画（01-01：左右反过一次，全部背对主角）。朝左画的写 LEFT，朝右画的写 RIGHT；加了新怪一定要写进来，没写 test-evo.mjs 会报错
export const LEFT = `zombie cone pole bucket batz squirrel potato rat pumpkin worm scarecrow crow spore cavebat jelly snail toad shaman penguin snowman hedgehog snowball sprite walrus cactus
  chili slime lizard golem moth knight jester hound mage gargoyle drummer crab gull cabbage mole stump lamp owl hornet appleworm husky yeti ember turtle
  dash guard caller goo twin mummy mantis rain stone drill king1 king1b king1c king2 king2b king2c king3 king3b tomb wreck stable jade moon deep`.split(/\s+/); export const RIGHT = [];
for (const [k, D] of [...Object.entries(POOL), ...Object.entries(BIG), ...Object.entries(DUNS).map(([k, v]) => [k, v.big])]) D.face = LEFT.includes(k) ? -1 : RIGHT.includes(k) ? 1 : 0;
