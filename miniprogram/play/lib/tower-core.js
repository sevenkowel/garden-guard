// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 用心闯塔的规则（12-26，方案 docs/design/2026-12-26-用心闯塔方案.md）：只算数，不碰画面。游戏（tower.js）、摆塔（scripts/gen-tower.mjs）、自测（scripts/test-tower.mjs）共用这一份
//   一座塔三段，一段三层 + 顶上一个（看门的 / 大王）。一层 7 格 a…g：a、g 放东西，b、f 有怪或门守着，d 有怪，c、e 是梯子和站的地方
//   格子编号 0～15：第 f 层（从 0 数）的 a b d f g 是 f*5+0…4，顶上是 15。单数层的梯子在 e，双数层在 c，一开始站在 1 层 c
//   怪 { h 几刀才倒, a 还手一下疼几颗 }：你先动手，倒下前它每次还手。剑多砍一份，盾每下少疼一颗、最少疼 1 颗；mage 的盾挡不住
const { min, max, ceil, floor } = Math;
export const CAP = 10; export const KEEP = 4; export const CAMP = 6; export const BOSS = 15; export const WELL = 3; // 满心；换东西后自己至少留几颗；篝火补到几颗；许愿井一次几颗
const KIND = { S: 'sword', D: 'shield', K: 'key', '#': 'door', B: 'bomb' };
// 一段写成 16 个词：S 剑 D 盾 K 钥匙 # 门 B 樱桃炸弹，数字是心，@S / @D 许愿井换剑 / 盾，「几刀,还手」是怪，后面带 m 的是法师
export const parse = (str) => str.split(' ').map((v, i) => { if (KIND[v]) return { k: KIND[v] }; if (v[0] === '@') return { k: 'well', give: KIND[v[1]] }; if (v.length === 1) return { k: 'heart', n: +v }; const [h, a] = v.split(','); return { k: i === BOSS ? 'boss' : 'mob', h: +h, a: parseInt(a, 10), mage: v.endsWith('m') }; });
export const start = (c = {}) => ({ hp: c.hp || CAP, sw: c.sw || 0, sh: c.sh || 0, free: c.free || 0, bomb: c.bomb || 0, keys: c.keys || 0, king: c.king || 0, weak: c.weak || 0, nap: -1, link: 0, rain: 0, mid: 0, at: -1, left: 0xffff, win: false });
export const has = (s, i) => !!(s.left >> i & 1);
// 现在走得到的那几样（按格子编号的位）。link：墙塌出来的近路，1 是一二层之间，2 是二三层之间
const memo = [new Int32Array(65536), new Int32Array(65536), new Int32Array(65536)];
function front(left, link) {
  const m = memo[link][left]; if (m) return m - 1; const up = (i) => left >> i & 1; let hub = 1; // 0:1c 1:1e 2:2c 3:2e 4:3c 5:3e
  for (let was = 0; was !== hub;) { was = hub; for (let f = 0; f < 3; f++) if (!up(f * 5 + 2) && hub >> f * 2 & 3) hub |= 3 << f * 2; if (hub & 0b1010) hub |= 0b1010; if (hub & 0b10100) hub |= 0b10100; if (link === 1 && hub & 0b101) hub |= 0b101; if (link === 2 && hub & 0b101000) hub |= 0b101000; }
  let o = 0; const add = (i) => { if (up(i)) o |= 1 << i; }; for (let f = 0; f < 3; f++) { const b = f * 5; if (hub >> f * 2 & 3) add(b + 2); if (hub >> f * 2 & 1) { if (up(b + 1)) add(b + 1); else add(b); } if (hub >> f * 2 & 2) { if (up(b + 3)) add(b + 3); else add(b + 4); } } if (hub >> 5 & 1) add(BOSS);
  memo[link][left] = o + 1; return o;
}
export const hits = (s) => { const f = front(s.left, s.link); const o = []; for (let i = 0; i < 16; i++) if (f >> i & 1) o.push(i); return o; };
export const canReach = (s, i) => !!(front(s.left, s.link) >> i & 1);
// 走过去的路：一格一格 [层, 列 0～6]，最后一格是要去的地方（顶上是 [3, 4]）
export const cellOf = (i) => (i === BOSS ? [3, 4] : i < 0 ? [0, 2] : [floor(i / 5), [0, 1, 3, 5, 6][i % 5]]); const idAt = (f, x) => { const j = [0, 1, -1, 2, -1, 3, 4][x]; return j < 0 ? -1 : f * 5 + j; };
export function path(s, to) {
  const key = (f, x) => f * 7 + x; const [f0, x0] = cellOf(s.at); const goal = key(...cellOf(to)); const from = new Map([[key(f0, x0), -1]]); const q = [[f0, x0]]; const ladder = (f, x) => x === (f % 2 ? 2 : 4) || (s.link === f + 1 && x === (f % 2 ? 4 : 2));
  while (q.length) { const [f, x] = q.shift(); if (key(f, x) === goal) break; const go = f > 2 ? [] : [[f, x - 1], [f, x + 1]]; if (f < 3 && ladder(f, x)) go.push([f + 1, x]); if (f > 0 && ladder(f - 1, x)) go.push([f - 1, x]); for (const [a, b] of go) { if (b < 0 || b > 6) continue; const k = key(a, b); if (from.has(k)) continue; const id = a > 2 ? BOSS : idAt(a, b); if (id >= 0 && has(s, id) && k !== goal) continue; from.set(k, key(f, x)); q.push([a, b]); } }
  const o = []; if (!from.has(goal)) return o; for (let k = goal; k !== -1 && from.get(k) !== -1; k = from.get(k)) o.unshift([floor(k / 7), k % 7]); return o;
}
// 打它掉几颗心。seg.last 是有大王的那段：king（大王变弱）只在那儿管用
const bite = (t, s, weak = 0) => max(0, ceil(t.h / (1 + s.sw)) - 1 - weak) * (t.mage ? t.a : max(1, t.a - s.sh)); // weak：变弱了，少还几次手（减它每下的疼，装备齐了会一点用都没有）
export const cost = (seg, s, i) => bite(seg.put[i], s, i === BOSS ? s.weak + (seg.last ? s.king : 0) : 0);
export const kingCost = (put, s) => bite(put[BOSS], s, s.king);
export const price = (seg, s, i) => ((s.free && i !== BOSS) || s.nap === i ? 0 : cost(seg, s, i)); // 护身符：下一个怪白打，看门的不算
export const isFoe = (t) => t.k === 'mob' || t.k === 'boss';
// 能不能动它：'' 可以，不然是为什么不行
export function why(seg, s, i, bomb = false) {
  const t = seg.put[i]; if (bomb) return s.bomb && t.k === 'mob' ? '' : 'bomb'; if (isFoe(t)) return price(seg, s, i) < s.hp ? '' : 'hp';
  if (t.k === 'door') return s.keys ? '' : 'key'; if (t.k === 'heart') return s.hp < CAP ? '' : 'full'; if (t.k === 'well') return s.hp > WELL ? '' : 'well'; return '';
}
export function act(seg, s, i, bomb = false) {
  if (!has(s, i) || !canReach(s, i) || why(seg, s, i, bomb)) return null; const t = seg.put[i]; const n = { ...s, at: bomb ? s.at : i, left: s.left & ~(1 << i) };
  if (bomb) n.bomb--; else if (isFoe(t)) { n.hp -= price(seg, s, i); if (i !== BOSS && s.nap !== i && cost(seg, s, i)) n.free = 0; /* 本来就不疼的，不费护身符 */ } else if (t.k === 'door') n.keys--; else if (t.k === 'key') n.keys++; else if (t.k === 'bomb') n.bomb++; else if (t.k === 'heart') n.hp = min(CAP, n.hp + t.n + s.rain); else if (t.k === 'sword') n.sw++; else if (t.k === 'shield') n.sh++; else if (t.k === 'well') { n.hp -= WELL; if (t.give === 'sword') n.sw++; else n.sh++; }
  if (t.k === 'boss') n.win = true; return n;
}
// 上平台：心不到 6 颗补到 6 颗，这一段漏拿的剑和盾滚过来（许愿井里的不算漏拿）；钥匙、看门怪变弱只管一段
export function rest(seg, s) { let { sw, sh } = s; let miss = 0; seg.put.forEach((t, i) => { if (!has(s, i)) return; if (t.k === 'sword') { sw++; miss++; } if (t.k === 'shield') { sh++; miss++; } }); return { hp: max(CAMP, s.hp), sw, sh, free: s.free, bomb: s.bomb, king: s.king, keys: 0, weak: 0, miss }; }

