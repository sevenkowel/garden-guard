// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 雾海传说：打完一趟那两页里，格斗家有几样家伙用战斗里连手带家伙画好的那几张（01-02，主人：手套「还是贴在胳膊上的，没有穿进去」）
//   结算那套图（win.js）里手是空的：臂铠跪着时袖口会戳出来，旋棍站着、跪着都没有手握着柄，手爪跪着时浮在手外面。臂铠没打赢、旋棍打赢改用 ss_<名>_<哪一格>.webp（scripts/ship-dunstill.py 从定稿的图里原样裁的），画法和战斗里同一份（wk-view.js），强化的光也跟着
//   选人、背包、技能、镇上这些站着的地方不用这里的图：站姿、大小照旧是零件小人（ui.hero），拳套、臂铠穿在小臂上那块由 ui.wp 设好（worn.im）；主人看过，整张战斗站姿放在那里人会变小、往前倾，不如原来
import { makeWkView } from './wk-view.js'; import { kindOf } from './wk.js'; import { makeRig } from './rig.js'; import { STILL } from './still-art.js';
// [站哪张, 到第几秒]，最后一张一直留着（'' = 站着那张）
const LOSE = { great: [['g1', 0.74], ['g0', 1e9]] }; const WIN = { mace: [['a0', 0.22], ['a2', 0.36], ['a3', 0.74], ['b5', 0.88], ['', 1e9]] /* 打半套连招，拳打直那一下正好赶上评分盖下来（0.41 秒） */ }; export const resOf = (cls, wp, win) => (cls === 'fist' && wp && (win ? WIN : LOSE)[wp.t]) || null;
// 旋棍、手爪没打赢：整张画的那几格都像在往前冲，用零件小人「从地上爬起来」撑到一半那一下（acts.js 的 getup），家伙是真的握着的。交回 null 就是不归它；t 是打开几秒
export const crouch = (cls, wp, win, t = 0) => (cls === 'fist' && !win && ['mace', 'ext'].includes(wp?.t) ? { act: 'getup', t: t < 0.75 ? 190 + 110 * (1 - (1 - t / 0.75) ** 3) : 300 - 5 * (1 - Math.cos((t - 0.75) * 2.6)) /* 半跪着喘气 */ } : null);
const nameOf = (wp) => { const k = kindOf('fist', wp.t); return k === 'arm' ? `${wp.n[3]}_arm` : k; };
export const resImgs = (cls, wp, win) => { const l = resOf(cls, wp, win); return crouch(cls, wp, win) ? [wp.n] : l ? [...l.map((q) => `ss_${nameOf(wp)}${q[0] && `_${q[0]}`}`), wp.n] : []; };
const PS = {}; const poseOf = (n) => (PS[n] ||= { ...STILL[n], ...(STILL[n].g ? { W: 1, V: 1 } : { Y: 1 }) });
// 勋章：弯着腰看不见胸口，不画；站着的旋棍要往前挪才不压在护肩上
const chestOf = (n) => (n === 'ton' ? [-1, 84] : null);
// o：{ c, img, ok, medal(x, y, k, al, F, 哪一枚) }
export function makeStill({ c, img, ok, medal }) {
  let T = 0; let S = null; const make = () => { const Q = { px: 2, wp: null, n: '', md: null }; const g = { h: { x: 0, y: 0, z: 0, face: 1, act: '', t: 0, gx: 0, gy: 0, rage: 0 }, wk: { kind: '' }, foes: [], zones: [], st: '', hold: 0 }; const no = () => {}; const rig = { k: makeRig('fist', 118).k };
    const V = { c, ok, img: (n) => img(/^(wk|wu)_/.test(n) ? `ss_${Q.n}` : n), sx: (x) => x, sy: (y, z = 0) => y - z, get px() { return Q.px; }, get RT() { return T; }, rigOf: () => rig, g, cls: () => 'fist', wp: () => Q.wp, snd: no, kick: no, dust: no, medal: (x, y, k, al, F) => { if (Q.md !== null) medal?.(x, y, k, al, F, Q.md, Q.px); }, still: { get P() { return poseOf(Q.n); }, get chest() { return chestOf(Q.n); } } };
    Q.g = g; Q.W = makeWkView(V); return Q; };
  /* 交回 { n, head, draw }；图没到交回 null */
  return { at({ wp, x, y, h, dt, px, pose = '', md /* 勋章：不写 = 戴着的那枚，null = 不画 */ }) { T += dt; const n = nameOf(wp) + (pose && `_${pose}`); if (!STILL[n] || !ok(img(`ss_${n}`)) || !ok(img(wp.n))) return null; S ||= make(); const z = h / 118; S.wp = wp; S.n = n; S.px = px * z; S.md = md; S.g.wk.kind = kindOf('fist', wp.t); S.W.step(dt); if (!S.W.on) return null;
    return { n, head: S.W.head().map((v) => v * z), draw() { c.save(); c.translate(x, y); c.scale(z, z); S.W.draw(0, 0, 1, 1); c.restore(); } }; } };
}
