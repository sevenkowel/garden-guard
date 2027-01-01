// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 新地下城的内容表（12-27）：地方、副本、怪、大王、技能。只有数据和很小的算式，Node 里能跑。装备、成就、任务在 items.js；局外怎么长大在 meta.js；打起来的规则在 core.js
const { round, max, min } = Math;
import { P2 } from './pas2.js';
export const LV_MAX = 60;
// 这一级「正常」该有多少攻击和血（人自己一半、装备一半）。怪的血和伤害都照它长，所以升级、换装备只要跟得上就打得动，超过了就轻松
export const refAtk = (L) => 30 + 6 * (L - 1) + 0.22 * (L - 1) ** 2; export const refHp = (L) => 120 + 14 * (L - 1) + 0.5 * (L - 1) ** 2;
export const need = (L) => round(60 + 34 * L + 3.2 * L * L); // 升到下一级要多少经验
export const spAt = (L) => 4 + 2 * L; // 一共有多少技能点
// 三档难度：同一张图、同样的怪，只是更强、精英更多、掉得更好
export const DIFF = [{ k: 'n', n: '普通', up: 0, hp: 1, dmg: 1, elite: 0, exp: 1, col: '#8fd3ff' }, { k: 'b', n: '勇士', up: 5, hp: 1.35, dmg: 1.2, elite: 1, exp: 1.6, col: '#ffb52e' }, { k: 'k', n: '王者', up: 10, hp: 1.8, dmg: 1.45, elite: 2, exp: 2.4, col: '#ff6a5a' }];
// 五个地方。bg：每间用哪套景（f 是老图：wood cave boss）；el 这里的怪怕什么；tr 这里的怪的脾气
export const REG = {
  f: { n: '迷雾森林', bg: ['wood', 'cave', 'boss'], weak: 'fire', tr: '', say: '雾里的怪越来越多，先从这里清起', set: '林语' },
  s: { n: '云上古城', bg: ['s1', 's2', 's_boss'], weak: 'dark', tr: 'fast', say: '城里的钟不走了，守城的石像自己动了起来', set: '凌云' },
  w: { n: '巨鲸之背', bg: ['w1', 'w2', 'w_boss'], weak: 'light', tr: 'many', say: '大鲸鱼背上长出了一座岛，岛上有人在喊救命', set: '深潮' },
  i: { n: '冰火山脉', bg: ['i1', 'i2', 'i_boss'], weak: 'ice', tr: 'chill', say: '一半是冰一半是火，两边的怪都不好惹', set: '双极' },
  z: { n: '怪物王城', bg: ['z1', 'z2', 'z_boss'], weak: 'light', tr: 'rise', say: '雾就是从这里来的，大雾之王坐在最里面', set: '弑王' },
}; export const REGS = Object.keys(REG);
// 小怪：每个地方四种，打法一样、样子和脾气不一样
export const FOES = { f: { grunt: '尖帽小鬼', stump: '树桩守卫', shaman: '蘑菇巫师', bee: '刺刺蜂' }, s: { grunt: '齿轮小兵', stump: '石像守卫', shaman: '钟楼法师', bee: '发条鸟' }, w: { grunt: '小海盗', stump: '龟壳卫士', shaman: '水母巫师', bee: '飞鱼' }, i: { grunt: '雪地小妖', stump: '熔岩石人', shaman: '霜火法师', bee: '冰晶蝠' }, z: { grunt: '骷髅小兵', stump: '黑甲卫兵', shaman: '墓地巫师', bee: '幽灵灯' } };
// 大王会的招（打法在 core.js 的 BM）：sweep 横扫 slam 砸地 orbs 一扇弹 roots 一路刺 dash 冲撞 leap 跳起来压 rain 天上掉 spin 转圈 beam 一条线 waves 三道浪 pools 地上留圈 pull 吸过来 summon 叫小弟
//   mv 一开始会的；p2 掉到六成血多会的；p3 掉到三成血多会的；fx 地上长出来的东西长什么样（root 藤 bolt 电 sea 浪 fire 火柱 ice 冰 claw 紫爪）；hp 和 sp 是和树心守卫比
export const BOSS = {
  f_mush: { n: '蘑菇爷爷', t: '林间小道的主人', mv: ['sweep', 'orbs', 'pools'], p2: ['summon'], p3: ['rain'], fx: 'root', hp: 0.55, sp: 1, h: 210, c: ['#ffd76a', '#ff8a5a'] },
  f_jar: { n: '罐子精', t: '蘑菇洼地的主人', mv: ['slam', 'dash', 'orbs'], p2: ['spin'], p3: ['rain'], fx: 'root', hp: 0.75, sp: 1.15, h: 214, c: ['#ffcf7a', '#c8783a'] },
  f_tree: { n: '树心守卫', t: '迷雾森林的主人', mv: ['sweep', 'slam', 'orbs'], p2: ['roots'], p3: ['rain'], fx: 'root', hp: 1, sp: 1, h: 246, c: ['#d6f58a', '#4f8a1f'] },
  s_wing: { n: '断翅石像', t: '云梯的看守', mv: ['dash', 'sweep', 'leap'], p2: ['orbs'], p3: ['waves'], fx: 'bolt', hp: 0.95, sp: 1.3, h: 226, c: ['#dfe8ff', '#7a8fd0'] },
  s_clock: { n: '停摆钟匠', t: '钟楼的主人', mv: ['orbs', 'beam', 'slam'], p2: ['pools'], p3: ['spin'], fx: 'bolt', hp: 1, sp: 0.95, h: 226, c: ['#ffe07a', '#b8862a'] },
  s_king: { n: '雷云城主', t: '云上古城的主人', mv: ['roots', 'beam', 'dash'], p2: ['rain'], p3: ['spin', 'waves'], fx: 'bolt', hp: 1.15, sp: 1.15, h: 246, c: ['#a9d6ff', '#4a6ae0'] },
  w_crab: { n: '铁钳船长', t: '鲸尾码头的主人', mv: ['dash', 'sweep', 'waves'], p2: ['summon'], p3: ['spin'], fx: 'sea', hp: 1.05, sp: 1.2, h: 216, c: ['#ff9a7a', '#c8402a'] },
  w_fish: { n: '灯笼鱼婆婆', t: '鲸腹洞窟的主人', mv: ['pull', 'orbs', 'pools'], p2: ['rain'], p3: ['beam'], fx: 'sea', hp: 1.05, sp: 0.95, h: 220, c: ['#8ff5e0', '#2a8aa0'] },
  w_sea: { n: '潮汐之王', t: '巨鲸之背的主人', mv: ['waves', 'roots', 'slam'], p2: ['pull'], p3: ['rain', 'spin'], fx: 'sea', hp: 1.25, sp: 1.1, h: 250, c: ['#7fd3ff', '#2458c8'] },
  i_yeti: { n: '雪山大毛怪', t: '冰坡的主人', mv: ['leap', 'slam', 'rain'], p2: ['dash'], p3: ['roots'], fx: 'ice', hp: 1.15, sp: 1.1, h: 240, c: ['#e8f8ff', '#6fb8e8'] },
  i_lava: { n: '熔心巨人', t: '火山口的主人', mv: ['slam', 'roots', 'pools'], p2: ['beam'], p3: ['spin'], fx: 'fire', hp: 1.25, sp: 0.95, h: 246, c: ['#ffc27a', '#e0481a'] },
  i_twin: { n: '冰火双角兽', t: '冰火山脉的主人', mv: ['dash', 'beam', 'roots'], p2: ['waves', 'rain'], p3: ['leap', 'spin'], fx: 'fire', fx2: 'ice', hp: 1.35, sp: 1.25, h: 246, c: ['#ffb07a', '#5a8ae0'] },
  z_gate: { n: '锁门将军', t: '城门的看守', mv: ['sweep', 'dash', 'waves'], p2: ['leap'], p3: ['summon'], fx: 'claw', hp: 1.25, sp: 1.15, h: 236, c: ['#cfc4e8', '#5a4a8a'] },
  z_bell: { n: '丧钟修女', t: '钟塔的主人', mv: ['orbs', 'beam', 'summon'], p2: ['pull', 'rain'], p3: ['spin'], fx: 'claw', hp: 1.25, sp: 1, h: 230, c: ['#e6c8ff', '#8a4ac8'] },
  z_king: { n: '大雾之王', t: '大雾的源头', mv: ['sweep', 'slam', 'roots', 'orbs'], p2: ['dash', 'summon', 'beam'], p3: ['rain', 'spin', 'pull'], fx: 'claw', hp: 1.6, sp: 1.15, h: 262, c: ['#d08bff', '#6a1fb0'] },
};
// 十五个副本：先打过前一个（普通）才开下一个；勇士要先打过这里的普通，王者要先打过勇士
const D = (id, n, boss, lv) => ({ id, reg: id[0], n, boss, lv }); export const DUN = [
  D('f1', '林间小道', 'f_mush', 1), D('f2', '蘑菇洼地', 'f_jar', 4), D('f3', '树心祭坛', 'f_tree', 7), D('s1', '断翅云梯', 's_wing', 11), D('s2', '停摆钟楼', 's_clock', 14), D('s3', '雷云王座', 's_king', 17), D('w1', '鲸尾码头', 'w_crab', 21), D('w2', '鲸腹洞窟', 'w_fish', 24), D('w3', '潮汐神殿', 'w_sea', 27),
  D('i1', '冰坡小路', 'i_yeti', 31), D('i2', '火山口', 'i_lava', 34), D('i3', '冰火祭坛', 'i_twin', 37), D('z1', '黑铁城门', 'z_gate', 40), D('z2', '丧钟塔', 'z_bell', 43), D('z3', '王的大厅', 'z_king', 46)]; export const dunOf = (id) => DUN.find((d) => d.id === id);