// ---------- 平台上的奇遇：两样选一样。pay 给几颗心；拿到什么都写在牌子上，没有碰运气的 ----------
export const EVS = {
  shop: { say: '路过的商人', o: [{ pay: 2, sh: 1 }, {}] },
  smith: { say: '打铁的师傅', o: [{ pay: 3, sw: 1 }, {}] },
  box: { say: '两个箱子，只能开一个', o: [{ sw: 1 }, { hp: 4 }] },
  spring: { say: '一口泉水', o: [{ hp: 10 }, { free: 1 }] },
  hurt: { say: '蒲公英受伤了', o: [{ pay: 2, free: 1 }, {}] },
  seed: { say: '守护树送你一样', o: [{ sh: 1 }, { hp: 4 }] },
  gate: { say: '两扇门，挑一边走', o: [{ way: 0 }, { way: 1 }] },
  grind: { say: '磨剑石，盾能磨成剑', o: [{ sh: -1, sw: 1 }, {}] },
  cherry: { say: '樱桃大叔', o: [{ bomb: 1 }, { hp: 3 }] },
  wish: { say: '许愿井', o: [{ pay: 3, weak: 1 }, {}] },
  envoy: { say: '大王派来的信使', o: [{ king: 1 }, { hp: 10 }] },
  snail: { say: '搬家的蜗牛', o: [{ pay: 1, keys: 1 }, {}] },
};
export const afford = (hp, o) => !o.pay || hp - o.pay >= KEEP;
export const after = (c, o) => ({ ...c, hp: min(CAP, c.hp - (o.pay || 0) + (o.hp || 0)), sw: c.sw + (o.sw || 0), sh: c.sh + (o.sh || 0), free: min(1, c.free + (o.free || 0)), bomb: c.bomb + (o.bomb || 0), keys: o.keys || 0, king: c.king + (o.king || 0), weak: o.weak || 0 });
// 这会儿碰不碰得上：换不起的、没意思的（护身符已经有了、下一段没有门却送钥匙）不出现。next：下一段的几条路
export function fits(e, c, part, next) {
  const E = EVS[e]; if (!afford(c.hp, E.o[0])) return false; if (E.o.some((o) => o.free) && c.free) return false; if (e === 'spring' && c.hp > 8) return false; if (e === 'gate') return next.length > 1; if (e === 'grind') return c.sh > 1; if (e === 'wish') return part === 0; if (e === 'snail') return next.every((p) => p.put.some((t) => t.k === 'door')); return true;
}
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const mix = (l, R) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = floor(R() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
// 同一个 seed 碰到的奇遇一样（抢占领时大家的 seed 就是关号）
export const pickEvent = (seed, part, c, next, seen = []) => mix(Object.keys(EVS), rng(seed * 31 + part * 7 + 5)).find((e) => !seen.includes(e) && fits(e, c, part, next)) || 'box';

// ---------- 爬到一半突然发生的事：一段一次，只有好事，所以原来走得通的一定还走得通 ----------
export const MIDS = ['fly', 'quake', 'fight', 'nap', 'meteor', 'wall', 'rain', 'pal'];
export const midPlan = (seed, part) => { const R = rng(seed * 131 + part * 17 + 3); return { at: 2 + floor(R() * 3), k: mix(MIDS, R) }; };
// 返回 { s 新的局面, at 哪一格出的事, by 谁干的 }；这会儿不合适就返回 null，换下一种
export function midDo(e, seg, s) {
  const L = [...Array(15).keys()].filter((i) => has(s, i)); const mobs = L.filter((i) => seg.put[i].k === 'mob' && price(seg, s, i) > 0); const n = { ...s, mid: 1 }; const drop = (i) => { n.left &= ~(1 << i); return n; };
  if (e === 'fly') return s.hp <= CAP - 2 ? { s: { ...n, hp: s.hp + 2 } } : null;
  if (e === 'quake') { const d = L.find((i) => seg.put[i].k === 'door'); return d == null ? null : { s: drop(d), at: d }; }
  if (e === 'fight') { for (const f of [2, 1, 0]) { const l = mobs.filter((i) => floor(i / 5) === f); if (l.length > 1) return { s: drop(l[1]), at: l[1], by: l[0] }; } return null; }
  if (e === 'nap') { const d = [...mobs].sort((a, b) => cost(seg, s, b) - cost(seg, s, a))[0]; return d == null || s.free ? null : { s: { ...n, nap: d }, at: d }; }
  if (e === 'meteor') { const w = { ...n, weak: s.weak + 1 }; return cost(seg, w, BOSS) < cost(seg, s, BOSS) ? { s: w, at: BOSS } : null; }
  if (e === 'wall') { for (const l of [2, 1]) { const w = { ...n, link: l }; if (front(s.left, l) !== front(s.left, 0)) return { s: w, link: l }; } return null; }
  if (e === 'rain') return L.filter((i) => seg.put[i].k === 'heart').length > 1 ? { s: { ...n, rain: 1 } } : null;
  if (e === 'pal') return s.free || s.nap >= 0 || mobs.length < 2 ? null : { s: { ...n, free: 1 } };
  return null;
}

// ---------- 算路：这一段从 s 出发过不过得去；最多剩几颗 ----------
// 同样的局面，心多的一定不比心少的差，所以只记最多的那次
export function solve(seg, s0, any = false) {
  const seen = new Map(); let best = -1; let first = null; const st = [[s0, null]]; // any：过得去就行，不找最好的
  while (st.length) { const [s, m] = st.pop(); for (const i of hits(s)) for (const b of s.bomb && seg.put[i].k === 'mob' ? [false, true] : [false]) { const n = act(seg, s, i, b); if (!n) continue; const f = { v: i + (b ? 100 : 0), up: m }; if (n.win) { if (n.hp > best) { best = n.hp; first = f; } if (any) return { best, first: f.v }; continue; } const k = n.left * 64 + n.keys * 16 + n.free * 8 + n.bomb; if ((seen.get(k) ?? -1) >= n.hp) continue; seen.set(k, n.hp); st.push([n, f]); } }
  const path = []; for (let q = first; q; q = q.up) path.unshift(q.v); return { best, first: path[0] ?? null, path, n: seen.size };
}
export const passes = (seg, s) => solve(seg, s, true).best >= 0;
export const starOf = (hp) => (hp >= 4 ? 3 : hp >= 2 ? 2 : 1); // 打赢大王时还剩几颗：4 颗三星，2 颗两星
// 上平台、过奇遇以后，手里最少会是什么样（心越多、东西越多只会更好走，所以只验这些最差的）。put 是前面几段，摆塔和自测都用它
export function worst(segs, part) {
  const g = segs.slice(0, part).flatMap((x) => x.put); const sw = g.filter((t) => t.k === 'sword').length; const sh = g.filter((t) => t.k === 'shield').length; if (!part) return [{ hp: CAP }];
  const way = (c) => [{ ...c, hp: 6 }, { ...c, hp: 4, sh: c.sh + 1 }, { ...c, hp: 4, sw: c.sw + 1 }, { ...c, hp: 5, keys: 1 }, { ...c, hp: 4, weak: 1 }, { ...c, hp: 4, free: 1 }, ...(c.sh > 1 ? [{ ...c, hp: 6, sh: c.sh - 1, sw: c.sw + 1 }] : [])];
  if (part === 1) return way({ sw, sh }); const s1 = segs[0].put.filter((t) => t.k === 'shield').length; return [{ sw, sh }, { sw, sh: sh + 1 }, { sw: sw + 1, sh }, ...(s1 > 1 ? [{ sw: sw + 1, sh: sh - 1 }] : [])].flatMap(way);
}
