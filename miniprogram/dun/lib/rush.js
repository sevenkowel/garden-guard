// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 大王连战（2027-01-02，TAI-140；方案 docs/design/2027-01-02-雾海后期新玩法和新副本方案.md）：自己挑三个大王接着打，难度是十格「雾级」。只算数，Node 里能跑
//   平常的三档难度一个数都不用这里的：makeRun 没传 rush，这个文件就什么都不做（自测 test-dun-rush.mjs 逐项比）
//   雾级 1 = 现在的王者「王的大厅」，往上一格一格乘；大王的血分四段，打空一段先使一次独门玩法，再掉下一段
import { dunOf, foeK, dunLv, DUN, REG } from './data.js';
export const RUSH_ON = 0; // 总闸：0 孩子看不到，只有开发版的试玩面板能进
export const BASE = 'z3'; export const TIER_MAX = 10;
const HP10 = 8; const DMG10 = 18; // 第 10 格：血是第 1 格的几倍、打人是几倍（要改难度只改这两个数）
export const tierK = (n) => { const u = (n - 1) / (TIER_MAX - 1); return { hp: HP10 ** u, dmg: DMG10 ** (u ** 0.8) }; /* 伤害前几格长得快一点：刚满级的大约停在第 4 格，练到头的大约第 8 格 */ };
// 三个职业挨打少疼多少：只在连战里用，同一级三个职业赢的差不多（手慢、手快都差不出两成半）。枪手站得远，老被追着脚下来的树根、毒坑、光柱点名，同一级挨打次数是剑客的两倍
export const CLSK = { sword: 0.84, fist: 0.94, gun: 0.58 };
export const rushFk = (n, cls) => { const a = foeK(BASE, 2); const b = tierK(n); return { hp: a.hp * b.hp, dmg: a.dmg * b.dmg * (CLSK[cls] || 1) }; }; export const rushLv = () => dunLv(BASE, 2);
export const rushRooms = (ids) => ids.map((id) => { const D = dunOf(id); return { bg: REG[D.reg].bg[2], w: 1240, waves: [{ at: 420, lk: [0, 1040] /* 和平常那间一样宽；不用往前走，进来大王就到 */, foes: ['boss'] }], n: 6, boss: D.boss, reg: D.reg, dun: id, props: [] }; });
export const okIds = (l) => Array.isArray(l) && l.length === 3 && new Set(l).size === 3 && l.every((id) => DUN.some((d) => d.id === id));
// 打完一个歇一歇，三样里挑一样。三样要差不多值（2027-01-03 用假人各打几百局比过：伤害只多一成等于白挑，三成才和回血差不多）；改了数跑 PICK=0|1|2 sim-rush.mjs
export const BOONS = [{ k: 'heal', n: '回一口血', say: '马上回三成半的血', v: 35 }, { k: 'cd', n: '技能全好', say: '技能马上全好，大招攒满', v: 100 }, { k: 'pow', n: '下一场更猛', say: '只管下一个大王，伤害多三成', v: 1.3 }];
export const SEGS = [0.75, 0.5, 0.25]; // 剩多少血的时候停一下
// 血停住的时候告诉孩子该做什么：每个大王一句，要照王者那一档的规矩写（连战都是王者的打法）
export const DO = { f_mush: '它跳起来，就站到蓝蘑菇上', f_jar: '站到石头前面，引它来撞', f_tree: '打掉花苞，别碰尖尖的那朵', s_wing: '去碰发亮的羽毛', s_clock: '跟在指针后面走', s_king: '把乌云打回他头顶', w_crab: '三个圆点全亮，马上闪开', w_fish: '找会眨眼的灯笼打', w_sea: '大珍珠滚过来，打回去', i_yeti: '躲到冰墙后面', i_lava: '去踩灭冒烟的火口', i_twin: '亮冰角站火苗，亮火角站雪花', z_gate: '绕到他背后，打金把手', z_bell: '第三声响过，站着别动', z_king: '去点亮三盏灯' };
const WAIT = 8; const LONG = 26; // 保险：多少秒还没使出独门玩法、玩法多少秒还没完，就放开，不许打不动
const PLAIN = { move: 1, atk: 1, hurt: 1, trans: 1, weak: 1, charge: 1, intro: 1, dying: 1, in: 1 };
// 「现在的你大约能打第几格」：一下多疼 × 出手多快 × 多结实，和几套量过的人比（数字由 sim-rush.mjs 量出来）。s 是 meta 的 stat，big 是 meta.js 的 big
export const TAB = [0, 1.8e6, 3e6, 4.3e6, 6e6, 10e6, 20e6, 34e6, 50e6, 75e6]; // 每一格大约要多厉害（meta.js 的 rushPower）：照手慢的假人十局赢九局的最高一格定，刚满级 5、练了一阵 6、练到头 7（sim-rush.mjs）
export function guess(power, TAB) { let n = 1; for (let i = 0; i < TAB.length; i++) if (power >= TAB[i]) n = i + 1; return n; }
export function makeRush({ g, h, ev, heal, cdAll, addGauge }, { ids, tier }) {
  const S = { ids, tier, i: 0, won: 0, pow: 1, picks: [], go: null, seal: null };
  // 一段打空了：血停在这里，等它使完独门玩法再往下掉
  S.hold = (f) => { if (f.k !== 'boss' || f.dead) return false; const n = f.segN || 0; const line = SEGS[n]; if (line == null || f.hp > f.max * line) return false; f.hp = Math.round(f.max * line); if (!S.seal) { S.seal = { t: 0, on: 0, n }; f.fogAt = null; ev('seal', { n: n + 1, x: f.x, y: f.y, h: f.h }); } return true; };
  S.shut = (f) => !!S.seal && f.k === 'boss' && f.st !== 'weak'; // 停着的时候打它只有「叮」
  const open = (f, ok) => { S.seal = null; f.segN = (f.segN || 0) + 1; ev('unseal', { n: f.segN, ok, x: f.x, y: f.y, h: f.h }); };
  S.tick = (dt) => { const q = S.seal; const f = g.boss; if (!q || !f) return; if (f.dead) { S.seal = null; return; } q.t += dt;
    if (!q.on) { if (!PLAIN[f.st]) { q.on = 1; q.t = 0; return; } f.ult = 1; f.jcd = 0; f.nextK = ''; f.cd = Math.min(f.cd, 0.25); if (f.st === 'weak') f.weakT = Math.min(f.weakT, 0.5); if (q.t > WAIT) open(f, 0); return; }
    if (f.st === 'weak') open(f, 1); else if (PLAIN[f.st] || q.t > LONG) open(f, 0); };
  // 歇一歇：画面上点了哪一张（0 1 2），下一步才算数
  S.pick = (i) => { if (g.st === 'rest' && S.go == null && BOONS[i]) S.go = i; };
  S.take = () => { const B = BOONS[S.go]; S.picks.push(B.k); S.go = null; S.pow = 1; S.seal = null; if (B.k === 'heal') heal(B.v); else if (B.k === 'cd') { cdAll(999); addGauge(B.v); } else S.pow = B.v; S.i++; };
  S.result = () => ({ ids: [...ids], tier, won: S.won, picks: [...S.picks] });
  return S;
}
