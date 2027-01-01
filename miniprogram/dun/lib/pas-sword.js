// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 剑客的八个新被动（TAI-79，27-1-1）。只算数，Node 里能跑；由 way.js 调，画面在 way-view.js。名字和给孩子看的话在 pas2.js
//   一个都没学时 makePasSword 回 null，way.js、core.js 里每个挂接点都先看它在不在：没学就一个数都不变
//   都围着「弹开、攒剑势、满势的招」：背后来的也弹得开、借对手的力气、砍碎子弹攒剑势、满势的招打中越多好得越快、自己蓄得快、弹开回血、大王被弹三次就晃、满势的招打得更远
//   和另外两个职业不重样：格斗家是贴着打、连着接招，枪手是走位、打大子弹，剑客是等对手出手
import { pasV } from './data.js'; import { MEND, SWORD_ATK } from './pas2.js';
export const SA = {
  back: 1, // 听风：几级起背后来的也弹得开（自己转过身去）
  t: 3, weak: 0.5, strong: 0.14, // 借力：撑几秒；挡下的那一下最轻也借到几成，打掉多少成血算「很重」（借到全部）
  most: 5, // 连环势：一招最多算几只
  need: 3, keep: 20, // 断招：弹开大王几次、隔多少秒没再弹就重新数
  round: 0.7, // 守心：把剑势攒满，也回弹开那份的几成（手慢的孩子弹不开几次，靠砍满回血）
  healCd: 4, // 守心：隔几秒才能再回一次，这就是上限
};
const { max, min } = Math; const CHG = ['s8', 's6', 's4', 's5'];
export function makePasSword({ g, h, S, ev, stat, heal, weaken }) {
  const L = (k) => stat.pas?.[k] || 0; if (![1, 2, 3, 4, 5, 6, 7, 8].some((i) => L(`sa${i}`))) return null; const V = (k) => pasV(k, L(k)); const w = (k, o) => ev('way', { k, x: h.x, y: h.y, face: h.face, ...o }); const cnt = (k) => { S.n[k] = (S.n[k] || 0) + 1; };
  const ATK = 1 + ([1, 2, 3, 4, 5, 6, 7, 8].reduce((a, i) => a + L(`sa${i}`), 0) * SWORD_ATK.v) / 100; /* 每学一级，每一下多疼一点 */ let pow = 0; let powT = 0; let orbs = 0; let free = ''; let hit = new Set(); let bossN = 0; let bossT = -99; let healT = -99;
  const mend = (k) => { if (!L('sa6') || g.T0 - healT < SA.healCd) return; healT = g.T0; heal(L('sa6') * MEND.sword * k); cnt('回血'); w('calm', { v: k }); };
  return {
    win: () => V('sa1'), // 弹开的空当宽多少秒
    back: () => L('sa1') >= SA.back,
    // 弹开了：dmg 是挡下的那一下多疼，f 是谁打的
    parry: (dmg, f, behind) => { if (behind) { cnt('背后弹开'); w('hear'); } if (L('sa2')) { pow = (V('sa2') / 100) * max(SA.weak, min(1, dmg / h.max / SA.strong)); powT = SA.t; cnt('借力'); w('lend', { v: pow }); } mend(1);
      if (L('sa7') && f?.k === 'boss') { if (g.T0 - bossT > SA.keep) bossN = 0; bossT = g.T0; bossN++; w('dent', { f, n: bossN, x: f.x, y: f.y, z: f.h }); if (bossN >= SA.need) { bossN = 0; if (weaken(f, V('sa7'))) { cnt('断招'); w('snap', { x: f.x, y: f.y, z: f.h }); } } } },
    full: () => mend(SA.round), // 剑势攒满了
    // 砍碎一颗飞来的子弹：够数了返回 true，攒一格剑势
    orb: (s) => { if (!L('sa3')) return false; cnt('斩弹'); w('split', { x: s.x, y: s.y, z: s.z }); if (++orbs < 6 - V('sa3')) return false; orbs = 0; return true; },
    // 出招、松手：满势放出去的那一招，记下来
    skill: (s, gift) => { free = gift ? s : ''; hit = new Set(); if (gift && L('sa8')) w('long', { s, v: V('sa8') }); },
    hit: (f, o) => { if (!free || o.sk !== free || !L('sa4') || f.thing || hit.has(f) || hit.size >= SA.most) return; hit.add(f); const l = CHG.filter((k) => k !== free && g.cd[k] > 0.05); for (const k of l) g.cd[k] = max(0, g.cd[k] - V('sa4')); cnt('连环势'); w('chain4', { l, v: V('sa4'), n: hit.size }); },
    far: (act) => (L('sa8') && free && act === `${free}x` ? 1 + V('sa8') / 100 : 1), // 长锋：只有满势的那一招
    charge: () => 1 + V('sa5') / 100, // 快蓄
    mul: () => ATK * (powT > 0 ? 1 + pow : 1),
    step: (dt) => { powT = max(0, powT - dt); S.pow = powT > 0 ? pow : 0; S.powT = powT; S.quick = L('sa5'); }, // 后两个给画面看：剑上亮不亮、蓄力时收不收光
  };
}
