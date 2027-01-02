// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 雾海传说：选人、换人、背包、技能、成就、结算这些站着露全身的地方，画战斗里定稿的那张整张站立图（01-02，主人：选人页格斗家的手套「还是贴在胳膊上的，没有穿进去」）
//   以前这些页一律用零件小人，手上再贴一只手套，筒口是空的。现在剑客、格斗家站着就是 ss_<名>.webp（scripts/ship-dunstill.py 从定稿的图里原样裁的），画法和战斗里同一份（wk-view.js），剑、强化的光、勋章都跟着
//   枪手四把枪在战斗里站着本来就是零件小人、枪握在手里，所以这里交回 null，由 ui.hero 摆战斗里的站姿
//   **站着露全身的新页面一律走 ui.hero**，别自己拿 makeRig + drawList 画；摆动作（亮相、出招、走路）时还是零件小人，手套穿在小臂上那块由 ui.wp 设好（worn.im）。自测 scripts/mini-test/bg-dunhands.mjs 会数每一处画的是哪张
import { makeWkView } from './wk-view.js'; import { katVer, katP } from './kat-view.js'; import { kindOf } from './wk.js'; import { makeRig } from './rig.js'; import { litImg } from './lit-view.js'; import { STILL } from './still-art.js';
const { sin, cos, min, max, PI, atan2, hypot } = Math; const SC = 118 / 400;
// 勋章别在胸口哪儿（离 e 那一点）：没写的照 wk-view.js 的；拐子那张要往前挪才不压在护肩上，手爪那张胸口被挡住了，收起来
const CHEST = { ton: [-1, 84], claw: null }; const chestOf = (n) => (/_[a-g]\d$/.test(n) ? null : CHEST[n]); /* 弯着腰看不见胸口 */
// 这个职业、手里这件家伙，站着用哪张；没有的（枪手）是 ''
export const stillOf = (cls, wp) => { if (!wp || cls === 'gun') return ''; const k = kindOf(cls, wp.t); const r = wp.n[3]; const n = cls === 'sword' ? `k_${katVer(k)}` : STILL[`${r}_${k}`] ? `${r}_${k}` : k; return STILL[n] ? n : ''; };
// 打赢、没打赢那两页：结算那套图里手是空的，臂铠、手爪跪着时袖口会戳出来，旋棍两页都没有手握着柄，所以用战斗里连手带家伙画好的：[站哪张, 到第几秒]，最后一张一直留着（'' = 站着那张）
const LOSE = { great: [['g1', 0.74], ['g0', 1e9]], mace: [['b0', 0.5], ['b4', 1e9]], ext: [['b0', 1e9]] }; const WIN = { mace: [['a0', 0.22], ['a2', 0.36], ['a3', 0.74], ['b5', 0.88], ['', 1e9]] /* 打半套连招，拳打直那一下正好赶上评分盖下来（0.41 秒） */ }; export const resOf = (cls, wp, win) => (cls === 'fist' && wp && (win ? WIN : LOSE)[wp.t]) || null;
export const resImgs = (cls, wp, win) => { const l = resOf(cls, wp, win); return l ? [...l.map((q) => `ss_${stillOf(cls, wp)}${q[0] && `_${q[0]}`}`), wp.n] : []; };
export const stillImgs = (cls, wp, pose = '') => { const n = stillOf(cls, wp) + (pose && `_${pose}`); return n ? [`ss_${n}`, wp.n, ...(n === 'k_l' ? [litImg(wp.n[3])] : [])] : wp ? [wp.n] : []; };
const PS = {}; const poseOf = (n) => (PS[n] ||= n[1] === '_' && n[0] === 'k' ? katP(STILL[n]) : { ...STILL[n], ...(STILL[n].g ? { W: 1, V: 1 } : { Y: 1 }) });
// 连人带家伙左、上、右、下各伸到哪儿（脚底是 0，按身高算）：卡片、窄板子照它定画多大、站多偏。第五个数是头顶称号牌的下沿多高（家伙举过头时要让开，和 wk-view.js 的 head 同一条规矩）
const BX = new Map(); export const stillBox = (cls, wp) => { const n = stillOf(cls, wp); if (!n) return null; const key = `${n}|${wp.n}`; let b = BX.get(key); if (b) return b; const P = poseOf(n); const p = P.p; const at = P.K ? [p[0], p[1], p[2], p[3]] : [p[4] - P.o[0], p[5] - P.o[1], p[2], p[3]]; b = [at[0], at[1], at[0] + at[2], at[1] + at[3]]; const add = (x, y) => { b[0] = min(b[0], x); b[1] = min(b[1], y); b[2] = max(b[2], x); b[3] = max(b[3], y); };
  if (!P.W) { const q = wp.q; const k = makeRig(cls, 118).k / SC; for (const s of ['n', 'f']) { const g = P[s]; if (!g || (P.K && s === 'f')) continue; const L = (q[6] - q[4]) * k; const a = P.t ? atan2(P.t[1] - g[1], P.t[0] - g[0]) : (g[2] * PI) / 180; const z = P.t ? min(1.2, max(0.35, hypot(P.t[0] - g[0], P.t[1] - g[1]) / L)) : 1; for (const u of [-q[4], q[2] - q[4]]) for (const v of [-q[5], q[3] - q[5]]) add(g[0] - P.o[0] + (u * cos(a) - v * sin(a)) * k * z, g[1] - P.o[1] + (u * sin(a) + v * cos(a)) * k * z); } }
  const hy = (P.o[1] - P.e[1] + 14) * SC; const t = P.W ? hy : max(hy, min(hy + 30, -b[1] * SC - 9)); b = [...b.map((v) => v / 400), (t + 17) / 118]; BX.set(key, b); return b; };
