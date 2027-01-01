// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 格斗家的八个新被动（TAI-79，27-1-1）。只算数，Node 里能跑；由 way.js 调，画面在 way-view.js。名字和给孩子看的话在 pas2.js
//   一个都没学时 makePasFist 回 null，way.js、core.js 里每个挂接点都先看它在不在：没学就一个数都不变
//   每一个都要看得见、做得到，不只是数字变大：气散得慢、自己贴上去、接上两招小怪打不断、收招快、摔到人踢得更勤、撞墙多挨一下、翻到大王背后、震开以后最慢的招回来一截
import { pasV } from './data.js'; import { FIST_ATK, MEND } from './pas2.js';
export const FA = {
  slip: 0.6, // 长气：时间到了，隔几秒散一层（没学的一下全散）
  step: 1.4, t: 0.07, keep: 50, no: new Set(['cradle', 'flash', 'ult', 's9', 's7', 'back', 'bcut', 's6', 's0']), // 贴身：一级加的 10% 是多远、几秒滑到、离怪多近算贴上；这些招有自己的走法，不管
  r: 95, half: 0.5, pin: 0.06, again: 0.6, // 顶墙：旁边多大一圈被震到、挨几成、一级多贴墙几秒、同一只隔几秒再算
  hop: 0.27, up: 118, off: 44, // 借身：翻过大王头顶要几秒、多高、落在离它多远
  max: 3, kick: ['s2', 's3', 'flash'], // 擒手：一次摔最多算几只、哪几招是踢的
  healCd: 8, // 收势：震开时回一点血（一级回多少在 pas2.js 的 MEND）；隔几秒才能再回一次（这就是上限：震得再勤也只有这么多）
};
const { max, min, abs, sign, sin, PI } = Math;
export function makePasFist({ g, h, S, ev, stat, hitFoe, bossOf, heal }) {
  const L = (k) => stat.pas?.[k] || 0; if (![1, 2, 3, 4, 5, 6, 7, 8].some((i) => L(`fa${i}`))) return null; const V = (k) => pasV(k, L(k)); const w = (k, o) => ev('way', { k, x: h.x, y: h.y, face: h.face, ...o });
  const live = (f) => !f.dead && !(f.inv > 0) && !f.thing && f.st !== 'intro' && f.st !== 'trans' && f.st !== 'in'; const lim = () => { const [a, b] = g.lock || [0, g.D.w]; return [a + 24, b - 24]; };
  const cut = (l, v) => { const s = l.filter((k) => g.cd[k] > 0.05); if (!s.length) return; for (const k of s) g.cd[k] = max(0, g.cd[k] - v); w('cut', { l: s, v }); };
  // 这一下本来够得到多远：普攻按手里的武器算（wk.js），招都当一样
  const reach = (act) => { const M = g.wk?.has(act) && g.wk.T.acts[+act[1] - 1]; if (!M) return 135; const o = M[3][0][1]; return (o.box ? o.box[0] : (o.dx || 0) + (o.r || 0)) + max(0, M[2]?.[2] || 0) * 0.8; };
  let stick = null; let hop = null; let thr = null; let turned = 0; let healT = -99; const ATK = 1 + ([1, 2, 3, 4, 5, 6, 7, 8].reduce((a, i) => a + L(`fa${i}`), 0) * FIST_ATK.v) / 100; /* 八个一共学了几级，每一下就多疼一点 */ S.gap = S.K.gap + V('fa1'); S.quick = 1 + V('fa4') / 100;
  return {
    // 长气：时间到了只掉一层，再过 slip 秒掉下一层。返回 true 就是还没散完
    slip: () => { if (!L('fa1') || S.v < 2) return false; S.t = FA.slip; return true; },
    // 贴身：刚出手，前面的怪差一点够不到，就滑过去（上下也靠一点）。已经贴着的不动
    went: (act) => { stick = null; const v = V('fa2') * FA.step; if (!v || FA.no.has(act) || h.z > 1) return; const f = g.foes.filter((q) => live(q) && q.z < 70 && q.st !== 'down' && (q.x - h.x) * h.face > 0 && abs(q.y - h.y) < 40).sort((a, b) => abs(a.x - h.x) - abs(b.x - h.x))[0]; if (!f) return; const d = abs(f.x - h.x) - f.w * 0.5 - FA.keep; if (d < 12 || abs(f.x - h.x) - f.w * 0.5 > reach(act) + v) return; /* 差得太远，滑了也打不到 */ stick = { act, t: 0, d: min(d, v) * h.face, y: max(-14, min(14, f.y + 2 - h.y)) }; if (d > 26) w('stick', { d: stick.d }); },
    // 硬气：每一层少疼一点；接上两招以后，小怪打不断（大王的照样打断），照旧掉一层
    less: () => 1 - (S.v * V('fa3')) / 100,
    firm: (src) => { if (!L('fa3') || S.v < 2 || src === 'boss' || g.boss?.st === 'intro' || h.inv > 0 || h.act === 's9' || h.st !== '') return 0; w('hard'); S.n['顶住'] = (S.n['顶住'] || 0) + 1; return 0.999; },
    // 擒手：摔的人砸到别的怪（大王也算一只），踢的招冷却少一点；一次摔最多算三只
    threw: (f, o) => { if (o.sk !== 's0' && o.sk !== 'cradle') return; if (!thr || thr.sk !== o.sk || g.T0 - thr.at > 4) thr = { sk: o.sk, at: g.T0, l: new Set(), me: null }; if (f === thr.me || f.hug || g.T0 - (f.hugT ?? -9) < 1 || !L('fa5') || thr.l.size >= FA.max || thr.l.has(f) || (o.sk === 's0' && h.t < 400)) return; thr.l.add(f); S.n['擒手'] = (S.n['擒手'] || 0) + 1; cut(FA.kick.filter((k) => g.slots.includes(k)), V('fa5')); },
    // 顶墙：撞上墙再挨一下重的，贴着不掉下来，旁边的也被震到
    wall: (f) => { const v = V('fa6'); if (!v || f.dead || f.waT > g.T) return; f.waT = g.T + FA.again; f.pin = L('fa6') * FA.pin * 1000; const x = f.x; const y = f.y; S.n['顶墙'] = (S.n['顶墙'] || 0) + 1; w('wall', { x, y, z: f.z + f.h * 0.4, d: x > h.x ? 1 : -1 }); const o = { dmg: v / 100, xq: 1, quiet: 1, any: 1, ground: 1, heavy: 1, dir: x > h.x ? 1 : -1 };
      g.later.push(() => { if (!f.dead) hitFoe(f, { ...o, kind: 'wall' }); for (const q of [...g.foes]) if (q !== f && live(q) && q.st !== 'wall' && abs(q.x - x) < FA.r + q.w * 0.5 && abs(q.y - y) < 46) hitFoe(q, { ...o, dmg: o.dmg * FA.half, kind: 'light' }); }); },
    // 每一级都让拳脚重一点（补上没有老被动的那份力气）；借身：摔大王更疼
    mul: (f, o) => ATK * (f?.k === 'boss' && (o.sk === 's0' || o.sk === 'cradle') ? 1 + V('fa7') / 100 : 1),
    // 过肩摔抓不动大王：从它头上翻过去，落在背后再砸。后面没地方站就原地砸
    hop: () => { if (!L('fa7')) return; const f = g.foes.find((q) => q.k === 'boss' && live(q) && (q.x - h.x) * h.face > -20 && abs(q.x - h.x) < 150 + q.w * 0.5 && abs(q.y - h.y) < 52); if (!f) return; const d = h.face; const [a, b] = lim(); const x = f.x + d * (f.w * 0.5 + FA.off); if (x < a || x > b) return; hop = { f, t: 0, x0: h.x, d }; S.n['借身'] = (S.n['借身'] || 0) + 1; w('hop'); },
    // 收势：震开的那一下，最慢的那招少等一会儿，再回一点血
    boom: () => { const v = V('fa8'); if (!v) return; if (g.T0 - healT >= FA.healCd) { healT = g.T0; heal(L('fa8') * MEND.fist); S.n['回血'] = (S.n['回血'] || 0) + 1; } const k = g.slots.filter((s) => !(s === 's7' && h.rage > 0)).sort((a, b) => g.cd[b] - g.cd[a])[0]; if (k) cut([k], v); },
    step: (dt) => { if (h.act === 'cradle') for (const f of g.foes) if (f.hug) f.hugT = g.T0; /* 抱着的那几只自己不算「砸到」 */ if (h.grab) { if (!thr || thr.sk !== 's0' || g.T0 - thr.at > 1) thr = { sk: 's0', at: g.T0, l: new Set(), me: h.grab }; thr.me = h.grab; }
      if (stick) { if (h.act !== stick.act || h.st !== '') stick = null; else { const e = (t) => 1 - (1 - min(1, t / FA.t)) ** 2; const u = e(stick.t + dt) - e(stick.t); const [a, b] = lim(); h.x = min(b, max(a, h.x + stick.d * u)); h.y = min(98, max(4, h.y + stick.y * u)); stick.t += dt; h.ghost = max(h.ghost, 0.03); if (stick.t >= FA.t) stick = null; } }
      if (hop) { const f = hop.f; const d0 = hop.d; hop.t += dt; const u = min(1, hop.t / FA.hop); if (h.act !== 's0' || h.st !== '' || f.dead) { hop = null; h.hop = null; if (h.st === '' && h.act !== 'jump') h.z = 0; } else { const [a, b] = lim(); const x1 = min(b, max(a, f.x + hop.d * (f.w * 0.5 + FA.off))); const s = u * u * (3 - 2 * u); h.x = hop.x0 + (x1 - hop.x0) * s; h.y += (min(98, f.y + 3) - h.y) * min(1, dt * 12); h.z = FA.up * sin(PI * u); h.inv = max(h.inv, 0.12); h.hop = { a: hop.d * PI * 2 * s, u }; if (u >= 1) { hop = null; h.hop = null; h.z = 0; h.face = -d0; w('hopped'); } } }
      // 地狱摇篮滚完弹起来的那一刻：换到大王另一边，最后一脚从背后踢
      if (h.act !== 'cradle') turned = 0; else if (h.bk && !turned) { turned = 1; const f = bossOf(); if (L('fa7') && f) { const d = h.face; const [a, b] = lim(); const x = f.x + d * (f.w * 0.5 + 98); if (x > a && x < b) { h.face = -d; S.n['借身'] = (S.n['借身'] || 0) + 1; w('hop'); } } } },
  };
}