export const FOE_IDS = REGS.flatMap((r) => [...Object.keys(FOES[r]).map((k) => `${r}_${k}`), ...DUN.filter((d) => d.reg === r).map((d) => d.boss)]); // 藏宝馆列出来的怪：每个地方四种小怪、三个大王。加了新怪，test-dun.mjs 会查 TA 真的遇得到、打倒了记得上
export const dunLv = (id, diff = 0) => min(LV_MAX + 6, dunOf(id).lv + DIFF[diff].up); export const isOpen = (id, diff, clear) => { const i = DUN.findIndex((d) => d.id === id); if (diff > 0) return (clear[id] ?? -1) >= diff - 1; return i === 0 || clear[DUN[i - 1].id] != null; }; // clear：{ f1: 打过的最高难度 }
export const runExp = (L, diff, win, rooms, top = LV_MAX) => round(need(min(L, top)) * (win ? 0.62 : 0.09 * rooms) * DIFF[diff].exp ** 0.4); // 打赢一趟大约升大半级
// 小怪和大王这一级多硬、多疼（core.js 的 FOE 是 1 级的数）
// 头一回进新地方时，身上的装备大约只有「该有的」七成五（sim-dun-life.mjs 从 1 级打上去量的），所以怪按这个打折；王者只打一点点折
const SOFT = [[0.2, 0.32], [0.1, 0.18], [0.04, 0.06]];
// 后半段的怪更结实（12-30 主人定，63 万局假人量过）：勇士从鲸尾码头（26 级）起，王者从潮汐神殿（37 级）起，血乘 hp、伤害乘 dmg。王者「王的大厅」不加，前半段不加。要改只改这张表，自测在 test-dun.mjs
export const LATE = { hp: 1.25, dmg: 1.15, at: [[], ['w1', 'w2', 'w3', 'i1', 'i2', 'i3', 'z1', 'z2', 'z3'], ['w3', 'i1', 'i2', 'i3', 'z1', 'z2']] };
const lateK = (id, diff) => (LATE.at[diff].includes(id) ? LATE : { hp: 1, dmg: 1 });
export const foeK = (id, diff) => foeAt(dunLv(id, diff), diff, lateK(id, diff)); export const foeAt = (L, diff, E = { hp: 1, dmg: 1 }) => { const r = min(1, (L - 1) / 5); return { hp: (refAtk(L) / 30) * (1 + min(0.7, L * 0.018)) * DIFF[diff].hp * E.hp * (1 - SOFT[diff][0] * r), dmg: (refHp(L) / 120) * (1 + min(0.55, L * 0.014)) * DIFF[diff].dmg * E.dmg * (1 - SOFT[diff][1] * r) }; };
// ---------- 技能：10 个主动（带 7 个上场）+ 大招，最高 10 级；5 级自己多一样，10 级二选一 ----------
//   at 几级能学；cd 冷却；ic 图标：btn 是 btn.webp 第几格，sk 是 ic_skill.webp 第几格
export const SKILLS = {
  s1: { n: '上挑斩', at: 1, cd: 5, btn: 3, say: '冲进去把怪挑飞', up: '剑气飞得更远，挑得更高', a: ['连挑', '再补一道剑气'], b: ['快手', '冷却短三成'] },
  s2: { n: '三段斩', at: 1, cd: 4, btn: 9, say: '连按三下，来回冲三次', up: '能多冲一次', a: ['炸裂', '最后一下炸开，打到一片'], b: ['轻身', '冷却短一半'] },
  s6: { n: '邪光斩', at: 3, cd: 7, btn: 13, say: '点一下小小一道；按住蓄满打满屏', up: '光变大一圈', a: ['双光', '前后各出一道'], b: ['停留', '光停在前面转，伤害更多'] },
  s5: { n: '冰刃波动斩', at: 5, cd: 8, btn: 12, say: '冰刺冻住怪；按住蓄满长一整排', up: '冻得更久', a: ['两边', '身后也长冰刺'], b: ['碎冰', '冰碎的时候炸到旁边的怪'] },
  s8: { n: '拔刀斩', at: 8, cd: 9, sk: 0, say: '点一下砍小圈；按住蓄满推开大圈', up: '这一刀更容易暴击', a: ['连斩', '多推一圈剑气'], b: ['长刀', '圈更大'] },
  s4: { n: '崩山裂地斩', at: 10, cd: 9, btn: 8, say: '跳起来砸；按住蓄满红岩浆喷得久', up: '岩浆铺得更远', a: ['震晕', '砸到的怪晕一会儿'], b: ['岩浆', '碰到岩浆的怪着火'] },
  s9: { n: '格挡反击', at: 12, cd: 10, sk: 1, say: '举刀挡住，挡到了马上反击', up: '挡住会回血', a: ['大反击', '反击打到整排'], b: ['再来', '挡住了，冷却清零'] },
  s3: { n: '幻影剑舞', at: 15, cd: 14, btn: 11, say: '一口气十几剑，最后压低一刺', up: '多出四剑', a: ['剑风', '把远处的怪也吸过来'], b: ['终结', '最后一刺更疼'] },
  s0: { n: '银光落刃', at: 18, cd: 7, sk: 2, say: '从高处直扎下来，震开几圈', up: '震开的圈更大', a: ['带电', '落地时劈下三道雷'], b: ['轻落', '冷却短三成，落地马上能接招'] },
  s7: { n: '狂暴双刀', at: 20, cd: 26, btn: 14, say: '左手变出红色气刃，左右开弓', up: '多撑 4 秒', a: ['吸血', '砍中一下回一点血'], b: ['飞快', '出刀再快一截'] },
  cradle: { n: '地狱摇篮', at: Infinity, cd: 18, btn: 14, say: '抱住怪连翻五圈，圈圈砸地', up: '砸开的圈更大', a: ['卷风', '旁边的怪也抱起来砸'], b: ['重踢', '最后一脚更疼'] }, // 只有格斗家有，几级学写在 LEARN
  // 只有枪手有，几级学写在下面的 LEARN；名字、图标、说明在 cls.js
  sn: { n: '尼尔狙击', at: Infinity, cd: 20, sk: 0, say: '瞄准了再开枪', up: '开枪更快', a: ['爆头', '打中要害更疼'], b: ['炸裂', '旁边的怪也会疼'] },
  nk: { n: '量子爆弹', at: Infinity, cd: 30, sk: 0, say: '叫来一颗大炸弹', up: '炸得更大', a: ['燃烧', '炸到的怪一直着火'], b: ['快呼', '冷却短三成'] },
  flash: { n: '闪电连环踢', at: Infinity, cd: 20, sk: 0, say: '在怪之间闪来闪去，一脚接一脚', up: '最后一脚炸开，打到旁边的怪', a: ['麻痹', '踢中的怪短暂动不了'], b: ['追风', '多踢三脚'] }, // 只有格斗家有，40 级学
  fg: { n: '喷火枪', at: Infinity, cd: 10, sk: 0, say: '按住一直喷火', up: '喷得更久', a: ['烈火', '松手再喷一大口，把怪轰飞'], b: ['快放', '冷却短三成'] },
  ig: { n: '喷冰枪', at: Infinity, cd: 11, sk: 0, say: '按住一直喷冰', up: '小怪冻得更久', a: ['急冻', '小怪快一倍冻住'], b: ['快放', '冷却短三成'] },
  nu: { n: '怒气爆发', at: Infinity, cd: 15, cic: 0, sheet: 'sword_icon2', say: '围着自己炸一圈，把怪掀起来', up: '炸得更大', a: ['再爆一次', '停一下再炸一圈'], b: ['越打越快', '炸到一只怪，冷却少 1 秒'] }, // 只有剑客有；规则 nu.js
  ult: { n: '时空斩', at: 55, cd: 0, btn: 10, say: '连斩三刀，把时空斩开，怪全冻住', up: '用完留两成气', a: ['斩王', '打大王更疼'], b: ['护体', '放完得到一层盾'] },
}; export const SK_KEYS = Object.keys(SKILLS); export const SK_MAX = 10; export const SLOTS = 7; export const skK = (lv) => 1 + 0.11 * (max(1, lv) - 1); // 一级多打一成一
// 几级学哪招，三个职业各排各的：这里只写和上面 at 不一样的，没写的照上面。比如 fist: { s0: 20 }；这个职业没有的招写 NEVER（下面的被动也认，wu 就是 30 级学）。换职业时由 cls.js 的 useCls 换上
export const NEVER = Infinity; export const LEARN = { sword: { nu: 40 }, fist: { cradle: 20, wu: 30, flash: 40, s7: 50 }, gun: { fg: 25, ig: 30, sn: 35, nk: 45 }, mage: {} };
// 学习等级往后挪过的招，以前是几级学：老记录里早就升过的点先收着退回来，到了新等级原样接上（meta.js 的 sk.wait）
export const WAS = { fist: { s7: 20 } };
export const ownSkills = (L) => SK_KEYS.filter((k) => SKILLS[k].at <= L); /* 大招到 55 级还要觉醒（awaken.js）才真的会 */ // 到了等级就自动会 1 级，不花技能点；往上每级 1 点
// 被动，最高 5 级，每级 1 点：八个三个职业都有，wu 只有格斗家有（几级学写在 LEARN）。加多少 = base + per × 级，用 pasV 算
export const PASSIVE = {
  p1: { n: '剑意', at: 2, sk: 4, per: 2, say: (v) => `暴击 +${v}%` }, p2: { n: '追空', at: 6, sk: 5, per: 6, say: (v) => `打空中的怪，伤害 +${v}%` }, p3: { n: '铁骨', at: 9, sk: 7, per: 3, say: (v) => `挨打少掉 ${v}% 的血` }, p4: { n: '连斩', at: 13, sk: 6, per: 4, say: (v) => `连击 20 下以上，伤害 +${v}%` },
  p5: { n: '血气', at: 16, sk: 8, per: 0.4, say: (v) => `暴击时回 ${v}% 的血` }, p6: { n: '背水', at: 22, sk: 9, per: 6, say: (v) => `血少于四成时，伤害 +${v}%` }, p7: { n: '破势', at: 26, sk: 11, per: 10, say: (v) => `破招时伤害 +${v}%，大王多晕一会儿` }, p8: { n: '附刃', at: 30, sk: 12, per: 5, say: (v) => `刀带上一种属性，伤害 +${v}%`, el: 1 },
  wu: { n: '武神步', at: Infinity, sheet: 'wu_icon', cic: 0, base: 2.5, per: 1.5, say: (v) => `跑起来快 ${v}%，脚后拖着紫光` }, // 12-30：4、5.5、7、8.5、10%。只加跑步（core.js 的 sp），走路、出招、镇上都不加；脚后的光在 petal.js：一扇一扇紫色的，像拖着尾巴，夹几片小花瓣
}; Object.assign(PASSIVE, P2); /* 三套新的，开关在 pas2.js，没开以前哪个职业都学不到 */ export const pasV = (k, lv) => (lv > 0 ? Math.round(((PASSIVE[k].base || 0) + PASSIVE[k].per * lv) * 100) / 100 : 0); export const PAS_KEYS = Object.keys(PASSIVE); export const PAS_MAX = 5;
export const EL = { fire: { n: '火', c: '#ff8a3d', sk: 13 }, ice: { n: '冰', c: '#7fd3ff', sk: 12 }, light: { n: '光', c: '#ffe07a', sk: 14 }, dark: { n: '暗', c: '#c08bff', sk: 15 } };
// 一把武器什么脾气（12-31 起只管普攻，一下一下写在 wk.js 的 KIND；技能不看武器种类）。sword 是出发时送的那把，和 katana 同一种。这里只剩名字，三个职业的叫法在 cls.js；几个数只有术士还在用
export const WTYPE = { sword: { n: '太刀', aspd: 0, dmg: 1, reach: 1, stun: 0 }, katana: { n: '太刀', aspd: 12, dmg: 0.93, reach: 1.06, stun: 0 }, great: { n: '巨剑', aspd: -10, dmg: 1.16, reach: 1.16, stun: 5 }, mace: { n: '钝器', aspd: -4, dmg: 1.05, reach: 0.95, stun: 16 }, ext: { n: '光剑', aspd: 0, dmg: 1, reach: 1, stun: 0 } };
// 一趟六间：1 普通 2 普通（打完有两扇门）3 岔路那间（chest 宝箱 / elite 精英 / ore 矿石）4 普通 5 精英 6 大王；第 1、2、4 间里有一间藏着暗门（打破发光的罐子）
export const FORK = { chest: '宝箱', elite: '精英', ore: '矿石' };