// o：{ c, img, ok, px(), medal(x, y, k, al, F, 哪一枚) }
export function makeStill({ c, img, ok, medal }) {
  const all = {}; const ks = {}; const kOf = (cls) => (ks[cls] ||= { k: makeRig(cls, 118).k }); let T = 0;
  const one = (id, cls) => (all[id + cls] ||= (() => { const S = { px: 2, wp: null, n: '', md: null }; const g = { h: { x: 0, y: 0, z: 0, face: 1, act: '', t: 0, gx: 0, gy: 0, rage: 0 }, wk: { kind: '' }, foes: [], zones: [], st: '', hold: 0 }; const no = () => {};
    const V = { c, ok, img: (n) => img(/^(wk|wu|kt)_/.test(n) ? `ss_${S.n}` : n), sx: (x) => x, sy: (y, z = 0) => y - z, get px() { return S.px; }, get RT() { return T; }, rigOf: () => kOf(cls), g, cls: () => cls, wp: () => S.wp, snd: no, kick: no, dust: no, medal: (x, y, k, al, F) => { if (S.md !== null) medal?.(x, y, k, al, F, S.md, S.px); }, still: { get P() { return poseOf(S.n); }, get chest() { return chestOf(S.n); } } };
    S.g = g; S.W = makeWkView(V); return S; })());
  return {
    /* 先定姿势：能用整张图就交回 { head, neck, draw }，单位和 h 一样；图没到、枪手交回 null */
    at({ id, cls, wp, x, y, h, dt, face = 1, px, pose = '' /* 没打赢的那几张 */, md /* 勋章：不写 = 戴着的那枚，null = 不画 */ }) { T += dt; const n = stillOf(cls, wp) && stillOf(cls, wp) + (pose && `_${pose}`); if (!n || !stillImgs(cls, wp, pose).every((q) => ok(img(q)))) return null; const S = one(id, cls); const z = h / 118; S.wp = wp; S.n = n; S.px = px * z; S.md = md; S.g.h.face = face; S.g.wk.kind = kindOf(cls, wp.t); S.W.step(dt); if (!S.W.on) return null; const up = (q) => q && q.map((v) => v * z);
      return { n, head: up(S.W.head()), neck: up(S.W.neck()), draw() { c.save(); c.translate(x, y); c.scale(z, z); S.W.draw(0, 0, face, 1); c.restore(); } }; },
    get n() { return Object.keys(all).length; },
  };
}
