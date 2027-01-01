// 试手感屋子的规则（12-31）：两间房怎么排、每个等级会什么招、怪多硬。页面和假人都用这一份。正式游戏里没有任何地方引它
import { DIFF, LATE, foeAt, refAtk, refHp, ownSkills, spAt, dunLv } from '../public/js/dun/data.js';
export const LV = [8, 30, 50]; export const DUN = 'i1'; export const dunAt = (map, boss) => (map === 'f' && !boss ? 'f1' : DUN); /* 雪山（浅）、森林（深）：看刀光在两种底上清不清楚；大王只有雪山的 */ // 雪山大毛怪：砸、扑、冲都是正面来的（剑能弹），招前要攒力（拳能打断），远远地扔雪（枪要躲）
const PACKS = [['grunt', 'grunt', 'grunt'], ['grunt', 'shaman', 'grunt'], ['stump', 'grunt', 'shaman'], ['bee', 'grunt', 'bee', 'shaman'], ['stump', 'grunt', 'shaman', 'stump'], ['Stump', 'bee', 'shaman', 'grunt']];
// 会的招：到这一级学会的最后七招；枪手一定带三连重射（骷髅是它打的）；剑客把四个蓄力招都带上，不然攒满了没处用。新旧两种打法带的招一样
export const slotsAt = (cls, L) => { if (cls === 'sword' && L >= 30) return L >= 50 ? ['s8', 's4', 's6', 's5', 's3', 's7', 'nu'] : ['s8', 's4', 's6', 's5', 's3', 's9', 's7']; const own = ownSkills(L).filter((q) => q !== 'ult'); const l = own.slice(-7); if (cls === 'gun' && !l.includes('s2')) l.splice(0, 1, 's2'); return l; };
// 手里拿哪个地方的那一把（只管样子）：连人重画过的只有水域拳套、冰火臂铠；剑客四把都拿默认款（b），这次连人重画的就是它，别的款等主人定了再说。没写的是冰火
export const LOOKW = { sword: { katana: 'b', great: 'b', mace: 'b', ext: 'b' }, fist: { katana: 'w', great: 'i' }, gun: {} };
export const TY = ['katana', 'great', 'mace', 'ext']; // 每个职业的四种武器（名字、打法在 wk.js）
import { P2_OF, OLD_PAS } from '../public/js/dun/pas2.js';
// 被动：'' 照屋子原来的（暴击、少掉血各一点）、none 一个都没有、new 新的八个学到的全点满、old 正式游戏里的老八个全点满、fa1…：只点满这一个
const pasAt = (cls, L, p) => { const full = (o) => Object.fromEntries(Object.keys(o).filter((k) => o[k] <= L).map((k) => [k, 5])); if (p === 'none') return {}; if (p === 'new') return full(P2_OF[cls]); if (p === 'old') return full(OLD_PAS); if (p) return Object.fromEntries(p.split('+').map((q) => q.split(':')).map(([k, v]) => [k, +(v || 5)])); return { p1: Math.min(3, Math.floor(L / 8)), p3: Math.min(3, Math.floor(L / 12)) }; };
export const MORE = {}; // 看画面时多给的：{ glow 强化几级, card 附魔哪张, weapon 换哪一款 }（room.js 从网址里读）
export const statAt = (cls, L, way, ty = 'katana', pas = '') => { const own = ownSkills(L).filter((q) => q !== 'ult'); const n = Math.min(10, 1 + Math.floor(spAt(L) / (own.length + 5))); return { lv: L, aw: 0, atk: Math.round(refAtk(L)), hp: Math.round(refHp(L)), crit: 8 + L * 0.25, critD: 60, sk: Object.fromEntries(own.map((q) => [q, { lv: n, pick: 'a' }])), slots: slotsAt(cls, L), pas: pasAt(cls, L, pas), way: way ? 1 : 0, wtype: ty, ...MORE.stat, el: /(^|\+)(ga8|p8)|^(new|old)$/.test(pas) ? 'ice' : '' /* 属性弹：屋子在冰火山脉，怕冰 */, look: { weapon: [ty, MORE.reg || LOOKW[cls]?.[ty] || 'i'], ...MORE.look } }; };
export const fkAt = (L, diff) => { const late = (diff === 1 && L >= 26) || (diff === 2 && L >= 37); return foeAt(L, diff, late ? LATE : undefined); };
// 小怪房：一批一批地来，近的、远的、壮的都有；n 批（页面上给很多批，打不完）
// boss：0 一群怪、1 大王、2 一次只来一只（精英）
export const labOf = ({ lv, diff, boss, n = 6, map = 'i' }) => ({ lv, fk: fkAt(lv, diff), rooms: [boss === 1 || boss === true ? { bg: 'i_boss', w: 1240, waves: [{ at: 420, foes: ['boss'], lk: [0, 1040] }], props: [], n: 6, boss: 'i_yeti' } : { bg: map === 'f' ? 'wood' : 'i1', w: 1000, waves: Array.from({ length: n }, (_, i) => ({ at: 0, lk: [40, 960], foes: boss === 2 ? [['Grunt'], ['Stump'], ['Shaman']][i % 3] : PACKS[i % PACKS.length] })), props: [], n: 3 }] });
export const rest = (g) => { if (g.wave > 0 && g.wave % 3 === 0 && g.restN !== g.wave) { g.restN = g.wave; g.h.hp = Math.min(g.h.max, g.h.hp + g.h.max * 0.25); return 1; } return 0; }; // 每打完三批喘口气，和打完一间一样回四分之一血
void DIFF; void dunLv;
