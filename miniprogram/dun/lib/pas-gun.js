// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 枪手的八个新被动（TAI-79，27-1-1）。只算数，Node 里能跑；由 way.js 调，画面在 way-view.js。名字和给孩子看的话在 pas2.js
//   一个都没学时 makePasGun 回 null，way.js、wk.js 里每个挂接点都先看它在不在：没学就一个数都不变，普攻还是主人点过头的那一套
//   每一个都要看得见、做得到：枪口打热了越打越快、响枪一圈气浪、边走边打腿迈得快（步枪、手炮也挪得动了）、后跳那颗炸开 / 旁闪那颗穿一排、点中骷髅马上又亮、远处打中拖出金线、地上捡弹药箱、子弹带颜色
import { pasV, REG } from './data.js'; import { MEND } from './pas2.js';
export const GA = {
  hot: { rev: [5, 1.5], rfl: [4, 2], can: [3, 2.6], xbo: [5, 1.5] }, drop: 0.25, // 手熟：连着打中几发到最快、停几秒开始凉（手炮一秒才一炮，少几发、凉得慢），隔几秒凉一格
  slow: [0.14, 0.03], // 侧步：本来站着不动才能打的步枪、手炮，学了能慢慢挪：底数、每级加多少
  r: 105, near: 0.45, row: 2, gap: 118, wide: 1.25, // 两种弹：炸多大一圈、旁边的挨几成；手炮旁闪：往后再连炸几下、隔多远；手炮后跳：炸得大几倍
  far: 230, // 拉开：离多远才算远
  first: 5, every: 11, stay: 12, auto: 0.7, pick: [56, 32], // 补给：打中多久掉第一箱、以后隔多久、在地上留几秒、捡到以后隔几秒自己上一颗大子弹、走多近算捡到、捡到一箱回一点血（一级回多少在 pas2.js 的 MEND；箱子隔 every 秒才有，这就是上限）
  cd: { fire: 1, ice: 4, light: 1.8, dark: 1.2 }, bolt: 0.5, sip: 0.8, // 属性弹：几秒起作用一次；光的小闪电多疼、暗一次吸回几成血（%）
};
const { max, min, abs, sign } = Math;
export function makePasGun({ g, h, S, ev, stat, hitFoe, burn, freeze, boltAt, heal }) {
  const L = (k) => stat.pas?.[k] || 0; if (![1, 2, 3, 4, 5, 6, 7, 8].some((i) => L(`ga${i}`))) return null; const V = (k) => pasV(k, L(k)); const w = (k, o) => ev('way', { k, x: h.x, y: h.y, face: h.face, ...o }); const cnt = (k) => { S.n[k] = (S.n[k] || 0) + 1; };
  let wk = null; let hot = 0; let [HOT, COOL] = GA.hot.rev; let hotT = -9; let from = ''; let seen = 0; let box = null; let auto = 0; let farT = -9; let elT = -9; let elV = -9; let busy = GA.every - GA.first; // from 这颗大子弹是怎么跳出来的
  const far = (f) => abs(f.x - h.x) > GA.far; const EL = stat.el && V('ga8') ? stat.el : ''; const weak = REG[g.reg]?.weak === EL ? 2 : 1;
  if (L('ga3')) S.side = { k: 1 + V('ga3') / 100, min: GA.slow[0] + GA.slow[1] * L('ga3') };
  return {
    // 换上手里的枪（way.js 的 wear 接好以后）
    wear: (q) => { wk = q; hot = 0; S.hot = 0; S.fast = 1; [HOT, COOL] = GA.hot[q?.kind] || GA.hot.rev; if (!q) return; q.power.small *= 1 + V('ga2') / 100; if (L('ga4')) q.bigOf = (o) => { from = q.from; const b = { ...o, dmg: o.dmg * (1 + V('ga4') / 100), row: from === 'dodge' ? 1 : 0 }; if (from === 'dodge') { if (!o.blast) b.pierce = 9; } else if (o.blast) b.blast = o.blast * GA.wide; return b; }; },
    // 每一枪打完：打中了枪越来越热，出手越来越快
    on: (e) => { if (!(e.n > 0)) return; seen = g.T0; if (!L('ga1')) return; const was = hot; hot = min(HOT, hot + 1); hotT = g.T0; S.hot = hot / HOT; S.fast = 1 + (V('ga1') / 100) * S.hot; if (hot === HOT && was < hot) { cnt('手熟'); w('hot'); } },
    // 重枪打中的第一只
    first: (f, hv) => { const d = sign(f.x - h.x) || h.face; if (hv === 'small') { if (L('ga2')) { cnt('响枪'); w('loud', { x: f.x, y: f.y, z: f.z + f.h * 0.5, d }); } return; }
      if (L('ga5') && f.crk >= 3 && f.crkT > 0) { cnt('点名'); wk.sooner(V('ga5')); w('call', { f, x: f.x, y: f.y, z: f.z + f.h }); }
      if (!L('ga4')) return; const T = wk.T; const dmg = T.big.dmg * T.k * wk.power.big * GA.near * (1 + V('ga4') / 100); const x = f.x; const y = f.y; const o = { wk: 1, xq: 1, quiet: 1, dmg, kind: 'push', heavy: 1, any: 1, ground: 1 };
      if (from === 'dodge') { cnt('穿一排'); if (T.big.blast) for (let i = 1; i <= GA.row; i++) g.later2.push([0.1 * i, () => { const X = x + d * GA.gap * i; ev('wkboom', { x: X, y, r: 92 }); for (const q of [...g.foes]) if (q !== f && !q.dead && !q.thing && abs(q.x - X) < 70 + q.w * 0.5 && abs(q.y - y) < 50) hitFoe(q, { ...o, dir: d }); }]); else w('row', { x, y, z: f.z + f.h * 0.5, d }); return; }
      cnt('炸开'); if (T.big.blast) return; w('blast', { x, y, z: f.z + min(60, f.h * 0.5), d, r: GA.r }); g.later.push(() => { for (const q of [...g.foes]) if (q !== f && !q.dead && !q.thing && abs(q.x - x) < GA.r + q.w * 0.5 && abs(q.y - y) < GA.r * 0.6 && q.z < 160) hitFoe(q, { ...o, dir: sign(q.x - x) || d }); }); },
    mul: (f, o) => (L('ga6') && far(f) ? 1 + V('ga6') / 100 : 1) * (EL && o.wk ? 1 + (V('ga8') / 100) * weak : 1),
    hit: (f, o) => { if (f.thing) return; const d = o.dir || sign(f.x - h.x) || 1; const at = { f, x: f.x, y: f.y, z: f.z + min(76, f.h * 0.55), d }; if (L('ga6') && far(f) && g.T0 - farT > 0.16) { farT = g.T0; cnt('拉开'); w('far', at); } if (!o.wk || !EL) return; if (g.T0 - elV > 0.09) { elV = g.T0; w('el', { ...at, el: EL }); } if (g.T0 - elT < GA.cd[EL]) return; elT = g.T0; cnt('属性弹');
      if (EL === 'fire') g.later.push(() => burn(f)); else if (EL === 'ice') g.later.push(() => freeze(f, 0.9)); else if (EL === 'light') { const q = g.foes.filter((p) => !p.dead && p !== f && abs(p.x - f.x) < 200 && abs(p.y - f.y) < 60).sort((a, b) => abs(a.x - f.x) - abs(b.x - f.x))[0] || f; g.later.push(() => boltAt(q.x, q.y, GA.bolt, { xq: 1, wk: 1 })); } else { heal(GA.sip); w('sip', at); } },
    step: (dt) => { if (S.fast > 1 && g.T0 - hotT > COOL) { hotT = g.T0 - COOL + GA.drop; hot--; S.hot = hot / HOT; S.fast = 1 + (V('ga1') / 100) * S.hot; }
      if (!L('ga7') || !wk) return; if (S.sup > 0) { S.sup = max(0, S.sup - dt); auto -= dt; if (auto <= 0 && wk.ready() !== 'big') { auto = GA.auto; wk.load(); } } // 捡到以后：大子弹不用等，自己一颗一颗上膛
      if (box && !g.drops.includes(box)) box = null; /* 换了一间 */ if (g.T0 - seen < 1.5 && !(S.sup > 0)) busy += dt;
      if (!box && busy >= GA.every) { const q = g.foes.filter((f) => !f.dead).sort((a, b) => abs(a.x - h.x) - abs(b.x - h.x))[0]; if (q) { busy = 0; const [a, b] = g.lock || [0, g.D.w]; const s = sign(h.x - q.x) || -h.face; box = { k: 'ammo', x: min(b - 40, max(a + 40, h.x - s * min(120, abs(q.x - h.x) * 0.5))), y: min(90, max(14, h.y + (h.y > 50 ? -22 : 22))), z: 150, vz: 0, t: 0 }; g.drops.push(box); w('crate', { x: box.x, y: box.y }); } }
      if (box) { if (box.t > GA.stay) { box.got = 1; box = null; } else if (box.t > 0.3 && box.z < 20 && h.hp > 0 && h.z < 50 && abs(box.x - h.x) < GA.pick[0] && abs(box.y - h.y) < GA.pick[1]) { box.got = 1; w('supply', { x: box.x, y: box.y }); box = null; S.sup = V('ga7'); auto = 0; cnt('补给'); heal(L('ga7') * MEND.gun); } } },
  };
}
