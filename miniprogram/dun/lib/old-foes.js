// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 老记录里打倒过哪些小怪（12-30）：以前一趟只记一共打倒几只，没分是哪种，藏宝馆里 20 种小怪永远不亮。新记录自己带着（core.js 的 result 里的 foes），这里只管没带的老记录
//   老记录存着这趟的种子（seed），房间里站着哪些怪全由它排，所以打完的那几间能一只一只数回来。**这是照当时的排法抄的一份，以后 core.js 的 layRooms 随便改，这里都别动**，不然以前补的数会变
//   只补一定打倒过的：没打完的那间、大王叫来的帮手、又爬起来的，算不准，不补。排房间时用过一次随机的 sort，手机不一样，抽的随机数是 2～4 个，后面跟着全变——所以几种都排一遍，每种怪取最少的那个数
const { floor, min } = Math; const IDS = 'f1 f2 f3 s1 s2 s3 w1 w2 w3 i1 i2 i3 z1 z2 z3'.split(' '); const K = { g: 'grunt', t: 'stump', s: 'shaman', b: 'bee' }; const KS = Object.values(K);
const PACK = ['ggg', 'ggsg', 'tgg', 'sgbb', 'tgbg', 'sbbg', 'ttgg', 'gbgbs', 'tssg', 'bbbgt']; const LAST = ['tsg', 'gbsg', 'tgbg'];
const rng = (seed) => { let sd = seed >>> 0 || 1; return () => { sd = (sd + 0x6d2b79f5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// 五间房（不算大王那间），每间一串怪；岔路那间看选了哪扇门，在外面补。draws：sort 抽了几个随机数
export const oldRooms = (dun, diff, seed, draws) => {
  const n = IDS.indexOf(dun); const R = rng(seed); const hard = min(10, 3 + (n % 3) * 2 + (n > 2 ? 2 : 0) + diff * 2); const big = (l) => (dun[0] === 'w' && R() < 0.6 ? `${l}g` : l); const wave = () => big(PACK[floor(R() * hard)]);
  const props = (w) => { for (let x = 260; x < w - 160; x += 230 + R() * 170) { R(); R(); } }; const room = (w, f) => { const l = f(); props(w); return l; }; for (let i = 0; i < draws + 1; i++) R();
  return [room(1450, () => big(PACK[n % 3 ? 1 : 0]) + wave()), room(n ? 1850 : 1500, () => wave() + wave() + (n ? wave() : '')), '', room(1850, () => wave() + wave() + (n ? wave() : '')), room(1500, () => wave() + big(LAST[floor(R() * 3)]))];
};
const count = (s) => Object.fromEntries(Object.entries(K).map(([c, k]) => [k, s.split(c).length - 1])); const least = (l) => Object.fromEntries(KS.map((k) => [k, min(...l.map((o) => o[k]))]));
export const oldFoes = (e) => {
  const none = count(''); if (!IDS.includes(e.dun) || ![0, 1, 2].includes(e.diff) || !Number.isFinite(e.seed)) return none; const done = min(5, (floor(Number(e.rooms)) || 0) + (e.hidden && e.win ? 1 : 0)); /* 从暗门出来直接进下一间，藏着暗门的那间打完了却没算进 rooms。没打赢的不加：在暗室里直接退出的，那时已经算上了，分不清 */ if (!(done > 0)) return none;
  const from = e.win ? 5 - done : 0; const to = from + done; const side = { chest: 'ggb', elite: e.diff ? 'tgs' : 'tg', ore: 'gt' }; const forks = side[e.fork] ? [side[e.fork]] : Object.values(side); const l = [];
  for (const d of [2, 3, 4]) { const rooms = oldRooms(e.dun, e.diff, e.seed, d); for (const f of from <= 2 && to > 2 ? forks : ['']) { const s = rooms.map((r, i) => (i < from || i >= to ? '' : i === 2 ? f : r)).join(''); if (s.length <= (Number(e.kills) || 0)) l.push(count(s)); } } // 比记下的总数还多，说明这种排法不是当时那一种
  return l.length ? least(l) : none;
};
