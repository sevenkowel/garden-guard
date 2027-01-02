// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, self, document, location, localStorage, requestAnimationFrame, cancelAnimationFrame, performance } from '../../dom/globals.js';
// 对战本身（runBattle）：小程序主包快满了，2026-12-07 从 battle.js 挪进分包 learn，进对战时才加载
// 卡组、开局界面、升级、植物分工这些别处也用的还在 battle.js
import { MOBS, MOB_BOSSES, MAP_BOSS, MAP_MOBS, ZARCH, lookFor, MOB_SKILL_OF, MOB_TRAIT_OF, MOB_AFFIX_OF, FOE_TUNE as FT0, eliteCount, rollAffixes } from '../../web/monsters.js';
import { foeBadge, FOE_TUNE2 } from './foetext.js';
import { arrangeRush, pressureStats, wavePressure } from './arena-pressure.js';
const FT = { ...FT0, ...FOE_TUNE2 };
import { initFeel, advance, hitFeel, pose, deathPose, tintOf, shadowAt, footPad, footMid, headPad, drawBent, DIE_MS } from '../../web/feel.js';
import { PLANTS, ZTYPES, BATTLE, LAB } from '../../web/data.js';
import * as S from '../../web/store.js';
import { plantVector, ztypeVector, PLANT_ART, uiIcon, skinCanvas, drawSkinned, skinFxOf, shotFrame, GO_FX, GO_TILT, isV3, v3Ready, v3Fx, v3Kid, isCharSkin, isDarkSkin, skin2Url, BREATH_R, morphB, AWAKEN_IMG, AWAKEN2, AWAKEN4, awakenUrl, poseB, FXF } from '../../web/art.js';
import { ultName, AW_ART } from './ult-info.js';
import { sfx, startBgm, shakeK } from '../../web/sound.js';
import { toast, esc, confirmBox, openCard } from '../../web/app.js';
import { makeParticles } from '../../web/scene.js';
import './mv-text.js'; // 12-20 新招式说明
import { drawHpBar } from './hpbar.js';
import { isMini, snapUrl } from '../../web/platform.js';
import { BATTLE_MAPS, DUAL, mapOf } from '../../web/maps.js';
import { GEO } from './map-geo.js';
import { ELEMENTS, elementsOf, specialOf, deckBonds, NUT_KID } from '../../web/traits.js';
import { runQuiz, learnQuiz, gameSprintQ } from '../../web/study.js';
import { plantLine, skinSays, bossLine, mobLine, talk, drawTalk, talkBox } from './lines.js';
import { FX4, FX4_ONE, FX4_CORE } from '../../web/redraw.js';
import { arenaBossPose, bossPoseUrls, downPose } from '../../web/boss-pose.js';
import { soon, later, gotAll, BASE_HEARTS, ROLES, roleOf, roleText, peaStyle, iceBreath, flowerFa, emptyMod, addMod, milestones, milestoneMod, extraHearts, BG_ASPECT, EL_FX, elShot, elHit, waveList, XP_OF, BAL, levelNeed, SPRITE_DIR, FOE_FX, sprite, fxAt, fxLive, fxN, plantSpriteName, BOSS_SPRITE, zombieSpriteName, plantArt, spriteDone, svgImage, openBattle, cannonSkin, cskinIcon, awTrial } from '../../web/battle.js';
import { initMush } from './arena-mush.js';
import { initFlower } from './arena-flower.js';
import { initMoves } from './arena-moves.js';
import { initKids } from './arena-kids.js';
import { initFoeDraw } from './arena-foedraw.js';
import { foePosed, foeUrls, turnUrls, turnAt, turnMs, turnWalk, spread, plantUrls, mouthAt, still, foePose, foeDown, plantPose, skinPose, plantMood, ownSplash } from './foe-pose.js';
import { initUlt } from './arena-ult.js';
import { sampleArt, sampleLine } from './skin-samples.js';
import { initSkin } from './arena-skin.js';
import { initCannon } from './arena-cannon.js';
import { initPick } from './arena-pick.js';
import { initEnd } from './arena-end.js'; import { roundRect } from '../../web/round-rect.js';

// ---------- 局内特技（12-13）：升级选能力时，除了「更疼」「更快」，每类植物有自己的几样特技，每样能练 3 级 ----------
// 练满（3/3）的植物：身后一圈转动的金光、头上 MAX、打中冒金星，伤害再 +15%；练满那一下全场横幅 + 金色冲击波
// mod(n)：练到第 n 级时加上的数值（倍数相乘、次数相加、其余取最大，见下面 applyTrait）；desc 写给孩子看，12 个字左右
export const TRAIT_MAX = 3;
const TRAIT_FOCUS = 2.5; // 12-15：练过的特技再出现的权重倍数
const TR = (key, name, ic, desc, mod, last) => ({ key, name, ic, desc, mod, last });
// 12-15 巨大化：每类植物一样「变大」的特技，练一级植物自己大一圈、子弹也跟着大（GIANT_GROW / GIANT_SHOT），练满（3/3）巨大化
// 以前大豌豆只是偶尔一发大一点的豆子，练 1 级、练 3 级看着差不多；孩子要的是一眼看得出来、越练越夸张
// 12-19：练满以后接着练（max+1、+2 …）也接着变大，不再停在 3 级：每多一级再大一截，越往后加得越少，最多到 top
const GIANT_MAXLV = 15;
const giantTab = (base, top) => Array.from({ length: GIANT_MAXLV + 1 }, (_, i) => (i < base.length ? base[i] : base[3] + (top - base[3]) * (1 - 0.8 ** (i - 3))));
export const GIANT_GROW = giantTab([1, 1.18, 1.38, 1.75], 2.55);
export const GIANT_SHOT = giantTab([1, 1.45, 1.9, 2.7], 3.9);
// 12-18：特殊打法（追踪火箭、竹笋钻地、流星、龙火、回旋镖、雷球、旋风、电弧）和爆炸圈跟着巨大化变大；这些图本来就大，放大得比子弹少一点
const GIANT_FX = giantTab([1, 1.3, 1.6, 2.1], 3);
const GIANT_BOOM = giantTab([1, 1.15, 1.3, 1.5], 2);
const KID_GROW = giantTab([1, 1.15, 1.3, 1.55], 2.1); // 坚果派出来的小兵
// 12-19 用户：第 3 版地图植物、地图整体等比缩小了，巨大化也跟着收一点。每级多出来的那截 ×k（第 3 版 0.75，旧地图 1）；每局开打时按地图重算
const GIANT_BASE = [GIANT_GROW, GIANT_SHOT, GIANT_FX, GIANT_BOOM, KID_GROW].map((t) => [...t]);
let GIANT_K = 1;
function giantShrink(k) { GIANT_K = k; [GIANT_GROW, GIANT_SHOT, GIANT_FX, GIANT_BOOM, KID_GROW].forEach((t, j) => GIANT_BASE[j].forEach((v, i) => { t[i] = 1 + (v - 1) * k; })); }
const giant = (extra) => (n) => ({ giant: Math.min(GIANT_MAXLV, n), ...extra(n) }); // 12-16 练过 3 级还能接着练；12-19 样子也接着变大（以前停在 3 级）
const lvOf3 = (arr) => (n) => {
  if (n <= arr.length) return arr[n - 1];
  const a = arr[arr.length - 1]; const b = arr[arr.length - 2] || a; const m = n - arr.length;
  return Object.fromEntries(Object.entries(a).map(([k, v]) => [k, +(v + (v - (b[k] ?? 0)) * m).toFixed(3)])); // 12-16：不封顶
};
export const RUN_TRAITS = {
  pea: [
    TR('multi', '多发', 'crit', '每次多发 1 枚豌豆', () => ({ multi: 1 })),
    TR('pierce', '穿透', 'range', '豌豆多打穿 1 只', () => ({ pierce: 1 })),
    TR('big', '大豌豆', 'critdmg', '自己变大，常发巨型豌豆', giant(() => ({ big: 1 })), '巨大化！巨型豌豆一路打穿'),
    TR('boss', 'Boss 克星', 'atk', '打 Boss 伤害 +25%', () => ({ boss: 1.25 })),
  ],
  nut: [
    TR('count', '多派一个', 'def', '同时多派 1 个小坚果', () => ({ multi: 1 })),
    TR('kidSpd', '飞毛腿', 'spd', '小坚果跑得快 30%', () => ({ kidSpd: 1.3 })),
    TR('kidAtk', '更凶', 'atk', '每下 +25%，出手快 20%', () => ({ dmg: 1.25, kidAtk: 1.2 })),
    TR('wallHp', '更结实', 'hp', '小坚果血量 +35%', () => ({ wallHp: 1.35 })),
    TR('regen', '出兵更快', 'heal', '派兵快 30%', () => ({ regen: 1.3 })),
    TR('giant', '巨坚果', 'hp', '变大，小坚果也变大更结实', giant((n) => ({ wallHp: 1.25, ...(n >= 3 ? { bounceWall: 1 } : {}) })), '巨大化！小坚果把怪物撞回去'),
  ],
  mushroom: [
    TR('range', '范围更大', 'range', '攻击范围 +20%', () => ({ range: 1.2 })),
    TR('dot', '毒孢子', 'crit', '打到的中毒，一直掉血', lvOf3([{ dot: 0.3 }, { dot: 0.5 }, { dot: 0.8 }])),
    TR('vuln', '破甲', 'critdmg', '打到的怪物挨打 +8%', () => ({ vuln: 0.08 })),
    TR('stun', '震晕', 'dodge', '打到的怪物停一下', lvOf3([{ stun: 250 }, { stun: 400 }, { stun: 600 }])),
    TR('giant', '巨型蘑菇', 'range', '变大，范围 +12%', giant((n) => ({ range: 1.12, ...(n >= 3 ? { stun: 500 } : {}) })), '巨大化！每下都把怪物震晕'),
  ],
  flower: [
    TR('faUp', '本事更强', 'crit', '这朵花自己的本事更强、放得更勤', () => ({ faUp: 1 })),
    TR('range', '光环更大', 'aura', '光环范围 +15%', () => ({ range: 1.15 })),
    TR('reso', '共鸣', 'critdmg', '光环里的植物一起多打一下', () => ({ reso: 1 })),
    TR('guard', '花瓣守护', 'def', '光环里的植物不怕被冻住、弄睡', () => ({ guard: 1 })),
    TR('giant', '巨花', 'aura', '变大，光环更大、本事更强', giant(() => ({ range: 1.1, faUp: 0.5 })), '巨大化！光环罩住一大片'),
  ],
  // 12-17 激光豆（太阳豌豆、银河豌豆……）：本来就打得快，不练多发 / 穿透，练分叉、变粗、灼烧、聚焦
  laser: [
    TR('fork', '分叉', 'range', '激光打中后分叉，打旁边的怪物', () => ({ fork: 1 })),
    TR('thick', '变粗', 'critdmg', '激光粗四成，伤害 +10%', () => ({ thick: 1 })),
    TR('lburn', '灼烧', 'crit', '激光扫过的怪物着火', () => ({ lburn: 1 })),
    TR('focus', '聚焦', 'atk', '一直照一只，越照越疼', () => ({ focus: 1 })),
    TR('boss', 'Boss 克星', 'atk', '打 Boss 伤害 +25%', () => ({ boss: 1.25 })),
    TR('big', '巨激光', 'critdmg', '自己变大，常放一道超粗激光', giant(() => ({ big: 1 })), '巨大化！超粗激光一路扫过去'),
  ],
  // 12-17 连锁电豆（学霸豆、礼貌豆、定时豆）：以前用豌豆那一套（穿透对电弧没用、多发看不出来），换成电自己的
  chain: [
    TR('hops', '多跳', 'range', '电弧多跳 1 只怪物', () => ({ bounce: 1 })),
    TR('conduct', '导电', 'critdmg', '跳过去的电更强', () => ({ cfall: 1 })),
    TR('stun', '电麻', 'dodge', '电到的怪物麻一下', lvOf3([{ stun: 200 }, { stun: 350 }, { stun: 500 }])),
    TR('thunder', '落雷', 'crit', '隔几下从天上劈一道雷', () => ({ thunder: 1 })),
    TR('boss', 'Boss 克星', 'atk', '打 Boss 伤害 +25%', () => ({ boss: 1.25 })),
    TR('giant', '巨电豆', 'critdmg', '变大，电得更疼', giant((n) => ({ dmg: 1.12, ...(n >= 3 ? { bounce: 2 } : {}) })), '巨大化！一道电弧连满一串'),
  ],
  // 2026 圣诞限定极品平安果：扔苹果弹射 + 每波护家（appleGuard）
  apple: [
    TR('bounce', '多弹一只', 'range', '苹果多弹 1 只怪物', () => ({ bounce: 1 })),
    TR('smile', '笑得更久', 'crit', '砸中的笑晕久 0.25 秒', () => ({ smile: 1 })),
    TR('pguard', '平安护盾', 'def', '每波多挡 1 只到家的怪物', () => ({ pguard: 1 })),
    TR('giant', '大苹果', 'critdmg', '变大，苹果伤害 +25%', giant(() => ({ dmg: 1.25 })), '巨大化！扔出去的是金苹果'),
  ],
  star: [
    TR('bounce', '多弹', 'range', '多弹 1 只怪物', () => ({ bounce: 1 })),
    TR('ramp', '越弹越疼', 'critdmg', '每弹一次伤害 +15%', () => ({ ramp: 0.15 })),
    TR('fly', '打飞的', 'atk', '打飞行怪物 ×1.5', () => ({ fly: 1.5 })),
    TR('multi', '多发', 'crit', '每次多发 1 枚', () => ({ multi: 1 })),
    TR('giant', '巨星镖', 'critdmg', '变大，星星镖伤害 +20%', giant(() => ({ dmg: 1.2 })), '巨大化！星星镖大得像月亮'),
  ],
  dragon: [
    TR('dot', '烧伤', 'crit', '被喷到的一直掉血', lvOf3([{ dot: 0.4 }, { dot: 0.7 }, { dot: 1 }])),
    TR('range', '喷得更远', 'range', '喷的范围 +15%', () => ({ range: 1.15 })),
    TR('vuln', '烤软', 'critdmg', '被喷到的挨打 +8%', () => ({ vuln: 0.08 })),
    TR('boss', 'Boss 克星', 'atk', '打 Boss 伤害 +25%', () => ({ boss: 1.25 })),
    TR('giant', '巨龙', 'range', '变大，喷得更远更疼', giant(() => ({ range: 1.1, dmg: 1.12 })), '巨大化！一口火喷满一片'),
  ],
  rocket: [
    TR('splash', '炸得更大', 'range', '爆炸范围 +20%', () => ({ splash: 1.2 })),
    TR('boss', 'Boss 克星', 'atk', '打 Boss 伤害 +25%', () => ({ boss: 1.25 })),
    TR('after', '余波', 'critdmg', '炸完原地再炸一次', lvOf3([{ after: 0.3 }, { after: 0.5 }, { after: 0.7 }])),
    TR('multi', '多发', 'crit', '每次多发 1 枚', () => ({ multi: 1 })),
    TR('giant', '巨型炮弹', 'range', '变大，炸得更大更疼', giant(() => ({ splash: 1.12, dmg: 1.12 })), '巨大化！炮弹大得吓人'),
  ],
  corn: [
    TR('splash', '炸得更大', 'range', '爆炸范围 +20%', () => ({ splash: 1.2 })),
    TR('stun', '黄油', 'dodge', '打中的怪物被粘住', lvOf3([{ stun: 400 }, { stun: 700 }, { stun: 1000 }])),
    TR('boss', 'Boss 克星', 'atk', '打 Boss 伤害 +25%', () => ({ boss: 1.25 })),
    TR('multi', '多发', 'crit', '每次多发 1 枚', () => ({ multi: 1 })),
    TR('giant', '巨型炮弹', 'range', '变大，炸得更大更疼', giant(() => ({ splash: 1.12, dmg: 1.12 })), '巨大化！炮弹大得吓人'),
  ],
  cherry: [
    TR('splash', '炸得更大', 'range', '爆炸范围 +20%', () => ({ splash: 1.2 })),
    TR('after', '余波', 'critdmg', '炸完原地再炸一次', lvOf3([{ after: 0.3 }, { after: 0.5 }, { after: 0.7 }])),
    TR('stun', '炸晕', 'dodge', '炸到的怪物停住', lvOf3([{ stun: 400 }, { stun: 700 }, { stun: 1000 }])),
    TR('rate', '装弹更快', 'spd', '炸得更勤 +20%', () => ({ rate: 1.2 })),
    TR('giant', '巨型炮弹', 'range', '变大，炸得更大更疼', giant(() => ({ splash: 1.12, dmg: 1.12 })), '巨大化！炮弹大得吓人'),
  ],
  spring: [
    TR('knock', '弹得更远', 'range', '把怪物弹回去更远', () => ({ knock: 1.25 })),
    TR('targets', '一次多弹', 'crit', '一次多弹 1 只', () => ({ targets: 1 })),
    TR('stun', '弹晕', 'dodge', '弹到的怪物停一下', lvOf3([{ stun: 250 }, { stun: 400 }, { stun: 600 }])),
    TR('vuln', '破甲', 'critdmg', '弹到的怪物挨打 +8%', () => ({ vuln: 0.08 })),
    TR('giant', '巨弹簧', 'range', '变大，弹得更远', giant(() => ({ knock: 1.15, range: 1.08 })), '巨大化！一弹弹回老远'),
  ],
};
// 12-17 光环花的「本事更强」「巨花」：说明里写出这朵花自己的本事（孩子看不懂「本事更强」是什么）
const FA_UP = { haste: '加速更多', shield: '套得更快', heart: '攒得更快', crit: '暴击更常出', crown: '伤害加得更多', twin: '多打一下更勤',
  reach: '打得更远', zap: '电得更勤', frost: '冻得更勤', goo: '更滑、走得更慢', love: '更勤、迷得更久', company: '每株加得更多',
  clock: '响得更勤', photo: '拍得更勤', smile: '挨打更疼', rainbow: '火冰电更厉害', growth: '能长得更大', dawn: '照到的挨打更疼',
  sunbeam: '砸得更勤更疼', happy: '经验更多', master: '来得更勤', midas: '金块溅得更疼',
  bubble: '泡泡更勤、摔得更疼', fluff: '吹得更勤更远', whirl: '刮得更勤、甩得更远', nap: '睡得更久', portal: '传得更勤更远', rewind: '倒得更勤更远', vine: '缠得更勤更久', lens: '烤得更疼' };
export function traitDesc(key, t) {
  if (roleOf(key) !== ROLES.flower || (t.key !== 'faUp' && t.key !== 'giant')) return t.desc;
  const fa = flowerFa(key); const nm = roleText(key).name;
  return t.key === 'faUp' ? `「${nm}」${FA_UP[fa] || '更强'}` : `变大，光环和「${nm}」都更强`;
}
// 12-19 冰晶龙喷的是寒气：特技一样，名字别写「烧伤」「烤软」（掉血本来就不算火，见 z.dot 的 fire）
const ICE_DRAGON_TR = { dot: ['冻伤', '被喷到的冻得一直掉血'], vuln: ['冻脆', '被喷到的挨打 +8%'], giant: ['巨龙', '变大，喷得更远更疼', '巨大化！一口寒气喷满一片'] };
let iceDragonTr = null;
export const traitsOf = (key) => {
  const body = PLANT_ART[key]?.body;
  if (body === 'dragon' && iceBreath(key)) {
    return (iceDragonTr ||= RUN_TRAITS.dragon.map((t) => { const x = ICE_DRAGON_TR[t.key]; return x ? { ...t, name: x[0], desc: x[1], last: x[2] || t.last } : t; }));
  }
  if (key === 'peace_apple') return RUN_TRAITS.apple;
  return (peaStyle(key) === 'laser' ? RUN_TRAITS.laser : peaStyle(key) === 'chain' ? RUN_TRAITS.chain : RUN_TRAITS[body]) || RUN_TRAITS.pea;
};
// 12-13 撑杆跳：一共多少毫秒；vaultPose(t) t 从 0 到 1
// 0～0.2 插杆蹲下（压扁、往前倾）；0.2～0.8 撑起来飞过去（弧线，先后仰再往前栽）；0.8～1 落地压扁弹回来
// dy 往上多少（按图大小）、rot 往前倾、shadow 影子大小、move 这时走完了几成
const VAULT_MS = 760;
const FLY_H = 0.13; // 12-19 会飞的离地多高（以前 0.08，看着和地上走的差不多）：影子留在地上、更小
const SPR_K = 0.96; // 12-19 植物、怪物整体缩小到 88%（射程不变）；12-20 孩子说太小，放回 96%
const LASER_COL = { galaxy_pea: '140,120,255', star_pea: '120,230,255', sun_pea: '255,205,60', solar_pea: '255,170,40' }; // 12-19 激光按植物上色
const TRAMP_MS = 1500; const TR_GRAB = 0.2; const TR_LAUNCH = 0.5; // 蹦床草：抓 → 在蹦床上蹦 → 弹飞
const TURN_MS = 280; const TURN_1 = 160; // 怪转身多长时间：中间有正面那张的；没有正面、直接换边的要快一点
function vaultPose(t) {
  if (t < 0.2) { const a = t / 0.2; return { dy: 0, sx: 1 + 0.1 * a, sy: 1 - 0.15 * a, rot: 0.18 * a, shadow: 1, move: 0 }; }
  if (t < 0.8) {
    const a = (t - 0.2) / 0.6; const arc = Math.sin(a * Math.PI);
    return { dy: -arc * 0.95, sx: 0.94 + 0.06 * (1 - arc), sy: 1.08 - 0.08 * (1 - arc), rot: -0.35 + a * 0.9, shadow: 1 - arc * 0.65, move: a * a * (3 - 2 * a) };
  }
  const a = (t - 0.8) / 0.2;
  return { dy: 0, sx: 1 + 0.14 * Math.sin((1 - a) * Math.PI / 2), sy: 1 - 0.18 * Math.sin((1 - a) * Math.PI / 2), rot: 0.2 * (1 - a), shadow: 1, move: 1 };
}
const TR_MUL = new Set(['dmg', 'rate', 'range', 'splash', 'knock', 'boss', 'fly', 'wallHp', 'regen', 'auraDmg', 'kidSpd', 'kidAtk']);
const TR_ADD = new Set(['multi', 'pierce', 'bounce', 'targets', 'haste', 'vuln', 'ramp', 'auraVuln', 'faUp', 'reso', 'guard', 'fork', 'thick', 'lburn', 'focus', 'cfall', 'thunder', 'smile', 'pguard']);
export function applyTraitMod(md, mod) {
  for (const [k, v] of Object.entries(mod)) {
    if (k === 'big') md.big = md.big ? Math.max(1, md.big - 1) : 5; // 每几发一发大豌豆：越练越勤（5 → 4 → 3 → 2 → 每发都是）
    else if (TR_MUL.has(k)) md[k] = (md[k] ?? 1) * v;
    else if (TR_ADD.has(k)) md[k] = (md[k] || 0) + v;
    else md[k] = Math.max(md[k] || 0, v);
  }
  return md;
}

// 12-12 蘑菇招式、花光环的特效图（/sprites/battle/），图没加载好时各处退回程序画的样子
const FX_1216 = ['fa_tornado', 'honey_puddle', 'popcorn', 'popcorn_burst', 'petal_whirl', 'fruit_apple', 'fruit_orange', 'fruit_lime', 'pineapple_bomb', 'mini_rocket', 'candy_scatter', 'dirt_mound', 'nut_wings', 'route_arrow', 'gold_shatter', 'camera_flash', 'xp_bubble', 'alarm_ring', 'charm_hearts'].map((k) => `fx_${k}`); // 12-17 坚果小兵 4 张
const MF_IMGS = ['sweep', 'spray', 'pizza', 'sauce', 'rune', 'wave', 'note', 'lamp', 'bolt', 'paint', 'gear', 'crack'].map((k) => `fx_mf_${k}`)
  .concat(['sun', 'power', 'goo', 'heart', 'crit', 'reach', 'zap', 'frost'].map((k) => `fx_aura_${k}`));
// 花光环的颜色：[主色, rgb, 连线芯色]（battle.js 的 flowerAura 定哪朵花是哪种）
const AURA_COL = { sun: ['#ffd54f', '255,214,80', '#fff6c2'], power: ['#ff7043', '255,120,70', '#ffe0b2'], goo: ['#ffca28', '255,200,60', '#fffde7'], heart: ['#f48fb1', '255,140,180', '#fff0f5'],
  crit: ['#ff5252', '255,90,80', '#ffe0e0'], reach: ['#66bb6a', '110,200,110', '#e8f5e9'], zap: ['#b388ff', '180,140,255', '#f3e5ff'], frost: ['#4fc3f7', '90,200,250', '#e1f5fe'] };
// 12-17 光环里的波纹：按花的本事（battle.js 的 flowerFa）分 4 种，没写的是 grow（从圆心往外扩）
const AURA_WAVE = { clock: 'sound', zap: 'sound', smile: 'sound', photo: 'sound', frost: 'sea', goo: 'sea', shield: 'sea', love: 'sea', heart: 'sea',
  crown: 'spin', twin: 'spin', master: 'spin', rainbow: 'spin', crit: 'spin', company: 'spin' };
// 哪种光环借别的图（12-25 起 8 种都有自己的贴地光了，空着）
const AURA_IMG = {};

const AW2_BIG = 1.32; // 新觉醒图在坑里画多大（普通植物是 1）
export function runBattle({ deck, st, coop: co = null, progress = null, demo: DEMO = null, sample = null, onEnd = null }) {
  if (/[?&]nosync/.test(location.search) && window.__balOverride) Object.assign(BAL, window.__balOverride);
  const d0 = S.derive();
  const night = st.night;
  const TRIAL = co || DEMO ? null : awTrial(d0); // 今天体验觉醒的那张
  // 试衣只影响本局演示，不动存档。样品演示看普攻和主题技能，觉醒演示保持原样。
  const fitting = DEMO && sample?.plant === DEMO ? sample : null;
  const isAwake = (k) => !fitting && (k === DEMO || k === TRIAL || !!d0.awakened?.has(k));
  const spriteOf = (k) => fitting && k === DEMO ? sampleArt(fitting) : plantSpriteName(k);
  const hard = co ? co.room.hard : st.hard;
  const TIER = co ? 0 : st.tier || 0; // 挑战等级（store.js 的 battleTier）：血量已经算进 hard，这里再多出一点精英
  // 今天的地图：合作局两个人用房主那边的（房间里记着），单人局用自己今天的
  const tMap = /[?&]nosync/.test(location.search) && BATTLE_MAPS[window.__map] ? window.__map : null; // 测试：指定地图
  const mapKey = tMap || (BATTLE_MAPS[co?.room.map] ? co.room.map : BATTLE_MAPS[st.map] ? st.map : 'meadow');
  const MAP = { ...mapOf(mapKey), ...(GEO[mapKey] || GEO.meadow) };
  giantShrink((MAP.scale || 1) < 1 ? 0.75 : 1);
  // 这张图的 Boss 样子（地下城 Boss，夜袭是怪物皇帝）；这局遇到的主题怪记下来，收藏页的图鉴会点亮
  const bossInfo = MOB_BOSSES[MAP_BOSS[st.night && !co ? 'night' : mapKey]] || null;
  const seenLooks = new Set(); const seenBoss = new Set(); const mobKills = {}; // 12-13：这一局每种怪打倒了几只（图鉴的打倒记录）
  // 12-17 今日规则：每天换一条，和地图的「每周特色」叠在一起（规则 8 天一轮、地图 7 天一轮，每周的搭配都不一样）。
  // 合作局不加（两边的数值要一样）；测试模式 window.__rule = 'fest' 能指定
  const DAY_RULES = [
    { key: 'fest', name: '怪物节', desc: '怪物多一半，但每只都更脆', count: 1.5, hp: 0.65 },
    { key: 'tank', name: '大块头日', desc: '怪物少一些，但每只都更耐打', count: 0.7, hp: 1.5 },
    { key: 'wind', name: '疾风日', desc: '怪物走快 15%，经验多 25%', zSpeed: 1.15, xp: 1.25 },
    { key: 'elite', name: '精英日', desc: '精英多一倍，打倒精英经验翻倍', elite: 2, eliteXp: 2 },
    { key: 'sky', name: '天空日', desc: '飞来的怪物多，经验多 15%', sky: 0.3, xp: 1.15 },
    { key: 'bounce', name: '弹弹日', desc: '把怪物打回去，飞得更远', knock: 1.5 },
    { key: 'sun', name: '阳光日', desc: '口算炮、阳光冲击冷却快 30%', skillCd: 0.7 },
    { key: 'far', name: '远望日', desc: '植物射程 +12%，怪物走快一点', range: 1.12, zSpeed: 1.08 },
  ];
  const testRule = /[?&]nosync/.test(location.search) && window.__rule;
  const RULE = DEMO || testRule === 'none' || (co && !testRule) ? null : DAY_RULES.find((r) => r.key === testRule)
    || DAY_RULES[Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5) % DAY_RULES.length];
  const MOD = { ...(MAP.mod || {}) };
  if (RULE) for (const k of ['zSpeed', 'xp', 'range', 'skillCd', 'knock']) if (RULE[k]) MOD[k] = (MOD[k] || 1) * RULE[k];
  // 12-17 波次花样：第 2 波起（Boss 波除外）一半机会这一波换个样子，上一波守住时就预告；开波时横幅
  const WAVE_THEMES = [
    { key: 'sky', bn: 'bn_w_sky', from: 2, name: '天上来的多！', tip: '带上能打天上的', col: '#81d4fa', sky: 0.55 },
    { key: 'rush', bn: 'bn_w_rush', from: 2, name: '快跑的一大群！', tip: '数量多、血薄、跑得快', col: '#ffb74d', count: 1.5, hp: 0.6, gap: 0.55, spd: 1.15 },
    { key: 'tank', bn: 'bn_w_tank', from: 3, name: '大块头慢慢来', tip: '只只皮厚', col: '#bcaaa4', count: 0.6, hp: 1.7, spd: 0.85, types: ['bucket', 'cone'] },
    { key: 'elite', bn: 'bn_w_elite', from: 4, name: '精英小队！', tip: '只只都是精英', col: '#ffd54f', count: 0.6, elite: true },
  ];
  let wTheme = null; let nextTheme = null;
  const killLog = []; let comboShown = 0; let slowRealUntil = 0; let hitStopUntil = 0; let fxK = 1; let dtAvg = 17; // fxK：手机画得慢时少画碎片（1 → 0.4）。 连杀、打倒 Boss 的慢动作
  let waveHearts = 0; let perfectN = 0; // 这一波开始时的心（一只没漏 = 完美守住）
  const rollTheme = (n) => (n >= 2 && n !== 5 && n !== BATTLE.waves && Math.random() < 0.5 ? (() => { const l = WAVE_THEMES.filter((t) => n >= t.from); return l[Math.floor(Math.random() * l.length)]; })() : null);
  const NP = MAP.paths.length; // 几条路（双路图是 2）
  // 合作局的心是两个人共用的（服务器上那一份）
  const HEARTS = co ? co.room.maxHearts : BASE_HEARTS + extraHearts(deck, d0);
  let hearts = co ? Math.min(co.room.hearts || HEARTS, HEARTS) : HEARTS;
  let pressure = 0; let farthest = 0;
  let boost = pressureStats(0);
  let wave = 0; // 正在打第几波
  let appleUsed = 0; // 这一波平安果已经挡了几只
  const appleGuard = () => appleUsed < slots.filter((q) => q.plant?.key === 'peace_apple').length * (2 + (modOf('peace_apple').pguard || 0));
  let cleared = 0; // 守住了几波
  let movesLeft = 2; // 12-17 中途挪植物：每局 2 次（点植物看详情里的「挪个地方」）
  let forkNext = false; let dareWave = 0; // 12-17 波间二选一：第 3、6、9 波守住后「开新坑」或「接受挑战」（下一波精英多、守住经验翻倍）
  let goldNext = false; // 第 5 波 Boss 倒下：下一次选卡是「金色升级」（练过的特技里挑一个直接 +1 级）
  let finished = false;
  let paused = true;
  let speed = 1;
  // 数值模拟（只在 ?nosync 测试模式、设了 window.__auto 时）：自动选卡、自动种在覆盖路最多的坑、高速跑，结果放 window.__autoResult
  const AUTO = /[?&]nosync/.test(location.search) && window.__auto ? window.__auto : null;
  if (AUTO) speed = AUTO.speed || 8;
  let level = 1;
  let xp = 0;
  let pendingPicks = DEMO ? 0 : 1 + st.bonusPicks + (MOD.bonusPicks || 0); // 开局：至少种 1 株，再加今天的开局加成（和地图特色）
  let refreshLeft = BATTLE.refresh;
  let raf = 0;
  let lastSpawn = 0;
  let spawnN = 0; // 双路：第几只（轮流分到两条路）
  let queue = []; let rush = null;
  let breakUntil = 0;
  let skillReady = 0;
  const SKILL_CD = 30000 * (MOD.skillCd || 1);
  let started = false; // 开局选完、真正开始打以后才算用掉这一局

  // ---- 兄弟合作：共用的心和 Boss、两边一起开下一波、送卡（co 为空就是单人局） ----
  const link = co?.link || null;
  let coopSolo = false; // 对方掉线 / 退出以后：剩下的自己守
  const coopOn = () => !!co && !coopSolo;
  let giftsLeft = co ? BATTLE.coopGifts : 0;
  const giftQueue = []; // 对方送来、还没收下的卡
  let gifting = null;
  let giftPlanting = false;
  const myBossDmg = {}; // 自己这边对第几波 Boss 一共打了多少
  const mateBossDmg = (w) => Object.entries(link?.state.boss?.[w]?.dmg || {}).reduce((a, [k, v]) => a + (k === link.kid ? 0 : v), 0);
  let waitTxt = '';
  let dangerWarned = -1e9;

  // 12-20：坑开局全开，种哪个坑孩子自己挑（以前开局 4 个、空坑种满才能选别的）。能种几株还是由升级次数和 gardenK（种越多怪物越厚）管着
  const slots = MAP.slots.map(([x, y], i) => ({ i, x, y, open: true, plant: null }));
  // 每种植物的强化（同一种植物种几株都一起变强）
  const mods = {};
  const modOf = (k) => (mods[k] ||= emptyMod());
  const glOf = (p) => (p && modOf(p.key).giant) || 0; // 巨大化等级 0～15（3 级以后是练满接着练）
  // 卡片等级里程碑：开局就加上
  for (const k of deck) {
    const lv = d0.plantLevels[k] || 1;
    for (const ms of milestones(k)) if (lv >= ms.lv) addMod(modOf(k), milestoneMod(k, ms, d0));
  }
  // 专属绝招（traits.js）：每种植物加一次；合作局对方送来的卡种下时再加
  const specialDone = new Set();
  const ensureSpecial = (k) => { if (specialDone.has(k)) return; specialDone.add(k); const sp = specialOf(k); if (sp) addMod(modOf(k), sp.mod); };
  for (const k of deck) ensureSpecial(k);
  // 闪光版（实验室第三期，2026-12-11）：伤害 +5%
  for (const k of deck) if (d0.lab?.shiny?.has(k)) addMod(modOf(k), { dmg: LAB.shiny.dmg });
  // 卡组羁绊（traits.js）：开局按卡组算好；能直接写成强化的写进 mods，其余在打中怪物时生效（BOND.xxx）
  const bondList = deckBonds(deck).filter((b) => b.on);
  const BOND = Object.fromEntries(bondList.map((b) => [b.key, true]));
  {
    const info = bondList[0]?.info;
    for (const k of deck) {
      const body = PLANT_ART[k]?.body;
      if (BOND.bounce && body === 'star') addMod(modOf(k), { bounce: 1 });
      if (BOND.artillery && ['rocket', 'corn', 'cherry'].includes(body)) addMod(modOf(k), { splash: 1.25 });
      if (BOND.grass && ['普通', '稀有'].includes(PLANTS[k]?.rarity)) addMod(modOf(k), { dmg: 1.2 });
      if (BOND.family && info?.families.some((f) => f.result === k || f.need.includes(k))) addMod(modOf(k), { dmg: 1.2 });
    }
  }
  const bondXp = BOND.grass ? 1.25 : 1;
  const killsBy = {}; // 卡牌战绩：每种植物这局打倒了几只
  const dmgBy = {}; // 每种植物这局打出去的伤害（打死时多出来的不算，2026-12-07）
  const leaked = { walk: 0, fly: 0, boss: 0 }; // 走到家门口的：结算时给建议用
  // 藤蔓墙（坚果种下时在身边的路上长出来）：{ p, pi, t（在路上的位置，占全长的比例）, hp, max, down（坏了，到这个时间再长）}
  const kids = []; // 坚果派出来的小坚果（12-12 晚：代替藤蔓墙）
  const rolls = []; // 12-16 滚坚果：沿路滚过去的大坚果
  const runMulti = {}; // 局内选的「多发」：每种植物最多 2 次（里程碑给的不算）
  const runTr = {}; // 12-13 局内特技：{ 植物: { 特技: 练到几级 } }
  const runMax = {}; // 练满的特技：{ 植物: Set }
  let allRate = 1;

  document.body.dataset.exercising = '1';
  const root = document.createElement('div');
  root.className = `arena battle-arena${night ? ' night' : ''}${co ? ' coop' : ''}`;
  root.innerHTML = `
    <div class="arena-top">
      <button class="cp-back top-back ic" id="bt-quit" aria-label="退出">${uiIcon('back', 40)}</button>
      <span class="bt-ico">${uiIcon(co ? 'friends' : night ? 'moon' : 'sword', 28)}</span>
      <div class="arena-title"><div class="bt-tname" style="font-weight:900;font-size:18px">${co ? '一起守园' : night ? '夜袭局' : '每日对战'}<small class="bt-mapname">${esc(MAP.name)}</small></div><div class="bt-wave" style="font-size:14px" id="bt-wave"></div></div>
      ${co ? `<div class="bt-mate" id="bt-mate">${plantArt(co.mateAvatar, 30)}<span><b>${esc(co.mateName)}</b><small id="bt-mate-s">准备中</small></span></div>` : ''}
      <span class="spacer"></span>
      <div class="hearts" id="bt-hearts"></div>
    </div>
    <div class="arena-main">
      <canvas class="game"></canvas>
      <img class="bt-snap" id="bt-snap" data-fill="1" alt="" hidden>
      <div class="arena-cue" id="bt-cue" hidden></div>
      <div class="arena-overlay" id="bt-overlay" hidden></div>
    </div>
    <div class="bt-bar">
      <div class="bt-lv"><span class="bt-orbw"><img class="bt-orb" src="${SPRITE_DIR}ui_xp_orb_v2.webp" alt=""><b id="bt-lv">1</b></span><div class="bt-xp"><i id="bt-xp"></i></div></div>
      <button class="btn small ghost" id="bt-repick" hidden>← 换一张卡</button>
      <button class="bt-rb" id="bt-speed" aria-label="倍速"><img class="bt-rb-bg" src="/sprites/ui/bt_q_btn_v2.webp" alt=""><img class="bt-rb-ic" src="/sprites/ui/st_spd_v2.webp" alt=""><b class="bt-rb-tag" id="bt-speed-n">×1</b></button>
      <button class="bt-rb" id="bt-water" aria-label="花园喷泉" hidden><img class="bt-rb-bg" src="/sprites/ui/bt_q_btn_v2.webp" alt=""><img class="bt-rb-ic" src="/sprites/ui/btn_fountain.webp" alt=""><i class="bt-rb-cd"></i><b class="bt-rb-tag" hidden></b></button>
      <button class="bt-rb" id="bt-calc" aria-label="口算炮"><img class="bt-rb-bg" src="/sprites/ui/bt_q_btn_v2.webp" alt=""><img class="bt-rb-ic" src="${cskinIcon(cannonSkin()[0])}" alt=""><i class="bt-rb-cd"></i><b class="bt-rb-tag" hidden></b></button>
      <button class="bt-rb" id="bt-skill" aria-label="阳光冲击"><img class="bt-rb-bg" src="/sprites/ui/bt_q_btn_v2.webp" alt=""><img class="bt-rb-ic" src="/sprites/ui/btn_sun.webp" alt=""><i class="bt-rb-cd"></i><b class="bt-rb-tag" hidden></b></button>
    </div>`;
  // 先滚回页面顶上：战场是固定在屏幕上的，页面还停在首页滚下去的位置时，小程序里点战场的位置会整体偏下（点上面的坑选中下面的坑）
  window.scrollTo(0, 0);
  document.body.append(root);
  if (document.querySelector('.modal-bg')) root.style.visibility = 'hidden'; // 出战页还开着：摆好再露（reveal）
  document.body.style.overflow = 'hidden';
  const $ = (s) => root.querySelector(s);
  const canvas = $('canvas.game');
  const ctx = canvas.getContext('2d');
  const cue = $('#bt-cue');
  const overlay = $('#bt-overlay');
  const snap = $('#bt-snap');

  const setCue = (text, kind = 'small') => { cue.hidden = !text; cue.textContent = text || ''; cue.className = `arena-cue ${kind}`; };
  // 12-20 晚：顶上的木牌（第 N 波…）一直在最上面，不再按植物位置往下挪
  const drawHearts = () => { $('#bt-hearts').innerHTML = Array.from({ length: HEARTS }, (_, i) => `<img class="bt-heart ${i < hearts ? 'on' : ''}" src="${SPRITE_DIR}ui_heart.webp" width="26" height="26" alt="">`).join(''); };
  const drawWave = () => {
    // 窄屏最多还有七颗心。Boss 已有入场横幅，强攻时木牌优先显示波次和档位。
    const label = pressure ? `强攻${pressure}` : TIER ? `挑战${TIER}级` : '';
    const boss = wave === 5 || wave === 10;
    const progress = label ? `${wave}波 ${label}` : `第 ${wave} / ${BATTLE.waves} 波${boss ? ' · Boss' : ''}`;
    $('#bt-wave').textContent = wave ? progress : '准备开局';
  };
  const drawXp = () => {
    $('#bt-lv').textContent = String(level);
    $('#bt-xp').style.width = `${Math.min(100, Math.round((xp / levelNeed(level)) * 100))}%`;
  };
  // 底栏右边三个圆按钮（2026-12-11 改版：以前是带字的按钮，字数一变宽度就变，左边经验条跟着闪）：宽度固定，只有图标；
  // 冷却时从上往下盖一层暗色（剩多少盖多少）+ 中间写秒数；口算炮连对时角上写 ×几；能用时轻轻发光
  // 每帧都会调：只有变了才改，小程序里改一次就要重画一次
  const rbKey = {};
  const drawRb = (el, left, total, tag, off) => {
    const pct = left > 0 ? Math.min(100, Math.round(((left * 1000) / total) * 100)) : 0;
    const k = `${left}|${tag}|${off}`;
    if (rbKey[el.id] === k) return;
    rbKey[el.id] = k;
    el.disabled = off;
    el.classList.toggle('ready', !off);
    el.classList.toggle('cd', left > 0);
    // 12-17：阴影是一块和圆面一样大的圆盘，按剩下的冷却从上往下盖一截（以前按高度拉长，冷却长时盖出圆外变成方块）
    el.querySelector('.bt-rb-cd').style.background = pct ? `linear-gradient(to bottom, rgba(30, 15, 0, .55) ${pct}%, rgba(30, 15, 0, 0) ${pct}%)` : 'none';
    const t = el.querySelector('.bt-rb-tag');
    const txt = left > 0 ? String(left) : tag;
    t.hidden = !txt; t.textContent = txt;
    t.className = `bt-rb-tag${left > 0 ? ' sec' : ''}`;
  };
  let skillEl = null; let calcEl = null;
  // 花园喷泉（12-25，工坊做好了才有）：一局一次，把路上的怪都冲回去一截。合作局、试放大招没有
  let waterEl = null; let waterUsed = false; const hasWater = (d0.works.has('fountain') || d0.testAll) && !co && !DEMO; if (hasWater) sprite('fx_wash');
  const washBack = () => {
    waterUsed = true; let n = 0; sfx.freeze(); fx.shake(6, 400);
    for (const z of zombies) { if (z.dead || !seen(z)) continue; const [x, y] = zPos(z); booms.push({ kind: 'fx_wash', x, y: y + unit * 0.03, r: unit * 0.17, t: 0, dur: 760, foot: true }); fx.burst(x, y - unit * 0.05, '#e1f5fe', 12, 0.7); const L = lenOf(z); const was = z.dist; z.dist = Math.max(Math.min(z.dist, L * 0.12), z.dist - (z.boss ? 0.07 : 0.24) * L); for (const v of [z.vault, z.dig]) if (v) { v.d0 = Math.max(0, v.d0 - was + z.dist); v.d1 = Math.max(0, v.d1 - was + z.dist); } /* 跳到半空的，落点也往回挪 */ n++; }
    return n;
  };
  const drawSkill = (now) => {
    // 按钮元素存下来：每帧查两次选择器，小程序里要遍历整棵树
    const b = skillEl?.isConnected ? skillEl : (skillEl = $('#bt-skill'));
    const left = Math.max(0, Math.ceil((skillReady - now) / 1000));
    drawRb(b, left, SKILL_CD, '', left > 0 || paused || !started);
    if (hasWater) { const f = waterEl?.isConnected ? waterEl : (waterEl = $('#bt-water')); drawRb(f, 0, 1, waterUsed ? '用过' : '', waterUsed || paused || !started); }
    const c = calcEl?.isConnected ? calcEl : (calcEl = $('#bt-calc'));
    const cl = Math.max(0, Math.ceil((calcReady - now) / 1000));
    drawRb(c, cl, calcCd, calcStreak > 1 ? `×${calcStreak}` : '', cl > 0 || paused || !started);
  };
  // 口算炮台（2026-12-08 学习加强第 4 步）：点一下出一道自己年级的口算，第一次就算对开一炮，打最前面的怪物（连对越多越疼）；
  // 算错了炮台冷却久一点。会算才打得好，不算也能玩（不是门槛）
  let calcReady = 0; let calcStreak = 0; let calcCd = 8000; let calcHitN = 0; // calcHitN：这局口算炮打中几次（记进对战记录，累计解锁炮台皮肤）
  // 口算炮台皮肤（12-13）：经典 / 水 / 火 / 冰雾 / 激光 / 轰炸机群；图名、炸开的颜色按皮肤换
  const CSK = cannonSkin()[0];
  const CIMG = CSK === 'classic' ? { base: 'skill_cannon_base_v2', barrel: 'skill_cannon_barrel_v2', shot: 'skill_cannon_ball', boom: 'fx_cannon_boom' }
    : { base: `cskin_${CSK}_base`, barrel: `cskin_${CSK}_barrel`, shot: CSK === 'bomber' ? 'cskin_bomber_bomb' : `cskin_${CSK}_shot`, boom: CSK === 'bomber' ? 'fx_cannon_boom' : `cskin_${CSK}_boom`, plane: 'cskin_bomber_plane' };
  const CCOL = { classic: ['#ffcc80', '255,200,120', '#ffb74d'], water: ['#b3e5fc', '150,215,255', '#4fc3f7'], fire: ['#ffab91', '255,140,60', '#ff7043'],
    frost: ['#e1f5fe', '200,235,255', '#b3e5fc'], laser: ['#b2ebf2', '120,240,255', '#4dd0e1'], bomber: ['#ffcc80', '255,200,120', '#ffb74d'] }[CSK];
  const CALC = { cdHit: 8000, cdMiss: 20000, perStreak: 0.5, maxStreak: 5 };

  // ---- 画布尺寸：底图按高度铺满、水平居中（手机上两边被裁掉，平板上两边补草地）；fx0 / fw 是底图在画布上的左边和宽度 ----
  let w = 0; let h = 0; let fx0 = 0; let fw = 0; let unit = 0; let runit = 0; let fy0 = 0; let cvDpr = 1; let cvH = 0; let paths = []; // paths[i]：{ pts, segs, len }
  let bg = null;
  let bgFromImage = false;
  const openAt = performance.now(); const BG_WAIT = 8000; let bgAt = 0; // 底图出来时淡入 0.3 秒（开局前就到了的不淡入）
  // 12-15：进对战时出战页（弹框）先别关，等底图、坑的图都好了、第一次选卡面板（小程序里连同垫着的战场截图）摆好了再关
  //（以前先关弹框：花园首页露一帧 → 深绿底上冒出一个个坑 → 底图淡入 → 选卡时画布换截图又黑一下）。最多等 5 秒
  let revealed = false; let readyRes = null;
  const ready = new Promise((r) => { readyRes = r; });
  // 弹框背景是半透明的：战场摆好前先藏着（只是看不见，尺寸照算），免得在出战页四周透出来
  const reveal = () => { if (revealed) return; revealed = true; root.style.visibility = ''; readyRes(); };
  setTimeout(reveal, 7000);
  // 底图：夜里有专门的夜景图就用（只有林间小道有），没有就用白天的图盖一层夜色
  const bgName = night && MAP.nightBg ? MAP.nightBg : MAP.bg;
  const tintNight = night && !MAP.nightBg;
  const sideName = MAP.side || `${bgName}_side`; let sideIn = false; const SIDE_OV = 60; // 宽屏两边的风景
  const ASP = MAP.aspect || BG_ASPECT; // 12-19 第 3 版地图 9:16 竖版（maps.js 的 aspect），第 2 版 3:4
  // 这张图上路和坑位占的左右范围（0～1，留出路宽、植物半个身子的边）
  const contentX = () => {
    let x0 = 1; let x1 = 0;
    for (const pp of MAP.paths) for (const [x] of pp) { x0 = Math.min(x0, x - 0.045); x1 = Math.max(x1, x + 0.045); }
    for (const [x] of MAP.slots || []) { x0 = Math.min(x0, x - 0.06); x1 = Math.max(x1, x + 0.06); }
    return [Math.max(0, x0), Math.min(1, x1)];
  };
  const resize = () => {
    // 12-16：量画布外面那层（.arena-main，画布铺满它，一样大）。小程序里出战页还开着时画布不画（canvasCovered），
    // 画布自己量不到、一直是「整屏」的估计值：开局截图按整屏高画、塞进真实战场里被压扁，弹框一关画布量到真尺寸，地图又缩回去（闪一下）
    const r = (canvas.parentNode || canvas).getBoundingClientRect();
    // 12-19 夜：以前最多按 2 倍像素画，3 倍屏的手机整张画面被拉大 1.5 倍发虚；现在跟屏幕走（最多 3 倍），只是总像素太多时不再往上加（平板照旧 2 倍）
    // 12-25：上限 260 万 → 350 万。大屏 3 倍手机（宽 390 以上）原来只画到 2.7～2.97 倍，整张画面被拉大一点点，全都发虚；现在和屏幕一点对一点
    const raw = window.devicePixelRatio || 1;
    const dpr = Math.max(Math.min(2, raw), Math.min(3, raw, Math.sqrt(3.5e6 / Math.max(1, r.width * r.height))));
    canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr));
    // 12-19：手机竖屏（比底图窄）以前按高度铺满、左右各裁掉一截；现在按宽度铺、整张图都看得见，上下各空一条（drawBars 补上）。
    //   战场自己的坐标还是从 0 开始：h 是底图高，画的时候整体往下挪 fy0，点按的时候减回去
    // 12-19 晚：上下空条看着浪费、地图也没变大 → 改成上下铺满，左右只裁两边的树（路和坑位一定留在屏幕里）。
    //   每张图的路、坑位只占中间一段（最宽的海滩 0.12～0.84），手机竖屏铺满高度后能看到的宽度约 0.73，基本都放得下；
    //   放不下就按「刚好放下」缩一点，上下剩的一小条还是 drawBars 补
    w = r.width; const fullH = r.height;
    if (w / fullH < ASP) {
      const [cx0, cx1] = contentX();
      h = Math.max(w / ASP, Math.min(fullH, w / (ASP * (cx1 - cx0))));
      fy0 = Math.round((fullH - h) / 2); h = fullH - fy0 * 2;
      fw = h * ASP;
      fx0 = Math.min(0, Math.max(w - fw, w / 2 - ((cx0 + cx1) / 2) * fw)); // 对准路和坑位的中间，不露出底图外面
    } else { fy0 = 0; h = fullH; fw = h * ASP; fx0 = (w - fw) / 2; }
    cvDpr = dpr; cvH = fullH;
    ctx.setTransform(dpr, 0, 0, dpr, 0, fy0 * dpr);
    // 尺寸单位只跟底图高度走：手机、平板上射程和路的比例一样，难度一样
    // 12-19 SPR_K：植物、怪物（连带溅射这些）再小一圈，地图显得宽；射程用 runit，不跟着小，打得到的路段不变
    const sk = (/[?&]nosync/.test(location.search) && window.__sprK) || SPR_K; // 测试模式可以临时换，跑模拟对比
    unit = h * 0.55 * (MAP.scale || 1) * sk; runit = unit / sk; // scale：新地图（路更长）植物、怪物、射程整体缩小
    paths = MAP.paths.map((pp) => {
      const pts = smoothPath(pp.map(([x, y]) => [fx0 + x * fw, y * h]), unit);
      const segs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
      return { pts, segs, len: segs.reduce((a, b) => a + b, 0) };
    });
    bg = paintField();
  };
  // 12-17：地图里的路线点是描出来的，在路中间左右抖，怪物、小兵、出兵箭头跟着拐来拐去。
  // 先按等间距重新取点，再前后平均两遍抹顺（两头不动；弯道半径远大于平均的范围，弯只往里收一两个像素）
  function smoothPath(raw, u) {
    if (raw.length < 3) return raw;
    const step = Math.max(2, u * 0.012); const out = [raw[0]];
    let carry = 0;
    for (let i = 1; i < raw.length; i++) {
      const [ax, ay] = raw[i - 1]; const [bx, by] = raw[i]; const sl = Math.hypot(bx - ax, by - ay);
      let t = step - carry;
      while (t <= sl) { out.push([ax + (bx - ax) * t / sl, ay + (by - ay) * t / sl]); t += step; }
      carry = sl - (t - step);
    }
    out.push(raw[raw.length - 1]);
    let cur = out; const k = Math.max(2, Math.round(u * 0.05 / step));
    for (let pass = 0; pass < 2; pass++) {
      const nx = cur.map((p, i) => {
        if (i === 0 || i === cur.length - 1) return p;
        const r = Math.min(k, i, cur.length - 1 - i); let sx = 0; let sy = 0;
        for (let j = i - r; j <= i + r; j++) { sx += cur[j][0]; sy += cur[j][1]; }
        return [sx / (2 * r + 1), sy / (2 * r + 1)];
      });
      cur = nx;
    }
    return cur;
  }
  // 坑的位置：手机竖屏地图左右被裁掉一截时，靠边的坑往里收，植物不被屏幕边切掉一半（第 18 轮）
  const slotXY = (s) => { const m = unit * 0.16 * 0.72; return [Math.min(w - m, Math.max(m, fx0 + s.x * fw)), s.y * h]; };
  // 第 pi 条路上走了 dist 的位置
  const posAt = (dist, pi = 0) => {
    const { pts, segs } = paths[pi];
    let d = Math.max(0, dist);
    for (let i = 0; i < segs.length; i++) {
      if (d <= segs[i] || i === segs.length - 1) {
        const t = segs[i] ? Math.min(1, d / segs[i]) : 0;
        const a = pts[i]; const b = pts[i + 1];
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      }
      d -= segs[i];
    }
    return pts[pts.length - 1];
  };
  const lenOf = (z) => paths[z.pi || 0].len;

  // ---- 背景：有底图就用底图；底图还没出 / 还没加载好 / 加载失败，按这张地图的颜色画草地 + 土路 + 小木屋（沿同一条路）。画一次存起来 ----
  // 夜里（没有专门的夜景图时）在上面盖一层夜色、加月亮和萤火虫
  function paintField() {
    if (!(w > 0 && h > 0)) return null;
    const dpr = cvDpr || 1;
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    let seed = 7;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    const img = sprite(bgName);
    // 12-15：底图还没解码好时先不画顶替的草地和路（手机上第一次进来先闪一张画的地图、再换成底图），
    // 只留深绿底色；底图坏了 / 8 秒还没好才画顶替的
    if (!img && performance.now() - openAt < BG_WAIT) return null;
    if (img && !bgFromImage) bgAt = revealed ? performance.now() : -1e9;
    bgFromImage = !!img;
    const nightOld = night && !tintNight; // 林间小道的夜景图（底图没加载好时用原来的夜晚颜色）
    if (img) {
      // 12-25 平板 / 电脑（比底图宽）：两边接画好的风景 <底图>_side（左右各半张，scripts/battle-sides.py），整个战场铺满；
      // 还没加载好时先铺底图缩小再拉大的颜色。比 2.4:1 还宽的屏，风景照镜子再接一段
      const sd = fx0 > 0 ? sprite(sideName) : null; sideIn = !!sd;
      if (sd) {
        // 每半张靠地图那边多出 SIDE_OV 像素、边是透明的，盖在地图边上，接缝看不出来
        const sw = sd.width / 2 - SIDE_OV; const dw = h * sw / sd.height; const ov = h * SIDE_OV / sd.height;
        c.drawImage(img, fx0, 0, fw, h);
        for (const rt of [0, 1]) c.drawImage(sd, rt ? sw + SIDE_OV : 0, 0, sw + SIDE_OV, sd.height, rt ? fx0 + fw - ov : fx0 - dw, 0, dw + ov, h);
        for (let i = 1; i * dw < fx0; i++) for (const rt of [0, 1]) {
          const x = rt ? fx0 + fw + i * dw : fx0 - (i + 1) * dw;
          c.save(); if (i % 2) { c.translate(2 * x + dw, 0); c.scale(-1, 1); } c.drawImage(sd, rt * (sw + SIDE_OV * 2), 0, sw, sd.height, x - 0.5, 0, dw + 1, h); c.restore();
        }
      } else if (fx0 > 0) {
        c.fillStyle = nightOld ? '#1d3a2d' : MAP.ground[1]; c.fillRect(0, 0, w, h);
        const t = document.createElement('canvas'); t.width = 8; t.height = 14; t.getContext('2d').drawImage(img, 0, 0, 8, 14);
        c.imageSmoothingEnabled = true; c.drawImage(t, 0, 0, w, h);
      }
      if (!sd) c.drawImage(img, fx0, 0, fw, h);
    } else {
      const g = c.createLinearGradient(0, 0, 0, h);
      if (nightOld) { g.addColorStop(0, '#1c3a2a'); g.addColorStop(1, '#2f5a36'); } else { g.addColorStop(0, MAP.ground[0]); g.addColorStop(1, MAP.ground[1]); }
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      // 地面上的小草和小花（按位置固定）；雪地、沙滩换成小点
      const flat = MAP.decor === 'snow' || MAP.decor === 'beach';
      for (let i = 0; i < 140; i++) {
        const x = rnd() * w; const y = rnd() * h;
        c.strokeStyle = flat ? 'rgba(0,0,0,.06)' : nightOld ? 'rgba(0,0,0,.18)' : 'rgba(0,0,0,.1)'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x - 2, y - 7); c.moveTo(x + 3, y); c.lineTo(x + 4, y - 6); c.stroke();
        if (rnd() < 0.18) { c.fillStyle = nightOld ? 'rgba(255,245,157,.5)' : ['#fff59d', '#f8bbd0', '#ffffff'][Math.floor(rnd() * 3)]; c.beginPath(); c.arc(rnd() * w, rnd() * h, 3, 0, Math.PI * 2); c.fill(); }
      }
      // 小河（只有一座桥：桥画在路上面）
      if (MAP.river) { c.fillStyle = '#5aaae6'; c.fillRect(0, MAP.river[0] * h, w, (MAP.river[1] - MAP.river[0]) * h); }
      // 最上面：怪物出来的地方（海边是海，别的是树林）
      if (MAP.decor === 'beach') { c.fillStyle = '#46aadc'; c.fillRect(0, 0, w, h * 0.06); }
      else {
        const tree = { snow: '#7fa59a', mushroom: '#2f4f45', orchard: '#7a8a2e' }[MAP.decor] || (nightOld ? '#173222' : '#3f8a3a');
        for (let i = 0; i < 9; i++) {
          const x = fx0 + (i / 8) * fw; const r = unit * (0.07 + (i % 3) * 0.015);
          c.fillStyle = tree; c.beginPath(); c.arc(x, r * 0.4, r, 0, Math.PI * 2); c.fill();
        }
      }
      // 土路：先画深色的边，再画浅色的路面（每条路都画）
      const road = (width, color) => {
        c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round';
        for (const p of paths) { c.beginPath(); p.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
      };
      road(unit * 0.15, nightOld ? '#4b3a26' : MAP.road[0]);
      road(unit * 0.12, nightOld ? '#7a6343' : MAP.road[1]);
      // 桥：河和路交叉的地方铺木板
      if (MAP.river) {
        for (let pi = 0; pi < NP; pi++) {
          for (let dd = 0; dd < paths[pi].len; dd += unit * 0.03) {
            const [x, y] = posAt(dd, pi);
            if (y < MAP.river[0] * h - 6 || y > MAP.river[1] * h + 6) continue;
            c.fillStyle = '#a7743f'; c.fillRect(x - unit * 0.085, y - unit * 0.012, unit * 0.17, unit * 0.022);
            c.fillStyle = '#6b4423'; c.fillRect(x - unit * 0.085, y + unit * 0.01, unit * 0.17, 2);
          }
        }
      }
      // 路面上的小石子
      for (let pi = 0; pi < NP; pi++) {
        for (let dd = 0; dd < paths[pi].len; dd += unit * 0.09) {
          const [x, y] = posAt(dd, pi);
          c.fillStyle = nightOld ? 'rgba(0,0,0,.2)' : 'rgba(120,80,40,.25)';
          c.beginPath(); c.arc(x + (rnd() - 0.5) * unit * 0.07, y + (rnd() - 0.5) * unit * 0.05, 2 + rnd() * 2, 0, Math.PI * 2); c.fill();
        }
      }
      // 最下面的家：小木屋的门
      const hx = fx0 + fw * 0.5; const hy = h - unit * 0.02; const hw = unit * 0.34;
      c.fillStyle = '#8d5a32'; c.strokeStyle = '#3e2410'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(hx - hw / 2, hy); c.lineTo(hx - hw / 2, hy - hw * 0.42); c.lineTo(hx, hy - hw * 0.72); c.lineTo(hx + hw / 2, hy - hw * 0.42); c.lineTo(hx + hw / 2, hy); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = night ? '#ffd56b' : '#5d3a1e'; c.fillRect(hx - hw * 0.12, hy - hw * 0.36, hw * 0.24, hw * 0.36);
      c.fillStyle = MAP.decor === 'snow' ? '#f4f8fb' : MAP.decor === 'mushroom' ? '#d8433b' : '#c0392b';
      c.beginPath(); c.moveTo(hx - hw * 0.6, hy - hw * 0.4); c.lineTo(hx, hy - hw * 0.8); c.lineTo(hx + hw * 0.6, hy - hw * 0.4); c.closePath(); c.fill(); c.stroke();
    }
    if (tintNight) {
      // 夜色：整张盖一层深蓝（月光蘑菇林本来就暗，盖浅一点）
      c.fillStyle = MAP.decor === 'mushroom' ? 'rgba(10,20,60,.22)' : 'rgba(12,22,70,.38)';
      c.fillRect(0, 0, w, h);
    }
    if (night && (tintNight || !img)) {
      // 夜里：月光 + 萤火虫。底图是从上往下看的地面，角落画个月亮圆盘像个白点（12-12 雪地夜袭局），
      // 所以有底图时只从右上角洒一片淡淡的月光；底图没加载好、用画的草地顶替时才画月亮
      if (img) {
        const mx = fx0 + fw; const mr = Math.max(fw, h) * 0.75;
        try {
          const g = c.createRadialGradient(mx, 0, 0, mx, 0, mr);
          g.addColorStop(0, 'rgba(210,225,255,.30)'); g.addColorStop(0.45, 'rgba(190,210,255,.10)'); g.addColorStop(1, 'rgba(190,210,255,0)');
          c.fillStyle = g; c.fillRect(0, 0, w, h);
        } catch { /* 画不了渐变就不要月光 */ }
      } else {
        c.fillStyle = '#fff8d6'; c.beginPath(); c.arc(fx0 + fw * 0.86, unit * 0.12, unit * 0.06, 0, Math.PI * 2); c.fill();
      }
      for (let i = 0; i < 18; i++) { c.fillStyle = 'rgba(255,240,140,.7)'; c.beginPath(); c.arc(rnd() * w, rnd() * h, 2, 0, Math.PI * 2); c.fill(); }
    }
    return cv;
  }
  resize();
  window.addEventListener('resize', resize);
  // 小程序：第一次真正量到尺寸（页面发 resize）之前，尺寸是估计的：开局截图等量到再拍
  let measured = !isMini;
  const onMeasured = () => { measured = true; };
  window.addEventListener('resize', onMeasured);

  // ---- 图片 ----
  for (const n of ['home_crack', 'home_plank', 'fx_poof', 'fx_fire', 'emo_dizzy', 'emo_sweat', 'fx_el_light_hit', 'fx_sun_hit', 'fx_el_fire_hit']) sprite(n); // 12-17 家挨打、小表情：开局先加载好，第一下就有
  const plantImgs = {};
  const plantImg = (k) => (plantImgs[k] ||= svgImage(plantVector(k, 160, false, S.skinOf(k)))); // 新图没加载好时的矢量图
  const zImgs = {};
  const zImg = (t) => (zImgs[t] ||= svgImage(ztypeVector(t === 'BOSS' ? 'giant' : t, 160)));
  // 皮肤：装饰皮肤的各层（skinCanvas）、这株植物用哪一套攻击特效；送来的新植物第一次用到时再算
  const skinInfo = {}; const MOUTH2 = { fire_pea: [0.09, 0.39], dragon_fire: [0.27, 0.415] }; // 穿着皮肤喷火的：嘴在哪（离中线、离脚底，占图的几成）
  const plantSkin = (k) => (skinInfo[k] ||= (() => {
    const style = fitting && k === DEMO ? fitting : S.wardrobe.get(S.skinOf(k));
    if (style) {
      const p2 = sampleArt(style, true); sprite(p2);
      sprite(`fx_${style.key}_shot`); sprite(`fx_${style.key}_hit`);
      return { sk: style.key, v3: true, one: true, rigid: true, p2, vfx: style.key, style };
    }
    const sk = S.skinOf(k);
    const fxk = skinFxOf(sk); const v3 = isV3(sk); const vfx = v3 ? v3Fx(sk) : null; const kid = v3 ? v3Kid(sk) : null;
    if (v3) { if (v3Ready(sk)) { if (vfx) { sprite(`fx_${vfx}_shot`); sprite(`fx_${vfx}_hit`); } if (kid) { sprite(`${kid}.webp`); sprite(`${kid}_b.webp`); } }
      const vb = skin2Url(k, sk, 'breath') || poseB(plantSpriteName(k)); if (vb) sprite(vb);
      return { sk, v3: true, one: true /* 两张同一个比例画的，大小按平时那张算 */, vfx, kid, layers: null, fx: null, roleIc: null, rigid: true, dark: false, p1: null, p2: vb }; } // 12-26 新皮肤
    if (fxk) { sprite(`fx_${fxk}_shot`); sprite(`fx_${fxk}_hit`); }
    const body = ROLES[PLANT_ART[k]?.body] ? PLANT_ART[k].body : 'pea';
    const mb = morphB(k, sk); const p2 = mb || skin2Url(k, sk, 'breath'); const p1 = !mb && p2 && skin2Url(k, sk, 'charge'); if (p2) sprite(p2); if (p1) sprite(p1); // 保留植物本身的皮肤：平时、蓄力、出手三张；变身皮肤（mb）没有蓄力那张
    const roleIc = isCharSkin(sk) && !p2 ? `/sprites/icons/skill_${body}.webp` : null;
    if (roleIc) sprite(roleIc);
    return { sk, layers: skinCanvas(k, sk), one: !!mb, fx: p2 && !mb && elementsOf(k).some((e) => e !== 'none') ? null : fxk, roleIc, /* 有属性的植物弹道用它自己的（火焰豆还是喷火，不换成整个系列共用的蓝气弹）；没属性的用这个系列的 */ mth: MOUTH2[k], rigid: !!mb || isCharSkin(sk), dark: isDarkSkin(sk) && (!p2 || !!mb), p1, p2 };
  })());
  // 觉醒的样子：穿着皮肤（孩子选了露皮肤）就不换觉醒立绘
  // 新觉醒图有两个姿势：刚出手的 0.36 秒、放大招时用出招那张，其余用平时那张；pose 指定就用指定的
  // 大嘴、藤蔓还伸在外面：人停在那个样子（n 不写就是出手那格），不收回去、不转身，脖子根才接得住。画的时候每帧叫一声，不叫就自己松开
  const hold = (p, n = 3) => { if (p) { p.holdTo = clock + 60; p.holdN = n; } }; const held = (p) => clock < (p.holdTo ?? -1e9);
  const awBusy = (p) => held(p) || clock - (p.kick ?? -1e9) < 360 || !!p.stream /* 一直在喷：嘴就一直张着 */ || ults.some((u) => u.p === p && u.t > -300 && u.t < u.dur - 300);
  // 快出手了没有（0～1）：蓄力要赶在子弹飞出去之前，出手那一下正好是出招的样子
  const JET_V = 0.0015; // 喷出去的火每毫秒走多少 unit（和豆子差不多快）
  // 嘴在哪（离坑中心多远）：穿红椒武士的按图上的嘴（画的时候记在 p.mouth）；觉醒的火龙头伸得远，从嘴边喷、不盖住脸；巨大化的跟着变大变高
  const mouthOf = (p, st) => { const mm = mouthXY(p); if (mm) { const [x0, y0] = slotXY(slots.find((q) => q.plant === p)); return [mm[0] - x0, mm[1] - y0]; } if (p.mouth && plantSkin(p.key).mth && !(p.awake && AWAKEN_IMG.has(p.key) && !plantSkin(p.key).sk)) return p.mouth; const g = GIANT_GROW[st.gl || 0]; return [(p.aimDir || 1) * unit * (st.hot ? 0.095 : 0.04) * g, unit * (0.077 - (st.hot ? 0.137 : 0.147) * g)]; };
  // 怪什么时候画出招图：扑咬往前扑的那半下（和 feel.js 的 pose 同一个 640 毫秒节奏）、放技能、Boss 蓄力 / 冲锋、撞到家门口
  const foeActing = (z) => { if (z.dead || clock < (z.stunUntil || 0) || clock < (z.frozeUntil || 0)) return false; if (z.chewing) return ((clock + (z.wob || 0) * 97) % 640) / 640 > 0.42; return clock - (z.castAt ?? -1e9) < 650 || clock < (z.rushUntil || 0) || clock < (z.holdUntil || 0) || (!!z.warnUntil && clock < z.warnUntil) || lenOf(z) - z.dist < unit * 0.09; };
  const windUp = (p) => (!p.stream && clock - (p.soonAt ?? -1e9) < 100 ? 1 : p.role === ROLES.nut ? (clock - (p.wuAt ?? -1e9) < 100 ? p.wuN : 0) : clock - (p.seen ?? -1e9) < 600 && clock - (p.kick ?? -1e9) > 300 ? Math.min(1, Math.max(0, ((clock - p.last) / statOf(p).rate - 0.55) / 0.35)) : 0);
  // 12-26 主题本事跟着穿着的皮肤走（觉醒后选了露觉醒的样子也照放）
  const themeInfo = {}; const themeOfPlant = (k) => (themeInfo[k] ??= (() => { const style = fitting && k === DEMO ? fitting : S.wardrobe.get(S.wornSkin(k));
    if (style) return { t: style.theme, sample: style, ready: true };
    const w = S.wornSkin(k); const t = w && S.findSkin(w)?.theme; if (!t) return false; const ready = v3Ready(w); if (ready) for (const f of ['', '_f0', '_f1', '_f2', '_f3']) sprite(`fx_theme_${t}${f}`); return { t, ready }; })());
  // 2027-01-01 一格格动作（foe-pose.js）：几张都下好了才用，没下好照旧用两张图的老样子
  const posed = new Map(); const allIn = (id, urls) => { if (posed.get(id) === true) return true; const L = urls(); if (!L.length) return false; let ok = true; for (const u of L) if (!sprite(u)) ok = false; posed.set(id, ok); return ok; };
  const foeIn = (z) => !z.boss && !z.look && !z.wisp && foePosed(z.type) && allIn(z.type, () => foeUrls(z.type));
  const turnSets = new Map(); // 转身那几张：全到齐了才用新转法，没到齐还是老转法
  const turnIn = (u) => { let s = turnSets.get(u); if (!s) { s = { L: turnUrls(u), ok: false }; turnSets.set(u, s); later(s.L, true); } return s.L.length && (s.ok ||= gotAll(s.L)) ? s.L : null; };
  // 转身（2027-01-01 主人定：不叠影、不像纸片翻面）：快出手前 0.24 秒才转，打完至少停 0.4 秒再转回来，怪在头顶脚下来回晃时不跟着扭；
  // 怪从头顶脚下走过（左右差不到 0.08）不转，刚转过的放宽到 0.12；怪快进射程时先转好（soon，两边都有怪要进来就不猜）；实在来不及的，出手那一格直接朝对（faceSnap），出手时间不变
  const TURN_P = 150;
  const coming = (z, px, py) => { const [x, y] = posAt(z.dist, z.pi || 0); const [x2, y2] = posAt(z.dist + unit * 0.02, z.pi || 0); return Math.hypot(x2 - px, y2 - py) < Math.hypot(x - px, y - py); }; // 正往这边走（走出去的不算）
  function aimAt(p, r, list, px, now, rate, soon = 0, mix = null) {
    if (held(p)) return;
    const far = (r.splash && !r.area && (list.find((z) => z.boss) || list.find((z) => z.fly))) || list.reduce((a, z) => (z.dist > a.dist ? z : a)); // 和挑目标同一个办法，不然会背对着打
    const dx = zPos(far)[0] - px; if (Math.abs(dx) <= unit * (now - (p.aimT ?? -1e9) < 400 ? 0.12 : 0.08)) return; const want = dx > 0 ? 1 : -1; if (want === (p.aimDir || -1)) return;
    const left = soon || Math.min(rate - (now - p.last), DUO_ALT.has(p.key) ? (DUO_MS[p.key] || 3200) - (now - (p.altT ?? now)) : 1e9); const rest = now - Math.max(p.kick ?? -1e9, p.aimT ?? -1e9);
    if (left > 0 && (left > 240 && !p.stream || rest < 400 || mix?.(want))) return; // 另一边也有怪：打谁要到出手那一刻才定，先不转，免得刚转过去又转回来
    p.aimDir = want; p.aimT = now; if (left <= TURN_P / 2) p.faceSnap = true;
  }
  // 这一刻朝哪边画（s：1 朝左、-1 朝右）、转了几成 u、身子压下去多少 dip；压到最低那一下换边
  function plantTurn(p, now) {
    const want = p.aimDir === 1 ? -1 : 1; p.faceS ??= want;
    if (want !== p.faceS) { p.faceS = want; p.turnAt = now - (p.faceSnap ? TURN_P / 2 : 0); p.turnSnap = !!p.faceSnap; } p.faceSnap = false;
    const u = Math.min(1, Math.max(0, (now - (p.turnAt ?? -1e9)) / TURN_P)); return { s: u < 0.5 ? -p.faceS : p.faceS, u, dip: u < 1 ? 1 - 0.08 * Math.sin(u * Math.PI) : 1, front: u > 0.3 && u < 0.7 && !p.turnSnap ? 0.5 : null };
  }
  // 蓄力慢慢进、慢慢退（约 0.14 秒）：怪刚走开、又走进来时，不会蹲下站起一下一下地跳
  const windE = (p) => { const v = windUp(p); const d = paused ? 0 : Math.min(60, clock - (p.wuT ?? clock)); p.wuT = clock; p.wuE = d ? (p.wuE || 0) + Math.max(-d / 140, Math.min(d / 140, v - (p.wuE || 0))) : p.wuE || 0; return p.wuE; };
  const TALL = { growth_flower: 1.12, tall_nut: 1.12 }; // 名字里有「高」的，比旁边高出一点点（只是画大一点，挡路、射程都不变）
  // 这株在别处露面时（派出去的小兵、分身、冲出去的那个）用哪张：since 出手过了多久，没出手就是平时那张；返回图和比平时那张宽多少
  const actPic = (p, since = -1) => {
    const b = sprOf(p.key); const base = b && sprite(b); const us = plantUrls(poseK(p.key, false)); let i = since < 0 || since >= 400 ? 0 : since < 120 ? 3 : since < 250 ? 4 : 5; if (i > 3 && p.awake && !plantSkin(p.key).sk) i = 0;
    const im = us.length && sprite(us[i]); return im ? { im, r: base ? im.width / base.width : 1, now: true } : base ? { im: base, r: 1 } : null;
  };
  // 小坚果兵：脚踩在 (0, 0)，sz 是身子多高；新图整张画（脚也露出来），老图只画身子
  const drawMini = (p, since, sz) => {
    const q = actPic(p, since); if (!q) return false; const W = sz / 0.8 * (q.now ? 0.94 : 1) * q.r; const im = crisp(q.im, W * (cvDpr || 1)); const iw = im.width; const ih = im.height || iw; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (q.now) ctx.drawImage(im, -W / 2, sz * 0.03 - W * 0.85, W, W); else ctx.drawImage(im, iw * 0.1, ih * 0.06, iw * 0.8, ih * 0.7, -sz / 2, -sz * 0.875, sz, sz * 0.875); // 512 方图：身子大约在 8%～76% 高，底下是土堆，不画
    return true;
  };
  const poseK = (k, awake) => { const sk = plantSkin(k).sk; return sk ? skinPose(sk, k, PLANT_ART[k]?.body || 'pea') : awake ? null : k; }; // 用哪一套六格：穿着皮肤的用皮肤的，没有的退回平时、出手两张
  const plantIn = (p) => { const k = poseK(p.key, p.awake); return !!k && allIn(`p_${k}`, () => plantUrls(k)); };
  // 出手那一格的嘴（炮口、手）在画面上哪儿：子弹、火、闪光都从这里出来（只管画，打不打得到还按原来的算）
  const AW_MOUTH = { cherry_pea: [0.06, 0.515], rainbow_pea: [0.02, 0.49], mecha_pea: [0.04, 0.57], rocket: [0.18, 0.14], space_rocket: [0.06, 0.78], archmage: [0.05, 0.63], bomb_nut: [0.08, 0.6], butter_sun: [0.03, 0.58], candy_castle: [0.08, 0.68], cherry: [0.06, 0.64], corn: [0.2, 0.22], cosmic_gatling: [0.04, 0.66], crown: [0.05, 0.46], dragon: [0.05, 0.54], dragon_fire: [0.2, 0.5], duo_haw_stick: [0.03, 0.67], duo_konjac: [0.05, 0.62], duo_kumquat: [0.1, 0.6], duo_lotus_root: [0.05, 0.44], duo_lychee: [0.11, 0.54], duo_mint: [0.17, 0.62], duo_passion: [0.27, 0.55], duo_pepper: [0.05, 0.635], duo_roast_yam: [0.2, 0.75], duo_snow_apple: [0.05, 0.58], duo_snow_pear: [0.05, 0.56], duo_wheat: [0.03, 0.63], fortress: [0.07, 0.55], fruit_cannon: [0.16, 0.17], gp_all: [0.15, 0.38], gp_bomb2: [0.24, 0.78], gp_bubble2: [0.05, 0.61], gp_match2: [0.05, 0.59], gp_mush2: [0.04, 0.53], gp_pac2: [0.2, 0.42], gp_plane2: [0.37, 0.64], gp_run2: [0.05, 0.51], gp_snow2: [0.17, 0.73], gp_tank2: [0.08, 0.33], grape_gatling: [0.09, 0.56], guardian: [0.02, 0.66], happy_home: [0.5, 0.62], ice_pea: [0.2, 0.58], ice_dragon: [0.07, 0.49], lava_coconut: [0.2, 0.68], masterpiece: [0.03, 0.67], midas: [0.08, 0.55], moon_flower: [0.05, 0.55], moon_rabbit: [0.07, 0.7], peace_apple: [0.1, 0.48], phoenix: [0.03, 0.77], pineapple_bomb: [0.08, 0.61], popcorn: [0.12, 0.51], popcorn_dragon: [0.095, 0.56], pumpkin_knight: [0.03, 0.6], sakura: [0.05, 0.57], shroom_castle: [0.15, 0.625], star_dragon: [0.19, 0.68], steam_pea: [0.1, 0.41], sun_god: [0.08, 0.42], thunder_phoenix: [0.17, 0.675], unicorn_grass: [0.04, 0.54], volcano_nut: [0.06, 0.58], wisdom_star: [0.27, 0.47] }; // 重画的觉醒：出手那张的炮口、拳头、嘴在哪
  // 刚出手的 0.16 秒：从嘴边、手里、扇尖飞出来，再并到原来的路线上，不从肚子里冒出来盖住脸（只管画，打中的时间、地方不变）
  // o 是这一颗自己（记着差多少），x y 是它这会儿该在的地方，t 是它的钟；回的是要挪多少。抛着飞的传 dur（一共飞多久）：整条弧线都从手边出发，不会往回并的时候又扫过脸
  const fromMouth = (o, p, x, y, t, dur, how) => { if (o.mt == null) { o.mt = t; const m = mouthXY(p); o.mz = m && Math.hypot(m[0] - x, m[1] - y) < Math.max(unit * 0.16, p.pz * 0.6) /* 觉醒的图宽，炮口伸得远 */ ? [m[0] - x, m[1] - y, x, y] : null; } const u = (t - o.mt) / (dur || (how === 'snow' ? 180 : 160)); if (!o.mz || u >= 1) return null; const k = (1 - Math.max(0, u)) ** (dur || how === 'snow' ? 1 : 2); const lag = how === 'sling' ? 0.6 * (1 - Math.max(0, u)) : 0; return [o.mz[0] * k - (x - o.mz[2]) * lag, o.mz[1] * k - (y - o.mz[3]) * lag]; };
  const mouthXY = (p) => { const s0 = p && slots[p.slotI ?? -1]; const sl = s0?.plant === p ? s0 : slots.find((q) => q.plant === p); const m = sl && (plantIn(p) ? mouthAt(poseK(p.key, p.awake)) : p.awake && AWAKEN4.has(p.key) && !plantSkin(p.key).sk && AW_MOUTH[p.key]); if (!m || !p.pz) return null; const [x, y] = slotXY(sl); return [x + (p.aimDir === 1 ? -1 : 1) * (m[0] - 0.5) * p.pz, y + unit * 0.16 * 0.48 + (m[1] - 0.85) * p.pz]; };
  // 重画的 9 株觉醒有四张：平时 a、蓄力 c、出手 b、收回 r；别的还是平时、出招两张
  const stopT = (p) => clock - (p.stopAt ?? -1e9); // 喷火、吐冰停了多久：停下来先收一下身子，不从张着嘴一下跳回平时
  const awPose = (p) => { const k = clock - (p.kick ?? -1e9); if (!AWAKEN4.has(p.key)) return awBusy(p) ? 'b' : 'a'; if (!!p.stream || held(p) || (k >= 0 && k < 210) || ults.some((u) => u.p === p && u.t > -300 && u.t < u.dur - 300)) return 'b'; return (k >= 0 && k < 480) || stopT(p) < 270 ? 'r' : windE(p) > 0.3 ? 'c' : 'a'; };
  const awImg = (p, pose = null) => { if (!p.awake || !AWAKEN_IMG.has(p.key) || plantSkin(p.key).sk) return null; const q = AWAKEN2.has(p.key) ? pose || awPose(p) : 'a'; return (q !== 'a' && sprite(awakenUrl(p.key, q))) || sprite(awakenUrl(p.key)); };
  const awPics = (k) => (isAwake(k) && AWAKEN_IMG.has(k) && !plantSkin(k).sk ? (AWAKEN2.has(k) ? [...(AWAKEN4.has(k) ? ['a', 'c', 'b', 'r'] : ['a', 'b']).map((q) => awakenUrl(k, q)), `/sprites/awaken/ult_${k === 'duo_snow_pear' ? 'duo_snow_pear2' : k}.webp`, ...(k === 'corn' ? ['/sprites/awaken/ult_corn_s2.webp', '/sprites/awaken/ult_butter.webp'] : [])] : [awakenUrl(k)]) : []);
  // 皮肤的子弹图、打中图：子弹、抛物线、新招式（arena-moves.js）都用它；没穿带特效的皮肤返回 null
  // age：飞了多久（毫秒），不写就当已经飞出去了；tilt：第 1 格要再转多少
  const skinShotOf = (p, age) => {
    const v = p && (plantSkin(p.key).vfx || plantSkin(p.key).fx); if (!v) return null;
    const f = shotFrame(v, clock, age); const im = sprite(`fx_${v}_shot_f${f}`) || sprite(`fx_${v}_shot`);
    return im ? { im, ar: im.height / im.width, hit: `fx_${v}_hit`, tilt: !f && GO_FX.has(v) ? GO_TILT : 0 } : null;
  };
  for (const k of deck) { plantImg(k); plantSkin(k); const sp = spriteOf(k); if (sp) { sprite(sp); if (!plantSkin(k).sk && poseB(sp)) sprite(poseB(sp)); } awPics(k).forEach((n) => sprite(n)); if (isAwake(k)) sprite(`/sprites/cards/aw_burst_${AW_ART[elementsOf(k).find((e) => e !== 'none')] || 'light'}_v2.webp`); }
  for (const n of [bgName, 'ui_heart', 'zombie_normal', 'zombie_cone', 'zombie_bucket', 'zombie_balloon', 'zombie_pole', 'zombie_bat', BOSS_SPRITE, 'slot_empty', 'slot_locked_v2', 'fx_pea_shot', 'fx_beanhit', 'fx_star_bolt', 'fx_explosion', 'fx_fire', 'fx_slow', 'fx_hit', 'fx_impact', 'fx_impact_crit', 'fx_ice_block',
    ...Object.values(CIMG), 'fx_muzzle_flash', 'fx_ground_ring', 'skill_sun_core', 'skill_sun_rays', 'fx_sun_beam', 'fx_sun_hit',
    ...Object.keys(EL_FX).flatMap((e) => [elShot(e), elHit(e)]), ...FOE_FX, ...(deck.includes('ice_pea') ? ['fx_icebean_shot', 'fx_icebean_shot_f0', 'fx_icebean_shot_f1', 'fx_icebean_hit', 'fx_icebean_hit_f0', 'fx_icebean_hit_f1'] : [])]) sprite(n);
  // 12-12 蘑菇招式、花光环的特效图
  for (const n of MF_IMGS) sprite(n);
  for (const n of ['plant', 'power', 'all']) sprite(`/sprites/ui/up_${n}_v2.webp`); // 三选一的卡面写在样式里，先下好，弹出来时不空白
  // 12-19 闪电图（strokeBolt）、蘑菇道具图、弹簧拳头：第一次用到时才加载会漏画第一下
  for (const n of ['fx_peace_apple', 'fx_apple_shield', 'fx_duo_lychee', 'fx_duo_haw', 'fx_duo_yam', 'fx_duo_mint_leaf', 'fx_duo_pepper', 'fx_duo_firecracker', 'fx_duo_kumquat', 'fx_duo_stink', 'fx_duo_stinkflower', 'fx_duo_sugar', 'fx_duo_seed', 'fx_duo_wheat_wave', 'fx_banana', 'fx_watermelon', 'fx_gl_arrow', 'fx_gl_vortex', 'fx_gl_nova', 'fx_gl_tracer', 'fx_gl_charge', 'fx_psn_cloud', 'fx_psn_drop', 'fx_psn_puddle', 'fx_psn_mush', 'fx_psn_bubble', 'fx_paint_splash', 'fx_earth_crack', 'fx_ice_patch', 'fx_frost', 'fx_fire_scorch', 'fx_smoke']) sprite(n); // 12-19 第 2 轮盘点：光系新图
  for (const n of ['fx_ltn_arc1', 'fx_ltn_arc2', 'fx_ltn_arc3', 'fx_ltn_beam', 'fx_ltn_strike1', 'fx_ltn_strike2', 'fx_ltn_impact', 'fx_ltn_cloud', 'fx_ltn_scorch', 'fx_spatula', 'fx_picnic_basket', 'fx_soup_pot', 'fx_soup_puddle', 'fx_frog', 'fx_crystal_spike', 'fx_bell_drop', 'fx_spring_glove', 'fx_glove_hit', 'fx_sky_bolt', 'fx_star_shot', 'fx_star_hit', 'fx_shield_hit', 'fx_sound_shot', 'fx_sound_hit']) sprite(n);
  for (const n of FX_1216) sprite(n); // 12-16 植物打法的特效图
  // 12-20 第 3 版招式 / 大招 / 觉醒 / 宝箱的图：开局就加载（第一次放大招时图还没到，就只剩光效）
  for (const n of ['fx_fire_tornado', 'fx_icicle', 'fx_ice_lance', 'fx_firefly', 'fx_firework', 'fx_poison_bottle', 'fx_haw_needle', 'fx_poison_apple', 'fx_pitcher_bite', 'fx_jellyfish', 'fx_lightning_rod', 'fx_earth_spike', 'fx_boulder', 'fx_wheat_dart', 'fx_stink_cloud',
    'fx_ult_meteor', 'fx_blizzard', 'fx_ult_vines', 'fx_elec_pillar', 'fx_ult_holy_seal', 'fx_aw_rune', 'ui_chest_orange', 'ui_chest_gold', 'ui_chest_red']) sprite(n);
  for (const n of ['bn_boss', 'bn_boss_rage', 'bn_shield_break', 'bn_gold_foe', 'bn_meteor', 'bn_fairy_card', 'bn_last_wave', 'bn_dare', 'bn_perfect', 'bn_giant', 'bn_maxed', 'bn_combo', ...WAVE_THEMES.map((t) => t.bn)]) sprite(n); // 12-19 大字横幅
  // 这张图的主题怪和 Boss 的图先加载
  for (const k of MAP_MOBS[night && !co ? 'night' : mapKey] || []) { sprite(MOBS[k].img); sprite(poseB(MOBS[k].img)); }
  if (bossInfo) { sprite(bossInfo.img); if (poseB(bossInfo.img)) sprite(poseB(bossInfo.img)); }
  for (const n of ['zombie_normal', 'zombie_cone', 'zombie_bucket', 'zombie_balloon', 'zombie_pole', 'zombie_bat', BOSS_SPRITE]) sprite(poseB(n));
  for (const k of new Set([...waveList(1, 1), ...waveList(2, 1)])) foeUrls(k).forEach((u) => sprite(u));
  soon(bossPoseUrls(bossInfo?.img || BOSS_SPRITE)); // 12-31 老 Boss 的姿势图：第 5 波才来，开打以后再下；没到先用平时那张
  // 转身图不挡着开打：进去以后悄悄下，按第几波出来排：走路的第一波就有，硬的第二波、跑得快的第三波、会飞的第四波，大王第五波
  for (const k of ['normal', 'cone', 'pole', 'bucket', 'balloon', 'bat']) later(turnUrls(`zombie_${k}`));
  for (const a of ['walk', 'tough', 'fast', 'fly']) for (const k of MAP_MOBS[night && !co ? 'night' : mapKey] || []) if (MOBS[k].arch === a) later(turnUrls(MOBS[k].img));
  later(turnUrls(bossInfo?.img || BOSS_SPRITE));
  const booms = []; // 爆炸、打中的一闪（素材图，淡出）
  // 口算炮、阳光冲击的大动画（2026-12-11）：{ kind: 'cannon' | 'sun', t, ... }；伤害在炮弹落地 / 光柱打到时才算
  const volleys = [];
  sprite('/sprites/icons/res_sun.webp');

  const zombies = [];
  const shots = [];
  const rings = []; // 蘑菇、樱桃的冲击圈
  const spikes = []; // 拦路植物扎出来的地刺
  const beams = []; // 辅助花连到被加速植物的金光
  const puffs = []; // 孢子云、尘土：软软的一团往外鼓再散掉
  const glows = []; // 发光的一闪（叠加混合）
  const starPops = []; // 星星镖打中时炸开的一圈光芒
  // 12-13 台词气泡（learn/lines.js）：{ at: () => [x, y] 尾巴尖, text, t0, dur, boss }；每张卡一局只说一次出场、一次大招
  const talks = []; const saidK = new Set();
  const sayLine = (line, at, boss = false, mob = false, who = null) => {
    const text = talk(line, boss); if (!text) return;
    talks.push({ at, text, t0: Date.now(), dur: boss ? 2800 : 2200, boss, mob, who });
    if (talks.length > 2) talks.splice(Math.max(0, talks.findIndex((b) => !b.boss)), 1); // 12-22：同时最多 2 个气泡（以前 4 个会叠在一起），先收掉不是 Boss 的
  };
  const plantSay = (p, kind) => {
    const id = `${kind}:${p.key}`; if (saidK.has(id)) return; saidK.add(id);
    const line = fitting && p.key === DEMO ? sampleLine(fitting, kind) : plantLine(p.key, kind);
    const s = p.slot; sayLine(line, () => { const [x, y] = slotXY(s); return [x, y - unit * 0.12]; });
  };
  // 12-14 新怪物说话：出场每种怪一局一次；放技能同一种怪 15 秒最多一次；已经有一只怪在说话就不插嘴
  const mobSaidAt = {};
  const mobSay = (z, kind, i = null) => {
    if (z && kind === 'sk') z.castAt = clock; // 放技能那半秒多画出招图
    if (!z || z.boss || !z.look || finished) return;
    const id = `m:${kind}:${z.look}`;
    if (kind === 'in' ? saidK.has(id) : clock < (mobSaidAt[z.look] ?? -1e9) + 15000) return;
    if (talks.some((b) => b.mob && Date.now() - b.t0 < b.dur)) return;
    const line = mobLine(z.look, kind, i); if (!line) return;
    saidK.add(id); if (kind === 'sk') mobSaidAt[z.look] = clock;
    let p0 = null; // 倒下时说的：气泡停在倒下的地方
    // 刚从画面边上走进来就说：气泡整个压在画面里（上边留出气泡高度，左右不出边）
    const at = () => { const [x, y] = p0 || zPos(z); if (z.dead && !p0) p0 = [x, y]; return [Math.max(fx0 + fw * 0.2, Math.min(fx0 + fw * 0.8, x)), Math.max(unit * 0.14, y - unit * 0.2 * (z.sz || 1))]; };
    sayLine(line, at, false, true);
  };
  const bossSay = (z, kind) => { if (bossInfo) sayLine(bossLine(bossInfo.key, kind), () => { const [x, y] = zPos(z); return [x, y - unit * 0.24]; }, true, false, z); };
  const mfx = []; // 12-12 蘑菇招式的特效（横扫、法阵、声波……）{ kind, x, y, t, dur, … }
  const zones = []; // 地上留一会儿的：酱（变慢）、颜料（掉血 + 变慢）；12-16 豌豆的火、冰、毒云
  const lasers = []; const arcs = []; // 12-16 激光豆的光柱、连锁电的电弧
  const orbs = []; const whirls = []; // 12-16 星星的雷球、花瓣风暴
  const charges = []; const vortexes = []; const orbStars = []; // 12-19 第 2 轮盘点：太阳炮蓄力、银河豆漩涡、智慧之星绕星
  const skyBolts = []; const scorches = []; const SKY_PRE = 160; const alarms = []; const spears = []; const tornados = []; // 12-19 雷电系各打各的：天降雷、定时雷、蓄力雷枪
  const meteors = []; const missiles = []; const sprouts = []; const feathers = []; // 12-16 星座龙的流星、太空火箭的追踪弹、竹笋火箭钻地
  const gears = []; // 回旋齿轮
  const mfLog = []; // 测试用：最近出的招、打中几只
  const dangers = []; // 预警圈：地上先亮一会儿，到时间才生效（辣椒爆炸、雪人冻植物）{ x, y, r, t, dur, col, fn }
  const flames = [];
  const singes = []; // 12-23 火飞到了才算的：{ t 还要多久, fn }（以前龙息出手就掉血，怪一下死了嘴里的火就没了目标、喷不出来）
  const jets = []; // 12-19 喷火器 / 寒气：一颗颗火苗、冰晶从龙嘴里连续喷出去（p.stream 开着的时候每帧补）
  const fx = makeParticles({ drop: true });
  // 12-22 怪扎堆时文字叠成一团看不清：飘字先找空位，被压住就往上挪；挪两次还挤，不要紧的（伤害数字、小提示）就不出了。
  // 同时最多 9 条，数字最多 5 个；重要的（字号 0.85 以上：反应、打倒 Boss、宝箱……）一定出。碰到台词气泡也让开
  const rawText = fx.text; let talkBoxes = [];
  const textBox = (x, y, t, size) => { const fs = unit * 0.15 * size; const ww = [...String(t)].reduce((a, c) => a + (c > '\u2e7f' ? 1 : 0.56), 0) * fs; return [x - ww / 2, y - fs, x + ww / 2, y + fs * 0.15]; };
  const boxHit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  fx.text = (x, y, t, col = '#fff', size = 1) => {
    const num = /^\d+$/.test(t); const big = size >= 0.85;
    const live = fx.list.filter((p) => p.kind === 'text' && p.life < p.max * 0.75);
    if (!big && (live.length >= 9 || (num && live.filter((p) => p.num).length >= 5))) return;
    let b = textBox(x, y, t, size); const half = (b[2] - b[0]) / 2;
    x = Math.max(half + 4, Math.min(w - half - 4, x)); // 靠边的字整条留在画面里
    const step = (b[3] - b[1]) * 0.95; let hit = true;
    for (let k = 0; k < (big ? 5 : 3); k++) {
      b = textBox(x, y, t, size); hit = live.some((p) => boxHit(b, textBox(p.x, p.y, p.text, p.size))) || talkBoxes.some((o) => boxHit(b, o));
      if (!hit || b[1] - step < 0) break;
      y -= step;
    }
    if (hit && !big) return;
    rawText(x, y, t, col, size);
    const p = fx.list[fx.list.length - 1]; if (p?.kind === 'text') p.num = num;
  };

  // ---- 植物的实际数值 ----
  // ATK_PACE（2026-12-07）：孩子觉得打得太快、太密。攻击间隔 ×1.5、每下伤害也 ×1.5，每秒输出不变，只是打得慢、每下更重
  // 2026-12-09：还是太密，再拉到 ×2（每下伤害同样 ×2）；整场节奏另外由 TEMPO 放慢
  const ATK_PACE = 2;
  const TEMPO = AUTO ? 1 : 0.8;
  // 12-13：一株植物的数值 0.25 秒（战斗时间）内只算一次：以前每一步、每次画都要把所有坑算一遍距离、建数组、排序
  //（种下 / 挪动 / 升级 / 改大小后最多晚 0.25 秒生效，看不出来）
  function statOf(p) {
    const c = p._st;
    if (c && clock - p._stT < 250 && clock >= p._stT && p._stU === unit) return c;
    p._st = statCalc(p); p._stT = clock; p._stU = unit;
    return p._st;
  }
  // 12-19 同一种打法里按植物换子弹图 / 打中效果（数值不变）：img 子弹、hit 打中、twin 两颗绕着飞、side 并排同时打、sky 从天上落
  // 皮肤的子弹画一颗（回旋镖、雷球、火羽、流星、小火箭这些特殊打法都走这里）：an 朝哪飞，t 出手多久；spin 一直转的不用翻。没穿皮肤返回 false，照旧画原来的
  const drawSkinShot = (p, x, y, w, an, t, a = 1, spin = false) => {
    const q = p && skinShotOf(p, t); if (!q) return false; const h = w * q.ar;
    ctx.save(); ctx.translate(x, y); ctx.rotate(an); if (!spin) { if (Math.cos(an) < -0.3) ctx.scale(1, -1); ctx.rotate(q.tilt); }
    ctx.globalAlpha = a; ctx.drawImage(q.im, -w * (spin ? 0.5 : 0.62), -h / 2, w, h); ctx.restore(); return true;
  };
  const snowShot = (s) => s.p?.key === 'ice_pea' && s.kind === 'pea' && (!s.st || s.st === 'ice') && !skinShotOf(s.p); // 冰霜豆：飞的就是手里那颗带叶子的雪球
  const own4 = (s) => !!skinShotOf(s.p) || snowShot(s) || FX4.has(shotImg(s)); // 这颗子弹用的是重画的四格图（12-31 的，或者穿着皮肤的）：不再垫圆点、虚光
  const shotImg = (s) => (skinShotOf(s.p) ? '' /* 穿着皮肤：飞的是皮肤的子弹 */ : (s.kind === 'lob' ? s.img : SHOT_KEY[s.p?.key]?.img) || (s.kind === 'pea' && !s.st && (!s.el || s.el === 'none') && !s.ice ? 'fx_pea_shot' : ''));
  const hitImg = (s) => SHOT_KEY[s.p?.key]?.hit || '';
  const SHOT_KEY = { peace_apple: { img: 'fx_peace_apple', sz: 0.085, up: true, spin: true }, tank_pea: { img: 'skill_cannon_ball', sz: 0.13, shake: 1.5 }, mecha_pea: { img: 'fx_mini_rocket', sz: 0.12, long: true }, paint_pea: { hit: 'fx_mf_paint', hitR: 0.075 },
    spore_pea: { img: 'fx_spore_cloud', sz: 0.09, up: true, hit: 'fx_spore_cloud', hitR: 0.085 }, hug_pea: { img: 'ui_heart', sz: 0.075, up: true, hit: 'fx_charm_hearts', hitR: 0.06 }, sprout: { img: 'fx_sk_seed', sz: 0.075 },
    blaze_pea: { twin: ['fx_el_fire_shot', 'fx_el_fire_shot'] }, steam_pea: { twin: ['fx_el_fire_shot', 'fx_el_ice_shot'] }, double_pea: { side: true }, triple_pea: { side: true }, comet: { sky: true }, wish_star: { sky: true },
    // 新图（docs/design/2026-12-19-子弹出图提示词.md）出来之前照旧用通用弹
    bamboo_pea: { img: 'fx_bamboo_shot', sz: 0.09, hit: 'fx_bamboo_hit', hitR: 0.06 }, grape_gatling: { img: 'fx_grape_shot', sz: 0.085, hit: 'fx_grape_hit', hitR: 0.065 }, cherry_pea: { img: 'fx_cherry_shot', sz: 0.09, hit: 'fx_cherry_hit', hitR: 0.075 }, candy_pea: { img: 'fx_candy_shot', sz: 0.085, hit: 'fx_candy_hit', hitR: 0.06 } };
  const ST_SHOT = { fire: 'fx_el_fire_shot', ice: 'fx_el_ice_shot', poison: 'fx_el_poison_shot', heavy: 'fx_el_earth_shot', cherry: 'fx_el_fire_shot', candy: 'fx_el_light_shot', hug: 'fx_el_light_shot' };
  // 12-16 豌豆打法：[射速间隔倍数, 伤害倍数]
  const PS_K = { none: [1, 1], breath: [1, 1.5, 1.4], meteor: [2.5, 1.8, 1.6], timer: [1, 1.8], spread: [1, 0.5], cluster: [1, 0.4], heavy: [1.7, 1.8], boomer: [1, 1.15], orb: [1, 1.4], petal: [1.3, 0.95], laser: [1, 0.95], poison: [1, 0.95], fire: [1, 0.95], twin: [1, 0.95] };
  function statCalc(p) {
    const r = p.role;
    const md = modOf(p.key);
    let rate = (r.rate * ATK_PACE) / md.rate / allRate / (clock < rushUntil ? 1.25 : 1); // 宝箱：全场加速 6 秒
    const psk = PS_K[p.pst] || PS_K.none; rate *= psk[0]; // 12-16 豌豆打法：重炮慢但重，激光一条线所以单发轻一点
    // 身边的辅助花：每朵攻速 +25%（满级的花更多），几朵都算；伤害光环取最强的那朵
    // 12-17：光环花各有本事（q.fa），只有加速光环那朵让身边的打得更快；绝招 / 里程碑里写了加速的照样加
    const haste = [];
    let auraDmg = 1; let compK = 1;
    const kinds = p.auraKinds || (p.auraKinds = new Set()); kinds.clear();
    const aUp = p.auraUp = {}; // 12-17 光环里每种本事：最强那朵花的「本事更强」倍数（暴击、双子、杰作、彩虹、射程用）
    const [bx, by] = slotXY(p.slot);
    for (const s of slots) {
      const q = s.plant;
      if (!q || q === p || !q.role.support) continue;
      const [ax, ay] = slotXY(s);
      if (Math.hypot(ax - bx, ay - by) > auraOf(q)) continue;
      const qm = modOf(q.key); const up = faUp(q);
      const hs = (q.fa === 'haste' ? 0.25 * up : 0) + qm.haste; if (hs > 0) haste.push(hs);
      auraDmg = Math.max(auraDmg, qm.auraDmg);
      if (q.fa) { kinds.add(q.fa); aUp[q.fa] = Math.max(aUp[q.fa] || 1, up); }
      if (q.fa === 'company') compK = Math.max(compK, 1 + 0.08 * up * plantsIn(q).length); // 陪伴：光环里每多一株 +8%
      if (q.fa === 'crown' && crownOf(q) === p) { auraDmg = Math.max(auraDmg, 1 + 0.4 * up); if (clock - (p.crownAt ?? -1e9) > 1000) faHit('crown'); p.crownAt = clock; } // 戴王冠：最凶的那株
    }
    auraDmg *= compK * (1 + 0.01 * (p.growN || 0)); // 越打越大
    rate /= 1 + haste.reduce((a, b) => a + b, 0); // 12-16：不再只算最近 3 朵
    return { rate, dmg: r.dmg * ATK_PACE * p.power * md.dmg * auraDmg * psk[1], range: (psk[2] || 1) * r.range * runit * md.range * (MOD.range || 1) * (p.form?.reach || 1) * (kinds.has('reach') ? 1 + 0.25 * (aUp.reach || 1) : 1), multi: md.multi };
  }
  // 12-17 光环花：练「本事更强」几级，本事就强几成（次数更勤、加得更多）
  const faUp = (q) => 1 + 0.35 * (modOf(q.key).faUp || 0);
  // 12-20 花本事的伤害：以前只按怪物最大血量的百分比，卡练得再高也一样，孩子号上比普攻还低。现在两种取大的：
  // hpPart 按血量（低等级时兜底）；k 下花的攻击力（statOf 里等级、星、觉醒、局内「更疼」都算）。同等强度一株豌豆每秒约 2 下花的攻击
  const faPow = (p, hpPart, k) => Math.max(hpPart, statOf(p).dmg * k);
  const auUp = (p, k) => p.auraUp?.[k] || 1;
  // 光环里的别的植物（不算辅助花）
  const plantsIn = (q) => { const [qx, qy] = slotXY(q.slot); const r = auraOf(q); return slots.filter((s) => s.plant && s.plant !== q && !s.plant.role.support && Math.hypot(slotXY(s)[0] - qx, slotXY(s)[1] - qy) <= r).map((s) => s.plant); };
  // 王冠花：光环里这局打得最多的那株（半秒算一次）
  function crownOf(q) {
    if (q._crT && clock - q._crT < 500) return q._crP;
    q._crT = clock; const ps = plantsIn(q); const top = ps.sort((a, b) => (b.dmgDone || 0) - (a.dmgDone || 0))[0] || null;
    // 换人要多打一成才换（两株差不多时王冠不来回跳）
    if (!q._crP || !ps.includes(q._crP) || (top && (top.dmgDone || 0) > (q._crP.dmgDone || 0) * 1.1 + 5)) q._crP = top;
    return q._crP;
  }
  // 辅助花加速光环的半径
  // 12-13：以前是固定 0.4 格，很多地图上坑和坑离得比这远，光环一株植物都罩不到、升级也扩不过去。
  // 现在至少罩住离它最近的 2 个坑（光环范围升过级的 3 个），原来的半径比这大就用原来的；按坑算一次存起来
  const nearCache = new Map();
  function nearSlotR(s, k) {
    const key = `${s.i}:${k}:${unit}`;
    let r = nearCache.get(key);
    if (r == null) {
      const [x, y] = slotXY(s);
      const ds = slots.filter((q) => q !== s).map((q) => Math.hypot(slotXY(q)[0] - x, slotXY(q)[1] - y)).sort((a, b) => a - b);
      r = (ds[Math.min(ds.length, k) - 1] || 0) * 1.06; nearCache.set(key, r);
    }
    return r;
  }
  const auraOf = (p) => {
    const mr = modOf(p.key).range;
    const base = (p.role.aura || p.role.range) * runit * mr;
    return p.slot ? Math.max(base, nearSlotR(p.slot, mr > 1.05 ? 3 : 2) * (mr > 1.05 ? mr / 1.15 : 1)) : base; // 12-16：保底也跟着倍数涨，每选一次都变大
  };
  // 12-19 夜：坑能随便种以后，辅助花越种越多、经验越滚越快（一局升到 36 级）→ 辅助花加经验最多算 3 朵
  const xpMult = () => (1 + Math.min(3, slots.filter((s) => s.plant?.role.support).length) * 0.15) * (MOD.xp || 1) * bondXp
    * Math.max(1, ...slots.filter((s) => s.plant).map((s) => modOf(s.plant.key).xp));

  function spawn(type, guard) {
    const boss = type === 'BOSS';
    const def = boss ? { hp: wave === 10 ? BAL.boss10 : BAL.boss5, speed: 0.45 } : ZTYPES[type] || ZTYPES.normal;
    const hp = Math.round(def.hp * BAL.hpBase * (1 + BAL.hpGrow * (wave - 1)) * hard * gardenK() * (boss ? boost.bossHp : boost.hp) * (MAP.hp || 1) * (boss && coopOn() ? BATTLE.coopBossHp : 1) * (boss ? 1 : (RULE?.hp || 1) * (wTheme?.hp || 1)));
    let hpNow = hp;
    if (boss && coopOn()) {
      // 合作：两边一起打同一只 Boss（血量共用）；对方已经打倒了 / 它已经冲进家了，这边就不出了
      const b = link.state.boss?.[wave];
      hpNow = hp - mateBossDmg(wave);
      if (b?.gone || hpNow <= 0) {
        setCue(b?.gone ? 'Boss 冲进家里了' : `${co.mateName}已经打倒了 Boss！`, 'small');
        setTimeout(() => { if (!finished && !cue.classList.contains('warn')) setCue(''); }, 1800);
        return;
      }
    }
    // 双路：小怪物轮流走两条路，Boss 随便挑一条（出场时提示从哪边来）
    const pi = NP < 2 ? 0 : boss ? Math.floor(Math.random() * NP) : spawnN++ % NP;
    // 样子：一半机会换成这张图的主题怪（公共怪物库 monsters.js），血量、速度、会不会飞还是按原来的怪物类型
    const look = boss ? null : lookFor(night && !co ? 'night' : mapKey, type, Math.random, pi, NP);
    if (look) seenLooks.add(look);
    const z = {
      type, boss, look, fly: !!def.fly, hp: hpNow, maxHp: hp, dist: 0, pi, coopW: boss && co ? wave : 0,
      speed: (paths[pi].len / (BAL.walkMs * (MAP.walk || 1))) * (def.speed || 1) * (MOD.zSpeed || 1) * (boss ? 1 : wTheme?.spd || 1) * (0.92 + Math.random() * 0.16),
      slowUntil: 0, flash: 0, dead: false, fall: 0, wob: Math.random() * 6,
    };
    initFeel(z, boss ? 'boss' : ZARCH[type] || 'walk');
    setupFoe(z, guard);
    z.speed *= boss ? boost.bossSpeed : boost.speed;
    zombies.push(z);
    if (boss) {
      const side = NP < 2 ? '' : MAP.paths[pi][0][0] < 0.5 ? '从左边' : '从右边';
      // Boss 登场：画面暗一下、横幅弹出来、战场震一下（画在画布上，小程序里也看得到）
      sfx.boss(); setCue(''); startBgm('boss'); // Boss 来了换 Boss 战音乐
      const bName = bossInfo ? bossInfo.name : wave === 10 ? '大 Boss' : 'Boss';
      banner('bn_boss', `${bName}来了！`, side ? `${side}过来` : (ZTYPES[type]?.name || ''), '#ffd23f', 1700, { sub: [bName, side && `${side}过来`].filter(Boolean).join(' · '), pic: bossInfo ? bossInfo.img : BOSS_SPRITE });
      if (bossInfo) seenBoss.add(bossInfo.key);
      fx.shake(7, 450);
      setTimeout(() => { if (!z.dead) bossSay(z, 'in'); }, 1500); // 横幅过后喊一句
      // 知识护盾（2026-12-02）：课堂开着、不是兄弟合作局，Boss 带着护盾来，只掉四分之一的血；横幅过后答一道学过的题，答对就破
      introUntil = clock + 1800; // 横幅放完前不弹别的面板
      if (S.mathOn() && !co && !AUTO) { z.shield = true; shieldQueue.push(z); }
    } else if (Math.random() < 0.25) sfx.groan();
    return z;
  }

  // ---- 怪物词缀和技能（monsters.js，2026-12-06）：主题怪自带一个技能；第 3 波起有机会出精英（带随机词缀）；Boss 带词缀和阶段技能 ----
  const foeSeen = new Set(); // 这一局已经排进提示的
  const tipQueue = []; // 第一次见到、还没给孩子看说明的
  const waveHp = (type) => Math.round((ZTYPES[type] || ZTYPES.normal).hp * BAL.hpBase * (1 + BAL.hpGrow * (wave - 1)) * hard * gardenK() * boost.hp * (MAP.hp || 1));
  function setupFoe(z, guard) {
    z.affix = []; z.bornAt = clock;
    if (AUTO?.noFoe) return; // 数值模拟：对照组（没有词缀和技能）
    if (z.look && MOB_SKILL_OF[z.look]) { z.skill = MOB_SKILL_OF[z.look]; z.skT = clock + 1500 + Math.random() * 2000; }
    // 合作局的 Boss 两边血量共用，不给它加词缀（不然两边算的血对不上）
    const coopBoss = z.boss && co;
    // 12-16 植物加强、不封顶以后怪显得弱：第 5 波起精英每波多 12%；第 6 波起精英有机会带 2 个词缀，第 9 波起有机会带 3 个
    const eK = AUTO?.oldFoe ? 1 : 1 + 0.12 * Math.max(0, wave - 4);
    if (DEMO) { z.look = null; z.skill = null; z.trait = null; return; } // 试放大招：都是普通的怪
    let n = z.boss ? (coopBoss ? 0 : wave >= BATTLE.waves ? 2 : 1) : eliteCount(wave, Math.random, (night ? 1.3 : 1) * (1 + 0.06 * TIER) * eK * (RULE?.elite || 1));
    if (guard) n = Math.max(n, 1);
    if (!n && !z.boss && wTheme?.elite) n = 1; // 精英小队：只只都是精英
    if (!n && !z.boss && dareWave === wave && Math.random() < 0.5) n = 1; // 接受挑战的那一波：一半是精英
    if (n && !z.boss && !AUTO?.oldFoe) { if (n < 2 && wave >= 6 && Math.random() < 0.35) n = 2; if (wave >= 9 && Math.random() < 0.3) n = 3; }
    if (n) {
      z.affix = rollAffixes(n, Math.random, z.boss ? ['split', 'fast'] : z.fly ? ['split'] : []);
      if (guard && !z.affix.includes(guard)) z.affix[0] = guard;
      if (!z.boss) { z.elite = true; z.maxHp = z.hp = Math.round(z.hp * FT.eliteHp); }
    }
    // 12-13：新怪天生的强化（不算精英）和特性（光环）
    if (z.look) { for (const a of MOB_AFFIX_OF[z.look] || []) if (!z.affix.includes(a)) z.affix.push(a); z.trait = MOB_TRAIT_OF[z.look] || null; }
    if (!AUTO?.oldFoe) learnFoe(z, coopBoss);
    const has = (k) => z.affix.includes(k);
    if (has('big')) { z.maxHp = z.hp = Math.round(z.hp * FT.big.hp); z.sz = FT.big.size; z.speed *= FT.big.speed; }
    if (has('fast')) z.speed *= FT.fast;
    if (has('shield')) z.ab = FT.shield;
    if (has('coldproof')) z.cold = true;
    // 12-12：Boss 会震地（第 5 波起），最后一波还会冲锋、叫小弟；血一半暴怒
    if (z.boss) { z.bsk = coopBoss ? [] : wave >= BATTLE.waves ? ['slam', 'charge', 'enrage', 'summon'] : ['slam', 'charge', 'enrage']; z.slamT = clock + FT.slam.first; z.chgT = clock + FT.charge.first; }
    for (const k of [...z.affix, z.skill, z.trait, ...(z.bsk || [])]) if (k) noteFoe(k);
  }
  // 12-16 怪物学本事：主题怪的技能和光环（徽章图、效果都是现成的）也分给普通怪物——
  // 第 3 波起精英会一招；第 7 波起普通怪物也有 1/5 会一招；第 6 波起精英一半带个光环；Boss 每次带一个光环帮小弟
  // 只挑跟样子无关的（剥叶、结茧、滚大这些要看图的不给）
  const LEARN_SK = ['dash', 'guard', 'freeze', 'thorns', 'spore', 'blast', 'blink', 'shell', 'burrow', 'leap', 'hex', 'throw', 'snowball', 'firebreath', 'root', 'ward', 'sidestep', 'slime'];
  const LEARN_SK_FLY = ['dive', 'hex', 'throw', 'snowball', 'blink', 'spore', 'blast', 'sidestep'];
  const LEARN_TR = ['pack', 'scare', 'healAura', 'frostAura', 'guardAura', 'smoke', 'drum', 'swarm'];
  const LEARN_TR_BOSS = ['guardAura', 'drum', 'frostAura', 'scare']; // 不给 Boss 治愈光环：Boss 自己回血太磨人
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  function learnFoe(z, coopBoss) {
    if (DEMO) return;
    if (z.boss) { if (!coopBoss && !z.trait) z.trait = pickOne(LEARN_TR_BOSS); return; }
    if (z.mini) return;
    if (!z.skill && (z.elite ? wave >= 3 : wave >= 7 && Math.random() < 0.2)) { z.skill = pickOne(z.fly ? LEARN_SK_FLY : LEARN_SK); z.skT = clock + 1500 + Math.random() * 2000; }
    if (!z.trait && z.elite && wave >= 6 && Math.random() < 0.5) z.trait = pickOne(LEARN_TR);
  }
  // 第一次见到某个词缀 / 技能：记下来，等画面空下来停一下给孩子看说明（自动测试、合作局不停）
  function noteFoe(k) {
    if (AUTO || co || foeSeen.has(k)) return;
    foeSeen.add(k);
    let seen = [];
    try { seen = S.profile()?.seenFoe || []; } catch { seen = []; }
    if (!seen.includes(k)) tipQueue.push(k);
  }
  function showFoeTip() {
    const keys = tipQueue.splice(0);
    if (!keys.length) return;
    try { const seen = S.profile()?.seenFoe || []; S.setProfile({ seenFoe: [...new Set([...seen, ...keys])] }); } catch { /* 存不上就下次再提示 */ }
    paused = true; sfx.groan?.();
    overlay.hidden = false; overlay.classList.remove('drawer');
    overlay.innerHTML = `<div class="panel bt-pick bt-foe-tip">
      <div class="foe-tip-head"><img src="/sprites/battle/tip_monster_head.webp" alt="" draggable="false"><b>怪物变强了！</b></div>
      ${keys.map((k) => { const b = foeBadge(k); return b ? `<div class="bt-foe-row">${b.img ? `<img class="bt-foe-pic" src="${b.img}" alt="" draggable="false">` : `<i class="bt-foe-badge ${b.kind}" style="background:${b.color}">${b.ch}</i>`}<div><b>${b.name}</b><span>${b.desc}</span></div></div>` : ''; }).join('')}
      <button class="btn block" data-a="foeok">知道了</button>
    </div>`;
  }
  // 小怪：分裂出来的、Boss 叫来的（不再带词缀和技能）
  function spawnMini(src, type, hp, szK = 1, dOff = 0) {
    const def = ZTYPES[type] || ZTYPES.normal;
    const z = {
      type, boss: false, look: null, fly: !!def.fly, hp, maxHp: hp, dist: Math.max(0, src.dist + dOff), pi: src.pi, coopW: 0,
      speed: (paths[src.pi].len / (BAL.walkMs * (MAP.walk || 1))) * (def.speed || 1) * (MOD.zSpeed || 1) * (0.95 + Math.random() * 0.1),
      slowUntil: 0, flash: 0, dead: false, fall: 0, wob: Math.random() * 6, mini: true, sz: szK, affix: [], bornAt: clock,
    };
    initFeel(z, ZARCH[type] || 'walk');
    zombies.push(z);
    return z;
  }
  // 离 (x, y) 不远的、种了植物的坑
  const plantsNear = (x, y, r) => slots.filter((s) => s.plant && Math.hypot(slotXY(s)[0] - x, slotXY(s)[1] - y) <= r);
  // 12-13 怪物 AI：技能留到用得上的时候放。以前冷却一好就放：Boss 刚露脸、离植物老远就跺地；举盾的小怪远远举盾，
  // 走到植物跟前挨打时盾反而放下了。现在：有植物打得到它 / 刚挨了打才举盾、冲刺；身边有植物才跺地；冲锋路上有植物才冲
  const plantAims = (z) => { const [x, y] = zPos(z); return slots.some((s) => s.plant && !s.plant.role.support && Math.hypot(slotXY(s)[0] - x, slotXY(s)[1] - y) <= statOf(s.plant).range * 1.05); };
  const underFire = (z) => clock - (z.lastHit ?? -1e9) < 700 || plantAims(z);
  function plantsAhead(z, travel, r) {
    for (let i = 0; i <= 4; i++) { const [x, y] = posAt(Math.min(lenOf(z), z.dist + (travel * i) / 4), z.pi); if (plantsNear(x, y, r).length) return true; }
    return false;
  }
  // 12-17 花瓣守护（光环花的局内特技）：光环里的植物要被冻住、弄睡时，一阵花瓣替它挡掉；
  // 每株挡过一次要等一会儿（练得越多等得越短）
  function petalGuard(slot) {
    const p = slot.plant; const [x, y] = slotXY(slot);
    for (const s2 of slots) {
      const q = s2.plant; const g = q?.role.support && modOf(q.key).guard;
      if (!g || q === p || Math.hypot(slotXY(s2)[0] - x, slotXY(s2)[1] - y) > auraOf(q)) continue;
      if (clock - (p.guardAt ?? -1e9) < 12000 / (1 + 0.5 * (g - 1))) continue;
      p.guardAt = clock; faHit('guard');
      booms.push({ kind: sprite('fx_petal_whirl') ? 'fx_petal_whirl' : 'fx_shield_bubble', x, y: y - unit * 0.06, r: unit * 0.1, t: 0, dur: 700 });
      fx.burst(x, y - unit * 0.08, '#f8bbd0', 10, 0.3);
      fx.text(x, y - unit * 0.16, '花瓣挡住了', '#f48fb1', 0.55);
      return true;
    }
    return false;
  }
  // 植物被怪物弄得停一下：ice 冻住、spore 睡着、fire 烧着、thorn 被扎
  const SLEEP_TXT = { ice: '冻住了', spore: '睡着了', fire: '烧着了', thorn: '被扎了', stun: '震晕了', hex: '被诅咒了' };
  function sleepPlant(slot, ms, kind) {
    const p = slot?.plant; if (!p) return;
    if (petalGuard(slot)) return; // 12-17 花瓣守护：替它挡掉
    p.sleepUntil = Math.max(p.sleepUntil || 0, clock + ms); p.sleepKind = kind;
    const [x, y] = slotXY(slot);
    fx.text(x, y - unit * 0.12, SLEEP_TXT[kind] || '停住了', kind === 'ice' ? '#b3e5fc' : kind === 'spore' ? '#d1c4e9' : '#ffcc80', 0.5);
  }
  // 挨打以后：狂暴、反伤、瞬移、Boss 阶段
  function foeOnHit(z, p, tick) {
    if (z.hp <= 0 || !z.affix) return;
    const [x, y] = zPos(z);
    if (z.affix.includes('rage') && !z.raged && z.hp < z.maxHp * 0.5) { z.raged = true; z.speed *= FT.rage; fx.text(x, y - unit * 0.16, '狂暴！', '#ff7043', 0.7); fx.burst(x, y - unit * 0.05, '#ff7043', 10, 0.3); }
    if (z.skill === 'thorns' && p && !tick && Math.random() < FT.thorns.chance) sleepPlant(slots.find((s) => s.plant === p), FT.thorns.ms, 'thorn');
    newOnHit(z, p, tick, x, y);
    if (z.skill === 'blink' && !z.blinked && z.hp < z.maxHp * FT.blink.at) {
      z.blinked = true;
      fx.burst(x, y - unit * 0.05, '#ce93d8', 12, 0.35); rings.push({ x, y: y - unit * 0.05, r: unit * 0.1, t: 0, color: '#ab47bc', thin: true });
      booms.push({ kind: 'fx_teleport', x, y: y - unit * 0.06, r: unit * 0.09, t: 0, dur: 450 });
      z.dist = Math.min(lenOf(z) * 0.92, z.dist + lenOf(z) * FT.blink.far);
      const [x2, y2] = zPos(z);
      fx.burst(x2, y2 - unit * 0.05, '#ce93d8', 12, 0.35); rings.push({ x: x2, y: y2 - unit * 0.05, r: unit * 0.1, t: 0, color: '#ab47bc', thin: true });
      fx.text(x2, y2 - unit * 0.16, '瞬移！', '#e1bee7', 0.6); mobSay(z, 'sk');
      booms.push({ kind: 'fx_teleport', x: x2, y: y2 - unit * 0.06, r: unit * 0.09, t: 0, dur: 450 });
    }
    // 暴怒（12-12 重做）：先站住怒吼蓄力 1 秒（身上一圈圈红光往外扩），然后炸开一圈冲击波，震晕身边的植物；之后走得更快、技能更勤
    if (z.bsk?.includes('enrage') && !z.enraged && z.hp < z.maxHp * FT.enrage.at) {
      z.enraged = true; z.holdUntil = clock + FT.enrage.hold; z.warnUntil = 0; z.rushUntil = 0;
      sfx.roar?.(); banner('bn_boss_rage', 'Boss 暴怒了！', '它要跺地震晕植物，之后跑得更快', '#ff5252', 1400); fx.shake(6, 400);
      setTimeout(() => { if (!z.dead) bossSay(z, 'half'); }, 1200);
      dangers.push({ who: z, x, y, r: unit * FT.enrage.r, t: 0, dur: FT.enrage.hold, col: '255,82,82', fn: () => {
        if (z.dead) return;
        z.speed *= FT.enrage.k; bossQuake(z, FT.enrage.r, FT.enrage.ms, 1.4);
        z.slamT = Math.min(z.slamT || 0, clock + 2500);
      } });
    }
    const sn = z.summonN || 0;
    if (z.bsk?.includes('summon') && sn < FT.bsummon.at.length && z.hp < z.maxHp * FT.bsummon.at[sn]) {
      z.summonN = sn + 1;
      for (let i = 0; i < FT.bsummon.n; i++) { const m = spawnMini(z, 'normal', waveHp('normal'), 1, -unit * 0.07 * (i + 1)); fx.smoke(...zPos(m), 3); }
      setCue('Boss 叫来了小弟！', 'small'); setTimeout(() => { if (!finished && !cue.classList.contains('warn')) setCue(''); }, 1600);
    }
  }
  // 倒下的时候：分裂、孢子、爆炸
  function foeOnDeath(z) {
    if (!z.affix) return;
    const [x, y] = zPos(z);
    newOnDeath(z, x, y);
    if (z.affix.includes('split') && !z.mini) {
      for (let i = 0; i < FT.split.n; i++) { const m = spawnMini(z, z.type, Math.max(1, Math.round(z.maxHp * FT.split.hp)), FT.split.size, -unit * 0.035 * i); m.look = z.look; }
      fx.text(x, y - unit * 0.16, '分裂！', '#c5e1a5', 0.6);
    }
    if (z.skill === 'spore') {
      for (let i = 0; i < 8; i++) { const a = Math.random() * Math.PI * 2; const d = Math.random() * unit * FT.spore.r * 0.8; puffs.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.7, r: unit * (0.04 + Math.random() * 0.03), t: -i * 30, dur: 900, col: i % 2 ? '#b39ddb' : '#c5e1a5' }); }
      for (const sl of plantsNear(x, y, unit * FT.spore.r)) sleepPlant(sl, FT.spore.ms, 'spore');
    }
    if (z.skill === 'blast') {
      mobSay(z, 'sk');
      dangers.push({ x, y, r: unit * FT.blast.r, t: 0, dur: FT.blast.warn, col: '255,82,82', fn: () => {
        booms.push({ kind: 'fx_explosion', x, y: y - unit * 0.04, r: unit * 0.16, t: 0, dur: 420 }); fx.shake(4, 220); sfx.boom?.();
        for (const sl of plantsNear(x, y, unit * FT.blast.r)) sleepPlant(sl, FT.blast.ms, 'fire');
      } });
    }
  }
  // Boss 跺地：冲击波 + 扬尘 + 震晕圈里的植物
  function bossQuake(z, rk, ms, big = 1) {
    const [x, y] = zPos(z);
    booms.push({ kind: 'fx_shockwave', x, y, r: unit * rk * 1.15, t: 0, dur: 560 });
    booms.push({ kind: 'fx_ground_ring', x, y, r: unit * rk * 0.8, t: 0, dur: 700 });
    booms.push({ kind: 'fx_dust', x, y, r: unit * 0.16 * big, t: 0, dur: 600, foot: true, back: z.boss });
    rings.push({ x, y, r: unit * rk, t: 0, color: '#ff7043' });
    fx.shake(7 * big, 380); sfx.slam?.();
    const hit = plantsNear(x, y, unit * rk);
    for (const sl of hit) sleepPlant(sl, ms, 'stun');
    fx.text(x, y - unit * 0.2, hit.length ? `震晕了 ${hit.length} 棵！` : '咚！', '#ffab91', 0.7);
  }
  // Boss 每帧：震地（站住、脚下亮红圈，到时间一跺脚）、冲锋（亮红箭头后猛冲）；暴怒后冷却变短
  // 12-17 Boss 弱点：蓄力跺地、怒吼、冲锋前亮箭头的那一两秒，打它伤害翻倍（头上亮「弱点」）——口算炮、阳光冲击留到这时用最划算
  const bossWeak = (z) => z.boss && !z.dead && (clock < (z.holdUntil || 0) || (z.warnUntil && clock < z.warnUntil));
  function bossTick(z) {
    if (!z.bsk?.length || z.dist <= 0 || !seen(z) || clock < (z.stunUntil || 0)) return;
    if (clock < (z.holdUntil || 0)) {
      // 蓄力中：一圈圈红光往外扩
      if (clock - (z.roarFx || 0) > 260) { z.roarFx = clock; const [x, y] = zPos(z); rings.push({ x, y: y - unit * 0.05, r: unit * 0.16, t: 0, color: '#ff5252', thin: true }); }
      return;
    }
    if (z.warnUntil) {
      if (clock >= z.warnUntil && z.chgArm) { z.warnUntil = 0; z.chgArm = false; z.rushUntil = clock + FT.charge.ms; z.rushK = FT.charge.k; const [x, y] = zPos(z); fx.text(x, y - unit * 0.2, '冲锋！', '#ff8a65', 0.7); fx.shake(4, 250); booms.push({ kind: 'fx_dust', x, y, r: unit * 0.12, t: 0, dur: 500, foot: true, back: z.boss }); }
      return;
    }
    if (clock < (z.rushUntil || 0)) {
      // 冲锋时撞晕路边的植物（已经晕着的不重复算）
      const [x, y] = zPos(z);
      for (const sl of plantsNear(x, y, unit * FT.charge.tr)) if ((sl.plant.sleepUntil || 0) < clock + 200) sleepPlant(sl, FT.charge.trMs, 'stun');
      return;
    }
    const cdK = z.enraged ? FT.enrage.cd : 1;
    // 身边（跺地圈里）没有植物先不跺；冲锋要前面这一段路旁边有植物才冲（不然 0.35 秒后再看）
    let slamOk = z.bsk.includes('slam') && clock >= z.slamT;
    if (slamOk && !plantsNear(...zPos(z), unit * FT.slam.r * 0.95).length) { z.slamT = clock + 350; slamOk = false; }
    let chgOk = !slamOk && z.bsk.includes('charge') && clock >= z.chgT;
    if (chgOk && !plantsAhead(z, z.speed * FT.charge.k * FT.charge.ms, unit * FT.charge.tr * 1.1)) { z.chgT = clock + 350; chgOk = false; }
    if (slamOk) {
      z.slamT = clock + FT.slam.cd * cdK * (0.85 + Math.random() * 0.3);
      z.holdUntil = clock + FT.slam.warn;
      const [x, y] = zPos(z);
      setCue('Boss 要跺地了！', 'small'); setTimeout(() => { if (!finished && !cue.classList.contains('warn')) setCue(''); }, 1300);
      dangers.push({ who: z, x, y, r: unit * FT.slam.r, t: 0, dur: FT.slam.warn, col: '255,82,82', fn: () => { if (!z.dead) bossQuake(z, FT.slam.r, FT.slam.ms); } });
    } else if (chgOk) {
      z.chgT = clock + FT.charge.cd * cdK * (0.85 + Math.random() * 0.3);
      z.warnUntil = clock + FT.charge.warn; z.chgArm = true;
    }
  }
  // 每帧：回血、冲刺 / 俯冲（先亮箭头再冲）、举盾、冻植物
  function foeTick(z, dt) {
    if (z.boss) bossTick(z);
    if (z.dig && clock >= z.dig.t0) { // 钻地：在土里沿路拱过去，地上一个土包跟着走，到了冒出来
      const g = z.dig; const k = Math.min(1, (clock - g.t0) / Math.max(1, g.t1 - g.t0));
      z.dist = g.d0 + (g.d1 - g.d0) * k;
      if (clock - g.puff > 110 && sprite('fx_dirt_mound')) { g.puff = clock; const [mx, my] = zPos(z); booms.push({ kind: 'fx_dirt_mound', x: mx, y: my + unit * 0.005, r: unit * 0.045, t: 0, dur: 420, foot: true }); }
      if (k >= 1) { z.dig = null; const [x2, y2] = zPos(z); fx.burst(x2, y2, '#a1887f', 10, 0.25); if (sprite('fx_dust')) booms.push({ kind: 'fx_dust', x: x2, y: y2, r: unit * 0.08, t: 0, dur: 420, foot: true }); }
    }
    if (!z.affix) return;
    if (z.affix.includes('regen') && z.hp < z.maxHp && clock - (z.lastHit ?? -1e9) > FT.regen.wait) {
      z.hp = Math.min(z.maxHp, z.hp + z.maxHp * FT.regen.pct * dt / 1000);
      if (clock - (z.regenFx || 0) > 900) { z.regenFx = clock; const [rx, ry] = zPos(z); booms.push({ kind: 'fx_regen', x: rx, y: ry - unit * 0.08, r: unit * 0.06, t: 0, dur: 800 }); }
    }
    newTick(z, dt);
    if (!z.skill || z.dist <= 0 || !seen(z) || clock < (z.stunUntil || 0)) return;
    const sk = z.skill;
    if ((sk === 'dash' || sk === 'dive') && clock >= z.skT) {
      const c = FT[sk];
      if (!z.warnUntil && !underFire(z)) z.skT = clock + 300; // 没被打就不冲：进了植物射程再冲过去
      else if (!z.warnUntil) { z.warnUntil = clock + c.warn; mobSay(z, 'sk', z.look === 'orchard_hornet' ? 0 : null); }
      else if (clock >= z.warnUntil) { z.warnUntil = 0; z.rushUntil = clock + c.ms; z.rushK = c.k; z.skT = clock + c.cd * (0.85 + Math.random() * 0.3); }
    } else if (sk === 'guard' && clock >= z.skT) {
      if (underFire(z)) { z.guardUntil = clock + FT.guard.ms; z.skT = clock + FT.guard.cd; mobSay(z, 'sk'); } else z.skT = clock + 250; // 挨打 / 进了射程才举盾
    } else if (sk === 'freeze' && clock >= z.skT) {
      z.skT = clock + 400; // 身边没植物：过一会儿再看（找到了才进冷却）
      const [x, y] = zPos(z);
      const near = plantsNear(x, y, unit * FT.freeze.r).sort((a, b) => Math.hypot(slotXY(a)[0] - x, slotXY(a)[1] - y) - Math.hypot(slotXY(b)[0] - x, slotXY(b)[1] - y))[0];
      if (near) { z.skT = clock + FT.freeze.cd; mobSay(z, 'sk'); const [sx, sy] = slotXY(near); dangers.push({ x: sx, y: sy, r: unit * 0.08, t: 0, dur: FT.freeze.warn, col: '129,212,250', fn: () => sleepPlant(near, FT.freeze.ms, 'ice') }); }
    }
  }
  // 这一帧走路的额外倍数：冲刺中很快；亮箭头时蹲住不动；企鹅一会儿没挨打就滑起来
  const foeBoost = (z) => traitK(z) * (clock < (z.holdUntil || 0) ? 0 : z.warnUntil ? 0.15 : clock < (z.rushUntil || 0) ? z.rushK : 1) * (z.skill === 'slide' && clock - (z.lastHit ?? z.bornAt ?? 0) > FT.slide.wait ? FT.slide.k : 1);

  // ===== 12-13 怪物精修：新技能、新特性（foes.js 的 MOB_SKILLS / MOB_TRAITS，数在 FOE_TUNE） =====
  // 光环每一步算一次：哪些怪带着光环、在哪；地上的岩浆坑、黏液；怪扔出去的橡果 / 雪球
  const FOE_AURA_COL = { healAura: '38,166,154', frostAura: '77,208,225', guardAura: '176,190,197', smoke: '158,158,158', shroud: '94,53,177', drum: '255,112,67', ignite: '255,109,0', scare: '192,202,51' };
  const AURA_FX = { healAura: 'fx_aura_ring_heal', frostAura: 'fx_aura_ring_frost', guardAura: 'fx_aura_ring_guard', smoke: 'fx_aura_ring_veil', shroud: 'fx_aura_ring_veil', drum: 'fx_aura_ring_haste', ignite: 'fx_aura_ring_haste' };
  const FX_PENDING = new Set(); // 12-13 下午：14 张特效图都到了
  const fxImg = (n) => !FX_PENDING.has(n) && sprite(n); // 新特效图没到之前不去拉（免得一直 404），用画的
  let auras = []; // { z, k, x, y }
  const grounds = []; // 岩浆坑 / 黏液：{ kind: 'lava' | 'slime', x, y, r, until }
  const foeShots = []; // 怪扔的：{ kind, x0, y0, slot, t, dur, ms }
  const auraR = () => unit * FT.aura.r;
  function auraPass() {
    auras = [];
    for (const z of zombies) if (!z.dead && z.trait && z.dist > 0 && seen(z)) { const [x, y] = zPos(z); auras.push({ z, k: z.trait, x, y }); }
  }
  // (x, y) 在不在某种光环里（不算自己）
  const inAura = (k, x, y, self) => auras.some((a) => a.k === k && a.z !== self && Math.hypot(a.x - x, a.y - y) <= auraR());
  const hiddenFoe = (z) => clock < (z.hideUntil || 0) && !(clock < (z.dawnUntil || 0)); // 12-17 晨曦花照得出来
  // 走路倍数：战鼓、成群、踩到岩浆坑、雪球越滚越大
  function traitK(z) {
    if (z.boss || !z.affix) return 1;
    let k = 1;
    const [x, y] = zPos(z);
    if (auras.length && inAura('drum', x, y, z)) k *= FT.drum;
    if (z.trait === 'pack') {
      let n = 0; for (const o of zombies) if (o !== z && !o.dead && o.dist > 0 && Math.hypot(zPos(o)[0] - x, zPos(o)[1] - y) <= auraR()) n++;
      k *= 1 + Math.min(FT.pack.max, n * FT.pack.per);
    }
    if (grounds.length && !z.fly && grounds.some((g) => g.kind === 'lava' && Math.hypot(g.x - x, g.y - y) <= g.r)) k *= FT.puddle.k;
    if (z.skill === 'roll') k *= z.rollK || 1;
    return k;
  }
  // 植物出手间隔要乘几：吓唬、寒气光环、被黏液黏住
  function plantSlowK(px, py) {
    let k = 1;
    if (auras.length) { if (inAura('scare', px, py)) k /= FT.scare; if (inAura('frostAura', px, py)) k /= FT.frostAura; }
    if (grounds.length && grounds.some((g) => g.kind === 'slime' && Math.hypot(g.x - px, g.y - py) <= g.r + unit * 0.06)) k *= FT.slime.k;
    return k;
  }
  // 这一下伤害乘几（0 = 打不到 / 躲开了）
  function newDmgK(z, tick, opts) {
    if (hiddenFoe(z)) return 0;
    if (clock < (z.stoneUntil || 0) || clock < (z.cocoonUntil || 0)) {
      if (!tick && clock - (z.blockFx || 0) > 300) { z.blockFx = clock; const [x, y] = zPos(z); fx.text(x, y - unit * 0.14, '打不动', '#cfd8dc', 0.5); }
      return 0;
    }
    let k = 1;
    if (!tick && !opts.area && !z.boss) {
      const [x, y] = zPos(z);
      let dodge = z.skill === 'sidestep' ? FT.sidestep.chance : 0;
      if (auras.length && (inAura('smoke', x, y, z) || inAura('shroud', x, y, z))) dodge = Math.max(dodge, FT.veil);
      if (dodge && Math.random() < dodge) {
        if (clock - (z.dodgeFx || 0) > 250) { z.dodgeFx = clock; fx.text(x, y - unit * 0.14, '躲开！', '#e0e0e0', 0.5); }
        if (z.skill === 'sidestep') mobSay(z, 'sk');
        z.jolt = clock; return 0;
      }
      if (auras.length && inAura('guardAura', x, y, z)) k *= FT.guardAura;
    }
    if (clock < (z.shellUntil || 0)) k *= FT.shell.k;
    return k;
  }
  // 冒个字、闪一圈
  function foeCue(z, txt, col, li = null) { const [x, y] = zPos(z); fx.text(x, y - unit * 0.17, txt, col, 0.6); fx.burst(x, y - unit * 0.05, col, 8, 0.25); mobSay(z, 'sk', li); }
  // 离 (x, y) 最近的一株植物（r 以内）
  function nearestPlant(x, y, r) {
    let best = null; let bd = r;
    for (const s of slots) { if (!s.plant) continue; const [sx, sy] = slotXY(s); const d = Math.hypot(sx - x, sy - y); if (d <= bd) { bd = d; best = s; } }
    return best;
  }
  // 挨打以后
  function newOnHit(z, p, tick, x, y) {
    if (z.skill === 'roll' && !tick) z.rollAt = clock; // 雪球挨一下就变回原样
    if (z.skill === 'spikes' && p && !tick && Math.random() < FT.spikes.chance) { sleepPlant(slots.find((s) => s.plant === p), FT.spikes.ms, 'ice'); mobSay(z, 'sk'); }
    if (z.skill === 'shell' && !tick && clock >= (z.skT || 0) && clock >= (z.shellUntil || 0)) {
      z.shellHits = (z.shellHits || 0) + 1;
      if (z.shellHits >= FT.shell.hits) { z.shellHits = 0; z.shellUntil = clock + FT.shell.ms; z.holdUntil = z.shellUntil; z.skT = clock + FT.shell.ms + FT.shell.cd; foeCue(z, '缩进壳里！', '#d7ccc8'); }
    }
    if (z.skill === 'crust' && !z.crusted && z.hp < z.maxHp * FT.crust.at) {
      z.crusted = true; z.speed *= FT.crust.k; foeCue(z, '外壳裂开！', '#ff8a65');
      booms.push({ kind: 'fx_explosion', x, y: y - unit * 0.05, r: unit * 0.1, t: 0, dur: 380 });
    }
    if (z.skill === 'stone' && !z.stoned && z.hp < z.maxHp * FT.stone.at) {
      z.stoned = true; z.stoneUntil = clock + FT.stone.ms; z.holdUntil = z.stoneUntil; foeCue(z, '石化了！', '#cfd8dc');
    }
    if (z.skill === 'peel') {
      z.peelN = z.peelN || 0;
      while (z.peelN < FT.peel.steps.length && z.hp < z.maxHp * FT.peel.steps[z.peelN]) {
        z.peelN++; z.sz = (z.sz || 1) * FT.peel.size; z.speed *= FT.peel.k; foeCue(z, '剥掉一层叶子！', '#c5e1a5');
      }
    }
    if (z.skill === 'cocoon' && !z.cocooned && z.hp > 0 && z.hp < z.maxHp * FT.cocoon.at) {
      z.cocooned = true; z.cocoonUntil = clock + FT.cocoon.ms; z.holdUntil = z.cocoonUntil; foeCue(z, '结茧了…', '#fff59d', 0);
    }
  }
  // 倒下的时候
  function newOnDeath(z, x, y) {
    if (z.skill === 'puddle') { grounds.push({ kind: 'lava', x, y, r: unit * FT.puddle.r, until: clock + FT.puddle.ms }); fx.burst(x, y, '#ff7043', 10, 0.3); mobSay(z, 'sk'); }
    if (z.trait === 'swarm' && !z.mini) {
      for (let i = 0; i < FT.swarm.n; i++) { const m = spawnMini(z, 'bat', Math.max(1, Math.round(z.maxHp * FT.swarm.hp)), FT.swarm.size, -unit * 0.03 * i); m.look = z.look; }
      fx.text(x, y - unit * 0.16, '蜂群！', '#fff176', 0.6); mobSay(z, 'sk', 1);
    }
    if (z.skill === 'wisp' && !z.mini) {
      mobSay(z, 'sk');
      const src = { dist: z.dist, pi: z.pi };
      dangers.push({ x, y, r: unit * 0.07, t: 0, dur: FT.wisp.ms, col: '38,166,154', fn: () => {
        if (finished) return;
        const m = spawnMini(src, 'bat', Math.max(1, Math.round(z.maxHp * FT.wisp.hp)), 0.7); m.look = z.look; m.wisp = true;
        fx.text(x, y - unit * 0.12, '鬼火！', '#80cbc4', 0.6); fx.burst(x, y - unit * 0.05, '#4db6ac', 10, 0.3);
      } });
    }
  }
  // 每帧：光环回血、点燃、主动技能
  function newTick(z, dt) {
    if (z.boss) return;
    const [x, y] = zPos(z);
    if (z.look && z.seenAt == null && z.dist > lenOf(z) * 0.12 && seen(z)) z.seenAt = clock; // 走进来一小段再说，别贴着画面边
    if (!z.mini && z.seenAt != null && clock - z.seenAt < 4000) mobSay(z, 'in'); // 别的怪正在说话就等一等，4 秒内说不上就算了
    if (z.seenAt != null && !z.pSaid && (!z.skill || z.skill === 'slide') && clock - z.seenAt > 5000) { z.pSaid = true; mobSay(z, 'sk'); }
    if (auras.length) {
      if (z.hp < z.maxHp && inAura('healAura', x, y, z)) {
        z.hp = Math.min(z.maxHp, z.hp + z.maxHp * FT.healAura * dt / 1000);
        if (clock - (z.regenFx || 0) > 1100) { z.regenFx = clock; booms.push({ kind: 'fx_regen', x, y: y - unit * 0.08, r: unit * 0.05, t: 0, dur: 700 }); }
      }
      if (!z.cold && inAura('ignite', x, y, z)) z.cold = true; // 点燃：从此不怕冰
    }
    // 结茧结束：变成会飞的蛾，回一些血
    if (z.cocooned && !z.hatched && clock >= (z.cocoonUntil || 0)) {
      z.hatched = true; z.fly = true; z._zp = null; z.hp = Math.min(z.maxHp, z.hp + z.maxHp * FT.cocoon.heal); foeCue(z, '变成蛾子飞走了！', '#fff59d', 1);
    }
    // 扎根：站着回血
    if (z.skill === 'root' && clock < (z.holdUntil || 0) && z.rooting) z.hp = Math.min(z.maxHp, z.hp + z.maxHp * FT.root.pct * dt / 1000);
    // 雪球：一会儿没挨打就越滚越大
    if (z.skill === 'roll') {
      const t = clock - (z.rollAt ?? z.bornAt ?? 0) - FT.roll.wait;
      z.rollK = t > 0 ? Math.min(FT.roll.max, 1 + FT.roll.grow * t / 1000) : 1;
      z.sz = (z.sz0 || (z.sz0 = z.sz || 1)) * (0.85 + 0.15 * z.rollK);
      if (z.rollK > 1.4 && !z.rollSaid) { z.rollSaid = true; mobSay(z, 'sk'); } else if (z.rollK < 1.1) z.rollSaid = false;
    }
    // 黏液：一路留下黏液
    if (z.skill === 'slime' && !z.fly && clock - (z.slimeAt || 0) > 700 && z.dist > 0 && seen(z)) { z.slimeAt = clock; grounds.push({ kind: 'slime', x, y, r: unit * FT.slime.r * 0.5, until: clock + FT.slime.ms }); mobSay(z, 'sk'); }
    if (!z.skill || z.dist <= 0 || !seen(z) || clock < (z.stunUntil || 0) || clock < (z.holdUntil || 0) || hiddenFoe(z)) return;
    const sk = z.skill;
    if (z.skT == null) z.skT = clock + 1500 + Math.random() * 2000;
    if (clock < z.skT) return;
    if (sk === 'burrow') {
      if (!underFire(z)) { z.skT = clock + 300; return; }
      z.skT = clock + FT.burrow.cd; z.digAt = clock; z.hideUntil = clock + FT.burrow.ms + 100; mobSay(z, 'sk');
      fx.burst(x, y, '#a1887f', 8, 0.2);
      // 12-17：以前用 setTimeout（真实时间）：两倍速时先在原地露头再闪过去，暂停时也照样钻。改成游戏时钟，土里拱一道土包过去（foeTick 里走）
      z.dig = { t0: clock + 150, t1: clock + FT.burrow.ms * 0.55, d0: z.dist, d1: Math.min(lenOf(z) * 0.93, z.dist + lenOf(z) * FT.burrow.far), puff: 0 }; z.stopUntil = Math.max(z.stopUntil || 0, z.dig.t1);
    } else if (sk === 'leap') {
      if (!underFire(z) || z.vault) { z.skT = clock + 300; return; }
      z.skT = clock + FT.leap.cd; z.vault = { t0: clock, d0: z.dist, d1: Math.min(lenOf(z) * 0.93, z.dist + lenOf(z) * FT.leap.far) }; z.hideUntil = clock + VAULT_MS * 0.7;
      foeCue(z, '跳！', '#a5d6a7');
    } else if (sk === 'caller') {
      z.skT = clock + FT.caller.cd;
      if ((z.calls = (z.calls || 0) + 1) > FT.caller.max) { z.skT = clock + 1e9; return; }
      const m = spawnMini(z, 'bat', Math.max(1, Math.round(z.maxHp * FT.caller.hp)), 0.8, -unit * 0.04);
      m.look = MOBS.cellar_crow ? 'cellar_crow' : null; foeCue(z, '叫来乌鸦！', '#bcaaa4');
    } else if (sk === 'hex' || sk === 'firebreath' || sk === 'throw' || sk === 'snowball') {
      const c = FT[sk]; const near = nearestPlant(x, y, unit * c.r);
      if (!near) { z.skT = clock + 400; return; }
      z.skT = clock + c.cd * (0.85 + Math.random() * 0.3);
      if (sk !== 'hex') mobSay(z, 'sk');
      const [sx, sy] = slotXY(near);
      if (sk === 'hex') {
        dangers.push({ x: sx, y: sy, r: unit * 0.08, t: 0, dur: c.warn, col: '126,87,194', fn: () => { sleepPlant(near, c.ms, 'hex'); fx.burst(sx, sy - unit * 0.05, '#b39ddb', 10, 0.3); } });
        foeCue(z, '诅咒！', '#d1c4e9');
      } else if (sk === 'firebreath') {
        z.holdUntil = clock + c.warn + 300;
        dangers.push({ x: sx, y: sy, r: unit * 0.08, t: 0, dur: c.warn, col: '255,82,82', fn: () => { if (z.dead) return; { const L = Math.hypot(sx - x, sy - y) || 1; const o = Math.min(L * 0.5, unit * (z.boss ? 0.12 : 0.055)); /* 从嘴前面开始喷，不盖住自己的脸 */ flames.push({ x: x + ((sx - x) / L) * o, y: y - unit * 0.05 + ((sy - y) / L) * o, tx: sx, ty: sy, t: 0, foe: true }); } sleepPlant(near, c.ms, 'fire'); } });
      } else foeShots.push({ kind: sk, x0: x, y0: y - unit * 0.06, slot: near, t: 0, dur: 520, ms: c.ms });
    } else if (sk === 'ward') {
      z.skT = clock + FT.ward.cd;
      const near = zombies.filter((o) => !o.dead && !o.boss && o.dist > 0 && Math.hypot(zPos(o)[0] - x, zPos(o)[1] - y) <= unit * FT.ward.r).sort((a, b) => (a.ab || 0) - (b.ab || 0)).slice(0, FT.ward.n);
      for (const o of near) o.ab = Math.max(o.ab || 0, FT.ward.ab);
      foeCue(z, '护盾术！', '#9fa8da');
    } else if (sk === 'root') {
      if (!underFire(z) || z.hp > z.maxHp * 0.85) { z.skT = clock + 400; return; }
      z.skT = clock + FT.root.cd; z.holdUntil = clock + FT.root.ms; z.rooting = true; foeCue(z, '扎根回血', '#a5d6a7');
    } else z.skT = clock + 1e9; // 别的技能不在这里放
  }
  // 地上的东西过期、扔出去的东西飞到了
  function foeFxAct(dt) {
    for (let i = grounds.length - 1; i >= 0; i--) if (clock > grounds[i].until) grounds.splice(i, 1);
    for (let i = foeShots.length - 1; i >= 0; i--) {
      const s = foeShots[i]; s.t += dt;
      if (s.t < s.dur) continue;
      foeShots.splice(i, 1);
      if (!s.slot.plant) continue;
      const [sx, sy] = slotXY(s.slot);
      if (s.kind === 'snowball') { sleepPlant(s.slot, s.ms, 'ice'); fx.burst(sx, sy - unit * 0.04, '#e1f5fe', 10, 0.3); } else { sleepPlant(s.slot, s.ms, 'stun'); fx.burst(sx, sy - unit * 0.04, '#bcaaa4', 8, 0.25); }
    }
    for (const z of zombies) if (z.rooting && clock >= (z.holdUntil || 0)) z.rooting = false;
  }
  // 光环圈（12-16 重做：以前一张环形图铺满整个范围，地上一个大圈，孩子说太傻）：
  // 范围只铺一层淡淡的同色（中间淡、边上浓）+ 一条细边；环形图缩小放在脚下；从脚下往外扩一圈波纹（在往外放光环）；边上 3 颗光点绕着转
  function drawAuraRing(z, x, y, now) {
    const r = auraR(); const col = FOE_AURA_COL[z.trait]; const sd = z.wob || 0;
    const ga = ctx.globalAlpha;
    ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.5);
    const gr = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
    gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(0.7, `rgba(${col},0.06)`); gr.addColorStop(1, `rgba(${col},0.16)`);
    ctx.globalAlpha = ga; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.lineCap = 'round';
    ctx.globalAlpha = ga * 0.35; ctx.strokeStyle = `rgb(${col})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
    const u = (now / 1500 + sd) % 1; // 往外扩的波纹
    ctx.globalAlpha = ga * 0.45 * (1 - u) * Math.min(1, u * 5); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(x, y, r * (0.2 + 0.8 * u), r * 0.5 * (0.2 + 0.8 * u), 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    const im = AURA_FX[z.trait] && fxImg(AURA_FX[z.trait]);
    if (im) { const w = unit * 0.2 * (1 + 0.04 * Math.sin(now / 300 + sd)); const h = w * (im.height / im.width); ctx.globalAlpha = ga * (0.75 + 0.2 * Math.sin(now / 400 + sd)); ctx.drawImage(im, x - w / 2, y - h / 2, w, h); }
    ctx.globalAlpha = ga;
    for (let k = 0; k < 3; k++) {
      const an = now / 1300 + sd + (k / 3) * Math.PI * 2; const tw = 0.6 + 0.4 * Math.sin(now / 170 + k * 2 + sd);
      softGlow(x + Math.cos(an) * r, y + Math.sin(an) * r * 0.5, unit * 0.022 * (0.8 + 0.3 * tw), col, 0.7 * tw);
    }
    ctx.globalAlpha = ga;
  }
  // 地上的岩浆坑、黏液
  function drawFoeGroundFx(now) {
    for (const g of grounds) {
      const a = Math.min(1, (g.until - clock) / 600);
      const im = fxImg(g.kind === 'lava' ? 'fx_lava_puddle' : 'fx_slime_puddle');
      ctx.globalAlpha = 0.75 * a;
      if (im) ctx.drawImage(im, g.x - g.r, g.y - g.r * 0.55, g.r * 2, g.r * 1.1);
      else {
        ctx.fillStyle = g.kind === 'lava' ? `rgba(255,${110 + 30 * Math.sin(now / 200)},40,1)` : 'rgba(124,179,66,1)';
        ctx.beginPath(); ctx.ellipse(g.x, g.y, g.r, g.r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  // 扔出去的橡果、雪球：抛物线飞过去
  function drawFoeShots() {
    for (const s of foeShots) {
      const [tx, ty] = slotXY(s.slot); const k = Math.min(1, s.t / s.dur);
      const x = s.x0 + (tx - s.x0) * k; const y = s.y0 + (ty - unit * 0.05 - s.y0) * k - Math.sin(Math.PI * k) * unit * 0.12;
      const im = fxImg(s.kind === 'snowball' ? 'fx_snowball_shot' : 'fx_acorn'); const r = unit * 0.025;
      if (im) ctx.drawImage(im, x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2);
      else { ctx.fillStyle = s.kind === 'snowball' ? '#f5fbff' : '#8d5a2b'; ctx.strokeStyle = s.kind === 'snowball' ? '#90caf9' : '#4e2f12'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    }
  }

  function askShield(z) {
    if (finished || z.dead || !z.shield) return;
    // 正在选卡、选坑、看提示时先不弹：等它们关掉再问（以前叠在选坑上弹，答完把游戏放开了，选坑时怪物照走、又弹选卡，点不了）
    if (overlayOpen() || paused) { shieldQueue.unshift(z); return; } // 正忙：放回队伍最前面，等 nextPopup 再叫
    paused = true;
    // 12-15：题目加载时已经退出对战：不再弹题（和棋局同一个问题）
    learnQuiz(1).then((qs) => !finished && runQuiz(qs, { title: 'Boss 的知识护盾：答对就破', onDone: (r) => {
      if (finished) return;
      if (r.correct >= 1) { z.shield = false; sfx.win?.(); banner('bn_shield_break', '护盾破了！', '现在打它全额伤害', '#81d4fa', 1300); fx.shake(5, 300); } else toast(r.quit ? '护盾还在：Boss 只掉四分之一的血' : '没答对：护盾还在，下一只 Boss 再试');
      paused = overlayOpen(); last = performance.now();
    } })).catch(() => { paused = overlayOpen(); last = performance.now(); });
  }

  // 12-12 夜（性能）：位置按「走了多远 / 哪条路 / 飞不飞 / 画面大小」缓存一份：排序比较、找目标、每帧排图层时一只怪物要问好多次，
  // 以前每次都沿路一段段重算。返回的数组别去改它（都是只读的，新位置会新建一个）
  function zPos(z) {
    const c = z._zp;
    if (c && c.d === z.dist && c.pi === z.pi && c.f === z.fly && c.u === unit) return c.p;
    const [x, y] = posAt(z.dist, z.pi);
    const p = [x, y - (z.fly ? unit * FLY_H : 0)];
    z._zp = { d: z.dist, pi: z.pi, f: z.fly, u: unit, p };
    return p;
  }
  // 看得见的怪物（第 18 轮）：走进画面以后才能被打。以前射程伸到画面外面，怪物还没露脸就被打死了
  // 手机竖屏地图左右会被裁掉一截，左右也按屏幕边算
  // 2026-12-08：以前只看脚（脚进来 6% 就算），身子大半还在画面外就被打死了。现在要身子大半进了画面才算（按画出来的大小算，Boss 更大）
  // 激光照到怪物身上：一朵光花（灼烧的是火花），巨激光的更大
  function laserHit(x, y, w, burn, big) {
    booms.push({ kind: burn ? 'fx_el_fire_hit' : 'fx_el_light_hit', x, y, r: Math.max(unit * 0.045, w * (big ? 2.2 : 1.6)), t: 0, dur: 260 });
  }
  // 12-19 所有电（礼貌豆连锁电、落雷、闪电兔连跳、星星镖弹射、电元素、闹钟花电、彩虹电…）共用一种画法：
  //   外面一层宽的彩色光晕、中间一条彩色电、里面一条白芯，三层都有保底粗细（以前白芯 1.5 像素，手机上像头发丝）
  // 12-19 晚 用户：闪电效果很不好（三层亮线叠加发光，在草地上发白、像一根细线）→ 改成卡通闪电图（docs/design/2026-12-19-闪电出图提示词.md）：
  //   图转到起点→终点的方向、拉到这段长度；黄 / 青两套，每 80 毫秒换一张、上下翻一翻，就是噼啪闪；图没加载好时还用原来的线
  const BOLT_IMG = { y: ['fx_ltn_arc1', 'fx_ltn_arc2'], c: ['fx_ltn_arc3'], beam: ['fx_ltn_beam'] };
  const fadeMemo = new Map();
  function fadeTop(im) {
    if (!im || !(im.width > 4)) return null; let c = fadeMemo.get(im); if (c) return c;
    c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d');
    x.drawImage(im, 0, 0); const g = x.createLinearGradient(0, 0, 0, im.height * 0.4); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, im.width, im.height * 0.4); fadeMemo.set(im, c); return c;
  }
  // 2027-01-01 光、电重画成透明底、描了边的：照平常画一遍，不叠亮（叠亮会发白，描边也没了）；新图没下到、顶着用旧图时还是叠亮
  const flat = (n) => (FX4.has(n) || FX4_ONE.has(n)) && !sprite(n)?.old; const blend = (n) => (flat(n) ? 'source-over' : 'lighter');
  function strokeBolt(pts, wk, rgb, fade, kind) {
    const [x1, y1] = pts[0]; const [x2, y2] = pts[pts.length - 1]; const L = Math.hypot(x2 - x1, y2 - y1);
    const set = BOLT_IMG[kind || (+rgb.split(',')[0] < 200 ? 'c' : 'y')]; const v = Math.floor(clock / 60) + Math.round(x1 / 53);
    const bn = set[v % set.length]; const bim = L > 2 && sprite(bn);
    if (bim && flat(bn)) {
      const beam = kind === 'beam'; const h = Math.min(Math.max(14, unit * 0.075) * Math.min(1.35, Math.max(0.65, wk)), L * 0.6);
      const sw = Math.min(bim.width, (L / h) * bim.height * 1.5); // 短的只取图的一截，不把整条电压成弹簧
      ctx.save(); ctx.globalAlpha = fade; ctx.translate(x1, y1); ctx.rotate(Math.atan2(y2 - y1, x2 - x1));
      if (beam) { ctx.fillStyle = '#ffe26a'; ctx.strokeStyle = '#6b3510'; ctx.lineWidth = h * 0.09; for (const cx of [0, L]) { ctx.beginPath(); ctx.arc(cx, 0, h * 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } } // 直的那条两头是圆的，不是一刀切平
      ctx.scale(1, (v >> 1) % 2 ? -1 : 1); ctx.drawImage(bim, 0, 0, sw, bim.height, 0, -h / 2, L, h); ctx.restore(); return;
    }
    if (bim) { // 黑底发光图叠加上去；长度拉到这一段，粗细不跟着长度变（短的也不糊成一团）
      const h = Math.min(Math.max(12, unit * 0.075) * wk * (kind === 'beam' ? 1.6 : 1), L * 0.5);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade; ctx.translate(x1, y1); ctx.rotate(Math.atan2(y2 - y1, x2 - x1)); ctx.scale(1, (v >> 1) % 2 ? -1 : 1);
      ctx.drawImage(bim, 0, -h / 2, L, h); ctx.drawImage(bim, 0, -h / 2, L, h); ctx.restore(); return; // 叠两遍：草地亮，一遍发虚
    }
    const path = () => { ctx.beginPath(); pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); };
    const gc = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [lw, mn, c, al] of [[0.05, 9, `rgb(${rgb})`, 0.28], [0.02, 4, `rgb(${rgb})`, 0.9], [0.008, 2.2, '#ffffff', 1]]) {
      ctx.globalAlpha = al * fade; ctx.strokeStyle = c; ctx.lineWidth = Math.max(mn, unit * lw) * wk; path(); ctx.stroke();
    }
    ctx.globalCompositeOperation = gc; ctx.globalAlpha = 1;
  }
  // 两点之间的折线电：seg 段，抖动幅度 amp；seed 每 70 毫秒换一次（噼啪地变形，不是每帧乱抖）
  function boltPts(x1, y1, x2, y2, seed, amp, seg = 8) {
    const nx = -(y2 - y1); const ny = x2 - x1; const nl = Math.hypot(nx, ny) || 1; const pts = [];
    for (let v = 0; v <= seg; v++) { const f = v / seg; const j = v && v < seg ? Math.sin(seed + v * 2.3) * amp * (0.6 + 0.4 * Math.sin(seed * 1.7 + v)) : 0; pts.push([x1 + (x2 - x1) * f + (nx / nl) * j, y1 + (y2 - y1) * f + (ny / nl) * j]); }
    return pts;
  }
  // 蹦床草把怪物抓上来弹回去的那一段：返回这一帧画在哪（屏幕坐标）和姿势；抓的时候顺便画伸过去的藤蔓
  function trampAt(z) {
    const v = z.vault; const tr = v.tramp; const t = Math.min(1, (clock - v.t0) / v.ms);
    if (t < TR_GRAB) { // 藤蔓伸过去，把怪物拽到蹦床上（弯一点、先快后慢）
      hold(tr.p); const [rx, ry] = mouthXY(tr.p) || [tr.px, tr.py + unit * 0.03]; // 藤蔓从蹦床面上伸出去
      const a = t / TR_GRAB; const e = 1 - (1 - a) ** 2; const x = tr.x0 + (tr.px - tr.x0) * e; const y = tr.y0 + (tr.py - tr.y0) * e - Math.sin(a * Math.PI) * unit * 0.12;
      ctx.save(); ctx.strokeStyle = '#3f7d20'; ctx.lineWidth = unit * 0.018; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.quadraticCurveTo((rx + x) / 2, Math.min(ry, y) - unit * 0.08, x, y - unit * 0.05); ctx.stroke();
      ctx.strokeStyle = '#8bc34a'; ctx.lineWidth = unit * 0.008; ctx.stroke(); ctx.fillStyle = '#7cb342'; ctx.beginPath(); ctx.arc(x, y - unit * 0.05, unit * 0.017, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      return { x, y, dy: 0, sx: 0.92, sy: 1.08, rot: -0.5 * Math.sin(a * Math.PI), shadow: 0.3 };
    }
    if (t < TR_LAUNCH) { // 在蹦床上蹦两下，第二下蹲得最低（蓄力）
      const a = (t - TR_GRAB) / (TR_LAUNCH - TR_GRAB); const hop = Math.abs(Math.sin(a * Math.PI * 2)); const k = a < 0.5 ? 0.6 : 1;
      const sq = hop < 0.25 ? (0.25 - hop) * 4 * k : 0; hold(tr.p, sq > 0.3 ? 2 : 1); // 怪踩下来，蹦床跟着压下去
      return { x: tr.px, y: tr.py - hop * unit * 0.09 * k, dy: 0, sx: 1 + 0.2 * sq, sy: 1 - 0.25 * sq, rot: 0, shadow: 0.5 };
    }
    // 弹上天，转着圈落回后面的路上
    const a = (t - TR_LAUNCH) / (1 - TR_LAUNCH); const [lx, ly] = posAt(v.d1, z.pi); if (a < 0.45) hold(tr.p, a < 0.22 ? 3 : a < 0.34 ? 4 : 5); // 弹出去那一下
    const x = tr.px + (lx - tr.px) * a; const y = tr.py + (ly - tr.py) * a - Math.sin(a * Math.PI) * unit * 0.55;
    return { x, y, dy: 0, sx: 1, sy: 1, rot: a * Math.PI * 2 * (lx < tr.px ? -1 : 1), shadow: a > 0.85 ? (a - 0.85) / 0.15 : 0.15 };
  }
  // 2026-12-24：露半个身子就挨打，靠顶上的植物总在顶栏边上把怪打没了，打斗和大招全挤在屏幕最上头。
  //   现在进场分两步：先快步走进来（entering，这时打不到、也不掉血），整个身子连血条都露出来了才开打（z.inn 记住，被打退回去也还算）
  const enterD = (z) => {
    const need = unit * ((z.boss ? 0.28 : 0.26) * (z.sz || 1) + (z.fly ? FLY_H : 0)); const { pts, segs } = paths[z.pi || 0]; let d = 0;
    for (let i = 0; i < segs.length && d < h * 0.32; i++) { if (pts[i][1] >= need) return d; d += segs[i]; } return Math.min(d, h * 0.32); // 有的路一进来就横着走：最多等这么远
  };
  const entering = (z) => { if (z.inn) return false; if (z.inU !== unit) { z.inU = unit; z.inD = enterD(z); } if (z.dist >= z.inD || clock - (z.inAt ??= clock) > 9000) { z.inn = true; return false; } return true; };
  function seen(z) {
    if (entering(z)) return false;
    const [x, y] = zPos(z);
    const sz = unit * (z.boss ? 0.24 : 0.14) * 1.35 * (z.sz || 1);
    const m = sz * 0.3;
    return y >= sz * 0.45 && x >= m && x <= w - m;
  }

  // 挨打闪的颜色（按元素）
  const HIT_COL = { fire: '#ff8a3d', ice: '#8fdcff', poison: '#c77dff', thunder: '#fff176', light: '#ffe082', earth: '#e0b98a', crit: '#ffd54f' };
  // opts.area：范围攻击（不触发电的连锁）；opts.freeze：这一下要冻住；跳伤 / 连锁传 tick = true（不再触发效果）
  let hitSndAt = -1e9;
  function hurt(z, dmg, p, tick = false, opts = {}) {
    if (z.dead || entering(z)) return;
    // 练满特技的植物打中：冒金星（0.09 秒最多一次，不刷屏）
    if (p && !tick && runMax[p.key] && clock - (p.mxT || -1e9) > 90) {
      p.mxT = clock; const [zx, zy] = zPos(z);
      fx.burst(zx, zy - unit * 0.04, '#ffd54f', 4, 0.32);
      if (Math.random() < 0.3) booms.push({ kind: 'fx_impact_crit', x: zx, y: zy - unit * 0.04, r: unit * 0.075, t: 0, dur: 320 });
    }
    const r = p?.role;
    const md = p && modOf(p.key);
    // 跳伤（tick）在挂上的时候已经算过这些倍数了
    if (md && !tick) dmg *= (z.boss ? md.boss : 1) * (z.fly ? md.fly : 1);
    if (!tick && clock < (z.vulnUntil || 0)) dmg *= 1 + z.vulnK;
    // 12-20 第 3 版属性机制：冻在冰里的挨打 ×1.5（碎冰）；挂着光的审判印记的，大家打它更疼
    if (!tick && clock < (z.frozeUntil || 0)) dmg *= 1.5;
    if (!tick && clock < (z.markUntil || 0)) dmg *= 1 + (z.markK || 0.15);
    if (bossWeak(z)) { dmg *= 2; if (clock - (z.weakHit || -1e9) > 900) { z.weakHit = clock; faHit('weak'); } }
    if (z.shield) dmg *= 0.25; // 知识护盾
    let crit = false; let lcrit = false;
    if (!tick && p) {
      // 羁绊：铜墙铁壁（被墙拦住的）、冰火两重天（火打被冻慢的）
      if (BOND.wall && clock - (z.blockT ?? -1e9) < 250) { dmg *= 1.3; bondPop('wall', z); }
      if (BOND.icefire && p.els?.includes('fire') && clock < z.slowUntil) { dmg *= 1.4; bondPop('icefire', z); }
      // 光：每 4 下（阳光普照 3 下）一下暴击
      if (p.ep > 0 && p.els?.includes('light') && ++p.critN % (BOND.sunlight ? 3 : 4) === 0) { dmg *= 1.6 + 0.4 * p.ep; crit = true; lcrit = true; if (BOND.sunlight) bondPop('sunlight', z); }
      // 12-15 暴击光环：身边有暴击花的植物，每下两成机会双倍
      if (!crit && p.auraKinds?.has('crit') && Math.random() < Math.min(0.45, 0.2 * auUp(p, 'crit'))) { dmg *= 2; crit = true; faHit('crit'); }
      // 绝招：残血直接打倒
      if (md.execute && !z.boss && z.hp - dmg <= z.maxHp * md.execute) dmg = Math.max(dmg, z.hp);
    }
    if (md && !tick) {
      if (md.stun) stun(z, md.stun);
      if (md.trip && !z.tripped) { z.tripped = true; stun(z, md.trip); }
      if (md.vuln) { z.vulnK = clock < (z.vulnUntil || 0) ? Math.max(z.vulnK, md.vuln) : md.vuln; z.vulnUntil = clock + 3000; }
      if (md.dot) z.dot = { dps: Math.max(z.dot && clock < z.dot.until ? z.dot.dps : 0, dmg * md.dot), until: clock + 2000, p, fire: r === ROLES.dragon && !iceBreath(p.key) };
    }
    // 12-13 新技能：钻在土里 / 跳在空中打不到；石化、结茧不掉血；横走、烟幕、夜幕有机会躲开；缩壳、守护光环减伤
    const nk = newDmgK(z, tick, opts);
    if (nk === 0) return;
    dmg *= nk;
    // 怪物词缀 / 技能：护盾先挡（一下一层）、举盾减伤、铁皮 / 硬皮挡小伤害
    if (z.ab > 0) {
      if (!tick) {
        z.ab--; hitFeel(z, clock, 0.35, 0);
        const [bx2, by2] = zPos(z);
        fx.text(bx2, by2 - unit * 0.12, z.ab ? '挡' : '护盾碎了', '#90caf9', 0.55);
        booms.push({ kind: 'fx_shield_hit', x: bx2, y: by2 - unit * 0.06, r: unit * (z.ab ? 0.075 : 0.11) * (z.boss ? 1.5 : 1), t: 0, dur: z.ab ? 220 : 380 });
        if (!z.ab) fx.burst(bx2, by2 - unit * 0.05, '#bbdefb', 12, 0.35);
      }
      return;
    }
    if (clock < (z.guardUntil || 0)) dmg *= FT.guard.k;
    if ((z.skill === 'hide' || z.affix?.includes('armor')) && dmg < z.maxHp * FT.armor.below) dmg *= FT.armor.k;
    // 12-20 修：以前这里四舍五入成整数。烧 / 毒 / 放大镜这种跳伤一下只有 1 点左右，碰上知识护盾（×0.25）、举盾这些减伤，每下都变成 0，一直飘「0」不掉血。
    // 现在不取整，零头照样扣（血量可以带小数，显示的数字再取整）
    const real = z.fly && r && !r.air && !opts.air ? dmg * 0.5 : dmg;
    if (p?.key) { const d = Math.min(real, Math.max(0, z.hp)); dmgBy[p.key] = (dmgBy[p.key] || 0) + d; p.dmgDone = (p.dmgDone || 0) + d; }
    z.hp -= real;
    // 12-12：一直挨打时不再一直闪 —— 隔了 1 秒没挨打、这一下才闪（连着打只闪第一下），跳伤不闪
    const fresh = !tick && clock - (z.lastHit ?? -1e9) > 1000;
    z.lastHit = clock;
    foeOnHit(z, p, tick);
    if (z.coopW && coopOn()) {
      myBossDmg[z.coopW] = (myBossDmg[z.coopW] || 0) + real;
      link.op({ t: 'boss', w: z.coopW, dmg: myBossDmg[z.coopW] });
    }
    // 挨打闪一下：按打它的元素闪颜色（火橙、冰蓝、毒紫……），普通的闪白；跳伤（烧 / 毒）只淡淡闪一下状态色；暴击闪金色、闪得久一点
    const hel = tick ? (z.dot?.fire ? 'fire' : z.dot?.poison ? 'poison' : null) : opts.freeze ? 'ice' : p?.icy ? 'ice' : p?.ep > 0 ? p.el : null;
    // 12-16：跳伤（烧 / 毒，一秒掉好几次）不闪也不压扁：已经着火了，身上一直是橙色，闪来闪去看得眼花
    const iced = clock < (z.frozeUntil || 0); // 冻在冰块里：挨打也不闪、不压扁（冰块稳稳的）
    if (fresh && !tick && !iced) { z.flashCol = crit ? HIT_COL.crit : HIT_COL[hel] || '#fff'; z.flashA = 0.75; z.flash = 110; }
    // 打中的声音：就在打中这一刻响（以前只有炸弹类有声音，豌豆、星星打中没声音）；很密的时候 0.07 秒最多响一次
    if (!tick && !opts.area && clock - hitSndAt > 70) { hitSndAt = clock; sfx.pop?.(); }
    // 打击感：压扁 + 往后退一下（跳伤只闪白）；重的一下（暴击 / 25 以上）让它顿一下，最多 0.4 秒一次
    const heavy = !tick && (crit || real >= 25);
    if (!tick && !iced) hitFeel(z, clock, Math.min(1, 0.45 + real / Math.max(1, z.maxHp * 0.3)), unit * (heavy ? 0.03 : 0.016) * (z.boss ? 0.35 : 1));
    if (heavy && clock - (z.stopAt ?? -1e9) > 400) { z.stopAt = clock; z.stopUntil = clock + 60; }
    // 重的一下身上炸开一朵冲击花（暴击是更大的金色那朵）
    if (lcrit) { // 12-19 光系暴击：身上炸开一朵金色星光，蹦出几颗小星星（看得出是「光」的暴击）
      const [lx, ly] = zPos(z); booms.push({ kind: sprite('fx_gl_nova') ? 'fx_gl_nova' : 'fx_sun_hit', x: lx, y: ly - unit * 0.07, r: unit * 0.075 * (z.boss ? 1.4 : 1), t: 0, dur: 360, add: true });
      fx.burst(lx, ly - unit * 0.07, '#ffe082', 7, 0.3);
    }
    if (heavy && (crit || !ownSplash(p?.key) || skinShotOf(p)) && clock - (z.impAt ?? -1e9) > 180) { /* 豌豆一家有自己画的爆开，只有暴击才再叠一朵 */ z.impAt = clock; const [ix, iy] = zPos(z); booms.push({ kind: crit ? 'fx_impact_crit' : 'fx_impact', x: ix, y: iy - unit * 0.06, r: unit * (crit ? 0.1 : 0.07) * (z.boss ? 1.4 : 1), t: 0, dur: crit ? 300 : 220 }); }
    if (!tick && p && z.hp > 0) {
      if (p.ep > 0) elementHit(z, real, p, opts);
      if (opts.freeze && !z.cold) { stun(z, 1200); z.frozeUntil = z.stunUntil; chill(z, 0.5, 2000, clock); const [fx1, fy1] = zPos(z); booms.push({ kind: 'fx_slow', x: fx1, y: fy1 - unit * 0.05, r: unit * 0.08, t: 0, dur: 420 }); }
    }
    if (!tick && p && !opts.rb && z.hp > 0 && p.auraKinds?.has('rainbow')) { // 彩虹子弹：随机带火、冰、电
      const e = Math.floor(Math.random() * 3); const [ex, ey] = zPos(z); faHit('rainbow'); const ru = auUp(p, 'rainbow');
      if (e === 0) { z.dot = { dps: Math.max(z.dot && clock < z.dot.until ? z.dot.dps : 0, real * 0.35 * ru), until: clock + 2000, p, fire: true }; fx.burst(ex, ey - unit * 0.05, '#ff7043', 4, 0.2); }
      else if (e === 1) { chill(z, Math.min(0.5, 0.35 * ru), 1200, clock); fx.burst(ex, ey - unit * 0.05, '#81d4fa', 4, 0.2); }
      else {
        const n = zombies.find((o) => !o.dead && o !== z && o.dist > 0 && Math.hypot(zPos(o)[0] - ex, zPos(o)[1] - ey) <= unit * 0.13);
        if (n) { const [nx2, ny2] = zPos(n); beams.push({ x1: ex, y1: ey - unit * 0.05, x2: nx2, y2: ny2 - unit * 0.05, t: 0, zig: true, col: '200,160,255' }); hurt(n, real * 0.4 * ru, p, false, { rb: true }); }
      }
    }
    if (crit) { const [cx, cy] = zPos(z); fx.shake(3, 160); fx.text(cx, cy - unit * 0.16, '暴击!', '#ffca28', 0.75); glows.push({ x: cx, y: cy - unit * 0.05, r: unit * 0.13, t: 0, dur: 260, col: '255,225,120' }); }
    // 伤害数字：每只怪物最多 0.45 秒冒一次（中间的伤害加起来），一下打 25 以上的马上冒、字大一点
    // 12-12：直接打中的马上冒（0.15 秒内的合在一起），跳伤还是 0.45 秒合一次 —— 数字和打中同步
    z.numAcc = (z.numAcc || 0) + real;
    if ((real >= 25 || clock - (z.numAt ?? -1e9) >= (tick ? 450 : 150)) && z.numAcc >= 0.5) { // 攒不到 1 点先不飘（不飘「0」），零头留着下次一起
      const [x, y] = zPos(z);
      if (!opts.quiet && !ults.some((u) => u.t >= 0 && !u.sumAt)) fx.text(x + (Math.random() - 0.5) * unit * 0.04, y - unit * 0.1, String(Math.round(z.numAcc)), real >= 25 ? '#ffd23f' : tick && hel ? HIT_COL[hel] : '#fff', real >= 25 ? 0.7 : 0.45);
      z.numAcc = 0; z.numAt = clock;
    }
    if (z.hp <= 0) { if (p && !z.dead) { killsBy[p.key] = (killsBy[p.key] || 0) + 1; z.killer = p; if (clock - (p.hopAt ?? -1e9) > 700) p.hopAt = clock; } if (p?.pst === 'pop' && !z.dead) popBurst(z, p); kill(z); }
  }

  // 停住：Boss 只停一半时间
  function stun(z, ms) {
    // 同一只精英连续被控时，后续眩晕缩短，第一下仍能完整打断。
    const chained = pressure && (z.boss || z.elite) && clock < (z.stunUntil || 0) + 300 && z.stunUntil;
    const until = clock + ms * (z.boss ? 0.4 : 1) * (chained ? boost.chain : 1);
    if (until > (z.stunUntil || 0)) z.stunUntil = until;
  }

  function kill(z) {
    z.dead = true;
    if (z.look && !z.mini) mobKills[z.look] = (mobKills[z.look] || 0) + 1;
    foeOnDeath(z);
    const [x, y] = zPos(z);
    if (z.spore && clock < z.spore.until) { // 孢子寄生：倒下时头上的毒蘑菇炸开一团孢子云，旁边 2 只也被寄生
      const sp = z.spore; z.spore = null;
      zones.push({ kind: 'cloud', p: sp.p, x, y: y - unit * 0.02, r: unit * 0.1, t: 0, dur: 1800, tick: 0, dps: sp.dps });
      puffs.push({ x, y: y - unit * 0.08, r: unit * 0.06, t: 0, dur: 520, col: '#b388ff' }); fx.burst(x, y - unit * 0.08, '#ce93d8', 8, 0.25);
      for (const o of nearFoes(x, y, unit * 0.18, z).slice(0, 2)) if (!o.spore) { o.spore = { until: clock + 2600, p: sp.p, dps: sp.dps }; o.dot = { dps: Math.max(o.dot && clock < o.dot.until ? o.dot.dps : 0, sp.dps), until: clock + 2600, p: sp.p, poison: true }; }
    }
    // 12-20 毒：中毒的怪物倒下，毒传给旁边 2 只（觉醒的范围翻倍、传 3 只），中间连一道紫线
    if (z.psnN && z.dot?.poison && clock < z.dot.until && z.psnP) {
      const n = Math.ceil(stackOn(z, 'psnN') / 2) || 1;
      for (const o of nearFoes(x, y, unit * (z.psnAw ? 0.3 : 0.16), z).slice(0, z.psnAw ? 3 : 2)) {
        const [ox, oy] = zPos(o); stacks(o, 'psnN', n, 5, 3200); o.psnP = z.psnP; o.psnAw = z.psnAw;
        o.dot = { dps: Math.max(o.dot && clock < o.dot.until && o.dot.poison ? o.dot.dps : 0, z.dot.dps * 0.7), until: clock + 3000, p: z.psnP, poison: true };
        beams.push({ x1: x, y1: y - unit * 0.05, x2: ox, y2: oy - unit * 0.05, t: 0, zig: false, col: '186,104,200' }); puffs.push({ x: ox, y: oy - unit * 0.05, r: unit * 0.04, t: 0, dur: 500, col: '#ce93d8' });
      }
    }
    const xk = flowerOnKill(z, x, y);
    fx.burst(x, y - unit * 0.05, '#fff', 6, 0.3);
    // 往后被打飞：记下往哪边飞（和走路方向相反），落地时再冒烟（zombiesAct 里）
    const [bx, by] = posAt(Math.max(0, z.dist - unit * 0.05), z.pi);
    const bl = Math.hypot(bx - x, by - y) || 1;
    z.dieX = (bx - x) / bl; z.dieY = (by - y) / bl;
    // 经验光点飞向左下角的经验条
    fx.orb(x, y - unit * 0.05, unit * 0.12, h + 8, '#b9f6ca', null, 620);
    if (z.boss) { fx.ring(x, y - unit * 0.05, unit * 0.35, '#ffd23f', 600); fx.shake(6, 350); }
    sfx.zombieDown();
    // 12-17 连杀：1.2 秒里打倒 3 只起，在最后倒下的那只头上冒「三连！」，到 5、7、10 只再冒一次（不一直刷）
    if (!z.mini || z.boss) {
      killLog.push(clock); while (killLog.length && killLog[0] < clock - 1200) killLog.shift();
      const n = killLog.length; if (n < 3) comboShown = 0;
      const cw = n >= 10 ? '十连杀！' : n >= 7 ? '七连！' : n >= 5 ? '五连！' : n >= 3 ? '三连！' : '';
      const lv = n >= 10 ? 10 : n >= 7 ? 7 : n >= 5 ? 5 : n >= 3 ? 3 : 0;
      if (cw && lv > comboShown) {
        comboShown = lv; faHit('combo');
        fx.text(x, y - unit * 0.2, cw, lv >= 7 ? '#ff7043' : '#ffd23f', lv >= 5 ? 1.15 : 0.95); fx.shake(lv >= 5 ? 4 : 2, 160);
        glows.push({ x, y: y - unit * 0.08, r: unit * (0.1 + lv * 0.012), t: 0, dur: 320, col: '255,210,63' });
        sfx.coin?.();
      }
    }
    if (z.elite && !z.mini && !z.boss) dropLoot(x, y, false, wave % 3 === 0 ? 'orange' : 'white');
    if (z.golden) dropLoot(x, y, true, 'orange');
    if (z.boss && !z.mini) z.chest = [x, y]; // 等它倒下、落地冒烟时再出宝箱（下面 zombiesAct），不然宝箱和光正好盖住倒下的样子
    if (z.golden) { faHit('goldKill'); gainXp(Math.round((4 + wave) * 10) / 10); fx.text(x, y - unit * 0.3, '打倒金色怪物！', '#ffd23f', 1); }
    // 12-17 打倒 Boss：慢动作 0.9 秒（真实时间）+ 一大团金光 + 冲击波 + 大字
    if (z.boss) {
      slowRealUntil = performance.now() + 900; faHit('bossSlow');
      glows.push({ x, y: y - unit * 0.08, r: unit * 0.45, t: 0, dur: 700, col: '255,236,150', back: true });
      booms.push({ kind: 'fx_shockwave', x, y, r: unit * 0.4, t: 0, dur: 700 });
      fx.text(x, y - unit * 0.28, '打倒 Boss！', '#ffd23f', 1.25);
    }
    // 果园：打倒 Boss 回心（合作局两边都会打倒同一只 Boss，只让房主那边加，心是共用的）
    if (z.boss && MOD.bossHeal && hearts < HEARTS && !(coopOn() && link.kid !== co.room.host)) {
      hearts = Math.min(HEARTS, hearts + MOD.bossHeal); drawHearts();
      if (link) link.op({ t: 'heal', n: MOD.bossHeal });
      fx.text(x, y - unit * 0.18, `+${MOD.bossHeal} 心`, '#ff8a80', 0.8);
    }
    gainXp(Math.round((XP_OF[z.type] || 1) * xpMult() * xk * (z.elite && RULE?.eliteXp ? RULE.eliteXp : 1) * (dareWave === wave ? 2 : 1) * 10) / 10);
  }

  function gainXp(n) {
    if (DEMO) return;
    xp += n;
    while (xp >= levelNeed(level)) { xp -= levelNeed(level); level++; pendingPicks++; }
    drawXp();
    // 选卡不在这里直接弹：交给 nextPopup，和怪物提示、知识护盾排队
  }

  // ---- 每帧：植物开火 ----
  function plantsAct(now) {
    for (const s of slots) {
      const p = s.plant;
      if (!p) continue;
      if (clock < (p.sleepUntil || 0)) continue; // 被怪物冻住 / 弄睡 / 烧着了
      let st2 = statOf(p);
      const [px, py] = slotXY(s);
      const inRange = zombies.filter((z) => !z.dead && z.dist > 0 && seen(z) && !hiddenFoe(z) && Math.hypot(zPos(z)[0] - px, zPos(z)[1] - py) <= st2.range);
      const r = p.role;
      if (inRange.length && r !== ROLES.nut) aimAt(p, r, inRange, px, now, st2.rate * plantSlowK(px, py), 0, (w) => !p.stream && zombies.some((z) => { if (z.dead || z.dist <= 0 || !seen(z) || hiddenFoe(z)) return false; const [x, y] = zPos(z); return (x - px) * w < -unit * 0.08 && Math.hypot(x - px, y - py) <= st2.range + unit * 0.12; }));
      else if (r !== ROLES.nut && now - p.last > st2.rate * plantSlowK(px, py) - 150) { const off = (z) => Math.hypot(zPos(z)[0] - px, zPos(z)[1] - py) - st2.range; const near = zombies.filter((z) => !z.dead && z.dist > 0 && seen(z) && !hiddenFoe(z) && off(z) <= unit * 0.12 && coming(z, px, py)); const sd = near.map((z) => Math.sign(zPos(z)[0] - px)); if (near.some((z) => off(z) <= unit * 0.04) && sd.every((q) => q === sd[0])) aimAt(p, r, near, px, now, 0, 150); if (r === ROLES.dragon && near.some((z) => off(z) <= unit * 0.075)) p.soonAt = now; /* 喷火的：怪快走到了先吸一口气（只管画），不然一进来就喷、看不到蓄力 */ }
      // 12-19 双生植物：主打法照常，每隔几秒放一次副招（另一种打法）
      if (DUO_ALT.has(p.key) && inRange.length) { p.altT ??= now; if (now - p.altT >= (DUO_MS[p.key] || 3200)) { p.altT = now; const az = [...inRange].sort((a, b) => b.dist - a.dist); if (MV_ALT[p.key] && !mvOff) { const m0 = mvs.length; MV_ALT[p.key](p, st2, az, az[0]); if (p.awake) for (let k = m0; k < mvs.length; k++) mvs[k].aw = true; } else duoAlt(p, st2, inRange, px, py); } }
      if (r === ROLES.nut) { nutAct(p, st2); continue; } // 坚果不自己打，派小坚果
      const md = modOf(p.key);
      if (r.slow) for (const z of inRange) chill(z, (p.icy ? 0.6 : r.slow) + md.slowK, 300, now);
      // 满级辅助花：光环里的怪物走慢
      // 12-13 虚弱光环（局内特技）：光环里的怪物挨打更疼（身上描红框，和破甲一样）
      if (r.support) flowerAct(p, px, py, now);
      if (md.auraSlow || md.auraVuln) {
        const ar = auraOf(p);
        for (const z of zombies) {
          if (z.dead || z.dist <= 0 || Math.hypot(zPos(z)[0] - px, zPos(z)[1] - py) > ar) continue;
          if (md.auraSlow) { chill(z, md.auraSlow, 300, now); if (!z.fly) z.gooUntil = clock + 300; }
          if (md.auraVuln) { z.vulnK = clock < (z.vulnUntil || 0) ? Math.max(z.vulnK, md.auraVuln) : md.auraVuln; z.vulnUntil = Math.max(z.vulnUntil || 0, clock + 300); }
        }
      }
      if (inRange.length) p.seen = now;
      if (!inRange.length || now - p.last < st2.rate * plantSlowK(px, py)) continue;
      p.last = now;
      p.kick = now;
      if (p.auraKinds?.size) auraKick(p, px, py);
      // 冰封类绝招：每打 N 下这一下冻住
      p.atkN++;
      if (p.auraKinds?.has('twin') && p.atkN % (auUp(p, 'twin') >= 1.6 ? 2 : auUp(p, 'twin') >= 1.3 ? 3 : 4) === 0) { faHit('twin'); p.last = now - st2.rate * plantSlowK(px, py) + 150; } // 双子：马上再打一下
      if (clock < (p.resoUntil || 0)) { p.resoUntil = 0; st2 = { ...st2, dmg: st2.dmg * 1.3 }; } // 共鸣送来的这一下
      if (p.auraKinds?.has('master') && p.atkN % (auUp(p, 'master') >= 1.6 ? 3 : auUp(p, 'master') >= 1.3 ? 4 : 5) === 0) { // 杰作：这一下伤害 ×3
        st2 = { ...st2, dmg: st2.dmg * 3 }; faHit('master');
        fx.text(px, py - unit * 0.2, '杰作!', '#ff4081', 0.65);
        for (const c of ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#e040fb']) fx.burst(px, py - unit * 0.1, c, 3, 0.3);
      }
      const awHit = p.awake && p.atkN % 5 === 0;
      if (awHit) { st2 = { ...st2, dmg: st2.dmg * 1.5 }; if (!ownSplash(p.key) || skinShotOf(p)) { /* 豌豆一家不溅：正好盖在脸上 */ softGlow(px, py - unit * 0.08, unit * 0.16, '255,215,100', 0.8); fx.burst(px, py - unit * 0.1, '#ffe082', 5, 0.3); fx.burst(px, py - unit * 0.1, ELEMENTS[awEl(p)]?.color || '#ffe082', 5, 0.3); } fx.text(px, py - unit * 0.2, '觉醒一击!', '#ffe066', 0.6); }
      const shot0 = shots.length; let breathMs = 0;
      if (!fitting && p.atkN === 6 && !skinSays(p.key)) plantSay(p, 'ult'); // 打到第 6 下喊一次招式（史诗以上才有）
      const frz = !!md.freeze && p.atkN % md.freeze === 0;
      // 优先打最靠近家的（远程植物优先打 Boss 和飞行怪物）
      inRange.sort((a, b) => b.dist - a.dist);
      let target = inRange[0];
      if (r.splash && !r.area) target = inRange.find((z) => z.boss) || inRange.find((z) => z.fly) || target;
      const mvFn = (p.awake && MV_AW[p.key]) || MV[p.key]; // 觉醒的有自己的普攻
      if (mvFn && !mvOff && !(MUSH_KEY[p.key] && p.atkN % 3 === 0)) { // 12-20 第 3 版招式（原来就有招牌本事的蘑菇：每第 3 下还是放招牌本事）
        // 以前连射、弹射一下打 n 发（多发、多目标），新招式一下一招：伤害乘回去；再按 MV_K 校准到和以前差不多
        const area0 = p.form || r === ROLES.mushroom || r === ROLES.nut || r === ROLES.dragon || r === ROLES.cherry;
        const nN = area0 ? 1 : 1 + (r.multi ? st2.multi : 0) + md.targets;
        const m0 = mvs.length; mvFn(p, { ...st2, dmg: st2.dmg * nN * (MV_K[p.key] || 1) }, inRange, target, px, py, frz);
        if (p.awake) for (let k = m0; k < mvs.length; k++) mvs[k].aw = true;
      } else if (p.form) {
        mushAct(p, st2, inRange, px, py, frz);
      } else if (r === ROLES.mushroom || r === ROLES.nut) {
        for (const z of inRange) { hurt(z, st2.dmg, p, false, { area: true, freeze: frz }); hitFx(z, r); }
        if (r === ROLES.mushroom) sporeBlast(px, py, st2.range); else stomp(px, py, st2.range);
      } else if (r === ROLES.dragon && p.pst === 'meteor') {
        meteorRain(p, st2, inRange, frz);
      } else if (r === ROLES.dragon && p.pst === 'breath') {
        // 龙息：朝目标喷一道长火，射程那么长，线上的都挨、都着火
        const [tx, ty0] = zPos(target); const ty = ty0 - unit * 0.04; const d = Math.hypot(tx - px, ty - py) || 1; const ux = (tx - px) / d; const uy = (ty - py) / d; const L = st2.range;
        let far = d; const fly = (k) => Math.max(60, k / (unit * JET_V)); const dmg = st2.dmg; const st3 = st2; // 火飞到那么远要多久
        for (const z of zombies) {
          if (z.dead || z.dist <= 0 || !seen(z)) continue;
          const [zx, zy0] = zPos(z); const zy = zy0 - unit * 0.04; const k = (zx - px) * ux + (zy - py) * uy;
          if (k < 0 || k > L || Math.abs((zx - px) * uy - (zy - py) * ux) > unit * 0.06) continue;
          far = Math.max(far, k); singes.push({ t: fly(k), fn: () => { if (z.dead) return; hurt(z, dmg, p, false, { area: true, freeze: frz }); if (!z.dead) ignite(z, dmg * 0.6, p); } });
        }
        breathMs = fly(d);
        // 12-19 喷火器：打的时候一直喷（以前一张火焰图一闪）；伤害还是每下算一次，下一下来之前不断火
        if (p.awake) singes.push({ t: breathMs, fn: () => awFlame(p, st3, target) }); // 烧到了，地上的火再从那里接着顺路烧过去（以前出手就从怪脚下凭空冒出来）
        p.stream = { ...(p.stream?.zs ? { acc: p.stream.acc, n: p.stream.n } : {}), kind: 'fire', hot: p.awake, zs: [target], at: new Map([[target, [tx, ty]]]), ext: far - d, until: clock + st2.rate * plantSlowK(px, py) + 250, gl: md.giant || 0 };
      } else if (r === ROLES.dragon) {
        if (p.pst === 'ring') {
          // 12-19 凤凰果「火羽」：以前是身边一圈火环，看不出打到了谁；现在往圈里每只怪物各甩一根火羽毛，弯着飞过去，扎中才掉血、着火、炸一朵火花
          const [fx0, fy0] = mouthXY(p) || [px, py - unit * 0.06]; // 从嘴前面甩出去，不从肚子里冒出来盖住脸
          inRange.forEach((z, i) => {
            if (i >= 8) { hurt(z, st2.dmg, p, false, { area: true, freeze: frz }); if (!z.dead) ignite(z, st2.dmg * 0.5, p); return; }
            feathers.push({ p, z, x0: fx0, y0: fy0, x: fx0, y: fy0, t: -i * 45, dur: 260 + i * 15, bend: (i % 2 ? 1 : -1) * (0.5 + 0.25 * (i % 3)), dmg: st2.dmg, frz: frz && i === 0, gl: md.giant || 0 });
          });
          fx.burst(fx0, fy0, '#ffb74d', 6, 0.3);
        } else {
          for (const z of inRange) hurt(z, st2.dmg, p, false, { area: true, freeze: frz });
          const [tx, ty] = zPos(target);
          if (iceBreath(p.key)) { // 12-19 冰晶龙：连续喷寒气（以前 3 团冰），喷到的路面结霜
            p.stream = { kind: 'ice', z: target, an: Math.atan2(ty - py, tx - px), /* 一下打死了也朝它刚才站的地方喷 */ L: Math.hypot(tx - px, ty - py) * 1.15, until: clock + st2.rate * plantSlowK(px, py) + 250, gl: md.giant || 0 };
            if (!target.fly) styleZone({ p }, 'ice', tx, ty + unit * 0.02, unit * 0.07, 1800, { slow: 0.25 });
          } else { // 火龙果卫士：近身扇形猛喷一大口
            // 2027-01-01 从嘴前面一直往外喷、张着嘴不停（以前一下一团，从身子正中冒出来盖住脸，蓄力那格来回闪）；伤害还是每下算一次
            p.stream = { kind: 'fan', z: target, an: Math.atan2(ty - py, tx - px), L: Math.hypot(tx - px, ty - py) * 1.1, until: clock + st2.rate * plantSlowK(px, py) + 250, gl: md.giant || 0 };
          }
        }
      } else if (r === ROLES.cherry) {
        // 在怪物最多的地方炸
        let best = target; let bestN = 0;
        for (const z of inRange) {
          const [zx, zy] = zPos(z);
          const n = inRange.filter((o) => Math.hypot(zPos(o)[0] - zx, zPos(o)[1] - zy) <= r.splash * unit).length;
          if (n > bestN) { bestN = n; best = z; }
        }
        const [bx, by] = zPos(best);
        shots.push({ kind: 'lob', gs: GIANT_SHOT[md.giant || 0], gl: md.giant || 0, x: px, y: py, sx: px, sy: py, tx: bx, ty: by, t: 0, dur: 600, p, dmg: st2.dmg, splash: r.splash * unit * md.range * md.splash, color: p.pst === 'timer' ? '#ffb300' : '#e53935', after: md.after, frz, timer: p.pst === 'timer', stick: best, img: p.pst === 'timer' ? 'fx_pineapple_bomb' : null, imgW: 0.06 });
      } else {
        const n = 1 + (r.multi ? st2.multi : 0) + md.targets;
        for (let i = 0; i < n; i++) {
          const tgt = inRange[i % inRange.length];
          if (r.splash && p.pst === 'spread') {
            // 散射：一次扇形抛 3 颗小水果，落到 3 只身上
            for (let j = 0; j < 3; j++) {
              const fz = inRange[(i * 3 + j) % inRange.length]; const [tx, ty] = zPos(fz);
              shots.push({ kind: 'lob', gs: GIANT_SHOT[md.giant || 0], gl: md.giant || 0, lz: fz, ldx: (j - 1) * unit * 0.02, ldy: 0, x: px, y: py, sx: px, sy: py, tx: tx + (j - 1) * unit * 0.02, ty, t: -i * 120 - j * 70, dur: 600, p, dmg: st2.dmg, splash: r.splash * unit * md.splash * 0.7, color: ['#ef5350', '#ffa726', '#9ccc65'][j], frz: frz && i === 0 && j === 0, small: true, img: p.key === 'fruit_cannon' && sprite('fx_watermelon') ? 'fx_watermelon' : ['fx_fruit_apple', 'fx_fruit_orange', 'fx_fruit_lime'][j], imgW: 0.042 });
            }
          } else if (r.splash && p.pst === 'homing') {
            missiles.push({ gl: md.giant || 0, x: px, y: py - unit * 0.04, an: -Math.PI / 2 + (i - 0.5) * 0.5, v: unit * 0.0006, t: -i * 150, target: tgt, p, dmg: st2.dmg, splash: r.splash * unit * md.splash, frz: frz && i === 0 });
          } else if (r.splash && p.pst === 'burrow') {
            const [tx, ty] = zPos(tgt);
            sprouts.push({ gl: md.giant || 0, x: tx, y: ty, t: -300 - i * 150, z: tgt, p, dmg: st2.dmg, splash: r.splash * unit * md.splash, frz: frz && i === 0 });
          } else if (r.splash) {
            const [tx, ty] = zPos(tgt);
            shots.push({ kind: 'lob', gs: GIANT_SHOT[md.giant || 0], gl: md.giant || 0, x: px, y: py, sx: px, sy: py, tx, ty, t: -i * 120, dur: 700, p, dmg: st2.dmg, splash: r.splash * unit * md.splash, color: p.pst === 'honey' ? '#ffb300' : r === ROLES.corn ? '#ffd23f' : '#ff7043', frz: frz && i === 0, honey: p.pst === 'honey', chainpop: p.pst === 'chainpop', split: p.pst === 'cluster', img: p.pst === 'chainpop' ? 'fx_popcorn' : p.pst === 'cluster' ? 'fx_mini_rocket' : null, imgW: p.pst === 'cluster' ? 0.075 : 0.05 });
          } else {
            const kind = r === ROLES.star ? 'star' : r === ROLES.flower ? 'sun' : r === ROLES.spring ? 'spring' : 'pea';
            // 大豌豆：每 big 发里有一发伤害 ×3、个头大一圈
            // 12-15：大豌豆按巨大化等级越来越大（2.7 → 3.6 → 4.5 倍），伤害 ×3 / ×3.5 / ×4.5；练满的一路打穿、撞退怪物
            const big = kind === 'pea' && md.big && (p.shotN = (p.shotN || 0) + 1) % md.big === 0;
            let pst = kind === 'pea' || kind === 'star' ? p.pst : null;
            const sst = kind === 'spring' ? p.pst : null;
            if (pst === 'twin') pst = (p.twinN = (p.twinN || 0) + 1) % 2 ? 'fire' : 'ice';
            const gl = md.giant || 0;
            const sk = SHOT_KEY[p.key]; const [skx, sky] = sk?.sky ? zPos(tgt) : [0, 0]; const sideY = sk?.side ? (i - (n - 1) / 2) * unit * 0.045 : 0;
            shots.push({ kind, x: sk?.sky ? skx + unit * 0.22 : px, y: sk?.sky ? sky - unit * 0.6 : py - unit * 0.03 + sideY, target: tgt, p, dmg: st2.dmg * (big ? [3, 3, 3.5, 4.5][Math.min(3, gl)] : 1), big, gs: big ? 1 + (0.8 + 0.9 * Math.min(3, gl)) * GIANT_K + 0.7 * (GIANT_SHOT[gl] - GIANT_SHOT[Math.min(3, gl)]) : GIANT_SHOT[gl], bounce: Math.max(sst === 'hop' ? 2 : 0, (r.bounce || 0) + md.bounce), pierce: kind === 'pea' ? (big && gl >= 3 ? 99 : md.pierce) : 0, delay: sk?.side ? 0 : i * 110, hit: new Set(), st: pst, sst, rng: st2.range, ice: p.icy || pst === 'ice', el: p.ep > 0 ? p.el : 'none', frz: frz && i === 0 });
            if (kind === 'star') starStyle(shots[shots.length - 1], p.key);
            if (p.key === 'cosmic_gatling' && kind === 'pea' && !big) { // 12-19 宇宙连珠豆：一发拆成一梭子 6 颗小光弹，哒哒哒连发（伤害合起来略高一点）
              const b0 = shots.pop(); for (let k = 0; k < 6; k++) shots.push({ ...b0, hit: new Set(), dmg: b0.dmg * 0.19, delay: b0.delay + k * 55, tracer: true, frz: b0.frz && k === 0, trail: null });
            }
          }
        }
        if (r.support) {
          const ar = auraOf(p);
          const [ac] = AURA_COL[p.aura] || AURA_COL.sun;
          rings.push({ x: px, y: py, r: ar, t: 0, color: ac, thin: true });
          for (const q of slots) {
            if (!q.plant || q === s) continue;
            const [qx, qy] = slotXY(q);
            if (Math.hypot(qx - px, qy - py) > ar) continue;
            beams.push({ surge: linkCurve(px, py + unit * 0.16 * 0.22, qx, qy + unit * 0.16 * 0.24), t: 0, col: (AURA_COL[p.aura] || AURA_COL.sun)[1], inner: (AURA_COL[p.aura] || AURA_COL.sun)[2] });
            fx.burst(qx, qy - unit * 0.06, ac, 3, 0.15);
          }
        }
      }
      if (plantSkin(p.key).p2 && !plantSkin(p.key).v3 && p.key === 'fire_pea' && shots.length > shot0) { // 12-23 火焰豆穿红椒武士：从嘴里喷一条火，一直烧到怪身上（以前只有嘴边一小口，再飞一颗火球）；伤害还是那几发豆子算，飞到之前不画（arena 画子弹那段）
        const mine = shots.slice(shot0).filter((o) => o.p === p && o.target); for (const o of mine) o.breath = true;
        if (mine.length) p.stream = { kind: 'fire', zs: [...new Set(mine.map((o) => o.target))], at: new Map(mine.map((o) => { const [zx, zy] = zPos(o.target); return [o.target, [zx, zy - unit * 0.05]]; })), until: clock + 420 + Math.max(...mine.map((o) => o.delay || 0)), gl: md.giant || 0 };
      }
      if (p.awake) for (let k = shot0; k < shots.length; k++) if (shots[k].p === p && !shots[k].aw) { shots[k].aw = true; const g0 = shots[k].gs || 1; shots[k].gs = Math.max(g0, Math.min(3, g0 * (awHit ? 1.2 : 1.08))); shots[k].awk = awHit; } // 觉醒变身：子弹都带金边、大一点（12-20 晚：和巨大化叠起来太大了 → 觉醒只加一点，加完最多 3 倍；巨大化本来超过 3 倍的不再加）
      if (awHit && shots.length === shot0) { const pop = () => { for (const z of inRange.slice(0, 3)) { const [zx, zy] = zPos(z); awPop(zx, zy - unit * 0.05, p); } }; if (breathMs) singes.push({ t: breathMs, fn: pop }); else pop(); } // 没有子弹的（蘑菇、龙息）直接在打中的怪身上炸
    }
  }

  // 范围类（扫帚菇、蘑菇）放大招：一闪 + 两层冲击波 + 一圈孢子云 + 往外炸的孢子
  function sporeBlast(px, py, range) {
    const cy = py - unit * 0.03;
    glows.push({ x: px, y: cy, r: unit * 0.26, t: 0, dur: 340, col: '190,120,255', back: true });
    rings.push({ x: px, y: py, r: range, t: 0, color: '#9c64e8', fill: true });
    rings.push({ x: px, y: py, r: range * 1.04, t: -110, color: '#f3e8ff', thin: true });
    rings.push({ x: px, y: py, r: range * 0.6, t: -60, color: '#d8b4fe', thin: true });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.random() * 0.5; const d = range * (0.35 + Math.random() * 0.5);
      puffs.push({ x: px + Math.cos(a) * d, y: py + Math.sin(a) * d * 0.8, r: unit * (0.045 + Math.random() * 0.035), t: -i * 22, dur: 620, col: i % 2 ? '#d8b4fe' : '#b98af0' });
    }
    fx.burst(px, cy, '#f3e8ff', 10, 0.5); fx.burst(px, cy, '#a855f7', 12, 0.42);
    booms.push({ kind: 'fx_mf_crack', x: px, y: py, r: range * 0.75, t: 0, dur: 520 });
  }
  // ---- 整局共用的东西，给拆出去的 arena-*.js 用（12-22）：取值都是当时的；会变的才有 set ----
  const BF = {
    get FLY_H() { return FLY_H; }, get modOf() { return modOf; }, get ctx() { return ctx; }, get unit() { return unit; }, set unit(v) { unit = v; },
    get posAt() { return posAt; }, get lenOf() { return lenOf; }, get booms() { return booms; }, get zombies() { return zombies; }, get shots() { return shots; },
    get puffs() { return puffs; }, get glows() { return glows; }, get mfx() { return mfx; }, get zones() { return zones; }, get scorches() { return scorches; },
    get gears() { return gears; }, get mfLog() { return mfLog; }, get fx() { return fx; }, get hiddenFoe() { return hiddenFoe; }, get zPos() { return zPos; },
    get strokeBolt() { return strokeBolt; }, get boltPts() { return boltPts; }, get hurt() { return hurt; }, get stun() { return stun; },
    get heartPath() { return heartPath; }, get smooth() { return smooth; }, get rideGo() { return rideGo; }, get faHit() { return faHit; }, get hitFx() { return hitFx; },
    get rocketFxAct() { return rocketFxAct; }, get drawFireRings() { return drawFireRings; }, get starFxAct() { return starFxAct; }, get chill() { return chill; },
    get sprOf() { return sprOf; }, get softGlow() { return softGlow; }, get star() { return star; }, get clock() { return clock; }, set clock(v) { clock = v; },
    get AURA_COL() { return AURA_COL; }, get AURA_WAVE() { return AURA_WAVE; }, get AURA_IMG() { return AURA_IMG; }, get slots() { return slots; },
    get slotXY() { return slotXY; }, get auraOf() { return auraOf; }, get GIANT_FX() { return GIANT_FX; }, get GIANT_BOOM() { return GIANT_BOOM; },
    get LASER_COL() { return LASER_COL; }, get glOf() { return glOf; }, get w() { return w; }, set w(v) { w = v; }, get h() { return h; }, set h(v) { h = v; },
    get rings() { return rings; }, get beams() { return beams; }, get starPops() { return starPops; }, get lasers() { return lasers; }, get arcs() { return arcs; },
    get orbs() { return orbs; }, get whirls() { return whirls; }, get charges() { return charges; }, get vortexes() { return vortexes; },
    get orbStars() { return orbStars; }, get skyBolts() { return skyBolts; }, get SKY_PRE() { return SKY_PRE; }, get alarms() { return alarms; },
    get spears() { return spears; }, get tornados() { return tornados; }, get meteors() { return meteors; }, get missiles() { return missiles; },
    get sprouts() { return sprouts; }, get feathers() { return feathers; }, get dangers() { return dangers; }, get statOf() { return statOf; },
    get laserHit() { return laserHit; }, get seen() { return seen; }, get awPop() { return awPop; }, get TRAMP_MS() { return TRAMP_MS; }, get MAP() { return MAP; },
    get wave() { return wave; }, set wave(v) { wave = v; }, get BOND() { return BOND; }, get kids() { return kids; }, get rolls() { return rolls; },
    get runit() { return runit; }, set runit(v) { runit = v; }, get paths() { return paths; }, set paths(v) { paths = v; }, get plantSkin() { return plantSkin; }, get themeOfPlant() { return themeOfPlant; }, get awImg() { return awImg; }, get actPic() { return actPic; }, get drawMini() { return drawMini; }, get mouthXY() { return mouthXY; }, get fromMouth() { return fromMouth; }, get hold() { return hold; }, isAwake, TRIAL, get skinShotOf() { return skinShotOf; }, drawSkinShot,
    get spikes() { return spikes; }, get plantSay() { return plantSay; }, get ATK_PACE() { return ATK_PACE; }, get SHOT_KEY() { return SHOT_KEY; },
    get faUp() { return faUp; }, get foeCue() { return foeCue; }, get zText() { return zText; }, get KB_OF() { return KB_OF; }, get KB_RES() { return KB_RES; },
    get muzzle() { return muzzle; }, get snowShot() { return snowShot; }, get styleZone() { return styleZone; }, get styleHit() { return styleHit; }, get splitLob() { return splitLob; },
    get STAR_FN() { return STAR_FN; }, get nearFoes() { return nearFoes; }, get THUNDER_FN() { return THUNDER_FN; }, get shotHit() { return shotHit; }, get skinPop() { return skinPop; },
    get FT() { return FT; }, get TURN_MS() { return TURN_MS; }, get HEARTS() { return HEARTS; }, get hearts() { return hearts; }, set hearts(v) { hearts = v; },
    get fy0() { return fy0; }, set fy0(v) { fy0 = v; }, get bossWeak() { return bossWeak; }, get FOE_AURA_COL() { return FOE_AURA_COL; }, get fxImg() { return fxImg; },
    get drawAuraRing() { return drawAuraRing; }, get drawGoo() { return drawGoo; }, get EL_COL() { return EL_COL; }, get stackOn() { return stackOn; },
    get curBend() { return curBend; }, set curBend(v) { curBend = v; }, get awEl() { return awEl; }, get KID_GROW() { return KID_GROW; },
    get finished() { return finished; }, set finished(v) { finished = v; }, get AUTO() { return AUTO; }, get started() { return started; }, set started(v) { started = v; },
    get runMax() { return runMax; }, get cvDpr() { return cvDpr; }, set cvDpr(v) { cvDpr = v; }, get areaHit() { return areaHit; }, get stacks() { return stacks; },
    get KID_DIG() { return KID_DIG; }, get KID_WARN() { return KID_WARN; }, get nx() { return nx; }, get FALL_MS() { return FALL_MS; },
    get kidShield() { return kidShield; }, get glowImg() { return glowImg; }, get CSK() { return CSK; }, get CIMG() { return CIMG; }, get CCOL() { return CCOL; },
    get fx0() { return fx0; }, set fx0(v) { fx0 = v; }, get fw() { return fw; }, set fw(v) { fw = v; }, get volleys() { return volleys; },
    get TRAIT_MAX() { return TRAIT_MAX; }, get TRAIT_FOCUS() { return TRAIT_FOCUS; }, get traitDesc() { return traitDesc; }, get traitsOf() { return traitsOf; },
    get applyTraitMod() { return applyTraitMod; }, get deck() { return deck; }, get co() { return co; }, get d0() { return d0; }, get night() { return night; },
    get mapKey() { return mapKey; }, get RULE() { return RULE; }, get MOD() { return MOD; }, get NP() { return NP; },
    get movesLeft() { return movesLeft; }, set movesLeft(v) { movesLeft = v; }, get forkNext() { return forkNext; }, set forkNext(v) { forkNext = v; },
    get dareWave() { return dareWave; }, set dareWave(v) { dareWave = v; }, get goldNext() { return goldNext; }, set goldNext(v) { goldNext = v; },
    get paused() { return paused; }, set paused(v) { paused = v; }, get level() { return level; }, set level(v) { level = v; },
    get pendingPicks() { return pendingPicks; }, set pendingPicks(v) { pendingPicks = v; },
    get refreshLeft() { return refreshLeft; }, set refreshLeft(v) { refreshLeft = v; }, get breakUntil() { return breakUntil; }, set breakUntil(v) { breakUntil = v; },
    get link() { return link; }, get coopOn() { return coopOn; }, get giftsLeft() { return giftsLeft; }, set giftsLeft(v) { giftsLeft = v; },
    get giftPlanting() { return giftPlanting; }, set giftPlanting(v) { giftPlanting = v; }, get ensureSpecial() { return ensureSpecial; }, get dmgBy() { return dmgBy; },
    get runMulti() { return runMulti; }, get runTr() { return runTr; }, get allRate() { return allRate; }, set allRate(v) { allRate = v; }, get $() { return $; },
    get cue() { return cue; }, get overlay() { return overlay; }, get snap() { return snap; }, get setCue() { return setCue; }, get drawHearts() { return drawHearts; },
    get plantImg() { return plantImg; }, get CHEST() { return CHEST; }, get chestN() { return chestN; }, get nutSpots() { return nutSpots; },
    get drawNutSpots() { return drawNutSpots; }, get kidMax() { return kidMax; }, get kidHp() { return kidHp; }, get banner() { return banner; },
    get rangeShow() { return rangeShow; }, set rangeShow(v) { rangeShow = v; }, get current() { return current; }, set current(v) { current = v; },
    get placing() { return placing; }, set placing(v) { placing = v; if (v) plantUrls(poseK(v.key, isAwake(v.key))).forEach((u) => sprite(u)); /* 一格格动作的图：选中了这张卡才下，没种的不下；没到之前先用平时、出手两张 */ }, get moved() { return moved; }, set moved(v) { moved = v; },
    get lpDone() { return lpDone; }, set lpDone(v) { lpDone = v; }, get pickBack() { return pickBack; }, set pickBack(v) { pickBack = v; },
    get allN() { return allN; }, set allN(v) { allN = v; }, get introDue() { return introDue; }, get showIntro() { return showIntro; },
    get maybeGift() { return maybeGift; }, get afterGift() { return afterGift; }, get closeOverlay() { return closeOverlay; }, get snapField() { return snapField; },
    get pickKey() { return pickKey; }, set pickKey(v) { pickKey = v; }, get TIER() { return TIER; }, get seenLooks() { return seenLooks; },
    get seenBoss() { return seenBoss; }, get mobKills() { return mobKills; }, get slowRealUntil() { return slowRealUntil; }, set slowRealUntil(v) { slowRealUntil = v; }, get hitStopUntil() { return hitStopUntil; }, set hitStopUntil(v) { hitStopUntil = v; }, get fxK() { return fxK; },
    get perfectN() { return perfectN; }, set perfectN(v) { perfectN = v; },
    get cleared() { return cleared; }, set cleared(v) { cleared = v; }, get raf() { return raf; }, set raf(v) { raf = v; },
    get coopSolo() { return coopSolo; }, set coopSolo(v) { coopSolo = v; }, get bondList() { return bondList; }, get killsBy() { return killsBy; },
    get leaked() { return leaked; }, get root() { return root; }, get calcHitN() { return calcHitN; }, set calcHitN(v) { calcHitN = v; }, get bgName() { return bgName; }, get sideName() { return sideName; }, own4, shotImg, hitImg,
    get resize() { return resize; }, get onMeasured() { return onMeasured; }, get glowCache() { return glowCache; }, get haloCache() { return haloCache; },
    get rushUntil() { return rushUntil; }, set rushUntil(v) { rushUntil = v; }, ultGuard: 0, kidGodUntil: 0, // 12-23 大招用：全场加速、火蛋替家挡一次、小坚果打不倒
    get endPlacing() { return endPlacing; }, get dmgList() { return dmgList; }, get chestLine() { return chestLine; },
  };

  // ---- 12-12 蘑菇招式（battle.js 的 MUSH_FORM）：正式特效图（fx_mf_*）出来前，都先用程序画 ----
  const {
    mfCol, mushAct, MUSH_KEY, zText, mfxAct, drawMfGround, drawMfTop, drawPizza,
  } = initMush(BF); // arena-mush.js

  // ---- 12-12 花光环按作用分 4 种样子（battle.js 的 flowerAura）：阳光加速、力量加伤害、黏黏减速、爱心加经验 ----
  const {
    heartPath, drawAura, linkCurve, qAt, drawAuraLinks, auraKick, RIDE_FA, smooth, KB_OF, KB_ST, kbStart, kbLand, kbPose, drawKbFront,
  } = initFlower(BF); // arena-flower.js

  // ---- 12-19 击退韧性（用户：弹簧草把 Boss 一直打回门口）：精英只推一半；最近 4 秒被推得越多越推不动，推满就「站稳」一会儿不吃击退 ----
  // cap：4 秒里最多被推回全程的几成（Boss 自己 4 秒走 8% 多，推不过它）；k：精英打折（Boss 在各招式里本来就只推三成左右）
  const KB_RES = { boss: { cap: 0.04, ms: 3000, k: 1 }, elite: { cap: 0.1, ms: 2000, k: 0.5 }, norm: { cap: 0.3, ms: 1000, k: 1 } };
  function kbResist(z, drop) {
    if (clock < (z.steadyUntil || 0)) return 0;
    const R = z.boss ? KB_RES.boss : z.elite ? KB_RES.elite : KB_RES.norm; const L = lenOf(z);
    z.kbSum = Math.max(0, (z.kbSum || 0) - (clock - (z.kbT ?? clock)) * R.cap / 4000); z.kbT = clock; // 4 秒慢慢消掉
    const d = Math.min(drop * R.k * Math.max(0.25, 1 - z.kbSum / R.cap), Math.max(0, R.cap - z.kbSum) * L + unit * 0.01);
    z.kbSum += d / L;
    if (z.kbSum >= R.cap * 0.98) { // 站稳：跺一下脚，冒「站稳!」，这几秒推不动
      z.kbSum = 0; z.steadyUntil = clock + R.ms; const [x, y] = zPos(z);
      booms.push({ kind: 'fx_shockwave', x, y: y + unit * 0.01, r: unit * (z.boss ? 0.14 : 0.09), t: 0, dur: 420, foot: true });
      fx.text(x, y - unit * (z.boss ? 0.3 : 0.2), '站稳!', '#ffb74d', 0.6); if (z.boss) fx.shake(2, 120); faHit('steady');
    }
    return d;
  }
  // 摆弄一只怪物：ms 毫秒里按 k 的样子动，往回挪 back（占路长），完了调 fn；hide 时这段时间打不到它
  function rideGo(z, k, ms, back, extra = {}, fn = null, hide = true) {
    if (z.elite) { back *= KB_RES.elite.k; z.rideCd = clock + ms + 3000; } // 精英：摆弄完 3 秒内不再被摆弄
    const [x0, y0] = zPos(z); z.vault = { ms, t0: clock, d0: z.dist, d1: Math.max(0, z.dist - lenOf(z) * back), ride: { k, x0, y0, ...extra }, fn }; z.chewing = false; if (hide) z.hideUntil = clock + ms;
  }
  function flowerRide(p, fa, ok, up) {
    const front = ok.slice().sort((a, b) => b.dist / lenOf(b) - a.dist / lenOf(a)); // 离家近的先
    const go = (z, ms, back, extra = {}, fn = null, hide = true) => rideGo(z, fa, ms, back, extra, fn, hide);
    const say = (z, t, c) => { const [x, y] = zPos(z); fx.text(x, y - unit * 0.17, t, c, 0.55); };
    if (fa === 'bubble') { // 泡泡关：罩进大泡泡飘上天、往回飘一点，泡泡「啵」地破了摔下来
      const z = front[0]; say(z, '泡泡!', '#81d4fa');
      go(z, 1900, 0.04 * up, {}, (q) => { if (q.dead) return; const [x, y] = zPos(q); hurt(q, faPow(p, q.maxHp * 0.08, 8) * up, p, false, { area: true }); booms.push({ kind: 'fx_el_ice_hit', x, y: y - unit * 0.05, r: unit * 0.06, t: 0, dur: 260 }); fx.burst(x, y - unit * 0.08, '#e1f5fe', 10, 0.3); fx.text(x, y - unit * 0.15, '啵!', '#4fc3f7', 0.6); stun(q, 400); });
    } else if (fa === 'fluff') { // 蒲公英：吹出绒毛伞，把 2～3 只吊起来，晃晃悠悠飘回去再落下
      front.slice(0, up > 1.3 ? 3 : 2).forEach((z, i) => { go(z, 2300, 0.07 * up, { ph: i * 1.9 }); });
      say(front[0], '呼——', '#fff8e1');
    } else if (fa === 'whirl') { // 风车：在怪物最挤的地方刮起一阵旋风，卷进去转几圈再甩出去
      let best = front[0]; let bn = 0;
      for (const z of ok) { const [x, y] = zPos(z); const n = ok.filter((o) => Math.hypot(zPos(o)[0] - x, zPos(o)[1] - y) <= unit * 0.13).length; if (n > bn) { bn = n; best = z; } }
      const [cx, cy] = zPos(best); tornados.push({ x: cx, y: cy, t: 0, dur: 1500 });
      ok.filter((o) => Math.hypot(zPos(o)[0] - cx, zPos(o)[1] - cy) <= unit * 0.15).slice(0, 4).forEach((z, i) => {
        go(z, 1500, (0.03 + 0.015 * i) * up, { cx, cy, ph: i * 1.6 }, (q) => { if (!q.dead) { hurt(q, faPow(p, q.maxHp * 0.06, 5) * up, p, false, { area: true }); stun(q, 300); } });
      });
    } else if (fa === 'nap') { // 睡莲：一只怪物躺下睡午觉，呼呼大睡不走路（打它也不醒）
      const z = front[0]; go(z, 2600 * Math.min(1.5, up), 0, {}, null, false); say(z, '呼呼~', '#b39ddb');
    } else if (fa === 'portal') { // 月亮花：脚下开一个月光传送门，怪物掉进去，从后面的路上冒出来，晕一下
      const z = front[0]; say(z, '咻~', '#b388ff');
      go(z, 1500, 0.12 * up, {}, (q) => { if (!q.dead) stun(q, 700); });
    } else if (fa === 'rewind') { // 沙漏花：光环里的怪物时间倒流，倒着走回去一段
      for (const z of front.slice(0, 6)) go(z, 1400, 0.05 * up, {}, null, false); // 最多 6 只（离家近的）
      say(front[0], '倒带~', '#ffcc80');
    } else if (fa === 'vine') { // 陪伴花：地里钻出藤蔓缠住 2 只怪物的脚，挣扎着走不动
      front.slice(0, 2).forEach((z) => go(z, 1800 * Math.min(1.5, up), 0, {}, null, false));
    }
  }
  function rideMove(k, t) { return k === 'gulp' ? (t < 0.72 ? 0 : smooth((t - 0.72) / 0.28)) : k === 'squash' || k === 'bell' ? 0 : k === 'portal' ? (t < 0.45 ? 0 : 1) : k === 'whirl' ? (t < 0.7 ? 0 : smooth((t - 0.7) / 0.3)) : k === 'rewind' ? smooth(t) : k === 'nap' || k === 'vine' ? 0 : smooth(t); }
  // 这一帧画在哪、什么姿势（和 trampAt 一样返回 x / y / sx / sy / rot / shadow）；传送门画在脚下（怪物后面）
  function rideAt(z) {
    const v = z.vault; const rd = v.ride; const t = Math.min(1, (clock - v.t0) / v.ms); const [x, y] = zPos(z); const sz = unit * 0.19 * (z.sz || 1);
    if (rd.k === 'bubble') { const lift = unit * 0.2 * Math.min(1, t / 0.25) * (t > 0.88 ? 1 - (t - 0.88) / 0.12 : 1) + Math.sin(t * 14) * unit * 0.008; return { x, y: y - lift, dy: 0, sx: 1, sy: 1, rot: Math.sin(t * 7) * 0.2, shadow: 1 - 0.7 * lift / (unit * 0.2) }; }
    if (rd.k === 'fluff') { const up = t < 0.3 ? smooth(t / 0.3) : t > 0.75 ? 1 - smooth((t - 0.75) / 0.25) : 1; const lift = unit * 0.28 * up; return { x: x + Math.sin(t * 7 + rd.ph) * unit * 0.03 * up, y: y - lift, dy: 0, sx: 1, sy: 1, rot: Math.sin(t * 9 + rd.ph) * 0.3 * up, shadow: 1 - 0.75 * up }; }
    if (rd.k === 'whirl') {
      if (t < 0.2) { const a = smooth(t / 0.2); return { x: rd.x0 + (rd.cx - rd.x0) * a, y: rd.y0 + (rd.cy - rd.y0) * a - a * unit * 0.08, dy: 0, sx: 1, sy: 1, rot: a * 2, shadow: 1 - a * 0.5 }; }
      if (t < 0.7) { const a = (t - 0.2) / 0.5; const an = rd.ph + a * 14; return { x: rd.cx + Math.cos(an) * unit * 0.05, y: rd.cy + Math.sin(an) * unit * 0.02 - unit * (0.08 + 0.2 * a), dy: 0, sx: 0.9 + 0.1 * Math.cos(an), sy: 1, rot: 2 + a * 18, shadow: 0.4 }; }
      const a = (t - 0.7) / 0.3; const sx0 = rd.cx; const sy0 = rd.cy - unit * 0.28;
      return { x: sx0 + (x - sx0) * a, y: sy0 + (y - sy0) * a - Math.sin(a * Math.PI) * unit * 0.12, dy: 0, sx: 1, sy: 1, rot: 20 + a * 6.3, shadow: 0.4 + 0.6 * a };
    }
    if (rd.k === 'portal') {
      const pim = fxLive('fx_teleport', clock % 1e5 + 200); const show = (px2, py2, al) => { if (!pim || al <= 0) return; ctx.save(); ctx.globalAlpha = al; ctx.translate(px2, py2); ctx.scale(1, 0.45); ctx.rotate(clock / 200); ctx.drawImage(pim, -sz * 0.6, -sz * 0.6, sz * 1.2, sz * 1.2); ctx.restore(); };
      if (t < 0.5) show(rd.x0, rd.y0 + unit * 0.01, Math.min(1, t / 0.1) * (t > 0.4 ? (0.5 - t) / 0.1 : 1));
      if (t > 0.4) show(x, y + unit * 0.01, Math.min(1, (t - 0.4) / 0.1) * (t > 0.85 ? (1 - t) / 0.15 : 1));
      const s2 = t < 0.4 ? 1 - smooth(t / 0.4) : t < 0.55 ? 0.01 : smooth((t - 0.55) / 0.45);
      return { x, y: y + (1 - s2) * sz * 0.1, dy: 0, sx: Math.max(0.01, s2), sy: Math.max(0.01, s2), rot: (1 - s2) * 6, shadow: s2 };
    }
    // 12-19 蘑菇：锅铲拍扁、变青蛙（怪物藏起来，画青蛙）、钟罩住（落下后藏起来）、猪笼草一口吞再吐出来
    if (rd.k === 'squash') { const k = t < 0.08 ? smooth(t / 0.08) : t > 0.8 ? 1 - smooth((t - 0.8) / 0.2) : 1; const wob = t > 0.8 ? Math.sin((t - 0.8) * 60) * 0.12 * (1 - t) * 5 : 0; return { x, y, dy: 0, sx: 1 + 0.5 * k - wob, sy: 1 - 0.62 * k + wob, rot: 0, shadow: 1 }; }
    if (rd.k === 'frog') return { x, y, dy: 0, sx: 0.01, sy: 0.01, rot: 0, shadow: 0 };
    if (rd.k === 'bell') { const s2 = t < 0.17 ? 1 : t < 0.9 ? 0.01 : 1; return { x, y, dy: 0, sx: s2, sy: s2, rot: t >= 0.9 ? Math.sin(clock / 50) * 0.15 : 0, shadow: s2 > 0.5 ? 1 : 0 }; }
    if (rd.k === 'gulp') {
      if (t < 0.22) { const a = smooth(t / 0.22); const s2 = 1 - 0.85 * a; return { x: rd.x0 + (rd.mx - rd.x0) * a, y: rd.y0 + (rd.my - rd.y0) * a - Math.sin(a * Math.PI) * unit * 0.12, dy: 0, sx: s2, sy: s2, rot: a * 4, shadow: 1 - a }; }
      if (t < 0.72) return { x: rd.mx, y: rd.my, dy: 0, sx: 0.01, sy: 0.01, rot: 0, shadow: 0 };
      const a = smooth((t - 0.72) / 0.28); const s2 = 0.15 + 0.85 * a;
      return { x: rd.mx + (x - rd.mx) * a, y: rd.my + (y - rd.my) * a - Math.sin(a * Math.PI) * unit * 0.15, dy: 0, sx: s2, sy: s2, rot: (1 - a) * 6, shadow: a };
    }
    if (rd.k === 'nap') { const k = t < 0.12 ? smooth(t / 0.12) : t > 0.9 ? 1 - smooth((t - 0.9) / 0.1) : 1; return { x, y: y + k * unit * 0.015, dy: 0, sx: 1, sy: 1, rot: -1.35 * k, shadow: 1 }; }
    if (rd.k === 'rewind') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; softGlow(x, y, sz * 0.45, '255,205,120', 0.5); ctx.restore(); return { x, y, dy: 0, sx: 1, sy: 1, rot: 0.15, shadow: 1 }; }
    return { x, y, dy: 0, sx: 1, sy: 1, rot: Math.sin(clock / 60) * 0.1, shadow: 1 }; // vine：被缠住挣扎
  }
  // 画在怪物前面的：泡泡、绒毛伞、睡觉的月亮、缠脚的藤蔓、旋风
  function drawRideFront(zs) {
    const bub = sprite('fx_hero_bubble'); const dan = sprite(sprOf('dandelion')); const zz = sprite('/sprites/icons/task_sleep.webp'); const vn = sprite('/sprites/cards/ms_vine.webp'); const tw = sprite('fx_sk_whirl');
    for (const z of zs) {
      const rd = !z.dead && z.vault?.ride; if (!rd) continue; const v = z.vault; const t = Math.min(1, (clock - v.t0) / v.ms); const { x, y, rot } = rideAt(z); const sz = unit * 0.19 * (z.sz || 1);
      ctx.save();
      if (rd.k === 'bubble' && t < 0.88 && bub) { ctx.globalAlpha = 0.8; ctx.drawImage(bub, x - sz * 0.62, y - sz * 0.95, sz * 1.24, sz * 1.24); }
      else if (rd.k === 'fluff' && dan) { const S = sz * 0.9; ctx.translate(x, y - sz * 0.85); ctx.rotate(rot * 0.4); ctx.globalAlpha = 1; ctx.drawImage(dan, -S / 2, -S, S, S); }
      else if (rd.k === 'nap' && zz) { const S = sz * 0.42; ctx.globalAlpha = 1; ctx.drawImage(zz, x - sz * 0.05, y - sz * 0.75 - Math.sin(clock / 300) * unit * 0.01, S, S); }
      else if (rd.k === 'vine' && vn) { const g = t < 0.2 ? smooth(t / 0.2) : t > 0.85 ? 1 - smooth((t - 0.85) / 0.15) : 1; const H = sz * 0.6 * g; const W = H * (vn.width / vn.height) * 1.6;
        for (const [dx, an] of [[-0.22, 0.35], [0, -0.1], [0.22, -0.35]]) { ctx.save(); ctx.translate(x + dx * sz, y + sz * 0.05); ctx.rotate(an + Math.sin(clock / 90 + dx * 9) * 0.08); ctx.globalAlpha = 1; ctx.drawImage(vn, -W / 2, -H, W, H); ctx.restore(); } }
      else if (rd.k === 'frog') { const fim = sprite('fx_frog'); const ph = (t * 7) % 1; const S = sz * 0.62; const hy = y - Math.sin(ph * Math.PI) * unit * 0.035;
        shadowAt(ctx, x, y + unit * 0.005, S * 0.45, 1, 0.2);
        if (fim) { ctx.translate(x, hy); ctx.scale(1 + 0.08 * Math.cos(ph * Math.PI * 2), 1 - 0.08 * Math.cos(ph * Math.PI * 2)); ctx.drawImage(fim, -S / 2, -S * 0.92, S, S); } }
      else if (rd.k === 'bell') { const bim = sprite('fx_bell_drop'); const S = sz * 1.3;
        const drop = t < 0.17 ? 1 - smooth(t / 0.17) : 0; const lift = t > 0.88 ? smooth((t - 0.88) / 0.12) : 0; const ring = Math.max(0, 1 - ((v.ring ? clock - v.ring : 1e9) / 260));
        ctx.globalAlpha = 1 - lift; ctx.translate(x, y - drop * unit * 0.5 - lift * unit * 0.25); ctx.rotate(Math.sin(clock / 30) * 0.12 * ring);
        if (bim) ctx.drawImage(bim, -S / 2, -S * 0.95, S, S); }
      ctx.restore();
    }
    // 12-20 风车花旋风：换成专门的龙卷风图（fx_fa_tornado，豆包出）。从地上长出来、左右扭着晃，正反两张慢慢交替看着像在转；最后往上一收散掉
    //（以前借地下城挥剑的扁旋风图、每 0.09 秒左右翻一次，一闪一闪很难看）
    const tdo = sprite('fx_fa_tornado');
    for (const o of tornados) {
      const im = tdo || tw; if (!im) break;
      const u = o.t / o.dur; const grow = u < 0.18 ? smooth(u / 0.18) : 1; const out = u > 0.8 ? smooth((u - 0.8) / 0.2) : 0;
      const H = unit * 0.4 * (0.35 + 0.65 * grow) * (1 + 0.15 * out); const Wd = H * (im.width / im.height) * (1 - 0.35 * out);
      const sway = Math.sin(o.t / 160) * unit * 0.012; const lean = Math.sin(o.t / 210) * 0.07;
      ctx.save(); ctx.globalAlpha = 0.35 * (1 - out); ctx.fillStyle = 'rgba(60,90,40,1)'; ctx.beginPath(); ctx.ellipse(o.x, o.y + unit * 0.01, Wd * 0.32, Wd * 0.09, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      const spin = 0.5 + 0.5 * Math.sin(o.t / 120); // 正面和镜像慢慢交替：看着在转
      if (FX4.has('fx_fa_tornado')) { // 12-31 重画的自己就有四格（冒出来、两格转、散掉），不用再叠一张镜像，不然有重影
        const ti = fxLive('fx_fa_tornado', o.t, o.dur) || im; ctx.save(); ctx.globalAlpha = 0.7 * (1 - 0.6 * out); ctx.translate(o.x + sway, o.y + unit * 0.02); ctx.rotate(lean); ctx.drawImage(ti, -Wd / 2, -H, Wd, H); ctx.restore();
      } else for (const [fl, al] of [[1, 1 - 0.45 * spin], [-1, 0.45 * spin]]) {
        ctx.save(); ctx.globalAlpha = 0.8 * al * (1 - out); ctx.translate(o.x + sway, o.y + unit * 0.02 - out * unit * 0.06); ctx.rotate(lean); ctx.scale(fl, 1);
        ctx.drawImage(im, -Wd / 2, -H, Wd, H); ctx.restore();
      }
      if (!paused && Math.random() < 0.25 * (1 - out)) fx.burst(o.x + sway + (Math.random() - 0.5) * Wd * 0.6, o.y - H * Math.random() * 0.8, Math.random() < 0.6 ? '#9ccc65' : '#f8bbd0', 1, 0.2);
    }
  }
  function flowerAct(p, px, py, now) {
    const ar = auraOf(p); const up = faUp(p); const md = modOf(p.key);
    const foes = zombies.filter((z) => !z.dead && z.dist > 0 && Math.hypot(zPos(z)[0] - px, zPos(z)[1] - py) <= ar);
    const every = (ms, key = 'pulseT') => { if (p[key] == null) p[key] = clock - ms * 0.5; if (clock - p[key] < ms / up) return false; p[key] = clock; return true; };
    const fa = p.fa;
    // 共鸣（局内特技）：隔一会儿，花把一股能量顺着连线送给光环里的植物，它们一起马上再打一下、这一下 +30%
    if (md.reso && foes.length && every(Math.max(3500, 7000 - 1000 * (md.reso - 1)), 'resoT')) {
      const ps = plantsIn(p); const [c0, c1, c2] = AURA_COL[p.aura] || AURA_COL.sun;
      if (ps.length) {
        faHit('reso');
        for (const q of ps) {
          const [qx, qy] = slotXY(q.slot); q.last = -1e9; q.resoUntil = clock + 900;
          beams.push({ surge: linkCurve(px, py + unit * 0.16 * 0.22, qx, qy + unit * 0.16 * 0.24), t: 0, col: c1, inner: c2 });
          glows.push({ x: qx, y: qy - unit * 0.06, r: unit * 0.1, t: 120, dur: 420, col: c1 });
        }
        glows.push({ x: px, y: py - unit * 0.06, r: unit * 0.12, t: 0, dur: 360, col: c1 });
        fx.text(px, py - unit * 0.2, '共鸣!', c0, 0.6);
      }
    }
    if (fa === 'goo') { // 黄油地：走慢，时不时滑一跤
      for (const z of foes) {
        if (z.fly) continue;
        chill(z, Math.min(0.45, 0.25 * up), 300, now); z.gooUntil = clock + 300;
        if (z.slipT == null) z.slipT = clock + 1200;
        if (clock > z.slipT) { z.slipT = clock + (3500 + Math.random() * 1500) / up; if (!z.boss && Math.random() < 0.55) { faHit('goo'); stun(z, 700); const [zx, zy] = zPos(z); fx.text(zx, zy - unit * 0.15, '滑倒!', '#ffca28', 0.5); } }
      }
    } else if (fa === 'smile') { // 逗笑：挨打更疼，隔一会儿冒「哈哈」
      // 12-19：圈里的每只都看得出在笑——身子笑得一抖一抖、头上顶一朵小微笑花、隔一会儿各自冒「哈哈」（以前只是偶尔一只冒字，看不出有什么用）
      for (const z of foes) {
        const v = Math.min(0.3, 0.15 * up); z.vulnK = clock < (z.vulnUntil || 0) ? Math.max(z.vulnK, v) : v; z.vulnUntil = Math.max(z.vulnUntil || 0, clock + 300);
        if (clock >= (z.laughUntil || 0)) z.hahaT = clock + 200 + Math.random() * 600; // 刚进圈：先笑一下
        z.laughUntil = clock + 300;
        if (clock > z.hahaT) { z.hahaT = clock + 1800 + Math.random() * 1200; const [zx, zy] = zPos(z); fx.text(zx + (Math.random() - 0.5) * unit * 0.04, zy - unit * 0.17, Math.random() < 0.5 ? '哈哈' : '嘻嘻', '#ffb300', 0.5); }
      }
      if (foes.length && every(4000)) faHit('smile');
    } else if (fa === 'dawn') { // 晨光：照亮（躲起来的也照出来），挨打更疼
      if (foes.length && every(3000, 'dawnT')) faHit('dawn'); for (const z of foes) { const v = Math.min(0.3, 0.15 * up); z.vulnK = clock < (z.vulnUntil || 0) ? Math.max(z.vulnK, v) : v; z.vulnUntil = Math.max(z.vulnUntil || 0, clock + 300); z.litUntil = clock + 300; z.litCol = '255,236,170'; z.dawnUntil = clock + 300; }
    } else if (fa === 'love') { // 迷住：转身往回走
      const ok = foes.filter((z) => !z.boss && !z.fly && clock >= (z.charmUntil || 0));
      if (ok.length && every(5000)) {
        faHit('love'); const z = ok[Math.floor(Math.random() * ok.length)]; z.charmUntil = clock + 2000 * Math.min(1.7, up);
        const [zx, zy] = zPos(z); fx.text(zx, zy - unit * 0.17, '迷住了', '#f06292', 0.6);
        for (let i = 0; i < 3; i++) mfx.push({ kind: 'heart', x: zx + (i - 1) * unit * 0.03, y: zy - unit * 0.1, t: -i * 120, dur: 900, ph: Math.random() * 6 });
      }
    } else if (fa === 'clock') { // 闹铃：吵晕怪物，身边植物马上再打一下
      if (foes.length && every(10000)) {
        faHit('clock'); for (const z of foes) stun(z, 500);
        for (const q of plantsIn(p)) q.last = -1e9;
        if (sprite('fx_alarm_ring')) { booms.push({ kind: 'fx_alarm_ring', x: px, y: py - unit * 0.05, r: ar * 0.6, t: 0, dur: 800 }); for (const z of foes) { const [zx, zy] = zPos(z); booms.push({ kind: 'fx_alarm_ring', x: zx, y: zy - unit * 0.08, r: unit * 0.05, t: 0, dur: 600 }); } }
        else { rings.push({ x: px, y: py, r: ar, t: 0, color: '#b388ff' }); rings.push({ x: px, y: py, r: ar * 0.7, t: -120, color: '#d1c4e9' }); }
        fx.text(px, py - unit * 0.2, '叮铃铃!', '#b388ff', 0.7); fx.shake(2, 120); sfx.tap?.();
      }
    } else if (fa === 'photo') { // 拍全家福：一闪，定住
      if (foes.length && every(15000)) {
        faHit('photo'); for (const z of foes) stun(z, 1500);
        glows.push({ x: px, y: py, r: ar * 1.1, t: 0, dur: 380, col: '255,255,255' });
        booms.push({ kind: 'fx_camera_flash', x: px, y: py - unit * 0.12, r: unit * 0.18, t: 0, dur: 560 });
        for (const z of foes) { const [zx, zy] = zPos(z); booms.push({ kind: 'fx_camera_flash', x: zx, y: zy - unit * 0.07, r: unit * 0.085, t: 0, dur: 520 }); }
        fx.text(px, py - unit * 0.2, '咔嚓!', '#ffffff', 0.75); sfx.tap?.();
      }
    } else if (fa === 'sunbeam') { // 阳光柱：砸怪物最多的地方
      if (foes.length && every(6000)) {
        faHit('sunbeam'); let best = foes[0]; let bn = 0;
        for (const z of foes) { const [zx, zy] = zPos(z); const n = foes.filter((o) => Math.hypot(zPos(o)[0] - zx, zPos(o)[1] - zy) <= unit * 0.1).length; if (n > bn) { bn = n; best = z; } }
        const [tx, ty] = zPos(best);
        for (const z of foes) if (Math.hypot(zPos(z)[0] - tx, zPos(z)[1] - ty) <= unit * 0.1) hurt(z, faPow(p, z.maxHp * (z.boss ? 0.03 : 0.14), 8) * up, p, false, { area: true });
        if (p.awake) sunFollow(p, best, faPow(p, best.maxHp * (best.boss ? 0.03 : 0.14), 8) * up);
        booms.push({ kind: 'fx_sun_beam', x: tx, y: ty + unit * 0.02, r: unit * 0.06, t: 0, dur: 520, foot: true }); booms.push({ kind: 'fx_shockwave', x: tx, y: ty, r: unit * 0.1, t: 0, dur: 420 });
        fx.burst(tx, ty - unit * 0.03, '#ffe082', 10, 0.35); fx.shake(2, 120);
      }
    }
    // 12-19 辅助花不再都是「一圈光环加数值」：这几株动手摆弄怪物（泡泡、蒲公英、风车、睡莲、月亮、沙漏、陪伴）
    const R = RIDE_FA[fa];
    if (R) {
      const ok = foes.filter((z) => !z.boss && !z.vault && !z.kb && !z.dead && (R.fly || !z.fly) && !hiddenFoe(z) && !(clock < (z.rideCd || 0)) && !(clock < (z.steadyUntil || 0)));
      if (ok.length && every(R.cd / Math.min(1.5, up))) { faHit(fa); flowerRide(p, fa, ok, up); }
      return;
    }
    if (fa === 'lens') { // 放大镜：把阳光聚成一个小点，一直烤光环里血最多的那只
      const L = p.lens; const keep = L && !L.z.dead && foes.includes(L.z);
      if (!keep) { const z = foes.filter((o) => !hiddenFoe(o)).sort((a, b) => b.hp - a.hp)[0]; p.lens = z ? { z, tick: 0 } : null; if (z) faHit('lens'); }
      const l2 = p.lens; if (!l2) return;
      l2.tick += clock - (l2.at ?? clock); l2.at = clock;
      // 12-20 修：以前用 ignite（着火）扣血，可怪物身上只留最旺的那把火：被别的火（龙、火豌豆）烧着时放大镜一点不加，看着像光束没伤害。
      // 改成每 0.4 秒直接烤一下；盯同一只越久越烫，换目标重新从 1 倍开始
      // 12-20 加强（孩子说照半天不掉血，不如普攻）：每下 0.9% → 2.2% 最大血量，每下 +0.5 倍、约 2.4 秒烤到 4 倍（满了每秒约 22%，普通怪物 6 秒左右烤化）；
      // Boss 每下 0.25%（满了每秒约 2.5%）。照着的怪物挨所有植物的打都更疼（+25%，练得越多越疼，最多 +40%）：血条边那盏小灯就是这个
      if (l2.tick >= 400) {
        l2.tick = 0; const z = l2.z; l2.heat = Math.min(4, (l2.heat || 0.5) + 0.5);
        const v = Math.min(0.4, 0.25 * up); z.vulnK = clock < (z.vulnUntil || 0) ? Math.max(z.vulnK, v) : v; z.vulnUntil = Math.max(z.vulnUntil || 0, clock + 600);
        // 12-20 晚：以前只按怪物血量算，卡练得再高也一样，高等级的孩子觉得还不如普攻。现在两种算法取大的：
        // 按血量（精英减半）；按这张卡自己的攻击力（等级、星、觉醒、局内强化都算），一下 = 0.9 下花的攻击，烤满约是同级豌豆的 4～5 倍
        const pct = z.maxHp * (z.boss ? 0.0025 : z.elite ? 0.011 : 0.022);
        hurt(z, faPow(p, pct, 0.9) * up * l2.heat, p, true); // hurt 自己会飘伤害数
        z.litUntil = clock + 600; z.litCol = '255,200,90';
      }
      return;
    }
    if (fa !== 'zap' && fa !== 'frost') return;
    const zap = fa === 'zap';
    const live = foes.filter((z) => !hiddenFoe(z));
    if (!live.length || !every(zap ? 2500 : 6000)) return;
    faHit(fa);
    if (zap) {
      live.sort((a, b) => b.dist - a.dist).slice(0, 3).forEach((z, i) => {
        const [zx, zy] = zPos(z);
        beams.push({ x1: px, y1: py - unit * 0.1, x2: zx, y2: zy - unit * 0.05, t: -i * 60, zig: true, col: '200,160,255' });
        hurt(z, faPow(p, z.maxHp * (z.boss ? 0.02 : 0.07), 2.5), p, true); // 电得更勤：练级只加次数（every 除以 up），不乘伤害
        fx.burst(zx, zy - unit * 0.05, '#e1bee7', 6, 0.25);
      });
      fx.burst(px, py - unit * 0.1, '#b388ff', 8, 0.2);
    } else {
      for (const z of live) { if (z.cold) continue; stun(z, 1000); z.frozeUntil = z.stunUntil; chill(z, 0.4, 1600, now); }
      rings.push({ x: px, y: py, r: ar, t: 0, color: '#4fc3f7' });
      booms.push({ kind: 'fx_shockwave', x: px, y: py, r: ar * 0.9, t: 0, dur: 520 });
      fx.burst(px, py - unit * 0.06, '#b3e5fc', 14, 0.3);
    }
  }
  // 12-17 光环里打倒怪物：点金（变金像碎掉）、经验泡泡、送爱心回家、越打越大；返回经验倍数
  const flyers = []; // { kind: heart | bubble, x0, y0, x1, y1, t0, dur }
  const faN = {}; const faHit = (k) => { faN[k] = (faN[k] || 0) + 1; }; // 测试用：每种花的本事放了几次
  let heartBank = 0;
  let midasDepth = 0;
  function flowerOnKill(z, x, y) {
    let xk = 1; const kp = z.killer;
    for (const s of slots) {
      const q = s.plant;
      if (!q || !q.fa) continue;
      const [qx, qy] = slotXY(s);
      if (Math.hypot(qx - x, qy - y) > auraOf(q)) continue;
      const up = faUp(q);
      if (q.fa === 'midas' && !z.goldAt) { faHit('midas'); z.goldAt = clock; z.goldUp = up; xk = Math.max(xk, 2); }
      else if (q.fa === 'happy') {
        xk = Math.max(xk, 1 + up); faHit('happy');
        const [tx, ty] = kp?.slot ? slotXY(kp.slot) : [qx, qy];
        for (let i = 0; i < 5; i++) flyers.push({ kind: 'bubble', x0: x + (Math.random() - 0.5) * unit * 0.05, y0: y - unit * 0.06, x1: tx, y1: ty - unit * 0.08, t0: clock + i * 70, dur: 620 });
        fx.text(x, y - unit * 0.16, `经验 ×${+(1 + up).toFixed(1)}`, '#69f0ae', 0.55);
      } else if (q.fa === 'heart') {
        const [hx, hy] = posAt(paths[0].len, 0);
        flyers.push({ kind: 'heart', x0: x, y0: y - unit * 0.06, x1: hx, y1: hy - unit * 0.06, t0: clock, dur: 900 });
        heartBank = Math.min(5, heartBank + up); faHit('heart');
        if (heartBank >= 5 && hearts < HEARTS) {
          heartBank = 0; hearts = Math.min(HEARTS, hearts + 1); drawHearts();
          if (link) link.op({ t: 'heal', n: 1 });
          fx.text(hx, hy - unit * 0.15, '+1 心', '#ff8a80', 0.8);
        }
      } else if (q.fa === 'growth' && kp && kp.slot && !kp.role.support) {
        const [kx, ky] = slotXY(kp.slot);
        if (Math.hypot(kx - qx, ky - qy) <= auraOf(q) && (kp.growN || 0) < 20 * up) { kp.growN = (kp.growN || 0) + 1; kp.growAt = clock; faHit('growth'); }
      }
    }
    return xk;
  }
  // 飞的小东西：爱心飞回家、经验泡泡飞进植物（弧线，按时间算位置）
  // 12-17 地图机关：每张图一样帮忙的事，第 2 波起每 13 秒左右在怪最挤的地方先亮一圈（金色地面圈，不是红色危险圈），1 秒后发生，只伤怪
  const MAP_EV = {
    meadow: { bn: 'bn_m_whirl', sub: '地图机关：把怪物吹回去，还会变慢', name: '一阵旋风！', img: 'fx_sk_whirl', col: '165,214,167', fx: 'whirl' },
    farm: { bn: 'bn_m_fist', sub: '地图机关：砸晕怪物', name: '土里冒出拳头！', img: 'fx_el_earth_hit', col: '188,170,164', fx: 'earth' },
    river: { bn: 'bn_m_lava', sub: '地图机关：烧伤怪物', name: '岩浆喷发！', img: 'fx_el_fire_hit', col: '255,138,101', fx: 'lava' },
    orchard: { bn: 'bn_m_apple', sub: '地图机关：苹果砸晕怪物，帮你守家', name: '苹果掉下来了！', img: 'fx_fruit_apple', col: '255,213,79', fx: 'apple' },
    beach: { bn: 'bn_m_wave', sub: '地图机关：把怪物冲回去', name: '浪花打过来！', img: 'fx_mf_wave', col: '128,216,255', fx: 'wave' },
    snow: { bn: 'bn_m_ice', sub: '地图机关：冻住怪物', name: '冰锥落下！', img: 'fx_el_ice_hit', col: '129,212,250', fx: 'ice' },
    mushroom: { bn: 'bn_m_spore', sub: '地图机关：怪物变慢', name: '孢子云！', img: 'fx_spore_cloud', col: '206,147,216', fx: 'spore' },
  };
  const mapEv = MAP_EV[mapKey]; let mapEvT = 0; let mapEvN = 0;
  if (mapEv) sprite(mapEv.bn); // 12-19 地图机关的大字横幅图
  function mapEvAct() {
    if (!mapEv || wave < 2 || breakUntil || clock < mapEvT) return;
    const live = zombies.filter((z) => !z.dead && z.dist > 0 && seen(z) && !z.boss);
    if (live.length < 2) return;
    mapEvT = clock + 12000 + Math.random() * 3000;
    let best = live[0]; let bn = 0;
    for (const z of live) { const [x, y] = zPos(z); const n = live.filter((o) => Math.hypot(zPos(o)[0] - x, zPos(o)[1] - y) <= unit * 0.14).length; if (n > bn) { bn = n; best = z; } }
    const [x, y] = zPos(best); const r = unit * 0.15;
    const hpNow = (ZTYPES.normal?.hp || 10) * BAL.hpBase * (1 + BAL.hpGrow * (wave - 1)) * hard; const dmg = hpNow * 0.35;
    if (!mapEvN) banner(mapEv.bn, mapEv.name, mapEv.sub, `rgb(${mapEv.col})`, 1400); // 12-18 第一次用横幅说明白（小字混在伤害数字里看不到）
    else if (mapEvN < 3) fx.text(x, y - unit * 0.2, mapEv.name, `rgb(${mapEv.col})`, 0.9);
    mapEvN++;
    faHit('mapEv');
    dangers.push({ x, y, r, t: 0, dur: 1000, col: mapEv.col, ring: 'fx_ground_ring', fn: () => {
      booms.push({ kind: mapEv.img, x, y: y - unit * 0.04, r: r * 0.9, t: 0, dur: mapEv.fx === 'whirl' ? 950 : 520 });
      if (mapEv.fx === 'lava') booms.push({ kind: 'fx_lava_puddle', x, y, r: r * 0.8, t: 0, dur: 900, foot: true });
      fx.shake(3, 180);
      for (const z of zombies) {
        if (z.dead || z.dist <= 0 || Math.hypot(zPos(z)[0] - x, zPos(z)[1] - y) > r) continue;
        const f = mapEv.fx;
        hurt(z, f === 'wave' || f === 'whirl' || f === 'spore' ? dmg * 0.5 : dmg, null, false, { area: true, freeze: f === 'ice' });
        if (z.dead) continue;
        if (f === 'lava') ignite(z, dmg * 0.15, null);
        if (f === 'apple' || f === 'earth') stun(z, 700);
        if (f === 'wave' || f === 'whirl') z.dist = Math.max(0, z.dist - (z.boss ? 0.02 : 0.06) * lenOf(z)); // 打回去（会滑回去）
        if (f === 'spore' || f === 'whirl') chill(z, 0.45, 2200, clock);
      }
    } });
  }
  // 12-17 随机小事件：第 3 波起，每局最多 2 次、每波最多 1 次（四成机会），开波 3～8 秒后来
  // 金色怪物（跑得快、打倒掉宝箱 + 一把经验，溜进家门不扣心）/ 流星雨（全场砸 5 下）/ 小精灵送卡（直接送一次升级）
  let evN = 0; let evWave = 0; let evAt = 0; let evRoll = 0;
  function eventAct() {
    if (AUTO || co || evN >= 2 || wave < 3 || breakUntil || evWave === wave || BATTLE.waves === wave) return;
    if (evRoll !== wave) { evRoll = wave; evAt = Math.random() < (testRule ? 1 : 0.4) ? clock + 3000 + Math.random() * 5000 : -1; return; }
    if (evAt < 0 || clock < evAt) return;
    evWave = wave; evAt = -1; evN++;
    const kinds = ['gold', 'meteor', 'fairy']; const k = (testRule && window.__ev) || kinds[Math.floor(Math.random() * kinds.length)];
    faHit('ev_' + k);
    if (k === 'gold') {
      const z = spawn('pole'); if (z) { z.golden = true; z.speed *= 1.2; }
      banner('bn_gold_foe', '金色怪物！', '它跑得快，打倒掉宝箱', '#ffd23f', 1300);
    } else if (k === 'meteor') {
      banner('bn_meteor', '流星雨！', '天上掉流星，砸到的怪物掉血', '#ff8a65', 1300);
      const hpNow = (ZTYPES.normal?.hp || 10) * BAL.hpBase * (1 + BAL.hpGrow * (wave - 1)) * hard;
      for (let i = 0; i < 5; i++) setTimeout(() => {
        if (finished) return;
        const live = zombies.filter((z) => !z.dead && z.dist > 0 && seen(z)); if (!live.length) return;
        const [x, y] = zPos(live[Math.floor(Math.random() * live.length)]); const r = unit * 0.12;
        dangers.push({ x, y, r, t: 0, dur: 700, col: '255,138,101', ring: 'fx_ground_ring', fn: () => {
          booms.push({ kind: 'fx_explosion', x, y: y - unit * 0.04, r: r * 0.9, t: 0, dur: 520 }); fx.shake(3, 150);
          for (const z of zombies) if (!z.dead && z.dist > 0 && Math.hypot(zPos(z)[0] - x, zPos(z)[1] - y) <= r) hurt(z, hpNow * 0.45, null, false, { area: true });
        } });
      }, 400 + i * 450);
    } else {
      banner('bn_fairy_card', '小精灵送卡！', '直接送你一次升级', '#b9f6ca', 1300); sfx.levelup?.(); pendingPicks++;
    }
  }
  // 12-17 羁绊冒字：羁绊真的起作用的那一下，在怪头上冒羁绊名字（每种 4 秒最多一次、一局最多 5 次）
  const bondShow = {};
  function bondPop(key, z) {
    const b = bondShow[key] ||= { n: 0, t: -1e9 }; if (b.n >= 5 || clock - b.t < 4000) return;
    const def = bondList.find((x) => x.key === key); if (!def) return;
    b.n++; b.t = clock; faHit('bond_' + key);
    const [x, y] = zPos(z); fx.text(x, y - unit * 0.24, `羁绊·${def.name}`, '#ce93d8', 0.7);
  }
  // 12-17 家挨打一点点变破：房子是底图上画的，在路的尽头叠图——少 1 颗心起墙上裂缝；少四成起再一道裂缝、冒灰烟；
  // 少七成起房顶着小火、黑烟。每被啃一口房子那里抖一下、蹦木屑和灰。图都是现成的特效图（fx_mf_crack / fx_poof / fx_fire / fx_dust）
  let homeHitAt = -1e9; let homeHitPi = 0;
  const homeXY = (pi) => { const pts = paths[pi]?.pts; if (!pts?.length) return null; const [x, y] = pts[pts.length - 1]; return [x, Math.min(h - unit * 0.06, y) - unit * 0.07]; };
  function homeHit(pi) {
    homeHitAt = clock; homeHitPi = pi; const c = homeXY(pi); if (!c) return;
    const [x, y] = c; faHit('homeHit');
    booms.push({ kind: 'fx_dust', x, y: y + unit * 0.04, r: unit * 0.12, t: 0, dur: 480, foot: true });
    fx.burst(x, y, '#8d6e63', 14, 0.4); fx.burst(x, y - unit * 0.03, '#d7ccc8', 8, 0.3);
  }
  function drawHomeDamage(now) {
    const lost = HEARTS > 0 ? 1 - hearts / HEARTS : 0; if (lost <= 0) return;
    // 破房子贴图（出图提示词：对战小表情出图提示词.md），没出图前只冒烟着火
    const crack = sprite('home_crack'); const plank = sprite('home_plank'); const poof = sprite('fx_poof'); const fire = sprite('fx_fire');
    const done = [];
    for (let pi = 0; pi < paths.length; pi++) {
      const c = homeXY(pi); if (!c || done.some(([a, b]) => Math.hypot(a - c[0], b - c[1]) < unit * 0.1)) continue; done.push(c);
      const hit = clock - homeHitAt; const jig = hit >= 0 && hit < 320 && (paths.length < 2 || homeHitPi === pi) ? Math.sin(hit / 22) * unit * 0.008 * (1 - hit / 320) : 0;
      const x = c[0] + jig; const y = c[1]; const hw = unit * 0.24; // 房子大概这么宽
      ctx.save();
      // 12-17 按房子实际大小量的：墙宽约 0.37 个 unit、墙中间在 y + 0.07 unit；左墙裂缝 → 右墙再裂 → 右墙钉上木板（把裂缝补上）
      const wy = y + unit * 0.05;
      if (crack) {
        const cw = unit * 0.13; ctx.globalAlpha = 1;
        ctx.drawImage(crack, x - unit * 0.105 - cw / 2, wy - cw / 2, cw, cw);
        if (lost >= 0.4 && !(plank && lost >= 0.55)) { ctx.save(); ctx.translate(x + unit * 0.105, wy + unit * 0.005); ctx.scale(-1, 1); ctx.drawImage(crack, -cw * 0.45, -cw * 0.45, cw * 0.9, cw * 0.9); ctx.restore(); }
      }
      if (plank && lost >= 0.55) { ctx.globalAlpha = 1; const pw = unit * 0.12; ctx.drawImage(plank, x + unit * 0.105 - pw / 2, wy - pw / 2, pw, pw); }
      if (!crack && poof && lost < 0.4) { // 还没出图：少了心先冒一小缕灰
        const u = (now / 2200) % 1; const sz = hw * (0.18 + u * 0.25); ctx.globalAlpha = 0.3 * (1 - u);
        ctx.drawImage(poof, x - hw * 0.05 - sz / 2, y - hw * 0.35 - u * hw * 0.6 - sz / 2, sz, sz);
      }
      if (lost >= 0.4 && poof) { // 冒烟：一团团往上飘、变大变淡；越破烟越黑
        const dark = lost >= 0.7;
        for (let k = 0; k < (dark ? 4 : 3); k++) {
          const u = ((now / (dark ? 1400 : 1900)) + k / (dark ? 4 : 3)) % 1; const sz = hw * (0.25 + u * 0.45);
          ctx.globalAlpha = (dark ? 0.7 : 0.45) * (1 - u) * (u < 0.15 ? u / 0.15 : 1);
          ctx.drawImage(poof, x + hw * (0.12 - 0.1 * k) + Math.sin(now / 500 + k) * hw * 0.08 - sz / 2, y - hw * 0.35 - u * hw * 1.1 - sz / 2, sz, sz);
        }
      }
      if (lost >= 0.7 && fire) { // 房顶着小火，一跳一跳
        for (const [fx0, k] of [[-0.18, 0], [0.2, 1]]) {
          const fl = 1 + 0.15 * Math.sin(now / 90 + k * 2); const fw = hw * 0.3 * fl;
          ctx.globalAlpha = 0.9; ctx.drawImage(fire, x + hw * fx0 - fw / 2, y - hw * 0.42 - fw * 0.9, fw, fw * 1.1);
        }
        softGlow(x, y - hw * 0.4, hw * 0.55, '255,120,40', 0.35 + 0.1 * Math.sin(now / 120));
      }
      ctx.restore();
    }
  }
  // 12-17 精英掉宝箱：精英倒下的地方蹦出一个小宝箱，6 秒里点到它（最后 1.2 秒一闪一闪）：随机一样（一大把经验 / 回 1 颗心 / 全场打得更快 6 秒）；
  // 没点到也不亏，自己飞进经验条（只给一点经验）。图用 battle/ui_chest
  const loot = []; let rushUntil = 0;
  const lootPer = {}; // 每波最多掉 2 个、场上最多 2 个（后面几波精英很多，不限会掉一地）
  // 12-20 宝箱分四种：白（精英）、橙（金色怪物、每第 3 波的精英）、金（Boss）、红（稀有：哪种都有 4% 变成红的，开了立刻升一级）
  const CHEST = { white: ['ui_chest_v2', ['#ffc021', '#ffd95a'], '#ffd54f'], orange: ['ui_chest_orange', ['#ff9d1f', '#ffc04a'], '#ffb74d'], gold: ['ui_chest_gold', ['#ffc021', '#ffd95a'], '#fff59d'], red: ['ui_chest_red', ['#ff6a4d', '#ff9a6b'], '#ff8a80'] };
  const chestN = { white: 0, orange: 0, gold: 0, red: 0 };
  const chestImg = (t) => sprite(CHEST[t][0]) || sprite('ui_chest_v2');
  function dropLoot(x, y, force = false, tier = 'white') { if (AUTO || DEMO) return; if (!force && (loot.length >= 2 || (lootPer[wave] || 0) >= 2)) return; lootPer[wave] = (lootPer[wave] || 0) + 1; faHit('lootDrop');
    if (Math.random() < 0.04) tier = 'red';
    chestN[tier]++; faHit('chest_' + tier);
    loot.push({ x, y, t0: clock, tier }); chestImg(tier); const col = CHEST[tier][2]; chestFlash(x, y - unit * 0.06, tier);
    if (tier !== 'white') { fx.text(x, y - unit * 0.22, { orange: '橙色宝箱！', gold: '金色宝箱！', red: '稀有红宝箱！' }[tier], col, 0.9); }
    fx.burst(x, y - unit * 0.06, '#ffc93c', 6, 0.35); fx.shake(2, 140); sfx.coin?.();
  }
  // 01-01 宝箱的光：金黄色闪一下（0.15 秒，再用 0.08 秒收掉），之后只留宝箱和几颗星；不叠亮、中间不发白，不盖住怪。同一处正在闪就不再加一层
  const chestFlashes = [];
  function chestFlash(x, y, tier) {
    if (chestFlashes.some((q) => clock - q.t0 < 230 && Math.hypot(q.x - x, q.y - y) < unit * 0.35)) return;
    chestFlashes.push({ x, y, t0: clock, col: CHEST[tier][1] });
  }
  function drawChestFlash() {
    for (let i = chestFlashes.length - 1; i >= 0; i--) {
      const q = chestFlashes[i]; const a = clock - q.t0; if (a > 230) { chestFlashes.splice(i, 1); continue; }
      const R = unit * 0.16 * (0.6 + 0.4 * Math.min(1, a / 90));
      ctx.save(); ctx.translate(q.x, q.y); ctx.globalAlpha = 0.8 * (a < 150 ? 1 : 1 - (a - 150) / 80); ctx.fillStyle = q.col[0]; ctx.beginPath();
      for (let k = 0; k < 24; k++) { const t = (k / 24) * Math.PI * 2; const d = k % 2 ? R * 0.58 : R * (k % 4 ? 0.8 : 1); ctx.lineTo(Math.cos(t) * d, Math.sin(t) * d); }
      ctx.closePath(); ctx.fill(); ctx.fillStyle = q.col[1]; ctx.beginPath(); ctx.arc(0, 0, R * 0.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }
  function star5(x, y, r1) { ctx.beginPath(); for (let k = 0; k < 10; k++) { const t = -Math.PI / 2 + (k * Math.PI) / 5; const d = k % 2 ? r1 * 0.46 : r1; ctx.lineTo(x + Math.cos(t) * d, y + Math.sin(t) * d); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
  function lootAct() {
    for (let i = loot.length - 1; i >= 0; i--) {
      const o = loot[i];
      if (clock - o.t0 > (o.tier === 'white' ? 6000 : 8000)) { loot.splice(i, 1); fx.orb(o.x, o.y - unit * 0.04, unit * 0.1, h + 8, '#ffe082', null, 620); gainXp((1 + wave * 0.2) * { white: 1, orange: 2, gold: 3, red: 3 }[o.tier || 'white']); }
    }
  }
  function tapLoot(px, py) {
    const i = loot.findIndex((o) => Math.hypot(px - o.x, py - (o.y - unit * 0.06)) < unit * 0.12); if (i < 0) return false;
    const o = loot.splice(i, 1)[0]; faHit('loot');
    if (o.tier && o.tier !== 'white') { openBigLoot(o); return true; }
    const opts = ['xp', 'xp', 'rush', ...(hearts < HEARTS ? ['heal'] : [])]; const pick = opts[Math.floor(Math.random() * opts.length)];
    fx.burst(o.x, o.y - unit * 0.04, '#ffc93c', 8, 0.35); chestFlash(o.x, o.y - unit * 0.04, 'white'); sfx.coin?.();
    if (pick === 'heal') { hearts = Math.min(HEARTS, hearts + 1); drawHearts(); fx.text(o.x, o.y - unit * 0.12, '+1 心', '#ff8a80', 0.9); }
    else if (pick === 'rush') { rushUntil = clock + 6000; fx.text(o.x, o.y - unit * 0.12, '全场加速 6 秒！', '#80d8ff', 0.9); }
    else { const n = Math.round((3 + wave * 0.6) * 10) / 10; fx.orb(o.x, o.y - unit * 0.04, unit * 0.12, h + 8, '#b9f6ca', null, 620); gainXp(n); fx.text(o.x, o.y - unit * 0.12, `经验 +${n}`, '#b9f6ca', 0.9); }
    return true;
  }
  // 橙 / 金 / 红宝箱：一下给好几样
  function openBigLoot(o) {
    const col = CHEST[o.tier][2]; const y0 = o.y - unit * 0.12;
    fx.burst(o.x, o.y - unit * 0.04, col, 12, 0.45); chestFlash(o.x, o.y - unit * 0.04, o.tier); fx.shake(3, 200); sfx.levelup?.();
    const say = [];
    if (o.tier === 'red') { gainXp(Math.max(0.1, levelNeed(level) - xp + 0.01)); say.push('立刻升一级！'); }
    else { const n = Math.round((o.tier === 'gold' ? 10 + wave * 1.5 : 6 + wave) * 10) / 10; fx.orb(o.x, o.y - unit * 0.04, unit * 0.14, h + 8, '#b9f6ca', null, 620); gainXp(n); say.push(`经验 +${n}`); }
    rushUntil = Math.max(rushUntil, clock + (o.tier === 'orange' ? 8000 : 10000)); say.push(`全场加速 ${o.tier === 'orange' ? 8 : 10} 秒`);
    if (o.tier !== 'orange' && hearts < HEARTS) { hearts = Math.min(HEARTS, hearts + 1); drawHearts(); say.push('+1 心'); }
    if (o.tier === 'gold') { let n = 0; for (const sl of slots) if (sl.plant?.awake) { sl.plant.ult = ULT_MS; n++; } if (n) say.push('觉醒大招充满'); }
    say.forEach((t2, k) => fx.text(o.x, y0 - k * unit * 0.07, t2, k ? '#fff' : col, k ? 0.7 : 0.95));
  }
  function drawLoot() {
    drawChestFlash();
    for (const o of loot) {
      const img = chestImg(o.tier || 'white');
      const a = clock - o.t0; const hop = a < 420 ? Math.sin((a / 420) * Math.PI) * unit * 0.1 : a < 560 ? Math.sin(((a - 420) / 140) * Math.PI) * unit * 0.02 : 0;
      const blink = a > 4800 && Math.floor(a / 120) % 2; // 快要飞走了：一闪一闪
      const sz = unit * (o.tier === 'gold' || o.tier === 'red' ? 0.16 : 0.13) * (1 + 0.06 * Math.sin(a / 140));
      const cy = o.y - sz * 0.5 - hop;
      ctx.fillStyle = 'rgba(60,38,12,0.22)'; ctx.beginPath(); ctx.ellipse(o.x, o.y - sz * 0.04, sz * 0.42, sz * 0.12, 0, 0, Math.PI * 2); ctx.fill();
      if (img && !blink) ctx.drawImage(img, o.x - sz / 2, o.y - sz - hop, sz, sz);
      else if (img) { ctx.globalAlpha = 0.5; ctx.drawImage(img, o.x - sz / 2, o.y - sz - hop, sz, sz); ctx.globalAlpha = 1; }
      // 几颗小金星：从宝箱里蹦出来，停在四周一闪一闪
      const out = Math.min(1, a / 320); const oe = 1 - (1 - out) * (1 - out); ctx.save(); ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#8a5210'; ctx.lineWidth = unit * 0.003; ctx.lineJoin = 'round';
      for (const [sx, sy, k] of [[-0.62, -0.28, 0], [0.6, -0.42, 1], [-0.36, -0.72, 2], [0.42, 0.2, 3]]) { const tw = 0.5 + 0.5 * Math.sin(a / 230 + k * 1.9); ctx.globalAlpha = (blink ? 0.4 : 1) * (0.25 + 0.75 * tw); star5(o.x + sx * sz * oe, cy + sy * sz * oe, unit * 0.014 * (0.7 + 0.3 * tw)); }
      ctx.restore();
    }
  }
  function drawFlyers() {
    for (let i = flyers.length - 1; i >= 0; i--) {
      const f = flyers[i]; const u = (clock - f.t0) / f.dur;
      if (u >= 1) { flyers.splice(i, 1); continue; }
      if (u < 0) continue;
      const e = u * u * (3 - 2 * u); const lift = Math.sin(u * Math.PI) * unit * (f.kind === 'heart' ? 0.15 : 0.08);
      const x = f.x0 + (f.x1 - f.x0) * e; const y = f.y0 + (f.y1 - f.y0) * e - lift;
      ctx.globalAlpha = u > 0.85 ? (1 - u) / 0.15 : 1;
      if (f.kind === 'heart') { heartPath(x, y, unit * 0.022); ctx.fillStyle = '#ff6f91'; ctx.strokeStyle = '#7a2848'; ctx.lineWidth = 1.5; ctx.fill(); ctx.stroke(); }
      else if (sprite('fx_xp_bubble')) { const bw = unit * 0.046; ctx.drawImage(fxLive('fx_xp_bubble', clock - f.t0, f.dur), x - bw / 2, y - bw / 2, bw, bw); }
      else {
        const r = unit * 0.014;
        ctx.fillStyle = 'rgba(105,240,174,0.55)'; ctx.strokeStyle = '#b9f6ca'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  // 点金：变成金像，0.55 秒后碎掉，金块溅到旁边的怪物（连着碎最多一层）
  function midasBreak(z) {
    z.goldBroke = true; z.poofed = true; const [x, y] = zPos(z); // 碎成金块，不再冒倒下的白烟
    fx.burst(x, y - unit * 0.06, '#ffd54f', 16, 0.45); fx.burst(x, y - unit * 0.06, '#ffb300', 10, 0.35); fx.burst(x, y - unit * 0.04, '#fff8e1', 6, 0.25);
    booms.push({ kind: sprite('fx_gold_shatter') ? 'fx_gold_shatter' : 'fx_impact_crit', x, y: y - unit * 0.06, r: unit * 0.14, t: 0, dur: 650 }); glows.push({ x, y: y - unit * 0.05, r: unit * 0.14, t: 0, dur: 320, col: '255,210,80' });
    fx.text(x, y - unit * 0.17, '点金!', '#ffc107', 0.7); fx.shake(2, 120);
    if (midasDepth > 0) return;
    midasDepth++;
    for (const n of zombies) {
      if (n.dead || n === z || n.dist <= 0 || Math.hypot(zPos(n)[0] - x, zPos(n)[1] - y) > unit * 0.1) continue;
      hurt(n, Math.min(z.maxHp * 0.25 * (z.goldUp || 1), n.maxHp * 0.35), z.killer, false, { area: true });
    }
    midasDepth--;
  }
  // 黏黏光环里的怪物：脚下一摊黄油，拖着两根黏丝
  function drawGoo(x, y, sz, now, seed) {
    ctx.save();
    ctx.globalAlpha = 0.85; ctx.fillStyle = '#ffd54f'; ctx.strokeStyle = '#a1741a'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(x, y, sz * 0.32, sz * 0.09, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,213,79,.95)'; ctx.lineWidth = Math.max(1.5, sz * 0.022); ctx.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const sx = x + (i ? 1 : -1) * sz * 0.11; const st = (Math.sin(now / 300 + seed + i * 2) + 1) / 2;
      ctx.beginPath(); ctx.moveTo(sx, y); ctx.quadraticCurveTo(sx + sz * 0.03, y - sz * 0.05 * st, sx, y - sz * (0.07 + 0.05 * st)); ctx.stroke();
    }
    ctx.globalAlpha = 0.7; ctx.fillStyle = '#fffde7'; ctx.beginPath(); ctx.ellipse(x - sz * 0.12, y - sz * 0.02, sz * 0.06, sz * 0.022, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // 拦路类（坚果）跺一脚：一圈土浪 + 脚下扬尘
  function stomp(px, py, range) {
    const gy = py + unit * 0.035;
    rings.push({ x: px, y: py, r: range, t: 0, color: '#8d6e63', fill: true, earth: true });
    glows.push({ x: px, y: gy, r: unit * 0.18, t: 0, dur: 280, col: '255,180,90', back: true });
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.05 + 0.9 * (i / 5)); const d = unit * 0.07;
      puffs.push({ x: px + Math.cos(a) * d * (i % 2 ? 1 : -1), y: gy + Math.random() * unit * 0.01, r: unit * (0.03 + Math.random() * 0.02), t: -i * 15, dur: 520, col: '#d7ccc8' });
    }
    fx.burst(px, gy, '#8d6e63', 8, 0.32);
  }
  // 打中的一下：拦路是脚下冒出一大簇地刺 + 碎石，范围类是一团紫色火花；怪物都抖一下
  function hitFx(z, r, col = '#c39bd3', rgb = '210,160,255') {
    const [x, y] = zPos(z);
    z.jolt = clock;
    if (r === ROLES.nut) {
      spikes.push({ x, y: y + unit * 0.045, t: 0 });
      puffs.push({ x, y: y + unit * 0.05, r: unit * 0.05, t: 0, dur: 420, col: '#d7ccc8' });
      fx.burst(x, y + unit * 0.03, '#795548', 6, 0.36);
      return;
    }
    booms.push({ kind: 'fx_hit', x, y: y - unit * 0.05, r: unit * 0.075, t: 0, dur: 300 });
    glows.push({ x, y: y - unit * 0.05, r: unit * 0.1, t: 0, dur: 240, col: rgb });
    fx.burst(x, y - unit * 0.05, col, 7, 0.3);
  }

  // 喷出来的火、寒气（jets）分两遍画：还挨着自己身子的画在植物后面，飞出去了才画到前面，脸一直看得见（2027-01-01）
  const nearOwn = (j) => { const p = j.p; if (!p) return false; const sl = slots[p.slotI ?? -1]?.plant === p ? slots[p.slotI] : slots.find((q) => q.plant === p); if (!sl) return false; const [x, y] = slotXY(sl); const z = p.pz || unit * 0.2; const u = j.t / j.dur; const r = (j.s0 + (j.s1 - j.s0) * Math.sqrt(Math.max(0, u))) * 0.5; return ((j.x - x) / (z * 0.34 + r)) ** 2 + ((j.y - (y + unit * 0.077 - z * 0.36)) / (z * 0.4 + r)) ** 2 < 1; };
  // 打中、爆炸的图也分两遍：贴在地上的圈（冲击波、地裂）画在植物和怪后面，不从脸上横过去（2027-01-01）
  const GROUND_FX = new Set(['fx_shockwave', 'fx_ground_ring', 'fx_mf_crack', 'fx_lava_puddle']);
  // 扔出去的炸弹在自己跟前炸开：火球画在植物后面，不把自己整个盖住
  const selfBoom = (b) => { const sl = b.own && slots.find((q) => q.plant === b.own); if (!sl) return false; const [x, y] = slotXY(sl); return Math.hypot(b.x - x, b.y - y + unit * 0.04) < b.r + unit * 0.08; };
  function drawBooms(back) {
    for (const b of booms) {
      if ((GROUND_FX.has(b.kind) || (b.back ??= selfBoom(b))) !== back) continue; const t = b.t / b.dur; const fr = fxN(b.kind); const img = fxAt(b.kind, b.u0 ? b.u0 + (1 - b.u0) * t : t); // u0：子弹打中，从炸开那格接着播
      if (!img) continue;
      const bs = b.r * 2 * (fr === 6 ? 1 : fr === 4 ? 1 + t * 0.12 : 0.7 + t * 0.4); const bh = bs * (img.height / img.width); // 四格的图自己会从小炸到大，只再放大一点点； // 不是正方形的图（扬尘、冲击波）按比例画
      const uc = b.u0 ? b.u0 + (1 - b.u0) * t : t; const co = uc >= 0.46 && uc < 0.72 && FX4_CORE.has(b.kind) && fxAt(b.kind, 0); // 炸开那格中间是空的：最亮的芯先不马上没，缩小、暗下去
      if (co) { const ck = 1 - (uc - 0.46) / 0.26; const cs = bs * (0.55 + 0.45 * ck); const ch = cs * (co.height / co.width); ctx.globalAlpha = 0.85 * ck; ctx.drawImage(co, b.x - cs / 2, b.y - ch / 2, cs, ch); }
      ctx.globalAlpha = fr >= 4 ? (t < 0.7 ? 1 : Math.max(0, (1 - t) / 0.3)) : Math.max(0, 1 - t * t);
      if (b.fl) { ctx.save(); ctx.translate(b.x, 0); ctx.scale(-1, 1); ctx.drawImage(img, -bs / 2, b.y - bh / 2, bs, bh); ctx.restore(); }
      else if (!flat(b.kind) && (b.add || /^fx_(gl_|ltn_(?!cloud|scorch))/.test(b.kind))) { const gc = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(img, b.x - bs / 2, b.y - bh / 2, bs, bh); ctx.globalCompositeOperation = gc; } // 黑底发光图叠加画
      else ctx.drawImage(img, b.x - bs / 2, b.y - (b.foot ? bh : bh / 2), bs, bh);
      ctx.globalAlpha = 1;
    }
  }
  function drawJets(back) {
    const fire0 = sprite('fx_fire'); const ice0 = sprite('fx_el_ice_shot');
    if (jets.length) { // 12-19 喷火器 / 寒气的一颗颗火苗：后半段慢慢淡掉，叠加着亮
      // 先正常叠一层（颜色实，草地上不发绿），再用「变亮」叠一层小的当火芯
      const iceHit = sprite('fx_el_ice_hit');
      for (const pass of [0, 1]) {
        ctx.save(); if (pass) ctx.globalCompositeOperation = 'lighter';
        for (const j of jets) {
          if (j.t < 0 || nearOwn(j) !== back) continue; const u = j.t / j.dur; if (pass && u > (j.reach ? 0.9 : 0.6)) continue;
          const sz = (j.s0 + (j.s1 - j.s0) * Math.sqrt(u)) * (pass ? (j.hot ? 0.72 : 0.55) : j.hot ? 1.2 : 1); const fade = (u < 0.12 ? u / 0.12 : 1) * (j.reach ? Math.min(1, (1 - u) / 0.22) : 1 - u); // reach：烧到怪身上才淡掉
          if (j.ice) { // 寒气：底下一团白雾，上面一颗冰晶顺着飞的方向
            if (pass) continue; // 冰不叠「变亮」层，不然冰晶被冲成一道白光
            softGlow(j.x, j.y, sz * 0.8, '150,215,255', 0.3 * fade);
            const shard = j.rot > 2.4 && iceHit; // 一半是转着的冰晶簇，一半是顺着飞的冰弹
            ctx.globalAlpha = Math.min(1, 1.3 * fade); ctx.save(); ctx.translate(j.x, j.y);
            if (shard) { ctx.rotate(j.rot + u * 3); ctx.drawImage(iceHit, -sz * 0.6, -sz * 0.6, sz * 1.2, sz * 1.2); }
            else if (ice0) { ctx.rotate(Math.atan2(j.vy, j.vx)); ctx.drawImage(ice0, -sz * 0.8, -sz * 0.45, sz * 1.6, sz * 0.9); }
            ctx.restore();
            continue;
          }
          const img = fire0;
          ctx.globalAlpha = fade * (pass ? (j.hot ? 0.95 : 0.6) : 0.9);
          if (img) { ctx.save(); ctx.translate(j.x, j.y); ctx.rotate(j.rot + u * 2); ctx.drawImage(img, -sz / 2, -sz / 2, sz, sz); ctx.restore(); }
          else softGlow(j.x, j.y, sz * 0.6, j.ice ? '190,235,255' : '255,150,40', 0.6);
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (back) for (const sl of slots) { const st = sl.plant?.stream; if (!st || st.an == null) continue; const [px, py] = slotXY(sl); const [ox, oy] = mouthOf(sl.plant, st); softGlow(px + ox, py + oy, unit * 0.05, st.kind === 'ice' ? '200,240,255' : '255,180,60', 0.7); } // 嘴边一团亮光
    }
  }

  // 豌豆、星星镖出膛：植物往后一坐，嘴边一闪
  function muzzle(s) {
    if (s.kind !== 'pea' && s.kind !== 'star') return;
    if (s.p) { s.p.kick = clock; const tx = s.target && !s.target.dead ? zPos(s.target)[0] : s.x; s.p.kickDir = tx >= s.x ? 1 : -1; }
    const star = s.kind === 'star';
    const elc = !s.ice && !star && s.el && s.el !== 'none' ? ELEMENTS[s.el] : null;
    const mm = mouthXY(s.p); const X = mm ? mm[0] : s.x; const Y = mm ? mm[1] : s.y;
    if (skinShotOf(s.p) || ownSplash(s.p?.key)) return; // 穿着皮肤、豌豆一家：离手那格自己带光，不再溅植物原来颜色的水滴
    if (!own4(s)) glows.push({ x: X, y: Y, r: unit * (star ? 0.11 : 0.09), t: 0, dur: 200, col: s.ice ? '150,215,255' : star ? '255,215,80' : elc ? elc.glow : '160,255,110', back: true });
    fx.burst(X, Y, s.ice ? '#c9f1ff' : star ? '#fff3b0' : elc ? elc.color : '#c5f58a', star ? 5 : 4, 0.24);
  }
  // 豌豆、星星镖打中：豌豆是绿色溅一片，星星是金色炸开一圈；怪物都抖一下
  // 光柱：阳光柱图转到射击方向，60 毫秒伸出去，再慢慢变细变淡；彩虹豆叠一道彩带
  // 电弧：和落雷一样的细白线 + 淡黄光晕，一段段接上去，不乱抖（拐点固定）
  // 光环出手：一颗大亮珠拖着尾巴顺着连线冲到植物脚下。挨着两头植物身子的那一段画在植物后面（back），不糊在脸上
  function drawSurges(back) {
    for (const b of beams) {
      if (!b.surge) continue; const c = b.surge; const u = Math.min(1, b.t / 380);
      for (let k = 5; k >= 0; k--) {
        const v = u - k * 0.045; if (v < 0) continue;
        const [mx, my] = qAt(c, v); const f = 1 - k / 6; if ((Math.min(Math.hypot(mx - c[0], my - c[1]), Math.hypot(mx - c[4], my - c[5])) < unit * 0.12) !== back) continue;
        softGlow(mx, my, unit * (0.03 + 0.03 * f), b.col, 0.85 * f);
        ctx.globalAlpha = f; ctx.fillStyle = b.inner; ctx.beginPath(); ctx.arc(mx, my, unit * 0.009 * f + 1, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  // 星星豆：一串 5 颗小星星沿着光路连珠飞过去，飞过的地方留一道淡淡的蓝光。刚离手那一小段画在植物后面（back），不盖住自己的脸
  function drawBeads(back) {
    const gc = ctx.globalCompositeOperation; const sbim = sprite('fx_star_bolt'); const st4 = FX4.has('fx_star_bolt');
    for (const b of lasers) {
      if (!b.beads) continue;
      const off = unit * 0.13; const an = Math.atan2(b.y2 - b.y1, b.x2 - b.x1);
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 5; k++) {
        const u = (b.t - k * 50) / 300; if (u < 0 || u > 1.15) continue; const uu = Math.min(1, u); const al = u > 1 ? 1 - (u - 1) / 0.15 : 1;
        const x = b.x1 + (b.x2 - b.x1) * uu; const y = b.y1 + (b.y2 - b.y1) * uu; const S = unit * (0.11 - k * 0.012); if ((Math.hypot(x - b.x1, y - b.y1) < off) !== back) continue;
        softGlow(x, y, S * 0.9, b.col || '120,230,255', 0.7 * al);
        ctx.globalAlpha = al; ctx.save(); ctx.translate(x, y); if (st4) ctx.globalCompositeOperation = 'source-over'; ctx.rotate(st4 ? an : an + Math.PI * 0.75 + b.t / 60);
        if (sbim) ctx.drawImage(sbim, -S / 2, -S / 2, S, S); else { ctx.fillStyle = '#e0f7ff'; star(ctx, S * 0.3); }
        ctx.restore();
      }
      if (back) { ctx.globalCompositeOperation = gc; continue; } const tl = Math.min(1, b.t / 300); const t0 = Math.min(tl, off / (Math.hypot(b.x2 - b.x1, b.y2 - b.y1) || 1)); ctx.globalAlpha = 0.35 * (1 - b.t / b.dur); ctx.strokeStyle = `rgb(${b.col || '120,230,255'})`; ctx.lineWidth = b.w * 0.6; ctx.beginPath(); ctx.moveTo(b.x1 + (b.x2 - b.x1) * t0, b.y1 + (b.y2 - b.y1) * t0); ctx.lineTo(b.x1 + (b.x2 - b.x1) * tl, b.y1 + (b.y2 - b.y1) * tl); ctx.stroke();
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = gc;
    }
    ctx.globalAlpha = 1;
  }
  // 激光：挨着自己那一截画在植物后面（back），往身后打的时候光柱才不会从自己脸上横过去
  function drawRays(back) {
    const gc = ctx.globalCompositeOperation; const im = sprite('fx_sun_beam'); const fireImg = sprite('fx_fire');
    for (const b of lasers) {
      if (b.beads || (back && b.fork)) continue;
      const u = b.t / b.dur; const grow = Math.min(1, b.t / 60); const fade = u < 0.25 ? 1 : 1 - (u - 0.25) / 0.75;
      const L = Math.hypot(b.x2 - b.x1, b.y2 - b.y1) * grow; const an = Math.atan2(b.y2 - b.y1, b.x2 - b.x1);
      const w = b.w * (1 - u * 0.5);
      ctx.save(); ctx.translate(b.x1, b.y1); ctx.rotate(an - Math.PI / 2);
      if (!b.fork) { const cut = unit * 0.2; ctx.beginPath(); ctx.rect(-unit, back ? -unit : cut, unit * 2, back ? unit + cut : L + unit); ctx.clip(); }
      if (b.rainbow) {
        const cols = ['#ff5252', '#ffab40', '#ffee58', '#69f0ae', '#40c4ff', '#b388ff'];
        ctx.globalAlpha = 0.75 * fade;
        cols.forEach((c, k) => { ctx.fillStyle = c; ctx.fillRect(-w + (k * 2 * w) / 6, 0, (2 * w) / 6 + 0.5, L); });
      }
      // 12-19 激光看得出颜色和本事：先铺一层这株植物颜色的光边（普通叠法，草地、雪地上都看得见），再叠光束图和白芯
      const col = b.col || '255,214,64';
      if (!b.rainbow) { const g = ctx.createLinearGradient(-w * 1.6, 0, w * 1.6, 0); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.22, `rgba(${col},.9)`); g.addColorStop(0.78, `rgba(${col},.9)`); g.addColorStop(1, `rgba(${col},0)`); ctx.globalAlpha = fade; ctx.fillStyle = g; ctx.fillRect(-w * 1.6, 0, w * 3.2, L); }
      if (b.burn && fireImg) { // 灼烧：光柱上一路窜火苗（普通叠法，火是橙红色的）
        const step = unit * 0.07; const n = Math.floor(L / step);
        for (let k = 1; k <= n; k++) { const fw = w * (1.5 + 0.35 * Math.sin(b.t / 60 + k * 1.7)); ctx.globalAlpha = 0.85 * fade; ctx.drawImage(fireImg, (k % 2 ? -0.35 : 0.35) * w - fw / 2, k * step - fw * 0.8, fw, fw); }
      }
      ctx.globalCompositeOperation = 'lighter';
      if (im) { ctx.globalAlpha = 0.8 * fade; ctx.drawImage(im, -w * 0.9, 0, w * 1.8, L); }
      else { ctx.globalAlpha = 0.9 * fade; ctx.fillStyle = '#fff6c2'; ctx.fillRect(-w / 2, 0, w, L); }
      const core = 0.22 + 0.12 * (b.th || 0) + (b.big ? 0.15 : 0); // 变粗、巨激光：白芯更粗更亮
      ctx.globalAlpha = Math.min(1, 0.7 + 0.15 * (b.th || 0) + (b.foc ? 0.1 * b.foc : 0)) * fade; ctx.fillStyle = '#ffffff'; ctx.fillRect(-w * core, 0, w * core * 2, L);
      if (b.big) { const g2 = ctx.createLinearGradient(-w * 2.2, 0, w * 2.2, 0); g2.addColorStop(0, `rgba(${col},0)`); g2.addColorStop(0.5, `rgba(${col},.55)`); g2.addColorStop(1, `rgba(${col},0)`); ctx.globalAlpha = fade * (0.7 + 0.3 * Math.sin(b.t / 40)); ctx.fillStyle = g2; ctx.fillRect(-w * 2.2, 0, w * 4.4, L); } // 巨激光：外面再罩一层抖动的光
      ctx.restore(); ctx.globalCompositeOperation = gc;
      if (b.t < 120 && (back || b.fork)) softGlow(b.x1, b.y1, w * (b.big ? 3.5 : 2.2), col, 0.8 * (1 - b.t / 120)); // 出手：植物嘴前一亮
      if (b.big && !back) softGlow(b.x1 + (b.x2 - b.x1) * grow, b.y1 + (b.y2 - b.y1) * grow, w * 2.4, col, 0.7 * fade); // 巨激光头上一团光，不是方头
    }
    ctx.globalAlpha = 1;
  }
  // 雷鸟冲出去：身后一道电，鸟身发光。离自己不远的那一截（飞出去的小鸟、身上的光、电的头一段）画在植物后面（back），不盖自己的脸
  function drawBird(o, back) {
    const { im, r: br } = actPic(o.p, 0); const s0 = slots.find((q) => q.plant === o.p); const [px, py] = s0 ? slotXY(s0) : [-1e5, 0]; const far = (x, y) => Math.hypot(x - px, y - py) / unit;
    const S = unit * 0.2 * (o.gk || 1) * br; const sd = Math.floor(clock / 60); const near = far(o.x, o.y) < 0.17; if (near !== back && (near || far(o.sx, o.sy) >= 0.17)) return;
    const pts = boltPts(o.sx, o.sy, o.x, o.y, sd, unit * 0.015, 10); const n = near ? pts.length - 1 : pts.findIndex(([x, y]) => far(x, y) >= 0.15); const part = back ? pts.slice(0, n + 1) : pts.slice(Math.max(0, n)); if (part.length > 1) strokeBolt(part, 1.1, '255,214,64', 0.85);
    if (near !== back) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; softGlow(o.x, o.y, S * 0.7, '255,220,80', 0.7); ctx.restore();
    ctx.save(); ctx.translate(o.x, o.y); const r = Math.cos(o.an) > 0; ctx.scale(r ? -1 : 1, 1); ctx.rotate(r ? -o.an : o.an - Math.PI); ctx.globalAlpha = 1; ctx.drawImage(im, -S / 2, -S / 2, S, S); ctx.restore();
  }
  // 雷球、雷鸟刚出手时从嘴边挪到原来的路线上（见 fromMouth）
  function orbAt(o0) { const oq = fromMouth(o0, o0.p, o0.x, o0.y, clock); if (!oq) return o0; const o = Object.create(o0); o.x += oq[0]; o.y += oq[1]; if (o.sx != null) { o.sx += o0.mz[0]; o.sy += o0.mz[1]; } return o; }
  function drawLasers() {
    drawRocketFx();
    const bub = sprite('fx_hero_bubble');
    if (bub) for (const z of zombies) {
      if (z.dead || clock >= (z.bubbleUntil || 0)) continue;
      const left = z.bubbleUntil - clock; const [zx, zy] = zPos(z); const r = unit * 0.055 * (1 + 0.04 * Math.sin(clock / 120));
      ctx.globalAlpha = 0.5 * Math.min(1, left / 200, (900 - left) / 120 + 0.3); ctx.drawImage(bub, zx - r, zy - unit * 0.06 - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
    // 花瓣风暴：粉紫色漩涡慢慢转，压扁贴着地，出来、散去都是淡入淡出
    for (const w of whirls) {
      const wim = fxAt('fx_petal_whirl', w.t / w.dur); if (!wim) continue;
      const a = Math.min(1, w.t / 150, (w.dur - w.t) / 250); const R = w.r * (0.8 + 0.25 * Math.min(1, w.t / 300));
      ctx.save(); ctx.translate(w.x, w.y); ctx.scale(1, 0.6); ctx.rotate(-w.t / 160); ctx.globalAlpha = 0.85 * Math.max(0, a);
      ctx.drawImage(wim, -R * 1.1, -R * 1.1, R * 2.2, R * 2.2); ctx.restore();
    }
    // 雷球：电球图朝飞的方向
    const oim = fxAt('fx_el_electric_shot', (clock / 160) % 1);
    for (const o0 of orbs) {
      const o = orbAt(o0);
      if (o.bird && actPic(o.p, 0)?.im) { drawBird(o, false); continue; }
      if (drawSkinShot(o.p, o.x, o.y, unit * 0.13 * (o.gk || 1), o.an, clock - (o0.sk0 ??= clock))) continue; // 穿着皮肤的雷球
      if (!oim) continue; const S = unit * 0.11 * (o.gk || 1); ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.an); ctx.globalAlpha = 1; { const oh = S * oim.height / oim.width; ctx.drawImage(oim, -S * 0.62, -oh / 2, S, oh); } ctx.restore();
    }
    // 12-19 晚 天降雷重做（用户：Z 字形粗闪电太生硬、游戏感太弱）：头顶小雷云一闪一闪 → 一道发光雷瞬间劈到底 → 两张来回连闪 →
    //   落点先暗一下再爆闪、电火花四溅（焦痕画在地面层）。发光图是黑底，用 lighter 叠上去；图没加载好时还用老的 Z 字闪电
    const boltImg = sprite('fx_mf_bolt'); const cim = sprite('fx_ltn_cloud');
    // 12-19 用户截图：劈下来的雷顶上是图的边，一刀切平很突兀 → 上面 40% 盖一层由黑到透明的渐变（黑在 lighter 下等于没画），像从天上渐渐亮下来
    const sims = [fadeTop(sprite('fx_ltn_strike1')), fadeTop(sprite('fx_ltn_strike2'))];
    for (const b of skyBolts) {
      const H = unit * (b.fat ? 0.8 : 0.62); const top = b.y - H; const kk = Math.sqrt(b.w / (unit * 0.1)); const t = b.t;
      if (cim && t < 240 && !b.fat) { // 雷云：聚的时候抖，劈完散掉
        const S = unit * 0.24 * kk; const a = t < 0 ? Math.min(1, (t + SKY_PRE) / 90) : Math.max(0, 1 - t / 240); const jx = t < 0 ? Math.sin(t / 9) * unit * 0.004 : 0;
        ctx.globalAlpha = a; ctx.drawImage(cim, b.x - S / 2 + jx, top - S * 0.55, S, S);
        if (t < 0 && Math.floor(t / 45) % 2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; softGlow(b.x, top - S * 0.05, S * 0.35, '255,230,120', 0.7); ctx.restore(); }
      }
      if (t < 0) continue;
      const u = t / b.dur; const fl = Math.floor(t / 45); const end = u < 0.45 ? 1 : Math.max(0, 1 - (u - 0.45) / 0.55);
      const vis = [1, 0.3, 1, 0.5, 0.95][Math.min(fl, 4)] * end;
      const nb = fxAt('fx_sky_bolt', t < 60 ? 0 : t < 230 ? 0.3 : u < 0.72 ? 0.6 : 0.9);
      if (nb) { // 12-25 重画的天雷：聚起来 → 劈下来 → 地上开花 → 余电；描了边，草地上也看得清
        const nh = H * 1.12 * Math.min(1.25, Math.max(0.9, kk)); const nw = nh * nb.width / nb.height; const ox = t < 230 ? Math.sin(t / 7) * unit * 0.003 : 0;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; softGlow(b.x, b.y - unit * 0.02, Math.min(unit * 0.17, b.w * (t < 230 ? 2.4 : 1.4)), '190,170,255', 0.6 * end); /* 光只罩着落点，不许把旁边的植物照白 */ ctx.restore();
        ctx.globalAlpha = u < 0.75 ? 1 : Math.max(0, (1 - u) / 0.25); ctx.drawImage(nb, b.x - nw / 2 + ox, b.y + unit * 0.035 - nh, nw, nh); ctx.globalAlpha = 1;
        continue;
      }
      if (!sims[0] || !sims[1]) { // 老画法
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; softGlow(b.x, b.y - unit * 0.02, b.w * (b.fat ? 1.6 : 1.2), '255,235,120', 0.8 * end); ctx.restore();
        if (boltImg) { const W = H * 0.42 * (b.w / (unit * 0.1)); ctx.globalAlpha = end; ctx.drawImage(boltImg, b.x - W / 2, b.y - H, W, H); }
        continue;
      }
      if (t < 150) { // 落点周围先暗一下（草地太亮，雷会发白），雷才显得亮
        const g = ctx.createRadialGradient(b.x, b.y - H * 0.35, 0, b.x, b.y - H * 0.35, H * 0.75); g.addColorStop(0, `rgba(25,20,60,${0.42 * (1 - t / 150)})`); g.addColorStop(1, 'rgba(25,20,60,0)');
        ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(b.x - H, b.y - H * 1.1, H * 2, H * 1.5);
      }
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const im = sims[fl % 2]; const W = H * im.width / im.height * 1.15 * kk; ctx.globalAlpha = vis;
      ctx.translate(b.x, 0); if ((fl >> 1) % 2) ctx.scale(-1, 1);
      ctx.drawImage(im, -W / 2, top, W, H); if (b.big) ctx.drawImage(im, -W / 2, top, W, H); // 大雷叠两遍更亮
      ctx.restore(); ctx.save(); ctx.globalCompositeOperation = 'lighter';
      softGlow(b.x, b.y - unit * 0.02, b.w * (t < 90 ? 2.6 : 1.6), '255,240,170', vis);
      const iim = fxAt('fx_ltn_impact', t / 340); if (iim) { ctx.globalCompositeOperation = blend('fx_ltn_impact'); const S = b.w * (b.fat ? 3.6 : 3) * (0.55 + Math.min(1, t / 110) * 0.75); ctx.globalAlpha = Math.max(0, 1 - t / 340); ctx.drawImage(iim, b.x - S / 2, b.y - unit * 0.03 - S * 0.38, S, S * 0.76); ctx.globalCompositeOperation = 'lighter'; }
      if (b.sp) { ctx.globalAlpha = Math.max(0, 1 - t / 380); ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = Math.max(1.5, unit * 0.005); ctx.lineCap = 'round'; ctx.beginPath(); for (const q of b.sp) { ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - q.vx * 40, q.y - q.vy * 40); } ctx.stroke(); }
      ctx.restore();
    }
    // 定时雷：闹钟圈挂在怪物头上越转越快，快劈下来时一闪一闪
    const alImg = sprite('fx_alarm_ring');
    for (const a of alarms) {
      if (a.x == null) continue; const u = a.t / a.dur; const S = unit * (0.2 - 0.05 * u) * GIANT_FX[a.gl || 0]; const y = a.y - unit * 0.05; // 套在怪物身上，越缩越小（快劈了）
      const blink = u > 0.6 && Math.floor(a.t / (u > 0.85 ? 50 : 90)) % 2;
      if (blink) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; softGlow(a.x, y, S * 0.7, '255,90,90', 0.6); ctx.restore(); }
      if (alImg) { ctx.save(); ctx.translate(a.x, y); const a4 = FX4.has('fx_alarm_ring'); const ai = [0, 1, 2, 1][Math.floor(a.t / (u > 0.6 ? 60 : 110)) % 4]; ctx.rotate(a4 ? 0 : a.t / (u > 0.6 ? 90 : 200)); ctx.globalAlpha = 1; ctx.drawImage((a4 && ai !== 1 && sprite(`fx_alarm_ring_f${ai}`)) || alImg, -S / 2, -S / 2, S, S); ctx.restore(); }
      ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = Math.max(2, unit * 0.006); ctx.beginPath(); ctx.arc(a.x, y, S * 0.6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - u)); ctx.stroke(); ctx.restore(); // 倒计时的一圈
    }
    // 特斯拉电流：植物头上到目标一直连着，每 70 毫秒变一次形
    for (const sl of slots) {
      const te = sl.plant?.tesla; if (!te || te.z.dead) continue; const [zx, zy0] = zPos(te.z); const [px, py] = slotXY(sl); const sd = Math.floor(clock / 70) * 1.7 + sl.i;
      const mm = plantSkin(sl.plant.key).sk && mouthXY(sl.plant); const x1 = mm ? mm[0] : px; const y1 = mm ? mm[1] : py - unit * 0.1; const y2 = zy0 - unit * 0.05; const L = Math.hypot(zx - x1, y2 - y1); const gk = GIANT_FX[te.gl || 0];
      // 12-20：电调粗调亮（以前细细一根、半透明，孩子说看不出连着电），两头各一团亮光，被电的那只身上一闪一闪
      strokeBolt(boltPts(x1, y1, zx, y2, sd, Math.min(unit * 0.035, L * 0.1), 10), 1.9 * gk, '160,220,255', 1);
      strokeBolt(boltPts(x1, y1, zx, y2, sd + 5, Math.min(unit * 0.05, L * 0.14), 7), 1.1 * gk, '255,230,120', 1);
      const fl = 0.75 + 0.25 * Math.sin(clock / 45 + sl.i);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; softGlow(x1, y1, unit * 0.045 * gk, '170,225,255', 0.8); softGlow(zx, y2, unit * 0.05 * gk * fl, '255,235,140', 0.75); ctx.restore();
    }
    // 12-19 放大镜（大太阳）：一束聚起来的阳光从花上照到怪物身上，落点一个刺眼的小亮点
    const sbm = sprite('fx_sun_beam');
    for (const sl of slots) {
      const l = sl.plant?.lens; if (!l || l.z.dead || !sbm) continue; const [px, py] = slotXY(sl); const [zx, zy0] = zPos(l.z); const zy = zy0 - unit * 0.05; const [x1, y1] = mouthXY(sl.plant) || [px, py - unit * 0.14]; // 有六格图的从镜子、花心照出去，不压着脸
      const L = Math.hypot(zx - x1, zy - y1); const an = Math.atan2(zy - y1, zx - x1); const W = unit * 0.05 * (0.75 + 0.25 * (l.heat || 1)) * (1 + 0.15 * Math.sin(clock / 70)); // 越烤越烫，光束越粗
      ctx.save(); ctx.translate(x1, y1); ctx.rotate(an - Math.PI / 2); ctx.globalAlpha = 0.85; ctx.drawImage(sbm, -W / 2, 0, W, L); ctx.restore();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; softGlow(zx, zy, unit * 0.05, '255,230,120', 0.9); softGlow(x1, y1, unit * 0.06, '255,220,110', 0.7); ctx.restore();
    }
    // 蓄力雷枪：聚电时植物身上一团越来越亮的光、噼啪冒电；出枪是一道直直的粗雷
    for (const sp of spears) {
      const [sx, sy] = (sp.from ??= mouthXY(sp.p) || [sp.x, sp.y]); // 有六格图的：电聚在枪尖、手里，不糊在脸上
      if (sp.t < 0) {
        const k = 1 + sp.t / 300; const R = unit * (0.03 + 0.06 * k) * GIANT_FX[sp.gl];
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; softGlow(sx, sy, R, '255,235,120', 0.5 + 0.5 * k); ctx.restore();
        const sd = Math.floor(clock / 50); for (let j = 0; j < 3; j++) { const a0 = sd * 1.7 + j * 2.1; strokeBolt(boltPts(sx + Math.cos(a0) * R * 1.8, sy + Math.sin(a0) * R * 1.8, sx, sy, sd + j, R * 0.2, 4), 0.5, '255,230,90', 0.8); }
        continue;
      }
      if (sp.x2 == null) continue; const fade = sp.t < 120 ? 1 : Math.max(0, 1 - (sp.t - 120) / (sp.dur - 120)); const grow = Math.min(1, sp.t / 50);
      const x2 = sx + (sp.x2 - sx) * grow; const y2 = sy + (sp.y2 - sy) * grow; const wk = (sp.w / (unit * 0.05)) * 3.2;
      strokeBolt(boltPts(sx, sy, x2, y2, sp.seed + Math.floor(sp.t / 60), unit * 0.012, 12), wk * 0.6, '255,214,64', fade, 'beam');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; softGlow(x2, y2, sp.w * 1.6, '255,240,150', 0.8 * fade); ctx.restore();
    }
    ctx.globalAlpha = 1;
    const gc = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = 'lighter';
    const chF = flat('fx_gl_charge');
    for (const c of charges) { // 太阳炮蓄力：炮口一团光越聚越亮、越来越大，四周光点往里吸
      const u = Math.min(1, c.t / c.dur); const R = unit * (0.03 + 0.07 * u) * (c.s.big ? 1.5 : 1); const q0 = chF && c.s.target && !c.s.target.dead ? zPos(c.s.target) : null; const qa = q0 ? Math.atan2(q0[1] - c.s.y, q0[0] - c.s.x) : 0; const qd = q0 ? unit * 0.075 : 0; const mo = chF && mouthXY(c.s.p); const sx = mo ? mo[0] + Math.sign(mo[0] - c.s.x) * unit * 0.045 : c.s.x + Math.cos(qa) * qd; const sy = mo ? mo[1] - unit * 0.02 : c.s.y + Math.sin(qa) * qd; // 聚在手里的托盘外侧，不盖住脸（怪在哪边、半路倒没倒都一样）
      const chim = fxAt('fx_gl_charge', u * 0.75); // 光点聚过来 → 聚成一团 → 烧成一个小太阳
      if (chim) { ctx.globalAlpha = chF ? 1 : 0.5 + 0.5 * u; ctx.save(); if (chF) ctx.globalCompositeOperation = 'source-over'; ctx.translate(sx, sy); ctx.rotate(c.t / 120); const cr = R * (chF ? 0.8 : 1.4); ctx.drawImage(chim, -cr, -cr, cr * 2, cr * 2); ctx.restore(); }
      if (!chF) softGlow(sx, sy, R * 1.6, '255,190,60', 0.5 + 0.5 * u);
      for (let k = 0; k < 6; k++) { const an = k * 1.05 + c.t / 200; const dd = unit * 0.12 * (1 - ((c.t / 300 + k / 6) % 1)); ctx.globalAlpha = 0.8; ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(sx + Math.cos(an) * dd, sy + Math.sin(an) * dd, Math.max(1.5, unit * 0.006), 0, Math.PI * 2); ctx.fill(); }
    }
    const vF = flat('fx_gl_vortex');
    for (const v of vortexes) { // 银河豆漩涡：转着变大，最后一下收紧
      const u = v.t / v.dur; const R = v.r * (u < 0.15 ? u / 0.15 : u > 0.85 ? 1 - (u - 0.85) / 0.15 * 0.5 : 1) * 1.25; const cy = v.y - unit * 0.03;
      const vim = fxAt('fx_gl_vortex', u < 0.12 ? 0 : u < 0.8 ? 0.3 : u < 0.92 ? 0.6 : 0.9);
      ctx.globalAlpha = vF ? 1 : 0.9; ctx.save(); if (vF) ctx.globalCompositeOperation = 'source-over'; ctx.translate(v.x, cy); ctx.scale(1, 0.62); ctx.rotate(-v.t / 90);
      if (vim) ctx.drawImage(vim, -R, -R, R * 2, R * 2);
      else for (let k = 0; k < 3; k++) { ctx.strokeStyle = ['rgba(140,120,255,.8)', 'rgba(90,160,255,.7)', 'rgba(255,255,255,.8)'][k]; ctx.lineWidth = Math.max(2, unit * 0.008); ctx.beginPath(); for (let a = 0; a < 7; a += 0.2) { const rr = R * (1 - a / 7.5); const px = Math.cos(a + k * 2.1) * rr; const py = Math.sin(a + k * 2.1) * rr; a ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); }
      ctx.restore(); if (!vF) softGlow(v.x, cy, R * 0.5, '200,180,255', 0.7);
    }
    const sbim = sprite('fx_star_bolt'); const st4 = FX4.has('fx_star_bolt'); // 新的星星带尾巴：头朝着飞的方向，不打转、不叠亮
    for (const o of orbStars) { // 5 颗小星星绕着转，最后一下收进去
      const u = o.t / o.dur; const rr = unit * 0.075 * (u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3); const cy = o.y - unit * 0.06;
      for (let k = 0; k < 5; k++) {
        const an = o.an + k * Math.PI * 2 / 5 + u * Math.PI * 2.4; const x = o.x + Math.cos(an) * rr; const y = cy + Math.sin(an) * rr * 0.55; const S = unit * 0.05;
        softGlow(x, y, S * 0.7, '255,230,120', 0.7);
        ctx.globalAlpha = 1; ctx.save(); ctx.translate(x, y); if (st4) ctx.globalCompositeOperation = 'source-over'; ctx.rotate(st4 ? Math.atan2(Math.cos(an) * 0.55, -Math.sin(an)) : an + Math.PI * 1.25);
        if (sbim) ctx.drawImage(sbim, -S / 2, -S / 2, S, S); else { ctx.fillStyle = '#fff3b0'; star(ctx, S * 0.3); }
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = gc;
    drawBeads(false); drawRays(false);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const a of arcs) {
      if (a.t < 0) continue;
      const grow = Math.min(1, a.t / 70); const fade = a.t < 120 ? 1 : Math.max(0, 1 - (a.t - 120) / (a.dur - 120));
      const sd = a.seed + Math.floor(a.t / 70) * 1.9; const L = Math.hypot(a.x2 - a.x1, a.y2 - a.y1);
      const pts = boltPts(a.x1, a.y1, a.x2, a.y2, sd, Math.min(unit * 0.04, L * 0.12));
      const n = Math.max(1, Math.round(8 * grow));
      const wk = (a.wide ? 1.6 : 1) * GIANT_FX[a.gl || 0]; // 落雷：粗一些；巨电豆越练越粗
      strokeBolt(pts.slice(0, n + 1), wk, '255,214,64', fade);
      if (grow >= 1 && L > unit * 0.12) { const k = 3 + (Math.floor(sd) % 3); const [fx0, fy0] = pts[k]; const an = Math.atan2(a.y2 - a.y1, a.x2 - a.x1) + (Math.sin(sd) > 0 ? 0.7 : -0.7); strokeBolt(boltPts(fx0, fy0, fx0 + Math.cos(an) * L * 0.18, fy0 + Math.sin(an) * L * 0.18, sd + 3, unit * 0.012, 3), wk * 0.55, '255,214,64', fade * 0.8); } // 一根小分叉
      if (grow >= 1) softGlow(a.x2, a.y2, unit * 0.06 * GIANT_FX[a.gl || 0], '255,230,120', 0.75 * fade);
    }
    ctx.globalAlpha = 1;
  }
  // ---- 12-16 豌豆打法 ----
  let mvOff = false; // 测试：关掉新招式，和以前比伤害
  const {
    styleZone, styleHit, mvs, MV, MV_AW, awFlame, sunFollow, MV_K, MV_ALT, mvsAct, drawMvs, DUO_ALT, DUO_MS, duoAlt, ignite, popBurst, meteorRain, splitLob, rocketFxAct,
    drawFireRings, drawRocketFx, starStyle, STAR_FN, nearFoes, THUNDER_FN, starFxAct, shotHit, skinPop, chill,
  } = initMoves(BF); // arena-moves.js

  // ---- 元素效果（traits.js）：稀有以上的卡打中怪物时触发，ep 越稀有越大 ----
  const EARTH_HEAVY = new Set(['corn', 'tank_pea', 'mecha_pea', 'shroom_castle', 'bamboo_pea', 'panda_bamboo', 'iron_pea', 'fortress']);
  // ---- 12-20 第 3 版：属性机制（看得见的层数 / 触发）+ 元素反应（方案 docs/design/2026-12-20-技能弹道与觉醒方案v3.md）----
  // 火：灼烧叠 3 层「爆燃」炸一圈；冰：冰冷叠 4 层冻成冰块（冻住的挨打 ×1.5，在 hurt 里）；毒：叠 5 层越叠越疼，倒下传给旁边的；
  // 电：连到旁边的，每第 4 下麻 0.5 秒；光：审判印记（大家打它 +15%）；土：每下震退一点，每第 5 下击飞。觉醒的更强（见各处 p.awake）
  const EL_COL = { fire: '#ff7043', ice: '#4fc3f7', poison: '#ce93d8', thunder: '#fdd835', light: '#ffca28', earth: '#bcaaa4' };
  const elTag = (z, x, y, txt, col, k = 0.62) => { if (clock - (z.tagT ?? -1e9) < 420) return; z.tagT = clock; fx.text(x, y - unit * 0.17, txt, col, k); };
  // 一圈范围伤害（按跳伤算：不再触发属性，避免连锁停不下来）
  function areaHit(x, y, r, dmg, p, skip = null) { for (const o of zombies) { if (o.dead || o.dist <= 0 || o === skip || !seen(o)) continue; const [ox, oy] = zPos(o); if (Math.hypot(ox - x, oy - y) <= r) hurt(o, dmg, p, true, { area: true }); } }
  const stacks = (z, k, n, max, keep = 2600) => { const t = z[k + 'T'] ?? -1e9; z[k] = Math.min(max, (clock - t < keep ? z[k] || 0 : 0) + n); z[k + 'T'] = clock; return z[k]; };
  const stackOn = (z, k) => clock - (z[k + 'T'] ?? -1e9) < 2600 ? z[k] || 0 : 0;
  // 元素反应：同一只先后挨两种属性（3 秒内）。每只 0.6 秒最多一次；带审判印记的「圣化」：范围 ×1.5
  function react(z, el, dmg, p, x, y) {
    if (clock - (z.reactT ?? -1e9) < 600) return;
    const T = z.elT || {}; const rec = (e) => clock - (T[e] ?? -1e9) < 3000;
    const frozen = clock < (z.frozeUntil || 0); const burning = z.dot?.fire && clock < z.dot.until; const poisoned = z.dot?.poison && clock < z.dot.until;
    const holy = clock < (z.markUntil || 0) && el !== 'light'; const rk = holy ? 1.5 : 1; const hy = y - unit * 0.05;
    let name = ''; let col = '#fff';
    if (el === 'fire' && (frozen || rec('ice'))) {
      name = '融化'; col = '#ffe0b2'; hurt(z, dmg * 0.8, p, true, { area: true });
      if (frozen) { z.frozeUntil = clock; z.stunUntil = Math.min(z.stunUntil || 0, clock + 100); }
      T.ice = -1e9; z.chillN = 0; booms.push({ kind: 'fx_poof', x, y: hy, r: unit * 0.09 * rk, t: 0, dur: 520, back: !!z.boss }); fx.burst(x, hy, '#ffffff', 10, 0.3); fx.burst(x, hy, '#ffcc80', 6, 0.3);
    } else if (el === 'thunder' && frozen) {
      name = '碎冰'; col = '#b3e5fc'; z.frozeUntil = clock; z.stunUntil = clock;
      areaHit(x, y, unit * 0.13 * rk, dmg * 0.9, p); T.ice = -1e9; z.chillN = 0;
      booms.push({ kind: 'fx_duo_sugar', x, y: hy, r: unit * 0.1 * rk, t: 0, dur: 460 }); booms.push({ kind: 'fx_el_electric_hit', x, y: hy, r: unit * 0.06, t: 0, dur: 300 }); fx.burst(x, hy, '#e1f5fe', 12, 0.4);
    } else if ((el === 'fire' && (poisoned || rec('poison'))) || (el === 'poison' && burning)) {
      name = '毒爆'; col = '#b9f6ca'; areaHit(x, y, unit * 0.13 * rk, dmg * 1.0, p); T.poison = -1e9;
      booms.push({ kind: 'fx_explosion', x, y: hy, r: unit * 0.1 * rk, t: 0, dur: 420 }); booms.push({ kind: 'fx_el_poison_hit', x, y: hy, r: unit * 0.08 * rk, t: 0, dur: 420 });
      puffs.push({ x, y: hy, r: unit * 0.08 * rk, t: 0, dur: 600, col: '#76ff03' }); fx.burst(x, hy, '#76ff03', 10, 0.4); fx.shake(2, 120);
    } else if ((el === 'earth' && burning) || (el === 'fire' && rec('earth'))) {
      name = '熔岩'; col = '#ffab40'; T.earth = -1e9;
      if (!z.fly) zones.push({ kind: 'fire', x, y: y + unit * 0.02, r: unit * 0.09 * rk, t: 0, dur: 2600, p, tick: 0, dps: dmg * 0.35 });
      booms.push({ kind: 'fx_lava_puddle', x, y: y + unit * 0.02, r: unit * 0.08 * rk, t: 0, dur: 700 }); fx.burst(x, y, '#ff6d00', 10, 0.3);
    } else if (el === 'thunder' && poisoned) {
      name = '麻痹毒'; col = '#e1bee7'; stun(z, 1000);
      booms.push({ kind: 'fx_el_electric_hit', x, y: hy, r: unit * 0.07 * rk, t: 0, dur: 360 }); fx.burst(x, hy, '#ce93d8', 8, 0.3); fx.burst(x, hy, '#fff59d', 6, 0.3);
      if (holy) areaHit(x, y, unit * 0.1, dmg * 0.4, p, z);
    }
    if (!name) return;
    z.reactT = clock; faHit('react');
    z.tagT = clock; fx.text(x, y - unit * 0.2, holy ? `圣化·${name}!` : `${name}!`, col, 0.85);
    sfx.pop?.();
  }
  function elementHit(z, dmg, p, opts) {
    const ep = p.ep; const aw = !!p.awake;
    const [x, y] = zPos(z);
    for (const el of p.els) {
      if (el === 'none') continue;
      react(z, el, dmg, p, x, y);
      (z.elT || (z.elT = {}))[el] = clock;
    }
    for (const el of p.els) {
      if (el === 'fire') {
        const n = stacks(z, 'burnN', 1, 3);
        z.dot = { dps: Math.max(z.dot && clock < z.dot.until ? z.dot.dps : 0, dmg * 0.3 * ep * (MOD.fireDot || 1) * (1 + 0.2 * (n - 1))), until: clock + 2000, p, fire: true }; // 火山岩地：烧伤更疼
        if (n >= 3 || aw) { // 爆燃：叠满 3 层（觉醒的每一下）炸一圈
          z.burnN = 0;
          areaHit(x, y, unit * 0.09, dmg * (aw ? 0.35 : 0.6), p);
          booms.push({ kind: 'fx_el_fire_hit', x, y: y - unit * 0.05, r: unit * 0.08, t: 0, dur: 320 }); fx.burst(x, y - unit * 0.05, '#ff9100', 6, 0.3);
          if (!aw) elTag(z, x, y, '爆燃!', '#ff9e40');
        }
      } else if (el === 'ice' && !p.icy) {
        chill(z, Math.min(0.45, 0.2 + 0.1 * ep), 1200, clock);
        if (!z.cold && clock >= (z.frozeUntil || 0) && stacks(z, 'chillN', 1, 9) >= (aw ? 3 : 4)) { // 冰冷叠满：冻成冰块（觉醒的第 3 下）
          z.chillN = 0; stun(z, 900); z.frozeUntil = z.stunUntil;
          booms.push({ kind: 'fx_slow', x, y: y - unit * 0.05, r: unit * 0.08, t: 0, dur: 420 }); elTag(z, x, y, '冻住!', '#81d4fa');
        }
      } else if (el === 'poison') {
        const n = stacks(z, 'psnN', aw ? 3 : 1, 5, 3200); z.psnP = p; z.psnAw = aw;
        z.dot = { dps: Math.max(z.dot && clock < z.dot.until && z.dot.poison ? z.dot.dps : 0, dmg * 0.22 * ep * (BOND.poison ? 1.6 : 1) * (1 + 0.25 * (n - 1))), until: clock + 3000, p, poison: true };
        z.vulnK = Math.max(clock < (z.vulnUntil || 0) ? z.vulnK : 0, 0.08 * ep); z.vulnUntil = clock + 3000;
        puffs.push({ x, y: y - unit * 0.04, r: unit * 0.035, t: 0, dur: 520, col: '#ce93d8' });
      } else if (el === 'thunder' && !opts.area) {
        // 电：连到旁边最近的 1 只（雷雨 2 只，觉醒再多 2 只）
        const near = zombies.filter((o) => o !== z && !o.dead && o.dist > 0 && seen(o) && Math.hypot(zPos(o)[0] - x, zPos(o)[1] - y) <= unit * 0.25)
          .sort((a, b) => Math.hypot(zPos(a)[0] - x, zPos(a)[1] - y) - Math.hypot(zPos(b)[0] - x, zPos(b)[1] - y)).slice(0, (BOND.storm ? 2 : 1) + (aw ? 2 : 0));
        let cx0 = x; let cy0 = y;
        for (const o of near) {
          const [ox, oy] = zPos(o);
          beams.push({ x1: cx0, y1: cy0 - unit * 0.05, x2: ox, y2: oy - unit * 0.05, t: 0, zig: true, col: '255,235,90' });
          hurt(o, dmg * 0.45 * ep, p, true); if (aw) { cx0 = ox; cy0 = oy; }
        }
        p.zapN = (p.zapN || 0) + 1; if (p.zapN % 4 === 0) { stun(z, 500); fx.burst(x, y - unit * 0.06, '#fff59d', 7, 0.3); elTag(z, x, y, '麻!', '#fff176'); } // 每第 4 下麻一下
      } else if (el === 'light') {
        z.markK = Math.max(clock < (z.markUntil || 0) ? z.markK || 0 : 0, aw ? 0.25 : 0.15); z.markUntil = clock + 3000;
      } else if (el === 'earth') {
        // 土：每下把小怪物震退一点；每第 5 下击飞（地面裂开、蹦碎土）。重炮类（玉米、坦克、机甲、城堡、竹子）打中的地方还留一道地裂，踩上去走得慢
        if (!z.boss && !z.fly && z.dist > 0 && clock - (z.kbT ?? -1e9) > 300) { z.kbT = clock; z.dist = Math.max(1, z.dist - unit * 0.012 * (aw ? 2.5 : 1)); } // 0.3 秒最多震退一次（连射的不会把怪钉死）
        p.quakeN = (p.quakeN || 0) + 1;
        if (p.quakeN % (BOND.earth ? 3 : 5) === 0) {
          stun(z, 600); if (!z.boss && !z.fly) z.dist = Math.max(1, z.dist - unit * 0.03); z.hopAt = clock;
          puffs.push({ x, y: y + unit * 0.03, r: unit * 0.05, t: 0, dur: 420, col: '#d7ccc8' });
          mfx.push({ kind: 'crack', x, y: y + unit * 0.01, t: 0, dur: 1100, r: unit * 0.07, seed: Math.random() * 6 }); fx.burst(x, y, '#8d6e63', 8, 0.3); elTag(z, x, y, '击飞!', '#d7ccc8');
        }
        if (EARTH_HEAVY.has(p.key) && !opts.area && clock - (p.quakeT ?? -1e9) > 1300) {
          p.quakeT = clock;
          zones.push({ kind: 'quake', x, y: y + unit * 0.01, r: unit * 0.075, t: 0, dur: 1800, p, tick: 0, slow: 0.25, seed: Math.random() * 6 });
          fx.burst(x, y, '#a1887f', 5, 0.22);
        }
      }
    }
  }

  // ---- 小坚果（12-12 晚：代替藤蔓墙）：坚果自己不打，每隔几秒从身边的路上派一个跟它一样的小坚果，
  const {
    nutSpots, spotsOf, drawNutSpots, KID_DIG, KID_WARN, nx, kidAir, FALL_MS, kidBlocks, kidMax, kidHp, nutAct, kidsAct, kidShield, chewKid, shotsAct,
  } = initKids(BF); // arena-kids.js

  // ---- 每帧：怪物走路、到家扣心 ----
  function zombiesAct(dt, now) {
    kidsAct(dt);
    auraPass();
    foeFxAct(dt);
    for (const z of zombies) {
      if (z.dead) {
        if (z.goldAt) { if (!z.goldBroke && clock - z.goldAt > 550) { midasBreak(z); z.fall = 1; } if (!z.goldBroke) continue; } // 点金：先定成金像，碎了就没了
        z.fall = Math.min(1, z.fall + dt / (z.boss ? DIE_MS.boss : DIE_MS.mob));
        // 落地：冒一团烟 + 几颗小星星；Boss 再震一下
        if (z.fall >= 0.7 && !z.poofed && z.dieX !== undefined) {
          z.poofed = true;
          const [x, y] = zPos(z); const s = unit * (z.boss ? 0.3 : 0.14) * 0.55;
          const lx = x + z.dieX * s; const ly = y + z.dieY * s;
          fx.smoke(lx, ly, z.boss ? 6 : 2); fx.burst(lx, ly - unit * 0.03, '#ffe082', z.boss ? 10 : 4, 0.18);
          booms.push({ kind: 'fx_poof', x: lx, y: ly - unit * 0.04, r: unit * (z.boss ? 0.17 : 0.085), t: 0, dur: 520, back: z.boss });
          if (z.chest) { dropLoot(z.chest[0], z.chest[1], true, 'gold'); z.chest = null; }
          if (z.boss) { fx.shake(5, 300); booms.push({ kind: 'fx_shockwave', x: lx, y: ly, r: unit * 0.3, t: 0, dur: 600 }); }
        }
        continue;
      }
      if (z.flash > 0) z.flash -= dt;
      // 中毒 / 点燃：攒够 1 点伤害就掉一次
      if (z.dot && clock < z.dot.until) {
        z.dotAcc = (z.dotAcc || 0) + z.dot.dps * dt / 1000;
        if (z.dotAcc >= 1) { const n = Math.floor(z.dotAcc); z.dotAcc -= n; hurt(z, n, z.dot.p, true); if (z.dead) continue; }
      }
      foeTick(z, dt);
      // 12-17 被打回去：以前一帧里直接闪回去。现在这一帧往后掉了一大截，就改成 0.2～0.4 秒滑回去（先快后慢），滑的时候不走路；
      // 滑到一半又被打，接着往后加。所有把怪往回推的（弹簧、坚果顶、水花、技能……）都走这里，不用一处处改
      if (z.pd != null && !z.vault && z.pd - z.dist > unit * 0.015) {
        const drop = kbResist(z, (z.pd - z.dist) * (MOD.knock || 1)); const to = Math.max(0, (z.kb ? z.kb.d1 : z.pd) - drop); // 弹弹日：打回去的远一半
        const st = drop > unit * 0.004 && !z.fly ? z.kbNext : null; z.kbNext = null; // 12-19 弹簧类各有各的飞法（KB_ST）
        z.kb = { d0: z.pd, d1: to, t0: clock, dur: st ? KB_ST[st] : Math.min(420, 200 + ((z.pd - to) / unit) * 900), puff: z.kb ? z.kb.puff : -1e9, st, dirx: Math.sign(posAt(to, z.pi || 0)[0] - posAt(z.pd, z.pi || 0)[0]) || 1 };
        if (st) kbStart(z, st);
        z.dist = z.pd; faHit('kb');
      }
      if (z.kb) {
        const k = Math.min(1, (clock - z.kb.t0) / z.kb.dur);
        z.dist = z.kb.d0 + (z.kb.d1 - z.kb.d0) * (1 - (1 - k) ** 3);
        if (k >= 1 && z.kb.st && z.kb.st !== 'zap') kbLand(z);
        if (!z.fly && !z.kb.st && k < 0.85 && clock - z.kb.puff > 70 && sprite('fx_dust')) { // 脚下一路蹭起土（飞回去的不蹭）
          z.kb.puff = clock; const [lx, ly] = zPos(z);
          if (ly > 0) booms.push({ kind: 'fx_dust', x: lx, y: ly + unit * 0.01, r: unit * (z.boss ? 0.08 : 0.05), t: 0, dur: 340, foot: true, back: z.boss });
        }
        if (k >= 1) z.kb = null;
      }
      // 12-13 撑杆跳：插杆蹲下 → 撑起来飞过去 → 落地（vaultPose），这段时间不走路、不啃，也不怕被晕
      if (z.vault) {
        const vt = (clock - z.vault.t0) / (z.vault.ms || VAULT_MS);
        const tr = z.vault.tramp;
        if (tr && !tr.launched && vt >= TR_LAUNCH) { tr.launched = true; booms.push({ kind: 'fx_shockwave', x: tr.px, y: tr.py + unit * 0.05, r: unit * 0.07, t: 0, dur: 360 }); fx.burst(tr.px, tr.py, '#c5f07a', 6, 0.25); sfx.pop?.(); }
        z.chewing = false;
        if (vt >= 1) {
          const vf = z.vault.fn; const vk = z.vault.ride?.k; z.dist = z.vault.d1; z.vault = null; if (vf) vf(z);
          const [lx, ly] = zPos(z);
          const soft = vk === 'nap' || vk === 'vine' || vk === 'rewind' || vk === 'squash' || vk === 'frog' || vk === 'bell'; // 原地的不冒灰
          if (!soft && sprite('fx_dust')) booms.push({ kind: 'fx_dust', x: lx, y: ly + unit * 0.01, r: unit * 0.08, t: 0, dur: 420, foot: true, back: z.boss });
          if (!soft) fx.burst(lx, ly, '#cdb89c', 5, 0.12);
        } else z.dist = tr ? z.vault.d0 : z.vault.ride ? z.vault.d0 + (z.vault.d1 - z.vault.d0) * rideMove(z.vault.ride.k, vt) : z.vault.d0 + (z.vault.d1 - z.vault.d0) * vaultPose(vt).move;
      }
      const slow = (now < z.slowUntil ? 1 - Math.min(0.85, (z.slowK || ROLES.nut.slow) * (MOD.slowMult || 1)) * (z.boss ? 0.5 : 1) : 1) * foeBoost(z);
      if (!z.vault && !z.kb && clock >= (z.stunUntil || 0) && clock >= (z.stopUntil || 0)) {
        // 一步一步走：脚离地时快、落地时慢（平均速度不变）；硬壳和 Boss 落地冒灰
        const st = advance(z, dt, slow);
        if (st.landed && z.g.dust && !z.fly) {
          const [lx, ly] = zPos(z);
          if (ly > 0) {
            if (sprite('fx_dust')) booms.push({ kind: 'fx_dust', x: lx, y: ly + unit * 0.01, r: unit * (z.boss ? 0.11 : 0.065), t: 0, dur: 380, foot: true, back: z.boss });
            else fx.burst(lx, ly, '#cdb89c', z.boss ? 6 : 3, z.boss ? 0.1 : 0.07);
          }
          if (z.boss) fx.shake(2, 140); // Boss 一步一震
        } else if (st.landed && fastFoe(z) && sprite('fx_dust')) {
          // 12-13 跑得快的：每一步脚后跟踢起一小团土
          const [lx, ly] = zPos(z); const [bx0, by0] = posAt(Math.max(0, z.dist - unit * 0.04), z.pi);
          if (ly > 0) booms.push({ kind: 'fx_dust', x: bx0, y: by0 + unit * 0.01, r: unit * 0.04, t: 0, dur: 300, foot: true, back: z.boss });
        }
        let nd = z.dist + z.speed * slow * dt * st.mul * (entering(z) ? 1.9 : 1) * (clock < (z.charmUntil || 0) ? -0.8 : 1); // 被爱心花迷住：往回走
        let chew = null;
        {
          // 小坚果拦路：画面上贴着的那个（两条路会合的那段也算），站住跟它打，打完才走（蹦高怪跳过去一次）
          // 12-17：钻在土里的、天上掉下来还没落地的、边走边打的不拦；飞的怪物只有高坚果和天上飞的拦得住
          const [zx, zy] = zPos(z);
          let kb = null; let kd = unit * NUT_KID.reach;
          for (const k of kids) {
            if (!kidBlocks(k) || (z.fly && !kidAir(k))) continue;
            const [kx, ky] = posAt(k.dist, k.pi); const d = Math.hypot(kx - zx, ky - zy);
            if (d < kd) { kd = d; kb = k; }
          }
          if (kb) {
            if (z.type === 'pole' && !z.vaulted) { z.vaulted = true; z.vault = { t0: clock, d0: z.dist, d1: z.dist + unit * NUT_KID.reach * 2.5 }; nd = z.dist; fx.burst(zx, zy, '#cdb89c', 4, 0.1); }
            else { nd = z.dist; chew = kb; }
          }
        }
        if (z.hold != null) z.dist = z.hold; else if (!z.pinned) z.dist = nd; // hold：自测的靶子，推走也回原位； pinned：测试钩子 pin() 钉住的怪不走
        z.chewing = !!chew;
        if (chew) { const [kx2] = posAt(chew.dist, chew.pi); z.chewDir = kx2 >= zPos(z)[0] ? 1 : -1; }
        if (chew) chewKid(z, chew, dt);
      }
      z.pd = z.dist; // 记下这一帧走完的位置：下一帧比它少了一大截，就是被打回去了（上面滑回去）
      if (z.dist >= lenOf(z) && !z.boss && !z.golden && appleGuard()) { // 极品平安果「保平安」：每波最先到家的几只被苹果护盾弹回去
        appleUsed++; z.dist = lenOf(z) * 0.82; stun(z, 700); const c = homeXY(z.pi);
        if (c) { booms.push({ kind: 'fx_apple_shield', x: c[0], y: c[1] - unit * 0.06, r: unit * 0.14, t: 0, dur: 800 }); fx.burst(c[0], c[1] - unit * 0.06, '#ff8a80', 12, 0.35); }
        zText(z, '平安!', '#e53935'); sfx.tap?.();
      }
      if (!z.golden) farthest = Math.max(farthest, z.dist / lenOf(z));
      if (z.dist >= lenOf(z) && !z.golden && BF.ultGuard > 0) { // 12-23 凤凰果大招留下的火蛋：替家挡一次（Boss 也挡）
        BF.ultGuard--; z.dist = lenOf(z) * 0.72; stun(z, 900); const c = homeXY(z.pi);
        if (c) { booms.push({ kind: 'fx_explosion', x: c[0], y: c[1] - unit * 0.06, r: unit * 0.2, t: 0, dur: 520 }); fx.burst(c[0], c[1] - unit * 0.06, '#ffab40', 16, 0.45); }
        zText(z, '火蛋挡住了!', '#ff7043'); sfx.boom?.(); fx.shake(6, 300);
      }
      if (z.dist >= lenOf(z)) {
        z.dead = true; z.fall = 1;
        const bite = z.golden ? 0 : z.boss ? 3 : 1; // 金色怪物溜了不扣心
        leaked[z.boss ? 'boss' : z.fly ? 'fly' : 'walk']++;
        hearts = Math.max(0, hearts - bite);
        if (bite) BF.lostAt = clock; // 家门口被咬了一口：会生气的植物瞪一下眼（foe-pose.js 的 plantMood）
        if (link) { link.op({ t: 'hurt', n: bite }); if (z.coopW) link.op({ t: 'bossGone', w: z.coopW }); }
        sfx.chomp(); if (bite) homeHit(z.pi);
        drawHearts();
        // 小程序里不晃整个页面：画布是原生层，跟着晃会错位（12-06 Boss 来了以后画布往下掉一截、点不中坑），只震战场
        if (isMini) fx.shake(6, 400);
        else if (shakeK()) { root.classList.remove('boss-shake'); root.classList.toggle('shk-lo', shakeK() < 0.5); void root.offsetWidth; root.classList.add('boss-shake'); } // 12-16：跟着设置里的震动
        if (hearts <= 0) { endBattle(false); return; }
      }
    }
    for (let i = zombies.length - 1; i >= 0; i--) if (zombies[i].dead && zombies[i].fall >= 1) zombies.splice(i, 1);
  }

  // ---- 波次 ----
  function nextWave(now) {
    wave++; appleUsed = 0;
    if (!co && !DEMO && (st.assist ?? 1) >= 1) pressure = wavePressure(wave, slots.map((s) => s.plant).filter(Boolean), TIER, pressure, farthest);
    boost = pressureStats(pressure);
    farthest = 0;
    wTheme = nextTheme; nextTheme = null; waveHearts = hearts;
    if (wave < BATTLE.waves) for (const k of new Set(waveList(wave + 1, 1))) foeUrls(k).forEach((u) => sprite(u)); // 下一波的怪先下好（最后一波没有下一波：以前在这儿报错，最后一波的怪和大王都不出来，直接算赢）
    queue = waveList(wave, (MAP.count || (NP > 1 ? DUAL.count : 1)) * (RULE?.count || 1) * (wTheme?.count || 1));
    { // 今日规则 / 这一波的样子：换一部分成会飞的、大块头
      const sky = Math.max(RULE?.sky || 0, wTheme?.sky || 0); let fl = 0; let ti = 0;
      queue = queue.map((t) => (t === 'BOSS' ? t : wTheme?.types ? wTheme.types[ti++ % wTheme.types.length] : sky && Math.random() < sky ? (fl++ % 2 ? 'bat' : 'balloon') : t));
      if (queue.filter((t) => t !== 'BOSS').length < 3) queue.push('normal', 'cone');
    }
    rush = pressure >= 3 && wave >= 5 ? arrangeRush(queue, NP, pressure) : null;
    if (rush) queue = rush.order.slice();
    lastSpawn = now;
    drawWave();
    if (wave === BATTLE.waves) { setCue(''); banner('bn_last_wave', '最后一波！', rush ? '重甲护送 Boss' : '守住就赢了', '#ff8a65', 1400); } else if (dareWave === wave) { setCue(''); banner('bn_dare', `第 ${wave} 波：挑战！`, `精英多一倍 · 守住经验翻倍${wTheme ? ` · ${wTheme.name}` : ''}`, '#ff8a65', 1500, { sub: `第 ${wave} 波 · 精英多一倍 · 守住经验翻倍${wTheme ? ` · ${wTheme.name}` : ''}` }); } else if (wTheme) { setCue(''); banner(wTheme.bn, `第 ${wave} 波：${wTheme.name}`, wTheme.tip, wTheme.col, 1500, { sub: `第 ${wave} 波 · ${wTheme.tip}` }); } else setCue(rush ? `第 ${wave} 波 · 重甲开路，快怪跟上` : `第 ${wave} 波`, 'small');
    setTimeout(() => { if (!finished && !cue.classList.contains('warn')) setCue(''); }, 1600);
  }
  // 合作：对方还没守住第 need 波（或者还没种好开局的植物），这边先等着
  function mateGate(need) {
    if (!coopOn()) return false;
    const m = link.mateInfo?.me || {};
    return !(m.started && (m.cleared || 0) >= need);
  }
  function setWaiting(t) {
    if (t === waitTxt) return;
    waitTxt = t;
    if (t) $('#bt-wave').textContent = t; else drawWave();
  }
  function wavesAct(now) {
    if (breakUntil) {
      if (now >= breakUntil) {
        // 合作：两边都守住这一波（开局：都种好植物）才一起开下一波
        if (mateGate(wave)) { setWaiting(wave ? `等${co.mateName}守住第 ${wave} 波…` : `等${co.mateName}种好植物…`); return; }
        setWaiting('');
        breakUntil = 0; nextWave(now);
      }
      return;
    }
    const gap = Math.max(BAL.gapMin, BAL.gap0 - wave * BAL.gapN) * (wTheme?.gap || 1) * boost.gap;
    if (queue.length && now - lastSpawn > gap) {
      const guard = rush?.guards.get(rush.order.length - queue.length);
      spawn(queue.shift(), guard); lastSpawn = now;
    }
    if (!queue.length && zombies.every((z) => z.dead)) {
      cleared = wave;
      if (wave >= BATTLE.waves) {
        if (mateGate(BATTLE.waves)) { setWaiting(`等${co.mateName}守住最后一波…`); return; }
        endBattle(true); return;
      }
      breakUntil = now + 2200;
      // 12-17：以前守住第 3、6、9 波自动开坑；现在让孩子二选一（合作局、自动测试还是直接开坑）
      const forkOk = wave % 3 === 0 && !co && !AUTO && placeSlots().length > 0;
      if (forkOk) { forkNext = true; pendingPicks++; }
      // 12-20：坑全开了，合作局 / 自动测试 / 坑种满了的，第 3、6、9 波改送全体攻速 +15%（以前是多开一个坑）
      const waveBoost = !forkOk && wave % 3 === 0;
      if (waveBoost) { allRate *= 1.15; allN++; }
      if (dareWave === wave) { faHit('dareWin'); fx.text(w * 0.5, h * 0.3, '挑战成功！经验翻倍', '#ffd23f', 1.1); }
      nextTheme = rollTheme(wave + 1);
      // 12-17 完美守住：这一波一只没漏进家，多给一点经验，木牌上写「完美」
      const perfect = wave >= 2 && hearts >= waveHearts;
      if (perfect) { perfectN++; faHit('perfect'); gainXp(Math.round((1.5 + wave * 0.4) * 10) / 10); banner('bn_perfect', '完美守住！', `第 ${wave} 波一只没漏 · 经验加一点`, '#aed581', 1300); }
      setCue(`${waveBoost ? `守住第 ${wave} 波！全体攻速 +15%` : `守住第 ${wave} 波！`}${nextTheme ? ` 下一波：${nextTheme.name}` : ''}`, 'small');
      if (wave === 5 && goldOpts().length) { goldNext = true; pendingPicks++; }
      sfx.sun();
    }
  }

  // ---- 画 ----
  // 上下空出来的两条：用底图最上 / 最下一排像素拉长铺满，再压一层暗边，看着像地图往外延伸、慢慢暗下去
  const barCache = {};
  function drawBars() {
    if (!fy0) return;
    ctx.save(); ctx.setTransform(cvDpr, 0, 0, cvDpr, 0, 0);
    ctx.clearRect(0, 0, w, fy0); ctx.clearRect(0, cvH - fy0, w, fy0);
    const src = bg && (bg.width || 0) > 4 ? bg : null; const g0 = MAP.ground || ['#4c7a33', '#3e6a2a'];
    for (const [y, top] of [[0, true], [cvH - fy0, false]]) {
      if (src) { // 贴边那一截底图缩成很小再拉大：只剩模糊的颜色，像地图往外延伸、慢慢暗下去（镜像会把房子倒过来，难看）
        const k = top ? 'top' : 'bot'; let bc = barCache[k];
        if (!bc || bc.src !== src) { const c = document.createElement('canvas'); c.width = 6; c.height = 3; const cx = c.getContext('2d'); const sh = Math.max(1, Math.round(src.height * 0.06)); cx.drawImage(src, 0, top ? 0 : src.height - sh, src.width, sh, 0, 0, 6, 3); bc = barCache[k] = { c, src }; }
        ctx.imageSmoothingEnabled = true; ctx.drawImage(bc.c, 0, top ? 2 : 0, 6, 1, 0, y, w, fy0);
      }
      else { ctx.fillStyle = g0[1]; ctx.fillRect(0, y, w, fy0); }
      const g = ctx.createLinearGradient(0, top ? 0 : cvH, 0, top ? fy0 : cvH - fy0); g.addColorStop(0, 'rgba(30,20,10,.7)'); g.addColorStop(1, 'rgba(30,20,10,.22)');
      ctx.fillStyle = g; ctx.fillRect(0, y, w, fy0);
    }
    ctx.restore();
  }
  function render(now) {
    if (bgFromImage && fx0 > 0 && !sideIn && sprite(sideName)) bg = paintField(); // 两边的风景加载好了：换上
    if (!bgFromImage && (sprite(bgName) || (!bg && performance.now() - openAt >= BG_WAIT))) bg = paintField(); // 底图加载好了：换上
    ctx.clearRect(0, 0, w, h); drawBars();
    // 底图还没好：整块深绿底色，坑、植物、怪物都先不画（不然先在空地上冒出来，底图到了又跳一下）
    if (!bg) { ctx.fillStyle = '#1b3313'; ctx.fillRect(0, 0, w, h); return; }
    const bgK = bgFromImage ? Math.min(1, (performance.now() - bgAt) / 300) : 1;
    // 震屏（暴击、Boss 落地）：整个战场跟着抖，提示条、横幅不抖
    const [shx, shy] = fx.offset();
    ctx.save(); ctx.translate(shx, shy);
    if (bgK < 1) { ctx.fillStyle = '#1b3313'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = bgK; }
    ctx.drawImage(bg, 0, 0, w, h); ctx.globalAlpha = 1;
    drawHomeDamage(now);
    const ps = unit * 0.16;
    // 种植坑（种了有新图的植物就不画坑：新图自带小土堆）
    const slotEmpty = sprite('slot_empty');
    for (const s of slots) {
      const [x, y] = slotXY(s);
      if (s.plant && sprOf(s.plant.key) && sprite(sprOf(s.plant.key))) continue;
      // 没开的坑：交叉木板 + 锁的图（第 18 轮改回来），缩小、半透明，看得出封着又不抢植物的眼；图没加载好时画淡淡的土坑轮廓
      const locked = !s.open && sprite('slot_locked_v2');
      if (locked) {
        const sw = ps * 0.92;
        ctx.save(); ctx.globalAlpha = night ? 0.6 : 0.72;
        ctx.drawImage(locked, x - sw / 2, y + ps * 0.3 - sw / 2, sw, sw);
        ctx.restore(); continue;
      }
      if (!s.open) {
        ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = 'rgba(70,45,20,.7)'; ctx.lineWidth = 2;
        if (ctx.setLineDash) ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.ellipse(x, y + ps * 0.32, ps * 0.42, ps * 0.17, 0, 0, Math.PI * 2); ctx.stroke();
        if (ctx.setLineDash) ctx.setLineDash([]);
        ctx.restore(); continue;
      }
      const simg = slotEmpty;
      // 12-20：坑全开以后空坑很多，平时画淡一点，种植时（drawPlacing）再亮起来
      if (simg) { const sw = ps * 1.15; ctx.globalAlpha = 0.45; ctx.drawImage(simg, x - sw / 2, y + ps * 0.3 - sw / 2, sw, sw); ctx.globalAlpha = 1; continue; }
      ctx.fillStyle = s.open ? (night ? '#4a3622' : '#7a5230') : 'rgba(60,40,20,.55)';
      ctx.strokeStyle = night ? '#2a1c10' : '#4a2f18'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, y + ps * 0.32, ps * 0.48, ps * 0.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (!s.open) {
        ctx.font = `${Math.round(ps * 0.4)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🔒', x, y + ps * 0.42);
      }
    }
    // 拦路圈、光环：淡淡的一片 + 慢慢转的虚线边（像「这片是我的地盘」）
    for (const s of slots) {
      const p = s.plant;
      if (!p || !(p.role === ROLES.nut || p.role.support)) continue;
      const [x, y] = slotXY(s);
      if (p.role.support) drawAura(x, y, auraOf(p), p.aura || 'sun', now, s.i, p.fa);
      else if (p.routeUntil > now) drawNutSpots(p.key, x, y, spotsOf(p), now, Math.min(1, (p.routeUntil - now) / 900)); // 刚种下：出兵路线亮约 2 秒，最后不到 1 秒淡掉
    }
    drawAuraLinks(now);
    // 点了已经种下的植物：亮 2 秒它的攻击范围（辅助花再加上光环）
    if (rangeShow && now < rangeShow.until && slots[rangeShow.i].plant) {
      const p = slots[rangeShow.i].plant; const [x, y] = slotXY(slots[rangeShow.i]);
      const k = Math.min(1, (rangeShow.until - now) / 400);
      ctx.globalAlpha = k;
      if (p.role.support) rangeCircle(x, y, auraOf(p), (AURA_COL[p.aura] || AURA_COL.sun)[0], now, 0.16);
      if (p.role === ROLES.nut) drawNutSpots(p.key, x, y, spotsOf(p), now, k);
      else rangeCircle(x, y, statOf(p).range, '#ffffff', now, 0.16);
      ctx.globalAlpha = 1;
    }
    drawMfGround(now);
    drawUltGround();
    // 冲击圈：范围类是一整片紫色往外扩，樱桃、远程是一圈
    for (const r of rings) {
      if (r.t < 0) continue;
      const t = r.t / 380; const e = 1 - (1 - t) * (1 - t); const rad = r.r * (0.25 + e * 0.75);
      if (r.fill) { ctx.globalAlpha = Math.max(0, (r.earth ? 0.35 : 0.5) * (1 - t * t)); ctx.fillStyle = r.color; ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = Math.max(0, (r.fill ? 1 : r.thin ? 0.9 : 0.5) * (1 - t)); ctx.strokeStyle = r.earth ? '#5d4037' : r.fill ? '#f3e8ff' : r.color;
      ctx.lineWidth = r.thin ? 3 : r.earth ? 8 : r.fill ? 7 : 5;
      ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
    }
    // 孢子云、尘土
    for (const f of puffs) {
      if (f.t < 0) continue;
      const t = f.t / f.dur;
      ctx.globalAlpha = Math.max(0, 0.6 * (1 - t)); ctx.fillStyle = f.col;
      ctx.beginPath(); ctx.arc(f.x, f.y - t * unit * 0.03, f.r * (0.6 + t * 1.1), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // 植物出手时身后的一团光（画在植物后面，不盖住植物）
    for (const g of glows) { if (!g.back) continue; const t = g.t / g.dur; softGlow(g.x, g.y, g.r * (0.6 + 0.7 * t), g.col, 0.75 * (1 - t)); }
    drawDangers(now); drawBooms(true); drawMvs(now, true); drawSurges(true); drawBeads(true); drawRays(true); for (const q of orbs) if (q.bird && actPic(q.p, 0)?.im) drawBird(orbAt(q), true); drawJets(true);
    // 植物（开火时缩一下）
    for (const s of slots) {
      const p = s.plant;
      if (!p) continue;
      const [x, y] = slotXY(s);
      // 开火时缩一下：p.kick 记的是游戏时钟，这里也要用游戏时钟比（两倍速时游戏时钟会跑到真实时间前面）
      const kick = Math.min(1, Math.max(0, 1 - (clock - p.kick) / 160));
      // 12-13 动作加强：土堆不动，上面像被风吹着慢慢弯（两个快慢不同的摆叠起来，每棵不一样）；开火时往后一顿再弹回去
      const bob = 0;
      const sinceKick = clock - (p.kick ?? -1e9);
      const recoil = sinceKick >= 0 && sinceKick < 260 ? -(p.kickDir || 1) * Math.sin((sinceKick / 260) * Math.PI) * Math.exp(-sinceKick / 200) * 0.09 : 0;
      const rigid = plantSkin(p.key).rigid; // 12-22 角色皮肤（人、机甲）不像草那样被风吹弯，只喘气和出手时往后一顿
      const aw2 = p.awake && AWAKEN2.has(p.key) && !plantSkin(p.key).sk; // 12-22 新觉醒图：大一圈、不弯、不套光
      const nb0 = !p.awake && !plantSkin(p.key).sk && poseB(sprOf(p.key)); const nbi = nb0 && awBusy(p) && sprite(nb0); // 12-25：普通样子也有出招图了
      const pw = plantIn(p); p.pz = 0; const ptn = plantTurn(p, now); const pk = pw && poseK(p.key, p.awake); const pn = pw && held(p) ? p.holdN : pw ? plantPose(pk, ptn.front, stopT(p) < Math.min(280, sinceKick) ? 120 + stopT(p) : sinceKick, windE(p), !!p.stream || ults.some((u) => u.p === p && u.t > -300 && u.t < u.dur - 300)) : -1; const mood = pn >= 0 && pk === p.key && plantMood(p.key, pn, { clock, ms: now, i: s.i, slept: clock < (p.sleepUntil || 0) && p.sleepKind, hop: clock - (p.hopAt ?? -1e9), lost: clock - (BF.lostAt ?? -1e9), idle: clock - (p.seen ?? -1e9) }); const ppi = pn >= 0 && ((mood && sprite(mood)) || sprite(plantUrls(pk)[pn])); const pfs = p.pfs = pn === 6 ? p.faceS : ptn.s; // 一格格动作；正面那张从头到尾一个方向，不左右翻
      const two = aw2 || plantSkin(p.key).p2; const wu = (two || nb0) && !paused ? windUp(p) : 0; // 有出招图的：先往后仰着蓄力，出手那下往前一冲，再慢慢收回来
      const lunge = -pfs * (sinceKick >= 0 && sinceKick < 420 ? 0.085 * Math.exp(-sinceKick / 130) : -0.05 * wu * wu);
      const pBend = ppi ? lunge * 0.35 + (paused || pn > 0 ? 0 : Math.sin(now / 1100 + s.i * 1.7) * 0.03 + Math.sin(now / 430 + s.i * 2.3) * 0.012) : aw2 && AWAKEN4.has(p.key) ? lunge * 0.35 : two ? lunge : nb0 ? lunge + (paused || nbi ? 0 : (Math.sin(now / 1100 + s.i * 1.7) * 0.03 + Math.sin(now / 430 + s.i * 2.3) * 0.012) * (1 - wu)) : rigid ? recoil * 0.5 : (paused ? 0 : (Math.sin(now / 1100 + s.i * 1.7) * 0.03 + Math.sin(now / 430 + s.i * 2.3) * 0.012)) + recoil;
      const breathe = paused ? 0 : Math.sin(now / 760 + s.i) * 0.02;
      // 刚种下：从扁扁的一团钻出来，冒过头一点再落回去
      const se = p.sproutAt ? (Date.now() - p.sproutAt) / 480 : 1;
      const spr = se >= 1 ? 1 : se < 0.6 ? 0.15 + 1 * (1 - Math.pow(1 - se / 0.6, 2)) : 1.15 - 0.15 * ((se - 0.6) / 0.4);
      // 12-20 夜：觉醒了就换成觉醒立绘（变身），身上不再堆光；光柱落下前先不画，落地那下缩一下再弹出来
      const awE = p.awAt ? Date.now() - p.awAt : 1e9;
      if (awE < AW_POP) continue;
      const awi = awImg(p);
      const sk2 = !awi && plantSkin(p.key).p2; const spi = awi || (sk2 && ppi) || (sk2 && ((awBusy(p) && sprite(sk2)) || (windUp(p) > 0 && plantSkin(p.key).p1 && sprite(plantSkin(p.key).p1)))) || ppi || nbi || (sprOf(p.key) && sprite(sprOf(p.key)));
      const awPopK = awE < AW_POP + 380 ? (() => { const v = (awE - AW_POP) / 380; return v < 0.35 ? 0.55 + 0.65 * (v / 0.35) : 1.2 - 0.2 * ((v - 0.35) / 0.65); })() : 1;
      // 升级换样子（2026-12-07，和棋盘升星一样分 3 档，档位同升级角标）：
      // 1～2 次大一点；3～4 次再大、描一圈银蓝光；5 次以上最大、金光描边、脚下金环和一团金光
      const up = p.ups();
      const tier = up >= 5 ? 3 : up >= 3 ? 2 : up ? 1 : 0;
      const gl = modOf(p.key).giant || 0;
      const gAt = clock - (p.growAt ?? -1e9); const gPop = gAt >= 0 && gAt < 600 ? 1 + 0.3 * Math.sin((gAt / 600) * Math.PI) * (1 - gAt / 600) : 1;
      const grow = [1, 1.05, 1.13, 1.24][tier] * GIANT_GROW[gl] * gPop * (1 + 0.007 * Math.min(20, p.growN || 0)) * awPopK * (aw2 ? AW2_BIG : awi ? 1.06 : sk2 && !plantSkin(p.key).one ? 1.12 : 1); // 成长花：打倒一只长大一点
      if (gl >= 3) softGlow(x, y - ps * 0.2, ps * (0.95 + 0.06 * Math.sin(now / 240)), '255,170,60', 0.35); // 巨大化：身后一团暖光
      let sz = ps * (1 - kick * 0.08) * grow;
      if (tier === 3 && !p.awake) { // 觉醒的已经换了造型，不再叠升级的光
        softGlow(x, y - ps * 0.05, ps * (0.66 + 0.05 * Math.sin(now / 300)), '255,200,60', 0.5);
        const ring = sprite('fx_elite_aura');
        if (ring) { const w = ps * 1.05; const h = w * (ring.height / ring.width); ctx.globalAlpha = 0.7 + 0.3 * Math.sin(now / 260); ctx.drawImage(ring, x - w / 2, y + ps * 0.4 - h / 2, w, h); ctx.globalAlpha = 1; }
      }
      // 练满特技：身后一圈慢慢转的金色光芒（练满那一下先放大再收回），脚下金光，时不时往上冒金星
      const mxN = p.awake ? 0 : runMax[p.key]?.size || 0;
      if (mxN) {
        const since = clock - (p.maxAt ?? -1e9); const pop = since >= 0 && since < 900 ? 1 + 0.7 * (1 - since / 900) : 1;
        softGlow(x, y - ps * 0.1, ps * (0.8 + 0.05 * Math.sin(now / 260)) * pop, '255,215,64', 0.5);
        const rays = sprite('/sprites/ui/ui_mvp_glow_v2.webp');
        if (rays) { const rw = ps * (1.45 + 0.12 * mxN) * pop; ctx.save(); ctx.translate(x, y - ps * 0.15); ctx.rotate(now / 1700); ctx.globalAlpha = 0.45 + 0.12 * Math.sin(now / 240); ctx.drawImage(rays, -rw / 2, -rw / 2, rw, rw); ctx.restore(); }
        if (!paused && Math.random() < 0.06) fx.burst(x + (Math.random() - 0.5) * ps * 0.7, y - ps * (0.1 + Math.random() * 0.4), '#ffe082', 1, 0.08);
      }
      const glowCol = aw2 && awi ? '' : p.awake ? `rgba(${EL_GLOW[awEl(p)] || '255,200,60'},1)` : tier === 3 ? 'rgba(255,190,0,1)' : tier === 2 ? 'rgba(140,210,255,.95)' : plantSkin(p.key).dark ? 'rgba(255,244,214,1)' : '';
      // 范围类、拦路类：快打的时候慢慢抬起来、发光（蓄力），打的那一下重重压扁再弹回来
      let sq = 1 - kick * (p.role === ROLES.pea || p.role === ROLES.star ? 0.2 : 0.1); let lift = 0;
      const hopU = (clock - (p.hopAt ?? -1e9)) / 380; // 12-17 打倒怪：开心地蹦一下
      if (p.role === ROLES.mushroom || p.role === ROLES.nut) {
        const col = p.role === ROLES.nut ? '255,183,77' : p.form ? mfCol(p)[1] : '192,132,252';
        const c = clock - (p.seen ?? -1e9) < 600 ? Math.min(1, Math.max(0, ((clock - p.last) / statOf(p).rate - 0.6) / 0.4)) : 0;
        const at = (clock - p.kick) / 420;
        if (at >= 0 && at < 1) sq = 1 - 0.32 * Math.exp(-5 * at) * Math.cos(at * 10);
        else if (c > 0) { sq = 1 + 0.1 * c; lift = ps * 0.07 * c; }
        if (c > 0) softGlow(x, y - ps * 0.1, ps * (0.7 + 0.08 * Math.sin(now / 70)), col, 0.55 * c);
      } else if (!paused && clock - (p.seen ?? -1e9) < 600 && clock - p.kick > 160) {
        // 12-13：豌豆、星星这类快出手前吸一口气（鼓起来一点），出手那下再压扁
        const c = Math.min(1, Math.max(0, ((clock - p.last) / statOf(p).rate - 0.78) / 0.22));
        sq *= 1 + 0.07 * c * c;
      }
      if (ppi || (awi && AWAKEN4.has(p.key))) { sq = 1 + (sq - 1) * 0.3; lift = 0; } // 压扁、鼓起已经画在图里了；脚也不离地
      // 转身：植物图都朝左画；要打的怪在右边就翻过来对着它。任何一格只画一张（plantTurn）
      ctx.save(); ctx.translate(x, 0); ctx.scale(pfs, 1); ctx.translate(-x, 0);
      // 觉醒的植物（12-20 夜第 4 版）：以前身后叠了五层光（转光芒、法阵、金圈、外扩圈、光焰），手机上糊成一团白、植物看不清
      // → 换成觉醒立绘（上面 awi），身上只留：一圈元素色描边（glowCol）、脚下淡淡的法阵、几颗往上飘的元素小粒子
      if (p.awake) {
        const ph = s.i * 1.3; const lt = ctx.globalCompositeOperation; const el = awEl(p);
        // 12-24：脚下的法阵圆片去掉了（缩小以后像踩着个塑料盘子）；只在地上晕开一点元素色的光，中间亮、没有边
        ctx.save(); ctx.translate(x, y + ps * 0.42); ctx.scale(1, 0.34); softGlow(0, 0, ps * (0.86 + 0.05 * Math.sin(now / 520 + ph)), EL_GLOW[el] || '255,200,60', 0.42); ctx.restore();
        drawUltBar(p, x, y + ps * 0.68, ps);
        // 元素粒子：按时间算位置（不存粒子），5 颗从脚下往上飘；火星、雪花、毒泡、电火花、金光点、碎石
        const pc = AW_PART[el] || AW_PART.light;
        for (let k = 0; k < 5; k++) {
          const u = (now / 1700 + k / 5 + ph) % 1; const ex = x + Math.sin(k * 2.4 + now / 560) * ps * 0.42 * (0.55 + u * 0.45);
          const ey = y + ps * 0.3 - u * ps * 1.2; const er = ps * (0.03 + 0.012 * Math.sin(k + now / 220));
          ctx.globalAlpha = Math.sin(u * Math.PI) * 0.85; ctx.fillStyle = pc[k % pc.length];
          if (el === 'ice' || el === 'thunder') { // 雪花、电火花：小十字
            ctx.save(); ctx.translate(ex, ey); ctx.rotate(now / 600 + k); const L = Math.max(1.5, er * 1.6); ctx.fillRect(-L, -L * 0.22, L * 2, L * 0.44); ctx.fillRect(-L * 0.22, -L, L * 0.44, L * 2); ctx.restore();
          } else if (el === 'poison') { // 毒泡：空心小圈
            ctx.strokeStyle = pc[k % pc.length]; ctx.lineWidth = Math.max(1, er * 0.45); ctx.beginPath(); ctx.arc(ex, ey, Math.max(1.2, er * 1.2), 0, Math.PI * 2); ctx.stroke();
          } else { ctx.beginPath(); ctx.arc(ex, ey, Math.max(0.8, er), 0, Math.PI * 2); ctx.fill(); }
        }
        ctx.globalAlpha = 1;
      }
      // 闪光版：身后一圈慢慢转的金光（觉醒的已经有光焰，就不叠了）
      if (p.shiny && !p.awake) {
        const sa = sprite('/sprites/lab/fx_shiny_aura.webp');
        if (sa) { const aw = ps * 1.6; ctx.save(); ctx.translate(x, y - ps * 0.12); ctx.rotate(now / 2400); ctx.globalAlpha = 0.85; ctx.drawImage(sa, -aw / 2, -aw / 2, aw, aw); ctx.restore(); }
      }
      if (spi) {
        // 新图：512 方图，小土堆底边在 85% 处，对齐到坑的位置；开火时压扁一下
        sz = ps * 1.35 * grow * (!awi && !plantSkin(p.key).sk && TALL[p.key] || 1);
        if (sk2 && spi === sprite(plantSkin(p.key).p2)) sq = 1 + (sq - 1) * 0.35; // 皮肤换了出手的样子，姿势自己就有劲：只轻轻一缩，不然像忽然被踩扁
        const sq2 = sq * (1 + breathe) * spr;
        const k2 = (aw2 && awi) || (sk2 && !plantSkin(p.key).one) ? spi.width / 448 : spi === ppi || spi === nbi || sk2 ? spi.width / (sprite(sprOf(p.key))?.width || spi.width) : 1; const flyY = aw2 && p.key === 'thunder_phoenix' && !AWAKEN4.has(p.key) ? ps * (0.12 + 0.05 * Math.sin(now / 330)) : 0; // 出招图可能比平时那张大，按同一个比例放
        const rw = sz * k2 * (2 - Math.max(0.82, sq2)); const rh = sz * k2 * sq2 * ptn.dip; const rx = x - rw / 2; const ry = y + ps * 0.48 - sz * k2 * 0.85 * sq2 * ptn.dip + bob - lift - flyY - (hopU >= 0 && hopU < 1 ? Math.sin(hopU * Math.PI) * ps * 0.12 : 0);
        const rv = sk2 && BREATH_R.has(plantSkin(p.key).sk) && spi === sprite(plantSkin(p.key).p2) ? -1 : 1; if (rv < 0) { ctx.translate(2 * x, 0); ctx.scale(-1, 1); } // 出手图是往右打的：翻过来
        const bpx = pBend * rw * Math.sign(pfs) * rv; if (ppi) p.pz = sz * k2; else if (awi && AWAKEN4.has(p.key)) p.pz = sz * (sprite(awakenUrl(p.key, 'b')) || spi).width / 448;
        // 装饰皮肤：身后的装饰、植物（缩小 / 染色）、头顶或周围的装饰一起画
        const sl = awi ? null : plantSkin(p.key).layers;
        // 光边：带阴影先多画一遍（叠起来光更亮），再正常画
        if (glowCol) {
          // 12-13：带光边的那一遍先画好存起来（每种植物 × 档位一张），每帧只贴图；以前每帧开 shadowBlur 画，手机上很费
          const hl = haloOf(spi, glowCol, tier === 3 || p.awake ? 0.148 : tier === 2 ? 0.104 : 0.05);
          if (hl) { const k = hl.pad / HALO_S; drawBent(ctx, hl.c, rx - rw * k, ry - rh * k, rw * (1 + 2 * k), rh * (1 + 2 * k), bpx, 0, (0.85 + k) / (1 + 2 * k)); }
          else { ctx.shadowColor = glowCol; ctx.shadowBlur = ps * (tier === 3 ? 0.2 : 0.14); ctx.drawImage(spi, rx, ry, rw, rh); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; }
        }
        if (sl) drawSkinned(ctx, spi, sl, rx, ry, rw, rh);
        else drawBent(ctx, crisp(spi, rw * cvDpr), rx, ry, rw, rh, bpx, 0, 0.85); // 12-19 夜：大图先分几步缩到差不多大再画，手机上不糊、不起锯齿
        ctx.globalAlpha = 1;
      } else {
        const img = plantImg(p.key);
        if (glowCol) { ctx.shadowColor = glowCol; ctx.shadowBlur = ps * (tier === 3 ? 0.2 : 0.14); if (img.complete && img.naturalWidth) ctx.drawImage(img, x - sz / 2, y - sz * 0.72 + bob, sz, sz); }
        if (img.complete && img.naturalWidth) { drawBent(ctx, img, x - sz / 2, y - sz * 0.72 + bob, sz, sz, pBend * sz * Math.sign(pfs), 0, 0.72); ctx.globalAlpha = 1; }
      }
      if (sk2 && MOUTH2[p.key]) p.mouth = [-pfs * MOUTH2[p.key][0] * sz, ps * 0.48 - sz * MOUTH2[p.key][1]]; // 出手图上嘴边的位置（嘴在 448 方图的 202, 203，再往外一点，火不盖住鼻子），从这里喷火
      ctx.restore();
      if (glowCol) { ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; }
      // 闪光版：身前一圈闪光点，一闪一闪
      if (p.shiny) {
        const ss = sprite('/sprites/lab/fx_shiny_sparkles.webp');
        if (ss) { const sw = ps * 1.4; ctx.save(); ctx.translate(x, y - ps * 0.12); ctx.rotate(-now / 5000); ctx.globalAlpha = 0.75 + 0.25 * Math.sin(now / 280); ctx.drawImage(ss, -sw / 2, -sw / 2, sw, sw); ctx.restore(); }
      }
      // 12-17 王冠花：光环里打得最凶的那株头顶戴王冠
      if (clock - (p.crownAt ?? -1e9) < 350) {
        const cim = sprite('/sprites/skins/re_mini_crown.webp');
        if (cim) { const cw = sz * 0.4; const ch = cw * (cim.height / cim.width); const bob = Math.sin(now / 320) * sz * 0.015; ctx.drawImage(cim, x - cw / 2, y - sz * 0.6 - ch * 0.75 + bob, cw, ch); }
      }
      // 穿角色皮肤的植物：脚边一个作用小图标（射手 / 坚果 / 辅助……）
      const ric = plantSkin(p.key).roleIc && sprite(plantSkin(p.key).roleIc);
      if (ric) {
        const rs = ps * 0.34; const cx = x + ps * 0.36; const cy = y + ps * 0.3;
        ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.beginPath(); ctx.arc(cx, cy, rs * 0.6, 0, Math.PI * 2); ctx.fill();
        ctx.drawImage(ric, cx - rs / 2, cy - rs / 2, rs, rs);
      }
      // 升级角标：1～2 次绿圆、3～4 次蓝盾、5 次以上紫金带翅膀（第 30 轮出图），中间只写次数；图没到时用地下城的蓝宝石底
      // BADGE：[图标大小（植物的几倍）, 数字大小（图标的几倍）, 数字往下挪（图标的几倍，图上的箭头 / 翅膀让中心偏下）]
      if (up) {
        const [k, fk, dy] = [null, [0.46, 0.46, 0.03], [0.48, 0.48, 0.045], [0.58, 0.4, 0.06]][tier];
        const bx = x + ps * 0.38 * grow; const by = y - ps * 0.5 * grow; const bs = ps * k * Math.min(1.35, Math.sqrt(grow)); // 12-15：跟着植物放大挪（巨大化后以前落在肚子上）
        const bimg = sprite(`up_badge_${tier}_v2`) || sprite('/sprites/od/ui_badge_plus.webp');
        if (bimg) ctx.drawImage(bimg, bx - bs / 2, by - bs / 2, bs, bs);
        const txt = String(up);
        ctx.font = `900 ${Math.round(bs * fk * (txt.length > 1 ? 0.8 : 1))}px "GG Kuaile", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, bs * 0.07); ctx.strokeStyle = 'rgba(20,30,60,.85)'; ctx.fillStyle = '#fff';
        ctx.strokeText(txt, bx, by + bs * dy); ctx.fillText(txt, bx, by + bs * dy);
        ctx.textBaseline = 'alphabetic';
      }
      // 练满特技：头顶金字 MAX（一上一下轻轻浮动）
      if (mxN) {
        const fs = Math.max(11, Math.round(ps * 0.2)); const my = y - ps * 0.78 * grow + Math.sin(now / 300) * ps * 0.025;
        ctx.font = `900 ${fs}px "GG Kuaile", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, fs * 0.28); ctx.strokeStyle = '#7a3e00'; ctx.strokeText('MAX', x, my);
        const gr = ctx.createLinearGradient ? ctx.createLinearGradient(0, my - fs / 2, 0, my + fs / 2) : null;
        if (gr) { gr.addColorStop(0, '#fff7c2'); gr.addColorStop(1, '#ffb300'); }
        ctx.fillStyle = gr || '#ffd54f'; ctx.fillText('MAX', x, my); ctx.textBaseline = 'alphabetic';
      }
    }
    // 打中怪物的一闪（叠加混合，画在植物前面）
    for (const g of glows) { if (g.back) continue; const t = g.t / g.dur; softGlow(g.x, g.y, g.r * (0.6 + 0.7 * t), g.col, 0.7 * (1 - t)); }
    drawSurges(false);
    // 辅助花连到被加速植物的金光
    for (const b of beams) {
      if (b.zig) continue;
      if (b.surge) continue;
      const t = b.t / 420;
      ctx.globalAlpha = Math.max(0, 0.9 * (1 - t)); ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(${b.col || '255,224,102'},.45)`; ctx.lineWidth = unit * 0.03;
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
      ctx.strokeStyle = b.inner || '#fff6c2'; ctx.lineWidth = unit * 0.01;
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // 火焰
    const fire0 = sprite('fx_fire'); const ice0 = sprite('fx_el_ice_shot');
    const breath = fxImg('fx_fire_breath');
    drawJets(false);
    for (const f of flames) {
      const t = f.t / 260;
      if (f.line && breath) { // 火龙的龙息：火图细的一头在嘴边、蓬开的一头朝怪物，压扁一点，不盖住一大片
        const dx = f.tx - f.x; const dy = f.ty - f.y; const L = Math.hypot(dx, dy) || 1; const h = L * 0.26;
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(Math.atan2(dy, dx)); ctx.globalAlpha = 0.9 * Math.max(0, 1 - t * t);
        const hg = h * (1 + 0.25 * (f.gl || 0)); ctx.drawImage(breath, 0, -hg / 2, L * Math.min(1, 0.6 + t * 2), hg); ctx.restore(); continue;
      }
      if (f.foe && breath) { // 怪喷的火：图本身朝左，转到「怪 → 植物」的方向
        const dx = f.tx - f.x; const dy = f.ty - f.y; const L = Math.hypot(dx, dy) || 1; const h = L * (breath.height / breath.width);
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(Math.atan2(dy, dx) + Math.PI); ctx.globalAlpha = Math.max(0, 1 - t * t);
        ctx.drawImage(breath, -L, -h / 2, L, h); ctx.restore(); continue;
      }
      const fire = f.ice ? ice0 || fire0 : fire0;
      if (fire) {
        // 从植物到怪物排 3 团火，越远越大，慢慢淡掉
        ctx.globalAlpha = Math.max(0, 1 - t);
        for (let i = 1; i <= 3; i++) {
          const k = (i / 3) * (0.5 + t * 0.5); const fs = unit * (0.045 + i * 0.015) * GIANT_FX[f.gl || 0];
          ctx.drawImage(fire, f.x + (f.tx - f.x) * k - fs / 2, f.y - unit * 0.04 + (f.ty - f.y) * k - fs * 0.7, fs, fs);
        }
        ctx.globalAlpha = 1;
        continue;
      }
      ctx.globalAlpha = Math.max(0, 0.7 * (1 - t)); ctx.strokeStyle = f.ice ? '#8fdcff' : '#ff8a3d'; ctx.lineWidth = unit * 0.05 * (1 - t * 0.5); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(f.x, f.y - unit * 0.04); ctx.lineTo(f.x + (f.tx - f.x) * (0.4 + t * 0.6), f.y - unit * 0.04 + (f.ty - f.y) * (0.4 + t * 0.6)); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // 藤蔓墙：横在路上的一排坚果壳 + 藤蔓；血条在上面；坏了剩几根断藤，等它长回来
    drawFoeGroundFx(now);
    drawSleepers(now); drawPlantSweat(now);
    drawKids(now);
    // 怪物：按前后顺序画（靠下的盖住靠上的）
    const zs = zombies.filter((z) => !(z.dead && z.fall >= 1)).sort((a, b) => zPos(a)[1] - zPos(b)[1]);
    const slowImg = sprite('fx_slow');
    for (const z of zs) {
      let [x, y] = zPos(z); const trp = z.dead ? null : !z.vault ? (z.kb?.st ? kbPose(z) : null) : z.vault.tramp ? trampAt(z) : z.vault.ride ? rideAt(z) : null; if (trp) { x = trp.x; y = trp.y; }
      const zn = z.wisp && fxImg('fx_wisp') ? 'fx_wisp' : z.look ? MOBS[z.look].img : z.boss && bossInfo ? bossInfo.img : zombieSpriteName(z.type);
      // 怪转身（大王、样子借地下城那边的怪）：转到一半被冻住就停在那个样子，化了接着转；转的时候走路的晃动收掉，转完从站得高的那一步接着走
      const t5c = !z.dead && !z.wisp && zn && turnIn(zn) || null; const t5 = z.tOld && now - (z.turnAt ?? -1e9) < 420 ? null : t5c; z.tOld = !t5; /* 老转法转到一半图才到：这一次还照老的转完 */ if (t5 && clock < (z.frozeUntil || 0)) z.turnAt += now - (z.turnSeen ?? now); z.turnSeen = now;
      const tw = t5 && turnWalk(z, now, t5.length); const ph0 = z.ph; const side0 = z.side; if (tw) { z.ph = tw.ph; z.side = tw.side; }
      const zspA = zn && (zn === 'fx_wisp' ? fxLive(zn, now % 1e5 + 200) : sprite(zn)); const zbp = zspA && z.boss && arenaBossPose(zn, z, clock, { rage: FT.enrage.hold, moving: !paused && clock >= (z.stunUntil || 0) && !z.chewing }); const fin = zspA && !z.wisp && foeIn(z); const zbn = (zbp && sprite(zbp) ? zbp : null) || (!fin && zspA && foeActing(z) && poseB(zn)); let zspB = zbn && sprite(zbn); let zsp = zspB || zspA; // 12-25：扑咬、放技能、冲锋、快到家时换成出招图
      const sz = unit * (z.boss ? (wave === 10 ? 0.3 : 0.24) : 0.14) * (zsp ? 1.35 : 1) * (z.sz || 1); let iz = zspB ? sz * (zspB.width / zspA.width) : sz; z.imgK = iz / sz; // iz：图画多大（出招图的画布大一圈）；血条、状态还按 sz 算
      // 被拦路坚果减速：脚下一圈冰
      if (!z.dead && clock < z.slowUntil && slowImg) { const iw = sz * 0.95; ctx.globalAlpha = 0.8; ctx.drawImage(slowImg, x - iw / 2, y + (z.fly ? unit * FLY_H : 0) - iw * 0.35, iw, iw * 0.6); ctx.globalAlpha = 1; }
      // 打击感（feel.js）：走路的步子、挨打压扁 / 后退、倒下被打飞
      const moving = !paused && clock >= (z.stunUntil || 0) && !z.chewing;
      if (fin && !z.gs0) { z.gs0 = z.g; z.g = still(z.g); }
      const ps = pose(z, clock, moving, z.chewing && !z.dead ? { dir: z.chewDir || -1 } : null, tw ? tw.calm : 1); if (tw) { z.ph = ph0; z.side = side0; }
      // 往后退的方向：和走路方向相反
      let bx = 0; let by = 0;
      if (ps.back || ps.hitBend || z.dead) { const [px0, py0] = posAt(Math.max(0, z.dist - unit * 0.05), z.pi); const bl = Math.hypot(px0 - x, py0 - (y + (z.fly ? unit * FLY_H : 0))) || 1; bx = (px0 - x) / bl; by = (py0 - (y + (z.fly ? unit * FLY_H : 0))) / bl; }
      const dp = z.dead ? (fin ? foeDown(deathPose(z.fall), z.fall) : zbp ? downPose(deathPose(z.fall), z.fall) : deathPose(z.fall)) : null;
      const gx = x + bx * ps.back + (dp ? (z.dieX ?? bx) * dp.back * sz : 0);
      const gy = y + by * ps.back + (dp ? (z.dieY ?? by) * dp.back * sz : 0);
      // 12-13 动作第二轮
      // 转身：图都是朝左画的；往右走（啃右边的小坚果）就翻过来
      if (!z.dead) {
        let want = null;
        if (z.chewing) want = (z.chewDir || -1) > 0 ? -1 : 1;
        else { const [ax] = posAt(Math.min(lenOf(z), z.dist + unit * 0.03), z.pi); const [bx1] = posAt(z.dist, z.pi); if (Math.abs(ax - bx1) > unit * 0.004) want = ax > bx1 ? -1 : 1; }
        z.faceW = want ?? z.faceW ?? 1;
      }
      const tn = turnTo(z, z.faceW ?? 1, now, t5 ? turnMs(t5.length) : fin ? TURN_MS : TURN_1); const tp = t5 && tn.k < 1 ? turnAt(tn.k, t5.length) : null; const fs = (tp ? tp.to : tn.u >= 0.5) ? tn.s : tn.from; // 任何一格只画一张：转一半换边（有正面那张的，中间那会儿画正面）
      const fp = fin ? foePose(z.type, z, clock, { moving, d: z.dist, iw: sz, act: foeActing(z) && (z.chewing || clock >= (z.rushUntil || 0)), kb: z.kb && !z.dead, turn: !t5 && tn.u < 1 ? tn.u : null, pic: tp && t5[tp.i] }) : null;
      if (fp) { const im = sprite(fp.u); if (im) { zspB = im; zsp = im; iz = sz * (im.width / zspA.width); z.imgK = iz / sz; } }
      if (tp) { zspB = zsp = sprite(t5[tp.i]); iz = sz * (zsp.width / zspA.width); z.imgK = iz / sz; }
      const img0 = zsp || zImg(z.type);
      // 起转：刚才要是正迈着大步、落脚往下沉，身子低，第一张先压到一样高，再用小半圈的工夫站起来（转完接着走归 turnWalk 管）
      let rise = 1; let wide = 1; const wd = tp && spread(t5[0]); // 地窖大王走路是矮胖样、转身是瘦高的：两头的宽窄也要接上，中间慢慢收
      if (tp && !z.fly) {
        const soft = (q) => q * q * (3 - 2 * q); const ease = (v, e) => v + (1 - v) * soft(Math.min(1, tn.k / e));
        if (!(tn.k >= z.turnK)) { const im = z.wasI; z.rise = im ? Math.min(1.12, Math.max(0.8, ((0.85 - headPad(im)) * z.wasW * z.wasS) / ((0.85 - headPad(zsp)) * iz))) : 1; z.wide = im && wd ? Math.min(1.25, wd * z.wasX) : 1; }
        rise = ease(z.rise, 0.45); if (wd) wide = tn.k < 0.5 ? ease(z.wide, 0.5) : 1 + (wd - 1) * soft(tn.k * 2 - 1);
      }
      z.turnK = tp ? tn.k : 2; z.wasI = zsp; z.wasW = iz; z.wasS = tp && !z.fly ? rise : ps.gsy * (fp ? fp.sy : 1); z.wasX = wd ? wide : ps.gsx;
      const dip = dp || fp || t5 ? 1 : turnDip(tn); const stand = !fp && !z.fly && zspA; const mid = stand && !tp ? -footMid(zspA) * sz : 0; // mid：脚底正中对准站的地方，翻过去脚不挪（逐格图切的时候已经对准了）
      if (z.faceD !== fs) { if (z.faceD && stand && !t5) z.slip = { t: now, x: 2 * z.faceD * (footMid(img0) * iz + mid) }; z.faceD = fs; } // 换边那一格正好迈着腿、脚不在正中：先留在原地，接下来 0.3 秒走着慢慢归位
      const slip = stand && z.slip && now - z.slip.t < 300 ? z.slip.x * (1 - (now - z.slip.t) / 300) : 0;
      const vp = trp || (!dp && z.vault ? vaultPose(Math.min(1, (clock - z.vault.t0) / VAULT_MS)) : null);
      const bur = dp ? 0 : burrowOf(z); // 钻地冲刺：0 在地上，1 整个钻进土里只露头
      const dive = !dp && z.fly && z.skill === 'dive' && clock < (z.rushUntil || 0) ? Math.sin(Math.min(1, (FT.dive.ms - (z.rushUntil - clock)) / FT.dive.ms) * Math.PI) : 0;
      const crouch = !dp && z.warnUntil && clock < z.warnUntil ? 1 : 0; // 亮箭头：蹲下蓄力、浑身发抖
      const runFast = !dp && !vp && !bur && moving && fastFoe(z);
      if (!z.dead) drawFoeGround(z, gx, gy, sz, now, runFast);
      // 影子：地上的跟着脚，会飞的投在地面；撑杆跳得越高影子越小，钻进土里就没有
      shadowAt(ctx, gx, gy + (z.fly ? unit * (FLY_H + 0.01) : sz * (0.15 - (img0 ? footPad(zspA || img0) : 0)) - sz * 0.01), sz * (z.fly ? 0.2 : 0.3), (z.dead ? dp.alpha : 1) * ps.shadow * (vp ? vp.shadow : 1) * (1 - bur * 0.85) * (1 + dive * 0.4), z.fly ? 0.18 : 0.24);
      const ay = zsp ? 0.85 : 0.9;
      // 跑得快的：身后拖两个淡淡的残影
      if (runFast && img0 && (zsp || (img0.complete && img0.naturalWidth))) {
        for (let i = 2; i >= 1; i--) {
          const [hx, hy] = posAt(Math.max(0, z.dist - sz * 0.32 * i), z.pi);
          ctx.save(); ctx.translate(hx, hy + ps.dy * sz); ctx.scale(fs, 1); ctx.rotate(-ps.rot);
          ctx.globalAlpha = i === 1 ? 0.24 : 0.11; ctx.drawImage(img0, mid - iz / 2, -iz * ay, iz, iz); ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
      // 12-17 被打回去滑的时候：原来站的方向拖两个淡淡的残影，身子往后仰、离地一点
      const kbk = z.kb && !z.dead ? Math.sin(Math.min(1, (clock - z.kb.t0) / z.kb.dur) * Math.PI) : 0;
      if (kbk > 0.05 && img0 && (zsp || (img0.complete && img0.naturalWidth))) {
        for (let i = 2; i >= 1; i--) {
          const [hx, hy] = posAt(Math.min(lenOf(z), z.dist + sz * 0.22 * i * kbk), z.pi);
          ctx.save(); ctx.translate(hx, hy - (z.fly ? unit * FLY_H : 0)); ctx.scale(fs, 1);
          ctx.globalAlpha = (i === 1 ? 0.4 : 0.2) * kbk; ctx.drawImage(img0, mid - iz / 2, -iz * ay, iz, iz); ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
      ctx.save();
      ctx.translate(gx, gy - kbk * sz * 0.13);
      const jt = clock - (z.jolt ?? -1e9);
      if (jt < 220 && !z.dead) ctx.translate(Math.sin(jt / 18) * unit * 0.008 * (1 - jt / 220), 0);
      if (crouch) ctx.translate(Math.sin(now / 22) * unit * 0.004, 0);
      // 钻地：地面以下的部分不画
      if (bur > 0) { ctx.beginPath(); ctx.rect(-sz * 1.2, -sz * 2.2, sz * 2.4, sz * 2.2 + sz * 0.02); ctx.clip(); }
      if (dp) {
        ctx.translate(0, -dp.up * sz);
        ctx.rotate(((z.dieX ?? bx) >= 0 ? 1 : -1) * dp.rot);
        ctx.scale(dp.sx, dp.sy); ctx.globalAlpha = dp.alpha;
      } else {
        ctx.translate(0, ps.dy * sz + (vp ? vp.dy * sz : 0) + bur * sz * 0.62 + dive * unit * 0.07);
        ctx.scale(ps.sx * (vp ? vp.sx : 1) * (1 + crouch * 0.08), ps.sy * (vp ? vp.sy : 1) * (1 - crouch * 0.12) * dip);
      }
      // 往前倾（正数朝脸的方向）：快跑的身子前倾、撑杆跳空中翻、俯冲头朝下
      const lean = dp ? 0 : ps.rot + (vp ? vp.rot : 0) + dive * 0.45 + (z.fly && moving ? 0.06 : 0) - kbk * 0.32 + (clock < (z.laughUntil || 0) ? Math.sin(now / 45 + (z.wob || 0)) * 0.08 : 0); // 被逗笑：笑得一抖一抖
      const tilt = () => { if (dp) return; if (vp) { ctx.translate(0, -sz * 0.45); ctx.rotate(-lean); ctx.translate(0, sz * 0.45); } else ctx.rotate(-lean); };
      // 12-13 动作加强：脚不动、上半身弯（走路挪重心、扑咬、挨打往后仰），整张图不再一起飘
      const wBend = dp ? 0 : (ps.bend + ps.hitBend * (bx >= 0 ? 1 : -1)) * sz;
      const imgOk = img0 && (zsp || (img0.complete && img0.naturalWidth));
      const imgD = imgOk ? crisp(img0, iz * cvDpr) : img0; // 12-19 夜：同植物，分几步缩小再画
      let pin = 0; if (fp?.off) { const [ax, ay1] = posAt(Math.min(lenOf(z), z.dist + unit * 0.02), z.pi); const [bx2, by2] = posAt(z.dist, z.pi); pin = fp.off * (ax - bx2) / (Math.hypot(ax - bx2, ay1 - by2) || 1); } // 踩着地的脚钉住：图往回让一点，上半身再弯回来
      if (fp) { ctx.scale(1, fp.sy); ctx.translate(pin, 0); }
      if (tp && !z.fly) ctx.scale(wd ? wide / ps.gsx : 1, rise / ps.gsy);
      if (slip) ctx.translate(slip, 0);
      ctx.scale(fs, 1); tilt(); if (mid) ctx.translate(mid, 0);
      curBend = (wBend - pin * 1.6) * fs;
      if (imgOk) drawBent(ctx, imgD, -iz / 2, -iz * ay, iz, iz, curBend, 0, ay);
      if (z.dead && z.goldAt && !z.goldBroke) { const gt = tintOf(img0, '#ffc107'); if (gt) { ctx.globalAlpha = Math.min(1, (clock - z.goldAt) / 120) * 0.9; drawBent(ctx, gt, -iz / 2, -iz * ay, iz, iz, curBend, 0, ay); ctx.globalAlpha = 1; } } // 点金：变成金像
      // 倒下躺着时慢慢变灰
      if (dp && dp.grey > 0) { const gt = tintOf(img0, '#5b5f66'); if (gt) { ctx.globalAlpha = dp.alpha * dp.grey * 0.6; ctx.drawImage(gt, -iz / 2, -iz * ay, iz, iz); ctx.globalAlpha = 1; } }
      // 中了状态：身上一直染这个状态的颜色（冻住 > 着火 > 中毒 > 减速 > 破甲，只染最重要的一种，混在一起看不清）
      if (!z.dead) drawFoeStatus(z, img0, sz, ay, now);
      // 挨打闪一下：沿着怪的轮廓，颜色按打它的元素（剪影做不出来就退回原来的白圈）
      if (z.flash > 0 && !z.dead) {
        const wt = tintOf(img0, z.flashCol || '#fff');
        ctx.globalAlpha = Math.min(1, z.flash / 120) * (z.flashA || 0.85);
        if (wt) drawBent(ctx, wt, -iz / 2, -iz * ay, iz, iz, curBend, 0, ay);
        else { ctx.globalAlpha *= 0.5; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -sz * 0.45, sz * 0.35, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = 1;
      }
      // 12-13 石化：整只染成灰石头；结茧：裹一层白茧
      if (!z.dead && (clock < (z.stoneUntil || 0) || clock < (z.cocoonUntil || 0))) {
        const stone = clock < (z.stoneUntil || 0);
        const gt = tintOf(img0, stone ? '#8c939b' : '#f5efd9');
        if (gt) { ctx.globalAlpha = 0.82; drawBent(ctx, gt, -iz / 2, -iz * ay, iz, iz, curBend, 0, ay); ctx.globalAlpha = 1; }
        // 12-13 下午图到了：石化盖一层碎石皮，结茧整只裹进茧里
        const ov = fxImg(stone ? 'fx_stone_skin' : 'fx_cocoon');
        if (ov) { const w = sz * (stone ? 0.8 : 0.62); const h = w * (ov.height / ov.width); ctx.globalAlpha = stone ? 0.55 : 0.95; ctx.drawImage(ov, -w / 2, -sz * ay + sz * (stone ? 0.5 : 0.55) - h / 2, w, h); ctx.globalAlpha = 1; }
      }
      // 知识护盾：一圈蓝色光罩
      if (!z.dead) drawFoeBody(z, sz, now);
      if (dp && dp.poof > 0) {
        const pf = sprite('fx_poof');
        if (pf) { ctx.restore(); ctx.save(); const w = sz * (0.7 + dp.poof * 0.7); ctx.globalAlpha = Math.max(0, 0.9 * (1 - dp.poof * 0.8)); ctx.drawImage(pf, gx - w / 2, gy - w * 0.75 - dp.poof * sz * 0.15, w, w); ctx.globalAlpha = 1; }
      }
      if (z.shield && !z.dead) { ctx.globalAlpha = 0.85; ctx.strokeStyle = '#81d4fa'; ctx.lineWidth = Math.max(2, unit * 0.008); ctx.beginPath(); ctx.arc(0, -sz * 0.45, sz * 0.62, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 0.15; ctx.fillStyle = '#81d4fa'; ctx.fill(); ctx.globalAlpha = 1; }
      ctx.restore();
      // 钻地的土堆：画在身体外面，盖住切口
      if (bur > 0) {
        const mw = sz * (0.34 + 0.18 * bur); const mh = sz * 0.13 * bur;
        ctx.fillStyle = '#8d6e4a'; ctx.beginPath(); ctx.ellipse(gx, gy + sz * 0.02, mw, mh, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#a98258'; ctx.beginPath(); ctx.ellipse(gx, gy + sz * 0.02, mw * 0.7, mh * 0.65, 0, Math.PI, 0); ctx.fill();
        if (!paused && Math.random() < 0.35 * bur) fx.burst(gx + (Math.random() - 0.5) * mw, gy - mh * 0.5, Math.random() < 0.5 ? '#8d6e4a' : '#c8a878', 1, 0.12);
      }
      if (!z.dead && !(trp && trp.sx < 0.05 && z.vault.ride?.k !== 'frog')) { // 12-19 被吞进肚子、罩在钟里、掉进传送门的那会儿不画血条
        // 血条：木框槽 + 圆头红条（12-12，和冒险同一套），离头顶留一点
        const bw = z.boss ? sz * 1.0 : sz * 0.72;
        const bh = Math.max(10, Math.min(16, sz * (z.boss ? 0.2 : 0.17)));
        const by = y - sz * 1.06 - bh;
        drawHpBar(ctx, x, by, bw, bh, z.hp / z.maxHp, z.boss);
        if (clock < z.slowUntil) { ctx.fillStyle = 'rgba(144,202,249,.9)'; ctx.fillRect(x - bw / 2 + bh * 0.4, by + bh, bw - bh * 0.8, 3); }
        drawElPips(z, x, by, bw, bh);
        // 破甲：以前血条描一圈红边（孩子说难看），现在只靠身上一闪一闪的红（drawFoeStatus）
        // 被灯笼蘑菇照亮（挨打更疼）：血条右边挂一盏小灯笼，轻轻晃、一亮一亮；只裁灯笼本身（图下面那束光柱不要，会盖住怪）
        if (clock < (z.litUntil || 0)) {
          const lim = sprite('fx_mf_lamp'); const la = Math.min(1, (z.litUntil - clock) / 300);
          if (lim) {
            const k = lim.width / 256; const lh = bh * 2.1; const lw = lh * (80 / 112);
            const lx = x + bw / 2 + lw * 0.45; const ly = by + bh / 2 - lh * 0.55; const sw = Math.sin(now / 300 + (z.wob || 0)) * 0.18;
            softGlow(lx, ly + lh * 0.6, lh * 0.55, z.litCol || '255,214,120', (0.45 + 0.25 * Math.sin(now / 200)) * la);
            ctx.save(); ctx.translate(lx, ly); ctx.rotate(sw); ctx.globalAlpha = la;
            if (FX4.has('fx_mf_lamp')) { const S = lh / 0.5; ctx.drawImage(lim, -S / 2, -S * 0.26, S, S); } // 12-31 重画的只有灯笼，在正中间，占一半高
            else ctx.drawImage(lim, 88 * k, 2 * k, 80 * k, 112 * k, -lw / 2, 0, lw, lh);
            ctx.restore(); ctx.globalAlpha = 1;
          }
        }
        // 中毒（绿）/ 点燃（橙）：身上往上冒小泡泡
        if (z.dot && clock < z.dot.until && z.dot.poison) { // 12-19 中毒：绿紫毒泡泡鼓起来再「啵」地破，身上往下滴毒液（和火分开）
          const bim = sprite('fx_psn_bubble');
          for (let k = 0; k < 3; k++) {
            const t = ((now / 900) + k / 3 + (z.wob || 0)) % 1; const bx = x + Math.sin(k * 2.1 + (z.wob || 0)) * sz * 0.22; const by = y - sz * (0.3 + t * 0.55);
            const br = unit * (0.008 + 0.016 * Math.min(1, t / 0.75));
            if (t < 0.75) {
              if (bim) { ctx.globalAlpha = 0.95; ctx.drawImage(bim, bx - br, by - br, br * 2, br * 2); }
              else { ctx.globalAlpha = 0.85; ctx.fillStyle = k % 2 ? 'rgba(156,204,101,.85)' : 'rgba(171,71,188,.85)'; ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(bx - br * 0.35, by - br * 0.35, br * 0.3, 0, Math.PI * 2); ctx.fill(); }
            } else { const u = (t - 0.75) / 0.25; ctx.globalAlpha = 0.8 * (1 - u); ctx.strokeStyle = '#ce93d8'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(bx, by, br * (1 + u), 0, Math.PI * 2); ctx.stroke(); }
          }
          const dp = ((now / 600) + (z.wob || 0)) % 1; ctx.globalAlpha = 0.85 * (1 - dp); ctx.fillStyle = '#9ccc65'; // 往下滴的毒液
          ctx.beginPath(); ctx.arc(x + sz * 0.12, y - sz * 0.25 + dp * sz * 0.25, unit * 0.007, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
        } else if (z.dot && clock < z.dot.until) {
          ctx.fillStyle = z.dot.fire ? 'rgba(255,138,61,.85)' : z.dot.poison ? 'rgba(186,104,200,.9)' : 'rgba(124,212,80,.85)';
          for (let k = 0; k < 3; k++) {
            const t = ((now / 700) + k / 3) % 1;
            ctx.beginPath(); ctx.arc(x + Math.sin(k * 2.1 + now / 300) * sz * 0.2, y - sz * (0.2 + t * 0.6), unit * 0.012 * (1 - t * 0.5), 0, Math.PI * 2); ctx.fill();
          }
        }
        if (clock < (z.calmUntil || 0)) { // 被冷静兵拦住：脚下一圈淡蓝色的光，慢慢一呼一吸
          const br = 0.5 + 0.5 * Math.sin(now / 300); ctx.save(); ctx.globalAlpha = 0.35 + 0.3 * br;
          ctx.strokeStyle = '#81d4fa'; ctx.lineWidth = Math.max(2, unit * 0.006); ctx.beginPath(); ctx.ellipse(x, y + sz * 0.02, sz * (0.42 + 0.05 * br), sz * (0.14 + 0.02 * br), 0, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha *= 0.4; ctx.fillStyle = '#b3e5fc'; ctx.fill(); ctx.restore();
        }
        if (clock < (z.charmUntil || 0)) { // 被爱心花迷住：头顶一圈小爱心
          const chi = fxLive('fx_charm_hearts', 1e6);
          if (chi) { const cw = sz * 0.8; const ch = cw * (chi.height / chi.width); ctx.drawImage(chi, x - cw / 2, y - sz * 1.22 - ch / 2 + Math.sin(now / 220) * sz * 0.03, cw, ch); }
          else for (let k = 0; k < 3; k++) { const an = now / 380 + k * 2.09; heartPath(x + Math.cos(an) * sz * 0.22, y - sz * 0.95 + Math.sin(an) * sz * 0.06, sz * 0.07); ctx.fillStyle = '#f48fb1'; ctx.fill(); }
        }
        // 停住（晕眩 / 黄油 / 绊倒）：头顶转一圈小星星
        const dz = clock < (z.stunUntil || 0) && clock >= (z.frozeUntil || 0) && sprite('emo_dizzy'); // 12-17 晕圈图
        if (dz) { const ds = sz * 0.5; ctx.save(); ctx.translate(x, y - sz * 0.98); ctx.scale(1, 0.55); ctx.rotate(now / 260); ctx.drawImage(dz, -ds / 2, -ds / 2, ds, ds); ctx.restore(); }
        else if (clock < (z.stunUntil || 0) && clock >= (z.frozeUntil || 0)) { // 冻住的不转星星（已经套着冰块了）
          ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#a06d00'; ctx.lineWidth = 1.2;
          for (let k = 0; k < 3; k++) {
            const a = now / 220 + (k * Math.PI * 2) / 3;
            ctx.save(); ctx.translate(x + Math.cos(a) * sz * 0.28, y - sz * 0.96 + Math.sin(a) * sz * 0.08); star(ctx, unit * 0.014); ctx.restore();
          }
        }
        const sw = z.kb && sprite('emo_sweat'); // 12-17 被打回去：冒一颗汗
        if (sw) { const ws = sz * 0.26; ctx.drawImage(sw, x + sz * 0.2, y - sz * 0.95 + Math.sin(now / 120) * sz * 0.02, ws, ws); }
        drawFoeBadges(z, x, by, sz); // 徽章跟着血条，放在血条上面
      }
    }
    drawRideFront(zs); drawKbFront(zs);
    // 地刺：从怪物脚下弹出来一簇，再缩回去（画在怪物前面，冰圈挡不住）
    for (const k of spikes) {
      const t = k.t / 360; const up = t < 0.22 ? 1.15 * (t / 0.22) : t < 0.35 ? 1.15 - 0.15 * ((t - 0.22) / 0.13) : 1 - (t - 0.35) / 0.65;
      const sh = unit * 0.12 * up; const sw = unit * 0.03;
      ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.strokeStyle = '#3e2723';
      for (const i of [-3, 3, -2, 2, -1, 1, 0]) {
        const bx = k.x + i * sw * 0.95; const hh = sh * (1 - Math.abs(i) * 0.17); const by = k.y + Math.abs(i) * unit * 0.007; const tip = bx + i * sw * 0.25;
        ctx.fillStyle = '#d7ccc8'; ctx.beginPath(); ctx.moveTo(bx - sw / 2, by); ctx.lineTo(tip, by - hh); ctx.lineTo(bx + sw / 2, by); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#a1887f'; ctx.beginPath(); ctx.moveTo(bx - sw / 2, by); ctx.lineTo(tip, by - hh); ctx.lineTo(bx - sw * 0.05, by); ctx.closePath(); ctx.fill();
      }
    }
    // 子弹
    for (const s0 of shots) {
      let s = s0;
      if (s0.p && !((s0.delay || 0) > 0 || (s0.kind === 'lob' && s0.t < 0) || s0.ghost)) {
        // 弹弓小豆：先在皮兜那里看得见，再越飞越快追上去；雪球：直直地从手里飞向怪，不擦着冰晶
        const sling = s0.kind === 'pea' && s0.p?.key === 'pea' && !skinShotOf(s0.p); const q = s0.kind === 'lob' ? fromMouth(s0, s0.p, s0.x, s0.y, s0.t, s0.dur) : fromMouth(s0, s0.p, s0.x, s0.y, clock, 0, sling ? 'sling' : snowShot(s0) ? 'snow' : ''); if (q) { s = Object.create(s0); s.x += q[0]; s.y += q[1]; }
      }
      if ((s.delay || 0) > 0 || (s.kind === 'lob' && s.t < 0) || s.ghost || (s.breath && !s.big && !s.hit.size)) continue; // breath：火喷过去就是它，打穿了接着飞才画出来
      // 豌豆、星星镖：身后一串越来越淡的拖尾 + 一圈光
      if (s.trail && s.trail.length && !s.tracer && !s.arrow && !own4(s)) { // 光弹、光之箭自己带尾巴；12-31 重画的子弹也是，不再垫圆点和虚光
        const star = s.kind === 'star';
        const elc = !s.ice && !star && s.el && s.el !== 'none' ? ELEMENTS[s.el] : null;
        const col = s.ice ? '#bfeaff' : star ? '#ffe680' : elc ? elc.color : '#a6e86a';
        for (let k = 0; k < s.trail.length; k++) {
          const f = (k + 1) / (s.trail.length + 1);
          ctx.globalAlpha = 0.55 * f; ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(s.trail[k][0], s.trail[k][1], unit * (star ? 0.026 : 0.022) * (0.35 + 0.65 * f), 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        softGlow(s.x, s.y, unit * (star ? 0.075 : 0.06), s.ice ? '150,215,255' : star ? '255,215,80' : elc ? elc.glow : '150,255,100', 0.6);
      }
      if (s.aw) { const ag = Math.min(2, s.gs || 1); softGlow(s.x, s.y, unit * 0.06 * ag, '255,210,90', 0.55); softGlow(s.x, s.y, unit * 0.036 * ag, '210,140,255', 0.45); } // 金紫光圈封顶，不跟着巨大化无限变大
      ctx.save(); ctx.translate(s.x, s.y);
      if (s.big) { softGlow(0, 0, unit * 0.05 * s.gs, '190,255,120', 0.75); ctx.rotate(clock / 90); }
      if (s.gs > 1) ctx.scale(s.gs, s.gs);
      const skS = skinShotOf(s.p, clock - (s.sk0 ??= clock)); // 12-22 穿了带特效的皮肤：不管哪种打法（连发、光箭、阳光弹、抛物线、元素弹），飞出去的都是皮肤的子弹
      if (skS && !(s.kind === 'lob' && s.look)) {
        const sa = s.ang ?? (s.kind === 'lob' ? Math.atan2(s.ty - s.sy, s.tx - s.sx) : -Math.PI / 2);
        ctx.rotate(sa); if (s.skL ??= Math.cos(sa) < -0.3) ctx.scale(1, -1); ctx.rotate(skS.tilt); // 图朝右画的，往左飞要翻过来，不然是倒着的
        const bw = unit * (s.tracer || s.small ? 0.08 : 0.11); const bh = bw * skS.ar;
        ctx.drawImage(skS.im, -bw * 0.62, -bh / 2, bw, bh);
        ctx.restore(); continue;
      }
      if (s.tracer) { // 机枪光弹：青蓝色小光弹拖一道细尾
        ctx.rotate(s.ang || -Math.PI / 2); const tim = sprite('fx_gl_tracer'); const bw = unit * 0.1; const gc = ctx.globalCompositeOperation; ctx.globalCompositeOperation = tim ? blend('fx_gl_tracer') : 'lighter';
        if (tim) { const bh = bw * tim.height / tim.width; ctx.drawImage(tim, -bw * 0.8, -bh / 2, bw, bh); }
        else { const g = ctx.createLinearGradient(-bw * 0.8, 0, bw * 0.2, 0); g.addColorStop(0, 'rgba(80,220,255,0)'); g.addColorStop(1, 'rgba(200,250,255,1)'); ctx.fillStyle = g; ctx.fillRect(-bw * 0.8, -unit * 0.005, bw, unit * 0.01); softGlow(bw * 0.15, 0, unit * 0.022, '120,230,255', 0.9); }
        ctx.globalCompositeOperation = gc; ctx.restore(); continue;
      }
      if (s.arrow) { // 天使星的光之箭：图朝右，转到飞行方向；图没出来之前画一道金白光
        ctx.rotate(s.ang || -Math.PI / 2); const aim = sprite('fx_gl_arrow'); const bw = unit * 0.18; const gc = ctx.globalCompositeOperation; ctx.globalCompositeOperation = aim ? blend('fx_gl_arrow') : 'lighter';
        if (aim) { const bh = bw * aim.height / aim.width; ctx.drawImage(aim, -bw * 0.75, -bh / 2, bw, bh); }
        else { const g = ctx.createLinearGradient(-bw * 0.75, 0, bw * 0.25, 0); g.addColorStop(0, 'rgba(255,240,180,0)'); g.addColorStop(1, 'rgba(255,250,220,1)'); ctx.fillStyle = g; ctx.fillRect(-bw * 0.75, -unit * 0.006, bw, unit * 0.012); softGlow(bw * 0.2, 0, unit * 0.03, '255,235,150', 0.9); }
        ctx.globalCompositeOperation = gc; ctx.restore(); continue;
      }
      const skd = s.p && SHOT_KEY[s.p.key];
      if (skd?.img && sprite(skd.img)) { const im = fxLive(skd.img, clock - (s.b4 ??= clock)); const bs = unit * skd.sz; if (skd.spin) { ctx.rotate(clock / 110); if (glOf(s.p) >= 2 && 'filter' in ctx) ctx.filter = 'sepia(1) saturate(4) hue-rotate(5deg)'; } else if (!skd.up) ctx.rotate(s.ang || -Math.PI / 2); ctx.drawImage(im, -bs * (skd.up ? 0.5 : 0.62), -bs / 2 * (skd.long ? 0.6 : 1), bs, bs * (skd.long ? 0.6 : 1)); ctx.restore(); continue; }
      if (skd?.twin) { // 两颗绕着转着飞（双螺旋）
        ctx.rotate(s.ang || -Math.PI / 2); const bs = unit * 0.075; const ph = clock / 45; const off = unit * 0.028;
        skd.twin.forEach((n, k) => { const im = fxAt(n, (clock / 160) % 1); if (!im) return; const bh = bs * im.height / im.width; ctx.drawImage(im, -bs * 0.62, Math.sin(ph + k * Math.PI) * off - bh / 2, bs, bh); });
        ctx.restore(); continue;
      }
      // 元素豌豆（冰豆也算）：有正式图就用图，图朝右飞，转到飞行方向
      const eshot = s.kind === 'pea' && ((snowShot(s) && 'fx_icebean_shot') || ST_SHOT[s.st] || elShot(s.ice ? 'ice' : s.el));
      const eimg = eshot && fxAt(eshot, (clock / 160 + (s.x0 || 0)) % 1);
      if (eimg) {
        ctx.rotate(s.ang || -Math.PI / 2);
        const bs = unit * (s.st === 'heavy' ? 0.12 : 0.09); const bh = bs * eimg.height / eimg.width; if (eshot === 'fx_icebean_shot' && Math.cos(s.ang || -Math.PI / 2) < 0) ctx.scale(1, -1);
        ctx.drawImage(eimg, -bs * 0.62, -bh / 2, bs, bh);
        ctx.restore();
        continue;
      }
      if (s.ice) {
        const r0 = unit * 0.022;
        ctx.fillStyle = 'rgba(159,227,255,.45)'; ctx.beginPath(); ctx.arc(0, 0, r0 * 1.9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#c9f1ff'; ctx.strokeStyle = '#2f7fb8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-r0 * 0.35, -r0 * 0.35, r0 * 0.38, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        continue;
      }
      // 有元素的豌豆：按元素上色（火是橙红、毒是紫、电是黄……），一眼看出是哪种
      if (s.kind === 'pea' && s.el && s.el !== 'none') {
        const ec = ELEMENTS[s.el]; const r0 = unit * 0.021;
        ctx.fillStyle = `rgba(${ec.glow},.4)`; ctx.beginPath(); ctx.arc(0, 0, r0 * 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = ec.color; ctx.strokeStyle = ec.dark; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (s.el === 'fire') { ctx.fillStyle = '#ffe082'; ctx.beginPath(); ctx.arc(0, -r0 * 0.1, r0 * 0.45, 0, Math.PI * 2); ctx.fill(); }
        if (s.el === 'thunder') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-r0 * 0.3, -r0 * 0.6); ctx.lineTo(r0 * 0.15, -r0 * 0.05); ctx.lineTo(-r0 * 0.1, r0 * 0.05); ctx.lineTo(r0 * 0.3, r0 * 0.6); ctx.stroke(); }
        ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(-r0 * 0.35, -r0 * 0.35, r0 * 0.32, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        continue;
      }
      const peaImg = s.kind === 'pea' && fxLive('fx_pea_shot', clock - (s.b4 ??= clock));
      const starN = s.kind === 'star' && fxAt('fx_star_shot', (clock / 160) % 1); // 12-25 星星镖：头朝右、带彩带
      if (starN) { ctx.rotate(s.ang || -Math.PI / 2); const bs = unit * 0.115; const bh = bs * starN.height / starN.width; ctx.drawImage(starN, -bs * 0.65, -bh / 2, bs, bh); ctx.restore(); continue; }
      const starImg = s.kind === 'star' && fxLive('fx_star_bolt', clock - (s.b4 ??= clock)); const st4 = starImg && FX4.has('fx_star_bolt'); // 12-31 新图头朝右
      if (peaImg || starImg) {
        // 新图的拖尾朝左（豌豆）/ 朝右下（星星）：转到飞行方向
        ctx.rotate((s.ang || -Math.PI / 2) + (starImg && !st4 ? Math.PI * 0.75 : 0));
        const bs = unit * (starImg || FX4.has('fx_pea_shot') ? 0.1 : 0.085);
        if (peaImg && Math.cos(s.ang || -Math.PI / 2) < 0) ctx.scale(1, -1); // 往左飞：上下翻过来，不然亮光跑到底下、叶子倒着
        ctx.drawImage(peaImg || starImg, -bs / 2, -bs / 2, bs, bs);
        ctx.restore();
        continue;
      }
      if (s.kind === 'pea' || s.kind === 'spring') { ctx.fillStyle = s.kind === 'spring' ? '#4dd0e1' : '#7ed957'; ctx.strokeStyle = '#2f7a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, unit * 0.018, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      if (s.kind === 'sun') {
        ctx.fillStyle = 'rgba(255,224,102,.35)'; ctx.beginPath(); ctx.arc(0, 0, unit * 0.045, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe066'; ctx.strokeStyle = '#c99700'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, unit * 0.024, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fffbe0'; ctx.beginPath(); ctx.arc(-unit * 0.007, -unit * 0.007, unit * 0.009, 0, Math.PI * 2); ctx.fill();
      }
      if (s.kind === 'star') { ctx.rotate(now / 80); ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#a06d00'; ctx.lineWidth = 2; star(ctx, unit * 0.032); }
      if (s.kind === 'lob' && s.look === 'pizza') drawPizza(now);
      else if (s.kind === 'lob' && s.look === 'ball' && sprite('skill_cannon_ball')) { const bi = sprite('skill_cannon_ball'); const bw = unit * 0.07; ctx.drawImage(bi, -bw / 2, -bw / 2, bw, bw); }
      else if (s.kind === 'lob' && s.img && sprite(s.img)) { // 12-17 出图：水果、爆米花、菠萝炸弹、子母弹的小火箭
        const im = fxLive(s.img, s.t); const bw = unit * (s.imgW || 0.05); const bh = bw * (im.height / im.width);
        if (s.img === 'fx_mini_rocket') { const an = Math.atan2(s.y - (s.ly ?? s.y), s.x - (s.lx ?? s.x - 1)); s.lx = s.x; s.ly = s.y; ctx.rotate(an); }
        else if (s.spin) ctx.rotate(now / 60);
        else ctx.rotate(Math.sin(now / 90 + (s.tx || 0)) * 0.4);
        ctx.drawImage(im, -bw / 2, -bh / 2, bw, bh);
      }
      else if (s.kind === 'lob') { ctx.fillStyle = s.color; ctx.strokeStyle = 'rgba(60,20,0,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, (s.small ? 0.6 : 1) * unit * 0.025, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    }
    // 星星镖弹到下一只：一道金色闪电
    drawLasers();
    for (const b of beams) {
      if (!b.zig) continue;
      const t = b.t / 420;
      if (b.t < 0) continue;
      if (b.seed == null) b.seed = Math.random() * 100;
      const L = Math.hypot(b.x2 - b.x1, b.y2 - b.y1);
      strokeBolt(boltPts(b.x1, b.y1, b.x2, b.y2, b.seed + Math.floor(b.t / 70) * 1.9, Math.min(unit * 0.04, L * 0.12)), 1, b.col || '255,214,64', Math.max(0, 1 - t));
      softGlow(b.x2, b.y2, unit * 0.05, b.col || '255,214,64', 0.6 * Math.max(0, 1 - t));
    }
    // 星星镖打中：八道光芒往外射
    for (const k of starPops) {
      const t = k.t / 300; const r1 = unit * (0.02 + 0.05 * t); const r2 = unit * (0.05 + 0.09 * t);
      ctx.globalAlpha = Math.max(0, 1 - t); ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = Math.max(2, unit * 0.012 * (1 - t)); ctx.lineCap = 'round';
      ctx.beginPath();
      for (let a = 0; a < 8; a++) { const ang = (a / 8) * Math.PI * 2 + 0.3; ctx.moveTo(k.x + Math.cos(ang) * r1, k.y + Math.sin(ang) * r1); ctx.lineTo(k.x + Math.cos(ang) * r2, k.y + Math.sin(ang) * r2); }
      ctx.stroke(); ctx.globalAlpha = 1;
    }
    drawBooms(false);
    drawMvs(now);
    drawSkinFx(now);
    drawUlts(now);
    drawFlyers();
    drawAwIntro();
    drawLoot();
    drawMfTop(now);
    drawVolleys(now);
    drawFoeShots(now);
    fx.draw(ctx, unit * 0.5);
    drawUltCut(); drawUltSum();
    const tn = Date.now(); talkBoxes = [];
    for (let i = talks.length - 1; i >= 0; i--) {
      const b = talks[i]; const age = tn - b.t0;
      if (age > b.dur || b.who?.dead) { talks.splice(i, 1); continue; } // 大王倒下那一刻，它的气泡马上收掉
      const [tx, ty] = b.at();
      // 和已经画了的气泡撞上：往上挪一格（慢慢挪，不跳）
      let bb = talkBox(tx, ty, b.text, unit, b.boss, w); let up = 0;
      for (const o of talkBoxes) if (boxHit(bb, o)) up = Math.max(up, bb[3] - o[1] + 4);
      if (bb[1] - up < 0) up = Math.max(0, bb[1]);
      b.up = (b.up ?? up) + (up - (b.up ?? up)) * 0.2; bb = [bb[0], bb[1] - b.up, bb[2], bb[3] - b.up]; talkBoxes.push(bb);
      drawTalk(ctx, tx, ty - b.up, b.text, age, b.dur, unit, b.boss, (bb[0] + bb[2]) / 2 - tx);
    }
    ctx.restore();
    if (placing) drawPlacing(now); else { drawMoveBtn(now); drawInfoBtn(now); }
    if (!placing) drawStatBtn();
    if (!placing) drawUltBtns(now);
    fx.drawBanner(ctx, w, h);
    drawArtBanner();
  }
  // 12-19 大字横幅换成美术字图（bn_*，出图提示词：docs/design/2026-12-19-对战大字横幅出图提示词.md）：
  // 美术字弹出来（放大回弹 → 轻轻呼吸 → 淡出），后面一团同色柔光，有插图（植物、Boss）的从字后面探出来，小字放在下面的小木牌上；没出图的照旧写字横幅
  let artBan = null;
  function banner(key, text, sub, color, ms, o = {}) {
    const im = key && sprite(key);
    if (!im) { artBan = null; fx.banner(text, sub, color, ms); return; }
    const hex = /^#[0-9a-f]{6}$/i.test(color) ? color : null;
    const rgb = hex ? [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',') : (color.match(/\d+,\s*\d+,\s*\d+/)?.[0] || '255,214,80');
    artBan = { im, sub: o.sub ?? sub, color, rgb, pic: o.pic || null, life: 0, max: ms + 400 };
  }
  function drawArtBanner() {
    const b = artBan; if (!b) return;
    const t = b.life / b.max;
    const a = t < 0.08 ? t / 0.08 : t > 0.84 ? Math.max(0, (1 - t) / 0.16) : 1;
    const pop = t < 0.1 ? 0.45 + (t / 0.1) * 0.7 : t < 0.2 ? 1.15 - ((t - 0.1) / 0.1) * 0.15 : 1 + 0.012 * Math.sin(b.life / 160);
    const cy = h * 0.4; const iw = Math.min(w * 0.92, h * 1.05, 620) * pop; const ih = iw * (b.im.height / b.im.width);
    ctx.save();
    ctx.globalAlpha = 0.3 * a; ctx.fillStyle = '#120a04'; ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = a; softGlow(w / 2, cy, iw * 0.62, b.rgb, 0.75);
    const pic = b.pic && sprite(b.pic); // 每帧再取：刚种下的植物图可能还没加载好
    if (pic) { // 插图从字后面探出来，比字晚一点点弹
      const pp = Math.min(1, Math.max(0, (t - 0.06) / 0.14)); const ps = ih * 1.25 * (0.6 + 0.4 * pp) * (t < 0.2 ? 1 : 1 + 0.02 * Math.sin(b.life / 200));
      const ph = ps * ((pic.height || pic.width) / pic.width);
      ctx.globalAlpha = a * pp; ctx.drawImage(pic, w / 2 - ps / 2, cy - ih * 0.32 - ph, ps, ph);
    }
    ctx.globalAlpha = a; ctx.drawImage(b.im, w / 2 - iw / 2, cy - ih / 2, iw, ih);
    if (b.sub) {
      const fs = Math.round(Math.max(13, Math.min(20, w * 0.036))); ctx.font = `800 ${fs}px sans-serif`;
      const tw = Math.min(w * 0.9, ctx.measureText(b.sub).width + fs * 1.6); const th = fs * 1.9; const ty = cy + ih * 0.42 + th * 0.2;
      ctx.globalAlpha = a * Math.min(1, Math.max(0, (t - 0.12) / 0.1));
      ctx.fillStyle = 'rgba(40,22,8,.82)'; ctx.strokeStyle = b.color; ctx.lineWidth = 2;
      ctx.beginPath(); roundRect(ctx, w / 2 - tw / 2, ty, tw, th, th / 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.sub, w / 2, ty + th / 2, tw - fs);
    }
    ctx.restore();
  }
  // 柔和的光团（中间亮、边上透明，叠加混合）
  // ---- 怪物词缀 / 技能的样子（正式徽章图出来前：彩色圆 + 一个字；金边词缀、紫边怪物技能、红边 Boss 技能） ----
  let curBend = 0; // 这只怪这一帧上半身弯多少像素（身体、闪光、状态色要用同一个，不然对不上）
  const {
    drawFoeGround, drawFoeStatus, turnTo, turnDip, fastFoe, burrowOf, drawFoeBody, drawElPips, drawFoeBadges, drawDangers, drawPlantSweat,
    drawSleepers, sprOf, glowCache, HALO_S, haloCache, haloOf, glowImg, AW_IN, AW_POP, EL_GLOW, AW_PART, drawAwIntro,
  } = initFoeDraw(BF, spriteOf); // arena-foedraw.js

  // ---- 12-20 觉醒大招：觉醒的植物脚下攒能量（有怪在场时 15 秒满，第一次只要一半），满了自动放：画面一暗、觉醒立绘从左边滑进来喊招式名，然后放大招 ----
  let rangeShow = null; // { i：坑的序号, until }
  const {
    ULT_MS, ults, awEl, awakeAct, drawUltBar, ultBtns, tapUlt, drawUltBtns, drawUltGround, drawUltSum, drawUlts, drawUltCut, awPop, softGlow, crisp, drawKids, rangeCircle, star,
  } = initUlt(BF); // arena-ult.js
  const { skinAct, drawSkinFx, skinLog, skinNow } = initSkin(BF); // arena-skin.js：新皮肤的主题本事

  // ---- 口算炮、阳光冲击的大动画（2026-12-11 孩子反馈：点了以后只闪一下，没感觉） ----
  const {
    CANNON_N, frontFoes, fireCannon, fireSun, volleysAct, drawVolleys,
  } = initCannon(BF); // arena-cannon.js

  // ---- 主循环 ----
  // 游戏内的时钟：暂停时不走，两倍速时走两倍（植物冷却、减速、技能冷却、出怪间隔都按它算）
  let clock = 0;
  // ---- 弹层排队（2026-12-07）：一次只出一个。Boss 登场横幅放完前什么都不弹；之后按 怪物提示 → 知识护盾 → 升级选卡 ----
  // 以前三样各弹各的，Boss 一来同时冒出好几层，孩子连点好几下，还可能叠在选坑上
  let introUntil = 0;
  const shieldQueue = [];
  function nextPopup() {
    if (finished || paused || overlayOpen() || clock < introUntil) return;
    // 12-13：口算炮、阳光冲击正在打（最多等 4 秒）时先不弹：以前答对题、炮还没升起来，升级选卡就盖上来、游戏暂停，
    // 孩子看到的是「答对了没开炮、按钮还在冷却」，以为炮坏了
    if (volleys.some((v) => v.t < 4000)) return;
    if (tipQueue.length) { showFoeTip(); return; }
    while (shieldQueue.length) { const z = shieldQueue.shift(); if (!z.dead && z.shield) { askShield(z); return; } }
    if (pendingPicks) { sfx.levelup(); showPick(); }
  }
  // 走一小步逻辑（两倍速 = 一帧走两步，免得子弹一步跨过怪物）
  function step(ms) {
    nextPopup();
    if (!DEMO) wavesAct(clock);
    if (finished || paused) return;
    plantsAct(clock);
    mvsAct(ms);
    awakeAct(ms);
    skinAct(ms);
    shotsAct(ms);
    mfxAct(ms);
    zombiesAct(ms, clock);
    lootAct(); mapEvAct(); eventAct();
    clock += ms;
    for (const r of rings) r.t += ms;
    for (let i = rings.length - 1; i >= 0; i--) if (rings[i].t > 380) rings.splice(i, 1);
    for (const k of spikes) k.t += ms;
    for (let i = spikes.length - 1; i >= 0; i--) if (spikes[i].t > 360) spikes.splice(i, 1);
    for (const b of beams) b.t += ms;
    for (let i = lasers.length - 1; i >= 0; i--) if ((lasers[i].t += ms) > lasers[i].dur) lasers.splice(i, 1);
    for (let i = arcs.length - 1; i >= 0; i--) if ((arcs[i].t += ms) > arcs[i].dur) arcs.splice(i, 1);
    for (let i = beams.length - 1; i >= 0; i--) if (beams[i].t > 420) beams.splice(i, 1);
    for (const f of puffs) f.t += ms;
    for (let i = puffs.length - 1; i >= 0; i--) if (puffs[i].t > puffs[i].dur) puffs.splice(i, 1);
    for (const g of glows) g.t += ms;
    for (const k of starPops) k.t += ms;
    for (let i = starPops.length - 1; i >= 0; i--) if (starPops[i].t > 300) starPops.splice(i, 1);
    for (let i = glows.length - 1; i >= 0; i--) if (glows[i].t > glows[i].dur) glows.splice(i, 1);
    for (const b of booms) b.t += ms;
    volleysAct(ms);
    for (let i = booms.length - 1; i >= 0; i--) if (booms[i].t > booms[i].dur) booms.splice(i, 1);
    for (const d of dangers) { d.t += ms; if (d.z && !d.z.dead) [d.x, d.y] = zPos(d.z); if (d.t >= d.dur && !d.done) { d.done = true; d.fn(); } }
    for (let i = dangers.length - 1; i >= 0; i--) if (dangers[i].done || dangers[i].who?.dead) dangers.splice(i, 1); // who：跺地的大王，它倒了这一下就不会来，红圈马上收
    for (const f of flames) f.t += ms;
    for (let i = singes.length - 1; i >= 0; i--) { singes[i].t -= ms; if (singes[i].t <= 0) singes.splice(i, 1)[0].fn(); }
    // 12-19 喷火器 / 寒气：开着的每帧从嘴里补火苗（冰晶），朝目标喷，越远越大越淡
    for (const sl of slots) {
      const p = sl.plant; const st = p && p.stream; if (!st) continue;
      if (clock > st.until || (p.sleepUntil && clock < p.sleepUntil)) { p.stream = null; p.stopAt = clock; continue; }
      if (st.zs) { // 喷到为止：挨个朝每只目标喷，火苗飞到怪身上才散（v 和豆子一样快，火到的时候正好掉血）
        const [px, py] = slotXY(sl); const [ox, oy] = mouthOf(p, st); const gk = GIANT_FX[st.gl]; const mx = px + ox; const my = py + oy; st.an = 0;
        if (st.zs.every((z) => z.dead)) st.until = Math.min(st.until, clock + 200); // 都打倒了，别对着空地一直喷
        st.acc = (st.acc || 0) + ms * 0.1;
        for (; st.acc >= 1; st.acc--) {
          st.n = (st.n || 0) + 1; const z = st.zs[st.n % st.zs.length]; if (!z.dead && z.dist > 0) { const [zx, zy] = zPos(z); st.at.set(z, [zx, zy - unit * 0.05]); }
          const to = st.at.get(z); // 打倒了：剩下的火还喷它刚才站的地方
          const d = Math.hypot(to[0] - mx, to[1] - my) + unit * 0.03 + (st.ext || 0); const a = Math.atan2(to[1] - my, to[0] - mx) + (Math.random() - 0.5) * 0.12; const v = unit * JET_V * (0.92 + Math.random() * 0.16);
          jets.push({ x: mx, y: my, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, dur: Math.max(120, d / v), s0: unit * 0.035 * gk, s1: unit * (st.hot === undefined ? 0.12 : 0.13) * gk, rot: Math.random() * 6, reach: true, hot: st.hot, p });
        }
        continue;
      }
      const [px, py] = slotXY(sl); const [ox, oy] = mouthOf(p, st); const mx = px + ox; const my = py + oy;
      if (st.z && !st.z.dead && st.z.dist > 0) { const [zx, zy] = zPos(st.z); st.an = Math.atan2(zy - unit * 0.04 - my, zx - mx); }
      if (st.an == null) continue;
      const ice = st.kind === 'ice'; const fan = st.kind === 'fan'; const gk = GIANT_FX[st.gl || 0];
      st.acc = (st.acc || 0) + ms * (ice ? 0.05 : 0.07);
      for (; st.acc >= 1; st.acc--) {
        const a = st.an + (Math.random() - 0.5) * (ice ? 0.16 : fan ? 0.8 : 0.22); const dur = 360 + Math.random() * 80; const v = st.L * (0.85 + Math.random() * 0.25) / dur;
        jets.push({ x: mx, y: my, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, dur, s0: unit * 0.035 * gk, s1: unit * (ice ? 0.1 : 0.13) * gk, rot: Math.random() * 6, ice, p });
      }
    }
    for (const j of jets) { j.t += ms; if (j.t > 0) { j.x += j.vx * ms; j.y += j.vy * ms; } }
    for (let i = jets.length - 1; i >= 0; i--) if (jets[i].t > jets[i].dur) jets.splice(i, 1);
    for (let i = flames.length - 1; i >= 0; i--) if (flames[i].t > 260) flames.splice(i, 1);
    fx.update(ms);
    if (artBan && (artBan.life += ms) >= artBan.max) artBan = null;
  }
  let last = performance.now();
  let frameErrs = 0; let frameN = 0; let drawMs = 0; let drawN = 0; // drawMs / drawN：画一帧平均几毫秒（测试接口 state.draw 看）
  function frame(now) {
    if (finished) return;
    frameN++;
    // 12-13：先排下一帧，再算这一帧：哪一步出错只丢这一帧（以前出错整个循环停掉，对战卡死不动）
    raf = requestAnimationFrame(frame);
    const realDt = Math.min(80, Math.max(0, now - last)); last = now;
    // 小程序里弹层（选卡、答题、说明）开着时画布本来就不显示、游戏也暂停：不用每秒重画 60 次
    // 12-20 修：连着选两次时（开局加成），刚种下的植物还在从土里钻出来（0.48 秒），这时停画，画布就定在扁扁的小芽上，要等下一株种下才冒出来。还在钻的时候接着画
    if (isMini && paused && !placing && overlayOpen() && !slots.some((s) => s.plant?.sproutAt && Date.now() - s.plant.sproutAt < (s.plant.awake ? AW_IN : 700))) return;
    try {
      // TEMPO（2026-12-09）：整场战斗按 0.8 倍时间走（怪物、子弹、出手、出怪全部一起慢），看起来不再像快进；难度不变，一局长一点
      dtAvg += (realDt - dtAvg) * 0.03; fxK = dtAvg > 34 ? 0.4 : dtAvg > 24 ? 0.7 : 1;
      const slowK = now < hitStopUntil ? 0.03 : now < slowRealUntil ? 0.3 : 1; // 打倒 Boss 的慢动作
      for (let k = 0; k < speed && !paused && !finished; k++) step(realDt * TEMPO * slowK);
      if (paused && slots.some((s) => s.plant?.sproutAt && Date.now() - s.plant.sproutAt < (s.plant.awake ? 2400 : 1200))) fx.update(realDt); // 12-23：刚种下、还在选卡（游戏停着）：溅出来的土和叶子照样散开，不然全停在正中间，像植物身上长了个圆点
      if (finished) { cancelAnimationFrame(raf); return; }
      drawSkill(clock);
      const t0 = performance.now();
      render(now);
      drawMs += performance.now() - t0; drawN++;
    } catch (e) {
      // render 里 save 了没来得及 restore：多 restore 几次退回最底层（resize 里设好的缩放），栈空了再 restore 不会出事
      try { for (let i = 0; i < 16; i++) ctx.restore(); } catch { /* 画布不能用了 */ }
      if (frameErrs++ < 3) console.error('对战这一帧出错', e);
    }
  }

  // ---- 升级 3 选 1 ----
  if (AUTO) window.__autoState = () => ({ clock, paused, started, finished, wave, zombies: zombies.length, queue: queue?.length, breakUntil, kids: kids.length, speed });
  let current = [];
  let placing = null; // { key, sel：选中的坑的序号，没选是 null }
  let moved = null; // 刚种下、还能「挪」的：{ i：坑, key, at：种下的时间 }
  let lpDone = 0;
  let pickBack = false; // 详情是从选卡长按打开的：看完回到原来那几张卡（不重新抽）
  {
    let lpT = 0; let lp0 = null;
    const at = (e) => { const rc = canvas.getBoundingClientRect(); return [e.clientX - rc.left, e.clientY - rc.top - fy0]; };
    canvas.addEventListener('longpress', (e) => { const [x, y] = at(e); if (showPlantInfo(x, y)) e.preventDefault?.(); });
    if (!isMini) {
      canvas.addEventListener('pointerdown', (e) => { lp0 = { x: e.clientX, y: e.clientY }; clearTimeout(lpT); const [x, y] = at(e); lpT = setTimeout(() => { lp0 = null; showPlantInfo(x, y); }, 450); });
      canvas.addEventListener('pointermove', (e) => { if (lp0 && Math.hypot(e.clientX - lp0.x, e.clientY - lp0.y) > 8) { clearTimeout(lpT); lp0 = null; } });
      const stop = () => { clearTimeout(lpT); lp0 = null; };
      canvas.addEventListener('pointerup', stop); canvas.addEventListener('pointercancel', stop); canvas.addEventListener('pointerleave', stop);
    }
  }
  canvas.addEventListener('click', (e) => {
    if (finished) return;
    if (Date.now() - lpDone < 500) return; // 长按看完松手那一下不算点
    const rc = canvas.getBoundingClientRect();
    const px = e.clientX - rc.left; const py = e.clientY - rc.top - fy0;
    if (!placing && started) { const sb = statBtn(); if (Math.hypot(px - sb.x, py - sb.y) <= sb.r * 1.4) { showStats(); return; } }
    if (!placing && started) { const ub = ultBtns().find((b) => Math.hypot(px - b.x, py - b.y) <= b.r * 1.3); if (ub) { tapUlt(ub); return; } } // 12-20 晚：点觉醒头像放大招
    if (!placing && tapLoot(px, py)) return;
    if (!placing) {
      if (tryMove(px, py)) return;
      const ib = infoBtn();
      if (ib && Math.abs(px - ib.x) <= ib.w * 0.7 && Math.abs(py - ib.y) <= ib.r * 1.5) { const s = slots[ib.i]; rangeShow = null; const [hx, hy] = slotXY(s); showPlantInfo(hx, hy); return; }
      const ps0 = unit * 0.16;
      const hit = slots.find((s) => { if (!s.plant) return false; const [x, y] = slotXY(s); return Math.hypot(px - x, py - (y - ps0 * 0.1)) < ps0 * 0.8; });
      // 12-19 夜：点第一下只亮攻击范围（不暂停，头顶出「详情」）；再点同一株或点「详情」才打开详情（以前一点就弹详情，盖住了范围）。长按还是直接看详情
      const tnow = performance.now();
      if (hit && rangeShow?.pick && rangeShow.i === hit.i && tnow < rangeShow.until) { rangeShow = null; const [hx, hy] = slotXY(hit); showPlantInfo(hx, hy); }
      else if (hit) { sfx.tap?.(); rangeShow = { i: hit.i, until: tnow + RANGE_MS, pick: true }; }
      else if (rangeShow?.pick) rangeShow = null;
      return;
    }
    if (placing.sel != null) {
      const b = placeBtns();
      if (Math.hypot(px - b.ok[0], py - b.ok[1]) <= b.r * 1.3) { const { key, sel } = placing; endPlacing(); plantAt(key, sel); return; }
      if (Math.hypot(px - b.no[0], py - b.no[1]) <= b.r * 1.3) { sfx.tap(); placing.sel = null; return; }
    }
    // 点亮着的坑（坑和植物预览之间都算）：先选中，亮出射程和植物预览、下面出 ✗ ✓（第 18 轮改回来）；
    // 再点一次同一个坑也算 ✓。种下以后不再有「挪」
    const ps = unit * 0.16;
    let best = null; let bd = ps * 0.85;
    for (const s of placeSlots()) {
      const [x, y] = slotXY(s); const d = Math.hypot(px - x, py - (y + ps * 0.1));
      if (d < bd) { bd = d; best = s; }
    }
    if (!best) return;
    if (placing.sel === best.i) {
      const { key } = placing;
      endPlacing(); plantAt(key, best.i);
      rangeShow = { i: best.i, until: performance.now() + 2000 };
      return;
    }
    sfx.tap(); placing.sel = best.i;
  });
  let allN = 0; // 每种植物这局选了哪些强化（长按看）、阳光加油选了几次
  const {
    overlayOpen, emptySlots, gardenK, placeSlots, goldOpts, makeOptions, optHtml, showPick, drawPick, startPlacing, endPlacing, placeBtns, drawPlacing,
    dmgList, showStats, chestLine, statBtn, drawStatBtn, showPlantInfo, RANGE_MS, infoBtn, drawInfoBtn, drawMoveBtn, tryMove, giftable, apply,
    applyTrait, upCount, newPlant, plantAt, afterPick,
  } = initPick(BF); // arena-pick.js

  // ---- 开场地图说明弹框（12-20 晚）----
  const INTRO_KEY = () => `gg-bt-intro-${S.currentKid() || ''}`;
  const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const introDue = () => { try { return localStorage.getItem(INTRO_KEY()) !== todayStr(); } catch { return true; } };
  let introSkip = true;
  function introHtml() {
    const row = (ic, t) => `<div style="align-self:stretch;display:flex;align-items:flex-start;gap:8px;padding:7px 10px;border-radius:12px;background:rgba(255,255,255,.62);text-align:left;font-size:14px;line-height:1.45;color:#5c3514"><i style="flex:none;display:flex">${uiIcon(ic, 22)}</i><span>${t}</span></div>`;
    const rows = [
      NP > 1 ? row('zombie', '<b>两路怪物！</b>两条路都要守住') : '',
      MOD.name ? row('map', `<b>${esc(MOD.name)}</b>：${esc(MOD.desc)}`) : '',
      mapEv ? row('spark', esc(mapEv.sub)) : '',
      RULE ? row('star', `<b>今日规则「${esc(RULE.name)}」</b>：${esc(RULE.desc)}`) : '',
    ].join('');
    const box = `display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:6px;border:2px solid #8d5a2b;background:${introSkip ? '#8d5a2b' : '#fffdf3'};color:#fff;font-size:14px;font-weight:900;line-height:1`;
    return `<div class="panel" style="width:min(86vw,340px);display:flex;flex-direction:column;align-items:center;gap:8px;padding:16px 16px 10px">
      <small style="font-size:13px;font-weight:800;color:#8a6a48">今天的地图</small>
      <b style="font-family:var(--game-font);font-weight:400;font-size:28px;line-height:1.1;color:#5c3514">${esc(MAP.name)}</b>
      ${rows}
      <button class="btn block" data-a="introok" style="margin-top:4px">知道了，开打！</button>
      <button data-a="introday" style="display:flex;align-items:center;gap:6px;padding:4px 8px;border:0;background:none;color:#8a6a48;font-size:13px;font-weight:800"><span style="${box}">${introSkip ? '✓' : ''}</span>今天不再弹</button>
    </div>`;
  }
  function showIntro() {
    paused = true;
    overlay.hidden = false; overlay.classList.remove('drawer');
    overlay.innerHTML = introHtml();
    snapField();
  }
  function introOk() {
    sfx.tap();
    try { if (introSkip) localStorage.setItem(INTRO_KEY(), todayStr()); else localStorage.removeItem(INTRO_KEY()); } catch { /* 存不了就下次再弹 */ }
    closeOverlay();
    breakUntil = clock + 800;
    maybeGift();
  }

  // ---- 合作：收下对方送的卡（新植物就选个坑种下；没坑了先开一个；全满了换成「阳光加油」） ----
  function maybeGift() { if (giftQueue.length && started && !finished && !overlayOpen()) showGift(); }
  function showGift() {
    gifting = giftQueue.shift();
    if (!gifting) return;
    paused = true;
    overlay.hidden = false; overlay.classList.remove('drawer');
    overlay.innerHTML = `<div class="panel bt-pick">
      <div class="bt-pick-title">${uiIcon('gift', 24)} ${esc(co.mateName)}送你一张卡！</div>
      <div class="bt-opts one">${optHtml({ ...gifting, i: 'g' })}</div>
      <button class="btn block" data-a="takegift">收下</button>
    </div>`;
  }
  function takeGift() {
    const o = gifting;
    gifting = null;
    if (!o) return;
    sfx.tap();
    if (o.kind === 'new' && PLANTS[o.key]) {
      if (!emptySlots().length) { const s = slots.find((x) => !x.open); if (s) s.open = true; }
      if (emptySlots().length) { giftPlanting = true; startPlacing(o.key); return; }
    }
    if (o.kind === 'slot') { const s = slots.find((x) => !x.open); if (s) s.open = true; else allRate *= 1.15; } else allRate *= 1.15;
    sfx.plant();
    afterGift();
  }
  function afterGift() {
    if (giftQueue.length) { showGift(); return; }
    if (pendingPicks) { showPick(); return; }
    closeOverlay();
  }
  function closeOverlay() { overlay.hidden = true; overlay.innerHTML = ''; overlay.classList.remove('drawer'); snap.hidden = true; snapRetry = 0; paused = false; last = performance.now(); }
  // 小程序里弹层打开时画布不显示（原生层会盖住弹层）：先拍一张战场截图垫在后面，孩子选卡时还看得到局面
  function snapField() {
    if (!isMini || !snap) return;
    let u = '';
    for (const s of slots) if (s.plant) { s.plant.sproutAt = 0; s.plant.awAt = 0; } // 12-23：截图里一律是长好的样子，不会拍到刚冒头的一小点（种完接着弹面板的，arena-pick.js 的 plantAt 会等它钻出来再弹）
    try { render(performance.now()); } catch { /* 先画一帧：刚种下的植物也拍进去 */ }
    try { u = canvas.toDataURL('image/jpeg', 0.6); } catch { u = ''; }
    if (!u || u.length < 64) return;
    snap.src = snapUrl(u); snap.hidden = false;
    // 图还没加载完：过一会儿再拍一次（最多补拍 10 次）
    if (!fieldReady() && (snapRetry = (snapRetry || 0) + 1) <= 10) setTimeout(() => { if (!finished && !snap.hidden && overlayOpen()) snapField(); }, 300);
  }
  let snapRetry = 0;

  // 12-16 选卡时长按卡片看植物详情（小程序：页面发的 longpress；网页：按住 0.45 秒不动）
  {
    const optKey = (el) => { const b = el?.closest?.('.bt-opt'); const o = b && b.dataset.i != null ? current[Number(b.dataset.i)] : null; return o?.key || null; };
    const openInfo = (k) => { if (!k || finished) return false; lpDone = Date.now(); sfx.tap?.(); return showPlantInfo(0, 0, k); };
    overlay.addEventListener('longpress', (e) => { if (openInfo(optKey(e.target))) e.preventDefault?.(); });
    if (!isMini) {
      let t = 0; let p0 = null;
      overlay.addEventListener('pointerdown', (e) => { const k = optKey(e.target); clearTimeout(t); if (!k) return; p0 = { x: e.clientX, y: e.clientY }; t = setTimeout(() => { p0 = null; openInfo(k); }, 450); });
      overlay.addEventListener('pointermove', (e) => { if (p0 && Math.hypot(e.clientX - p0.x, e.clientY - p0.y) > 8) { clearTimeout(t); p0 = null; } });
      const stop = () => { clearTimeout(t); p0 = null; };
      overlay.addEventListener('pointerup', stop); overlay.addEventListener('pointercancel', stop); overlay.addEventListener('pointerleave', stop);
      overlay.addEventListener('contextmenu', (e) => { if (optKey(e.target)) e.preventDefault(); }); // 手机浏览器长按不弹菜单
    }
  }
  overlay.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (Date.now() - lpDone < 500) return; // 长按看详情松手那一下不算点（不然直接选了这张卡）
    if (b.dataset.a === 'refresh') { refreshLeft--; sfx.tap(); showPick(); return; }
    if (b.dataset.a === 'ok') { cleanup(); return; }
    if (b.dataset.a === 'open') { openResultChest(); return; }
    if (b.dataset.a === 'next') { sfx.tap(); showResultStep(); return; }
    if (b.dataset.a === 'pmove') { // 12-17 中途挪植物：拔出来重新选坑（派出去的小坚果收回，强化跟着植物种类走，不丢）
      const sl = slots[Number(b.dataset.slot)]; const pl = sl?.plant; if (!pl || movesLeft <= 0) return;
      movesLeft--; faHit('pmove');
      for (let i = kids.length - 1; i >= 0; i--) if (kids[i].p === pl) kids.splice(i, 1);
      sl.plant = null; moved = null; sfx.tap(); closeOverlay(); pendingPicks++; startPlacing(pl.key);
      return;
    }
    if (b.dataset.a === 'foeok') { sfx.tap(); if (pickBack) { pickBack = false; drawPick(); return; } closeOverlay(); return; }
    if (b.dataset.a === 'again') { cleanup(); openBattle(); return; }
    if (b.dataset.a === 'tip') { cleanup(); if (b.dataset.go === 'deck') openBattle(); else openCard(b.dataset.go, { tab: 'up' }); return; } // 输了的那句建议：直接过去
    if (b.dataset.gift != null) {
      const o = current[Number(b.dataset.gift)];
      if (!o || !giftable(o)) return;
      giftsLeft--;
      link.op({ t: 'gift', o: { kind: o.kind, key: o.key || '' } });
      link.tick();
      sfx.coin();
      setCue(`送给${co.mateName}了`, 'small');
      setTimeout(() => { if (!finished && !cue.classList.contains('warn')) setCue(''); }, 1500);
      afterPick();
      return;
    }
    if (b.dataset.a === 'takegift' || b.dataset.i === 'g') { takeGift(); return; }
    if (b.dataset.a === 'introok') { introOk(); return; }
    if (b.dataset.a === 'introday') { sfx.tap(); introSkip = !introSkip; overlay.innerHTML = introHtml(); return; }
    if (b.dataset.i != null) {
      const o = current[Number(b.dataset.i)];
      if (!o) return;
      sfx.tap();
      if (o.fork) forkNext = false;
      if (o.kind === 'new') startPlacing(o.key); else apply(o);
    }
  });
  let pickKey = null;
  $('#bt-repick').onclick = () => { if (!placing || giftPlanting) return; sfx.tap(); endPlacing(); showPick(); };

  // ---- 按钮 ----
  $('#bt-speed').onclick = () => { speed = speed === 1 ? 2 : 1; $('#bt-speed-n').textContent = `×${speed}`; $('#bt-speed').classList.toggle('on', speed > 1); sfx.tap(); };
  $('#bt-skill').onclick = () => {
    if (paused || !started || clock < skillReady) return;
    skillReady = clock + SKILL_CD;
    fireSun(30 + wave * 10);
    sfx.sun();
  };
  BF.waterBar = (on) => { $('#bt-water').hidden = on || !hasWater; }; BF.waterBar(false);
  $('#bt-water').onclick = () => { if (paused || !started || finished || waterUsed) return; if (!zombies.some((z) => !z.dead && seen(z))) { sfx.tap(); return; } washBack(); };
  $('#bt-calc').onclick = async () => {
    if (paused || !started || finished || clock < calcReady) return;
    paused = true; sfx.tap();
    const resume = () => { paused = overlayOpen(); last = performance.now(); };
    let q;
    try { q = await gameSprintQ(); } catch { resume(); toast('题目没加载出来', '', { action: '再试一次', onAction: () => $('#bt-calc').click(), ms: 6000 }); return; }
    runQuiz([q], { title: '口算炮台：算对就开炮', onDone: (r) => {
      if (finished) return;
      if (r.correct >= 1) {
        calcStreak = Math.min(CALC.maxStreak, calcStreak + 1); calcHitN++;
        calcReady = clock + CALC.cdHit; calcCd = CALC.cdHit;
        const k = 1 + CALC.perStreak * (calcStreak - 1);
        // 大炮打最前面（走得最远）的几只：2 发起，连对一次多 1 发（最多 4 发）；小怪按血量的一半打，Boss 按 12%
        // 前面的怪物不够几发：剩下的炮弹再打最前面那只
        // 12-13：屏幕上没有怪也照样升炮开火（炮弹落在路上炸开，不伤人）；飞的途中来了怪，后面的炮弹改打它
        const front = frontFoes();
        const n = Math.min(CANNON_N, Math.max(2, 1 + calcStreak));
        fireCannon(Array.from({ length: n }, (_, i) => (front.length ? front[i % front.length] : null)), k);
        sfx.win?.();
        if (calcStreak > 1) banner('bn_combo', `口算连对 ×${calcStreak}`, '炮弹越来越疼', '#ffb74d', 1000, { sub: `×${calcStreak} · 炮弹越来越疼` });
      } else if (!r.quit) {
        calcStreak = 0; calcReady = clock + CALC.cdMiss; calcCd = CALC.cdMiss;
        toast('算错了，炮台冷却 20 秒');
      }
      resume();
    } });
  };
  $('#bt-quit').onclick = async () => {
    if (finished) return;
    if (DEMO) { cleanup(); onEnd?.(); return; }
    if (!started) {
      if (link) { link.op({ t: 'quit' }); link.flush().finally(() => link.stop()); }
      cleanup();
      return;
    }
    const was = paused; paused = true;
    const ok = await confirmBox({ title: '现在退出吗？', body: `退出也算打过这一局，按已经守住的 ${cleared} 波给奖励。${coopOn() ? `${esc(co.mateName)}会接着自己守。` : ''}`, ok: '退出', cancel: '接着打' });
    if (ok) { if (link) link.op({ t: 'quit' }); endBattle(false, { quit: true }); } else { paused = was; last = performance.now(); }
  };

  // ---- 结束 ----
  const {
    endBattle, showResultStep, openResultChest, cleanup,
  } = initEnd(BF); // arena-end.js

  // ---- 合作：每秒和对方同步一次 ----
  function coopState(r, log) {
    if (finished) return;
    if (coopOn()) {
      // 心：服务器上的 - 自己还在路上的
      const want = Math.max(0, Math.min(HEARTS, r.hearts - link.pending('hurt') + link.pending('heal')));
      if (want !== hearts) { hearts = want; drawHearts(); }
      if ((r.status === 'end' && r.why === 'lost') || hearts <= 0) { endBattle(false); return; }
      if (r.status === 'end' && r.why !== 'done') { goSolo('left'); return; }
      // Boss：两边打的伤害加起来；对方那边 Boss 冲进家了，这边的也一起走（不给经验）
      for (const z of zombies) {
        if (!z.coopW || z.dead) continue;
        const b = r.boss?.[z.coopW];
        if (b?.gone && b.gone !== link.kid) {
          z.dead = true;
          setCue('Boss 冲进家里了！', 'warn');
          setTimeout(() => { if (!finished && cue.classList.contains('warn')) setCue(''); }, 1800);
          continue;
        }
        z.hp = z.maxHp - (myBossDmg[z.coopW] || 0) - mateBossDmg(z.coopW);
        if (z.hp <= 0) kill(z);
      }
    }
    // 对方送来的卡
    for (const e of log) {
      if (e.t !== 'gift') continue;
      giftQueue.push(e.o);
      sfx.coin();
    }
    maybeGift();
    // 对方快守不住了：提醒一下可以送卡（20 秒最多一次）
    const mm = link.mateInfo?.me || {};
    if (coopOn() && giftsLeft > 0 && (mm.danger || 0) >= 2 && clock - dangerWarned > 20000) {
      dangerWarned = clock;
      setCue(`${co.mateName}那边快守不住了！升级时可以送卡给他`, 'small');
      setTimeout(() => { if (!finished && !cue.classList.contains('warn')) setCue(''); }, 2500);
    }
    // 对方退出了 / 30 秒没消息：这一局变成自己守
    if (coopOn() && (link.mateInfo?.left || link.mateLag > 30000)) goSolo(link.mateInfo?.left ? 'left' : 'lost');
    drawMate();
  }
  function coopFail(err) {
    if (finished || !coopOn()) return;
    if (err?.status === 404 || Date.now() - link.lastOk > 30000) goSolo('net');
    drawMate();
  }
  function goSolo(why) {
    if (coopSolo || finished) return;
    coopSolo = true;
    // 正在打的 Boss 改回单人的血量
    for (const z of zombies) {
      if (!z.coopW || z.dead) continue;
      z.maxHp = Math.round(z.maxHp / BATTLE.coopBossHp);
      z.hp = Math.min(z.hp, z.maxHp - (myBossDmg[z.coopW] || 0));
      if (z.hp <= 0) kill(z);
    }
    setWaiting('');
    setCue(why === 'left' ? `${co.mateName}先退出了，你接着守` : `连不上${co.mateName}了，这一局你自己守`, 'warn');
    setTimeout(() => { if (!finished && cue.classList.contains('warn')) setCue(''); }, 2600);
    drawMate();
  }
  // 顶栏上对方的小卡片：打到第几波、还剩几只、在不在选卡、掉线没有
  let mateTxt = ''; let mateCls = '';
  function drawMate() {
    if (!co) return;
    const mi = link.mateInfo;
    const m = mi?.me || {};
    let txt; let cls = '';
    if (coopSolo) { txt = mi?.left ? '已经退出' : '掉线了'; cls = 'off'; }
    else if (!mi) txt = '连接中…';
    else if (link.mateLag > 10000) { txt = '等一下…'; cls = 'off'; }
    else if (mi.done) txt = mi.done.won ? '守住了！' : '结束了';
    else if (!m.started) txt = '在种植物';
    else if (m.picking) txt = `第 ${m.wave} 波 · 在选卡`;
    else if (m.wave > m.cleared) txt = m.left ? `第 ${m.wave} 波 · 还剩 ${m.left} 只` : `第 ${m.wave} 波`;
    else txt = m.cleared ? `守住第 ${m.cleared} 波` : '种好了';
    if (!cls && (m.danger || 0) >= 2) { cls = 'danger'; txt = `快守不住了！还剩 ${m.left} 只`; }
    if (txt !== mateTxt) { mateTxt = txt; $('#bt-mate-s').textContent = txt; }
    if (cls !== mateCls) { mateCls = cls; $('#bt-mate').className = `bt-mate ${cls}`; }
  }
  if (link) {
    link.getMe = () => ({
      wave, cleared, started, level, picking: overlayOpen(),
      left: queue.length + zombies.filter((z) => !z.dead).length,
      danger: zombies.filter((z) => !z.dead && z.dist > lenOf(z) * 0.72).length,
    });
    link.onState = coopState;
    link.onFail = coopFail;
    link.start();
  }

  drawHearts(); drawWave(); drawXp();
  raf = requestAnimationFrame(frame);
  // 开局：先选卡种第一株。小程序里选卡面板后面垫的是战场截图：等底图、坑的图加载好再拍（12-11：第一次进来截图里坑还是深色椭圆）
  // 12-18：卡组植物的图也等一等（加载页盖着，进度条照着走；以前选卡时植物图还在一张张冒出来）；加载失败的不等
  const need = [bgName, 'slot_empty', '/sprites/icons/ui_star_gold.webp', '/sprites/icons/ui_close.webp', '/sprites/ui/lv_check_v2.webp', ...deck.map(spriteOf).filter(Boolean), ...(fitting ? [sampleArt(fitting, true), `fx_${fitting.key}_shot`] : []), ...deck.flatMap(awPics), ...(fx0 > 0 ? [sideName] : [])];
  const fieldReady = () => need.slice(0, 3).every((n) => sprite(n)) && !(fx0 > 0 && !spriteDone(sideName));
  // 12-22 试放大招（卡片「觉醒」页点进来）：种上觉醒的它，路上摆一排怪，自己放一次；底栏换成「再放一次」「看完了」。不算局、不记成绩
  let demoAt = 0;
  let sampleTimer;
  const demoGo = () => {
    if (finished || ults.length || performance.now() < demoAt) return; demoAt = performance.now() + 1500;
    const s = slots.find((q) => q.plant); if (!s) return; const p = s.plant; const [px, py] = slotXY(s);
    for (const z of zombies) { z.dead = true; z.fall = 1; }
    const c = []; paths.forEach((pp, pi) => { for (let q = unit * 0.1; q < pp.len * 0.95; q += unit * 0.02) { const [x, y] = posAt(q, pi); const r = Math.hypot(x - px, y - py); if (r < unit * 0.5 && r > unit * 0.1) c.push([q, pi]); } });
    const n = Math.min(10, c.length); const hp = statOf(p).dmg * 16;
    for (let i = 0; i < n; i++) { const n0 = zombies.length; spawn(['normal', 'cone', 'normal', 'bucket'][i % 4]); const z = zombies[n0]; if (!z) break; [z.dist, z.pi] = c[Math.floor(((i + 0.5) / n) * c.length)]; z._zp = null; z.pinned = true; z.hp = z.maxHp = hp * (i % 4 === 3 ? 2.2 : 1); }
    if (fitting) {
      saidK.delete('sk:' + DEMO);
      clearTimeout(sampleTimer);
      sampleTimer = setTimeout(() => { if (!finished) skinNow(); }, 1600);
      return;
    }
    setTimeout(() => { if (!finished) { p.ult = ULT_MS; p.ultQ = true; } }, 900);
  };
  const demoStart = () => {
    const c = slots.map((s) => [s, slotXY(s)]).sort((a, b) => Math.hypot(a[1][0] - w / 2, a[1][1] - h * 0.5) - Math.hypot(b[1][0] - w / 2, b[1][1] - h * 0.5))[0][0];
    c.open = true; c.plant = newPlant(DEMO, c);
    if (fitting) plantSay(c.plant, 'in');
    else c.plant.awAt = Date.now() + 300;
    const bar = root.querySelector('.bt-bar'); for (const el of [...bar.children]) el.style.display = 'none';
    const b = document.createElement('div'); b.className = 'bt-demo'; b.innerHTML = '<button class="btn sun" id="bt-again">再放一次</button><button class="btn green" id="bt-seen">看完了</button>'; bar.append(b);
    b.addEventListener('click', (e) => { const t = e.target.closest('button'); if (!t) return; sfx.tap(); if (t.id === 'bt-again') demoGo(); else $('#bt-quit').onclick(); });
    $('.bt-tname').textContent = fitting ? fitting.name : '试放大招'; $('#bt-hearts').hidden = true; $('#bt-wave').textContent = fitting ? fitting.skill : `${PLANTS[DEMO].name}：${ultName(DEMO)}`;
    started = true; paused = false; last = performance.now(); sampleTimer = setTimeout(demoGo, 900);
  };
  const firstPick = (n = 0) => {
    if (finished) { reveal(); return; }
    const got = need.filter(spriteDone).length; progress?.(0.3 + 0.6 * (got / need.length));
    if (!((fieldReady() && got === need.length && measured) || n >= 40)) { setTimeout(() => firstPick(n + 1), 120); return; }
    progress?.(0.95);
    try { render(performance.now()); } catch { /* 先画一帧再拍、再揭开 */ }
    if (DEMO) demoStart(); else showPick();
    // 小程序：截图是新写的图片文件，给它一点时间解码，免得弹框一关先露出空白
    setTimeout(reveal, isMini ? 300 : 30);
  };
  setTimeout(() => firstPick(), 300);

  // 测试模式下给自动测试用的钩子（?nosync）
  // 测试用（?nosync）：__battle.spawn('pole') 出一只指定的怪，look / skill / affix 可以改；__battle.foe(i) 看它这一帧的动作状态
  if (/[?&]nosync/.test(location.search)) window.__battleTest = {
    paths() { return paths.map((q) => q.pts.map(([x, y]) => [Math.round(x), Math.round(y)])); }, // 12-17 查路线点对不对得上底图
    bolt(x, y, t = 60, fat = false) { skyBolts.length = 0; skyBolts.push({ x, y, t, dur: 420, w: unit * 0.1, big: fat, fat, fn: () => {} }); }, // 12-19 截天雷某一刻（再调 __battle.draw()）
    // 12-19 测特效：在第 i 个坑的植物射程里摆 n 只怪（钉住不走），方便截打中的那一帧
    pin(i, type = 'bucket', n = 3, gap = 3, side = 0) { // side：只放右边（1）/ 左边（-1），看转身用
      const sl = slots[i]; if (!sl) return 0; const [px, py] = slotXY(sl); const out = [];
      for (let pi = 0; pi < paths.length; pi++) for (let d = 0; d < paths[pi].len; d += unit * 0.02) { const [x, y] = posAt(d, pi); const r = Math.hypot(x - px, y - py); if (r < runit * 0.3 && r > runit * 0.08 && (!side || (x - px) * side > unit * 0.1)) out.push([d, pi, r]); }
      out.sort((a, b) => Math.abs(a[2] - runit * 0.2) - Math.abs(b[2] - runit * 0.2));
      for (let k = 0; k < n && out.length; k++) { const [d, pi] = gap < 1 ? [Math.max(0, out[0][0] - k * gap * unit), out[0][1]] : out[Math.min(out.length - 1, k * gap)]; /* gap < 1：沿路每只隔 gap 个 unit */ const n0 = zombies.length; spawn(type); const z = zombies[n0]; if (!z) break; z.pi = pi; z.dist = d; z._zp = null; z.pinned = true; z.hp = z.maxHp = z.maxHp * 50; }
      return n;
    },
    fa() { return { ...faN }; },
    ban(k, text = '', sub = '', color = '#ffd23f') { banner(k, text, sub, color, 1600); return !!sprite(k); }, // 12-19 测横幅美术字
    rfx() { return { meteor: meteors.map((m) => Math.round(m.t)), missile: missiles.length, sprout: sprouts.map((o) => Math.round(o.t)) }; }, // 12-18 抓流星、追踪弹、竹笋那一帧
    loot(fx, fy) { if (fx != null) dropLoot(fx * w, fy * h, true); return loot.map((o) => [Math.round(o.x), Math.round(o.y)]); }, // 12-17 宝箱
    tapLoot(px, py) { return tapLoot(px, py); },
    weak() { return zombies.filter((z) => bossWeak(z)).length; }, // 12-17 每种花的本事放了几次
    heal() { hearts = HEARTS; drawHearts(); return hearts; },
    hearts(n) { hearts = n; drawHearts(); return hearts; },
    apple() { return { used: appleUsed, ok: appleGuard(), n: slots.filter((q) => q.plant?.key === 'peace_apple').length }; }, // 平安果护家 // 12-17 测植物冒汗
    dims() { return { unit: Math.round(unit), w: Math.round(w), h: Math.round(h), fw: Math.round(fw), fx0: Math.round(fx0), side: sideIn }; },
    zzz(i, kind = 'ice') { sleepPlant(slots[i], 2000, kind); return !!(slots[i].plant && clock < (slots[i].plant.sleepUntil || 0)); }, // 12-17 测试：让第 i 个坑的植物被冻住（看花瓣守护） // 12-17 测试：心补满（摆拍时多放了怪，别输掉）
    dead() { return zombies.filter((z) => z.dead).map((z) => ({ g: z.goldAt ? Math.round(clock - z.goldAt) : null, b: !!z.goldBroke, f: +z.fall.toFixed(2), xy: zPos(z).map((v) => Math.round(v)) })); },
    slots() { return slots.map((q) => { const [x, y] = slotXY(q); return { x: +(x / unit).toFixed(2), y: +(y / unit).toFixed(2), k: q.plant?.key || '', open: !!q.open }; }); },
    trait(key, tk, n = 1) { for (let i = 0; i < n; i++) applyTrait(key, tk); return runTr[key]; }, // 12-17 直接练特技
    burn(ms = 6000, ice = 0) { let n = 0; for (const z of zombies) if (!z.dead) { n++; if (ice && n % 2) { z.stunUntil = z.frozeUntil = clock + ms; } else z.dot = { dps: 3, until: clock + ms, p: slots.find((q) => q.plant)?.plant || null, fire: true }; } return n; }, // 12-16：点着 / 冻住场上的怪（看会不会闪）
    light(ms = 4000) { for (const z of zombies) if (!z.dead) { z.litUntil = clock + ms; z.vulnK = 0.15; z.vulnUntil = clock + ms; } return zombies.length; }, // 12-16：把场上的怪都照亮（看小灯笼）
    skin3(now) { if (now) skinNow(); return skinLog(); }, // 12-26 新皮肤的主题本事：放了几次、多打了多少；传 true 马上放
    talks() { return talks.map((b) => (b.mob ? 'm:' : '') + b.text); },
    spawn(type, o = {}) { const n0 = zombies.length; spawn(type); const z = zombies.length > n0 ? zombies[zombies.length - 1] : null; if (z && o.look) { z.look = o.look; z.skill = MOB_SKILL_OF[o.look] || null; z.trait = MOB_TRAIT_OF[o.look] || null; z.skT = 0; for (const a of MOB_AFFIX_OF[o.look] || []) if (!z.affix.includes(a)) z.affix.push(a); } if (z && o.skill) { z.skill = o.skill; z.skT = 0; } if (z && o.affix) z.affix = o.affix; if (z && o.arch) initFeel(z, o.arch); return !!z; },
    // 12-16 摆拍：活着的怪物挪到第 i 个坑旁边那段路上，几乎不动（看打法用）
    park(i, gap = 0.03, off = 0) { const [sx, sy] = slotXY(slots[i]); const zs = zombies.filter((z) => !z.dead); if (!zs.length) return 0; const L = lenOf(zs[0]); let best = 0; let bd = 1e9; for (let d = 0; d <= L; d += L / 300) { const [x, y] = posAt(d, zs[0].pi || 0); const e = Math.hypot(x - sx, y - sy); if (e < bd) { bd = e; best = d; } } zs.forEach((z, k) => { z.dist = Math.max(1, best + (off + (k - (zs.length - 1) / 2) * gap) * L); z.skill = null; z.trait = null; z.guardUntil = 0; z.ab = 0; }); return zs.length; },
    gl() { return [charges.length, vortexes.length, orbStars.length, shots.filter((s) => s.tracer || s.arrow || s.nova).length, lasers.length, shots.length, zombies.filter((z) => !z.dead && z.spore && clock < z.spore.until).length]; }, // 12-19 第 2 轮：光系新打法在场几个
    fxn() { return { ride: zombies.filter((z) => !z.dead && z.vault?.ride).map((z) => z.vault.ride.k).join(','), lens: slots.filter((q) => q.plant?.lens).length, thunder: [skyBolts.length, alarms.length, spears.length, slots.filter((q) => q.plant?.tesla).length, orbs.filter((o) => o.bird).length, gears.filter((g) => g.zap).length].join(','), jets: jets.length, streams: slots.filter((q) => q.plant?.stream).length, vault: zombies.filter((z) => !z.dead && z.vault).length, stun: zombies.filter((z) => !z.dead && clock < (z.stunUntil || 0) - 300).length, small: shots.filter((q) => q.small && q.t >= 0).length, warn: dangers.length, line: flames.filter((f) => f.line).length, meteors: meteors.length, feathers: feathers.length, missiles: missiles.length, sprouts: sprouts.length, orbs: orbs.length, whirls: whirls.length, gears: gears.length, rolls: rolls.filter((o) => o.t > 350).length, kids: kids.filter((k) => !k.gone).map((k) => k.st || '-').join(','), bub: zombies.filter((z) => !z.dead && clock < (z.bubbleUntil || 0)).length, ice: zombies.filter((z) => !z.dead && clock < (z.frozeUntil || 0)).length, bolt: mfx.filter((m) => m.kind === 'bolt').length, lasers: lasers.length, arcs: arcs.length, zones: zones.map((z) => z.kind).join(',') }; },
    bossOnly() { for (const z of zombies) if (!z.boss && !z.dead) { z.hp = 0; z.dead = true; z.fall = 1; } }, // 只留大王（boss-face.mjs 用）
    wipe() { let n = 0; for (const z of zombies) if (!z.dead) { z.hp = 0; z.dead = true; z.fall = 1; n++; } return n; },
    awake(i) { const q = slots[i]; if (q?.plant) { q.plant.awake = true; q.plant.awAt = Date.now(); q.plant.awPop = false; } return !!q?.plant; },
    mvOff(v) { mvOff = !!v; },
    chests() { return { ...chestN }; },
    loot2(fx2, fy2, tier) { dropLoot(fx2 * w, fy2 * h, true, tier); return loot.map((o) => o.tier); },
    mvs() { return mvs.map((m) => `${m.type}:${Math.round(m.x)},${Math.round(m.y)},t${Math.round(m.t)},h${m.hit.size}`); },
    ultNow() { const u = ults[0]; return u ? { key: u.key, t: Math.round(u.t), dur: u.dur, own: !!u.k, total: Math.round(u.total), d: u.dmg } : null; }, // 正在放的大招（bg-ults.mjs 用）
    ult(i) { const q = slots[i]; if (q?.plant) { q.plant.ult = ULT_MS; q.plant.ultQ = true; } return ults.length; }, // 攒满并当作点了头像
    ultFill(i) { const q = slots[i]; if (q?.plant) q.plant.ult = ULT_MS; return 1; }, ultBtns: () => ultBtns().map((b) => [Math.round(b.x), Math.round(b.y + fy0), b.r]), // 12-20 测试：让第 i 个坑的植物算觉醒（看觉醒特效）
    pow(k = 10) { for (const q of slots) if (q.plant) q.plant.power *= k; }, // 12-20 测试：场上植物战力 ×k（模拟高等级的卡）
    kshield() { let n = 0; for (const z of zombies) if (!z.dead) { z.shield = true; n++; } return n; }, // 12-20 测试：给场上的怪都套知识护盾
    tough(k = 20) { let n = 0; for (const z of zombies) if (!z.dead) { z.hp *= k; z.maxHp *= k; n++; } return n; },
    foe(i) { const z = zombies.filter((q) => !q.dead)[i]; return z && { type: z.type, look: z.look, face: z.faceS, vault: !!z.vault, vaulted: !!z.vaulted, bur: +burrowOf(z).toFixed(2), fast: fastFoe(z), rush: clock < (z.rushUntil || 0), warn: !!z.warnUntil, d: Math.round(z.dist) }; },
    vault(i) { const z = zombies.filter((q) => !q.dead && q.type === 'pole' && !q.vaulted)[i || 0]; if (!z) return false; z.vaulted = true; z.vault = { t0: clock, d0: z.dist, d1: z.dist + unit * NUT_KID.reach * 2.5 }; return true; },
    plants() { return slots.filter((q) => q.plant).map((q) => ({ k: q.plant.key, aim: q.plant.aimDir, face: q.plant.faceS, pfs: q.plant.pfs, d: Math.round(q.plant.dmgDone || 0), ak: [...(q.plant.auraKinds || [])].join('+'), atk: q.plant.atkN })); },
    levelUp() { pendingPicks++; },
    plain() { allRate = 1; pendingPicks = 0; shieldQueue.length = 0; for (const z of zombies) z.shield = false; }, // 量伤害用：每一帧叫一次，升级选卡、知识护盾都不弹，大家底子一样
    calcNow() { calcReady = 0; },
    wash() { return hasWater ? washBack() : -1; }, // 花园喷泉
    volleys() { return volleys.map((v) => ({ kind: v.kind, t: Math.round(v.t), shells: (v.shells || v.bombs || []).filter(Boolean).length, of: v.targets?.length })); },
    fire(n = 3) { const f = frontFoes(); fireCannon(Array.from({ length: n }, (_, i) => (f.length ? f[i % f.length] : null)), 1); return CSK; }, // 直接开一炮（看皮肤）
    foes() { return zombies.filter((q) => !q.dead).map((z) => ({ look: z.look, sk: z.skill, tr: z.trait, hp: Math.round(z.hp), max: z.maxHp, d: Math.round(z.dist), y: +(zPos(z)[1] / unit).toFixed(2), inn: !!z.inn, hide: hiddenFoe(z), stone: clock < (z.stoneUntil || 0), shell: clock < (z.shellUntil || 0), cocoon: clock < (z.cocoonUntil || 0), fly: z.fly, sz: +(z.sz || 1).toFixed(2), ab: z.ab || 0, k: +traitK(z).toFixed(2) })); },
    foes2() { return zombies.filter((z) => !z.boss).map((z) => zPos(z)); }, // 2027-01-01 每只怪站在哪（foe-look.mjs 跟着拍）
    grounds() { return grounds.length; },
    kidsGears() { return { gears: gears.map((g) => g.img), kids: kids.filter((k) => !k.gone).map((k) => k.st + (k.rage ? '!' : '')) }; },
    auras() { return slots.filter((q) => q.plant?.role.support).map((q) => { const r = auraOf(q.plant); const [x, y] = slotXY(q); return { k: q.plant.key, r: +(r / unit).toFixed(2), old: +((q.plant.role.aura || q.plant.role.range) * modOf(q.plant.key).range).toFixed(2), cover: slots.filter((o) => o !== q && Math.hypot(slotXY(o)[0] - x, slotXY(o)[1] - y) <= r).length }; }); },
    giant(key, n) { modOf(key).giant = n; return [GIANT_K, GIANT_GROW[n]]; }, // 12-19 测巨大化大小
    ultInfo() { return ults.map((u) => ({ k: u.key, t: Math.round(u.t), sum: !!u.sumAt, total: Math.round(u.total), d: Math.round(u.total / Math.max(1, u.dmg)) })); }, // 12-22 大招打了多少、折合几下普攻
    walkIn(i, type = 'bucket') { const sl = slots[i]; if (!sl?.plant) return 0; const [px, py] = slotXY(sl); const R = statOf(sl.plant).range; for (let pi = 0; pi < paths.length; pi++) for (let d = unit * 0.05; d < paths[pi].len; d += unit * 0.005) { const [x, y] = posAt(d, pi); const q = Math.hypot(x - px, y - py) - R; if (q > unit * 0.1 || q < unit * 0.08) continue; const n0 = zombies.length; spawn(type); const z = zombies[n0]; if (!z) return 0; z.pi = pi; z.dist = d; z._zp = null; z.inn = 1; if (!coming(z, px, py)) { z.dead = true; z.fall = 1; continue; } z.hp = z.maxHp = z.maxHp * 50; return 1; } return 0; }, // 2027-01-01 放一只怪在射程外一点点，让它自己走进来（看蓄力、转身）
    hold() { let n = 0; for (const z of zombies) if (!z.dead && z.pinned) { z.hold = z.dist; n++; } return n; }, // 12-26 钉住的怪推走也回原位（量伤害用）
    put(i, key) { const s = slots[i]; if (!s) return false; s.open = true; s.plant = newPlant(key, s); return true; },
    sleeping() { return slots.filter((q) => q.plant && clock < (q.plant.sleepUntil || 0)).map((q) => q.plant.sleepKind); },
    st() { return { paused, overlay: overlayOpen(), calcReady: Math.round(calcReady), clock: Math.round(clock), picks: pendingPicks, foes: zombies.filter((z) => !z.dead).length }; },
  };
  if (/[?&]nosync/.test(location.search)) window.__battle = { get state() { return { clock: Math.round(clock), frames: frameN, draw: drawN ? +(drawMs / drawN).toFixed(2) : 0, drawT: Math.round(drawMs), drawN, kids: kids.filter((k) => !k.gone).map((k) => ({ hp: Math.round(k.hp), max: Math.round(k.max), d: Math.round(k.dist / paths[k.pi].len * 100) })), slept: slots.filter((s) => s.plant && (s.plant.sleepUntil || 0) > clock).length, map: mapKey, paths: NP, placing: placing?.key || '', fxn: rings.length + spikes.length + puffs.length, shots: shots.filter((x) => x.fired && x.trail?.length > 4).length, zig: beams.filter((x) => x.zig).length, wave, cleared, hearts, level, xp, lead: +Math.max(0, ...zombies.filter((z) => !z.dead && z.dist > 0).map((z) => z.dist / lenOf(z))).toFixed(2), pendingPicks, paused, started, finished, zombies: zombies.length, plants: slots.filter((s) => s.plant).map((s) => s.plant.key), foes: zombies.filter((z) => !z.dead).map((z) => { const [x, y] = zPos(z); const r = canvas.getBoundingClientRect(); return { x: Math.round(r.left + x * r.width / w), y: Math.round(r.top + fy0 + y), affix: z.affix, skill: z.skill || '', elite: !!z.elite, boss: z.boss, lit: clock < (z.litUntil || 0), hp: Math.round(z.hp), max: z.maxHp }; }), coop: co ? { solo: coopSolo, gifts: giftsLeft, queue: giftQueue.length, gifting: !!gifting, wait: waitTxt, bosses: zombies.filter((z) => z.boss && !z.dead).map((z) => [z.hp, z.maxHp]) } : null }; }, pick: (i = 0) => overlay.querySelector(`[data-i="${i}"]`)?.click(), tick: () => link?.tick(), slot: (n = 0) => { const es = placeSlots(); if (!placing || !es.length) return; const { key } = placing; const sel = es[n % es.length].i; endPlacing(); plantAt(key, sel); }, setSpeed: (n) => { speed = n; }, hold: (v) => { paused = v; }, fire: (k) => { const f = frontFoes(); if (k === 'sun') fireSun(1); else if (f.length) fireCannon([0, 1, 2].map((i) => f[i % f.length]), 0.01); return f.length; }, spread: () => zombies.filter((o) => !o.dead && o.dist > 0 && !o.boss).forEach((o, i) => { o.dist = lenOf(o) * (0.12 + 0.13 * i); }), draw: () => render(performance.now()), showRange: (i) => { rangeShow = { i, until: performance.now() + 2000 }; }, tapPlant: (n = 0) => { const sl = slots.filter((q) => q.plant)[n]; if (!sl) return false; rangeShow = { i: sl.i, until: performance.now() + 2000 }; const [x, y] = slotXY(sl); return showPlantInfo(x, y); }, bossHp: (f) => { const z = zombies.find((o) => o.boss && !o.dead); if (!z) return false; z.hp = Math.max(1, z.maxHp * f); foeOnHit(z, null, false); return true; }, mf: () => mfLog.slice(-12).map((m) => `${m.key}:${m.form}:${m.hits}`), clearPlants: () => { for (const q of slots) q.plant = null; }, mfxN: () => [mfx.length, zones.length, gears.length], frames: () => [frameN, frameErrs, fx.list.length], openAll: () => { for (const q of slots) q.open = true; return slots.length; }, auras: () => slots.filter((q) => q.plant?.aura).map((q) => `${q.plant.key}:${q.plant.aura}`), auraFx: () => ({ goo: zombies.filter((z) => !z.dead && clock < (z.gooUntil || 0)).length, hearts: mfx.filter((m) => m.kind === 'heart').length, kinds: slots.filter((q) => q.plant?.auraKinds?.size).map((q) => `${q.plant.key}:${[...q.plant.auraKinds].join('+')}`) }), levelUp: () => { pendingPicks++; showPick(); }, gold: () => { goldNext = true; pendingPicks++; showPick(); return goldOpts().length; }, trait: (key, tk, n = 1) => { for (let i = 0; i < n; i++) applyTrait(key, tk); return { tr: runTr[key], max: [...(runMax[key] || [])], md: modOf(key) }; }, opts: () => makeOptions().map((o) => o.kind + (o.tr ? ':' + o.tr : '') + (o.key ? '@' + o.key : '')), plantKey: (key, n = 0) => { const es = emptySlots(); if (!es.length || !PLANTS[key]) return false; plantAt(key, es[n % es.length].i); return true; }, bossAt: (f) => { const z = zombies.find((o) => o.boss && !o.dead); if (!z) return false; if (f < 0) { let best = [1e9, 0.5]; for (let g = 0.05; g < 0.95; g += 0.01) { z.dist = lenOf(z) * g; const [x, y] = zPos(z); for (const sl of slots.filter((q) => q.plant)) { const [px, py] = slotXY(sl); const d = Math.hypot(px - x, py - y) / unit; if (d < best[0]) best = [d, g]; } } f = best[1]; } z.dist = lenOf(z) * f; return f; }, bossSkill: (k) => { const z = zombies.find((o) => o.boss && !o.dead); if (!z) return false; if (k === 'slam') z.slamT = clock; else z.chgT = clock; z.holdUntil = 0; z.warnUntil = 0; z.rushUntil = 0; return z.bsk; }, setUps: (k, n) => { upCount[k] = n; }, plantXY: () => { const rc = canvas.getBoundingClientRect(); return slots.filter((s) => s.plant).map((s) => { const [x, y] = slotXY(s); return [Math.round(rc.left + x), Math.round(rc.top + fy0 + y - unit * 0.016)]; }); }, run: (ms) => { for (let t = 0; t < ms && !paused && !finished; t += 33) step(33); }, status: (i, k) => { const z = zombies.filter((o) => !o.dead && o.dist > 0)[i]; if (!z) return false; const ms = 6000; z.frozeUntil = z.slowUntil = z.vulnUntil = z.stunUntil = 0; z.dot = null; if (k === 'freeze') { z.stunUntil = z.frozeUntil = clock + ms; } else if (k === 'stun') z.stunUntil = clock + ms; else if (k === 'burn' || k === 'poison') z.dot = { dps: 1, until: clock + ms, p: null, [k === 'burn' ? 'fire' : 'poison']: true }; else if (k === 'slow') { z.slowK = 0.3; z.slowUntil = clock + ms; } else if (k === 'vuln') { z.vulnK = 0.2; z.vulnUntil = clock + ms; } else if (k === 'stun') z.stunUntil = clock + ms; return true; } };
  return { ready };
}
