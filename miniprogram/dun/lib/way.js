// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 三个职业各自的打法（12-31，试手感用）。只算数，Node 里能跑；画面在 way-view.js
//   默认关着：makeRun 的 stat.way 有值才开，core.js 里每个挂接点都先看 W 在不在，关着的时候一个数都不变
//   剑客「剑势」：普攻一套砍满几轮（或者挥刀正好碰上怪打过来、弹开一次），就是「满势」：下一个蓄力招按住 0.3 秒就蓄满，松手放出去才算用掉（27-1-1 主人：不要自动放）。点一下、没蓄满就松手、蓄着闪开，满势都还在
//   格斗家「一口气」：不重样地接招，攒满几招震开一片，打散架势；挨打只掉一层。普攻打完一套算一招
//   枪手「重枪」：没有装弹，按住一直打。后跳或者闪一下，下一枪是大子弹，轰得退怪，还能打上骷髅（隔 wk.js 的 gap 秒才有下一颗）；不跳也行，每打中几发自动有一记小重枪
//   十二种武器一套几下、多快都不一样（wk.js），所以几轮算满、弹开的空当、重枪多疼按武器各写各的，一分钟触发的次数才差不多
//   孩子看不到进度，只在「好了」那一下提示：剑上闪一下、枪口一点紫光（主人 12-31 定：脚下不放记号）；格斗家脚下还有几个小点
import { makePasFist } from './pas-fist.js'; import { makePasGun } from './pas-gun.js'; import { makePasSword } from './pas-sword.js';
export const WAY = {
  sword: { cap: { kat: 1, grt: 3, mac: 1, lit: 2 }, each: { grt: 1 }, win: { kat: 0.12, grt: 0.22, mac: 0.16, lit: 0.12 }, half: 0, off: 0.6, inv: 0.35, bossCd: 0, at: [10, 18, 30, 50], boss: [0.84, 0.72, 0.86, 0.89], mob: [1, 0.85, 1, 1.04] }, // 一套砍满几轮（太刀、钝器一轮都是四下；光剑一轮不到一秒，所以要两轮。巨剑写了 each：砍中一下算一下，三下就满，因为它头一下常把怪推远，按轮算会白砍。量出来都是一分钟 3～7 次）、挥刀后多少秒里算弹开（重的武器举起来就能挡，久一点）、弹开时还掉几成血、小怪停手几秒、弹开后几秒打不到、大王隔几秒才会再被弹得停手
  fist: { cap: 4, low: 3, lowLv: 10, gap: 3.5, layer: 0.02, boom: 1, r: 190, off: 1, bossCd: 8, back: 0.4, fin: 1.5, base: 0.88, boss: [0.95, 0.85, 0.975, 0.945], finB: [1.5, 1, 1, 1] }, // 几招一轮（10 级以前 low 招）、隔多久断、一层多疼多少、震开多疼、多大一圈、小怪站不稳几秒、大王隔几秒能打断一次、接上新招别的招冷却少几秒、最后一招多疼几倍、平常每一下乘几（会接了伤害会涨，这里压一点，免得王者白送）、打大王再乘几、打大王时最后一招几倍（四个数是 10 级、30 级、40 级、50 级，中间慢慢变：等级越高招越多越接得上，打大王就太快；低年级刚开始玩的不压。震开、打断照旧）
  gun: { every: { rev: 6, rfl: 4, can: 3, xbo: 8 }, big: { rev: 1.6, rfl: 1.5, can: 1.5, xbo: 1.8 }, small: { rev: 2.6, rfl: 1.7, can: 1.75, xbo: 2.3 }, up: 1.2, t: 3, boss: [0.95, 0.93, 1, 1.05] }, // 打中几发轮到一记小重枪、大子弹乘几、小重枪乘几、骷髅多疼、骷髅几秒、打大王乘几（10、30、40、50 级，中间慢慢变：三十级上下新被动一下学齐了，打大王偏快；五十级偏慢，补一点）
};
export const RUSH = { ms: 300, ok: 0.7 }; // 满势：从按下去到蓄满几毫秒；松手时蓄到几成就算满（差一点点也算，再早就是点一下）
const { max, min, abs, sign } = Math;
const NOPAR = new Set(['pool', 'beam', 'vent', 'zone', 'root', 'circle', 'ring', 'puff']); // 从地上冒出来的、光柱、大风：剑弹不开
const FREE = new Set(['up', 'thrust', 'bcut', 'dive']); const LOCK = new Set(['cradle', 'flash', 'ult', 's9', 's0', 'tiger']);
export function makeWay({ g, h, stat, cls, ev, stop, setF, stun, area, want, trySkill, ground, cl, hitFoe, bossOf, burn, freeze, boltAt, heal }) {
  const K = { ...WAY[cls], ...(stat.wayK || {}) }; let cap = cls === 'fist' ? (stat.lv < K.lowLv ? K.low : K.cap) : 0; let KW = null; const of = (v) => (v && typeof v === 'object' ? v[KW?.kind] ?? Object.values(v)[0] : v); const n = {}; const cnt = (k) => { n[k] = (n[k] || 0) + 1; };
  const S = g.way = { k: cls, cap, v: 0, used: new Set(), t: 0, win: 0, ok: 0, okAt: -9, n, K }; // v 攒了几格；t 一口气还能接多久；win 弹开的空当
  const LVS = K.at || [10, 30, 40, 50]; const byLv = (v) => { if (!Array.isArray(v)) return v; for (let i = 1; i < 4; i++) if (stat.lv < LVS[i]) return v[i - 1] + (v[i] - v[i - 1]) * max(0, (stat.lv - LVS[i - 1]) / (LVS[i] - LVS[i - 1])); return v[3]; }; const kB = byLv(K.boss); const kF = byLv(K.finB); const kM = byLv(K.mob) || 1;
  const P = cls === 'fist' && hitFoe ? makePasFist({ g, h, S, ev, stat, hitFoe, bossOf, heal }) : null; /* 新被动，没学就是空的 */ const Q = cls === 'gun' && hitFoe ? makePasGun({ g, h, S, ev, stat, hitFoe, burn, freeze, boltAt, heal }) : null; const A = cls === 'sword' && hitFoe ? makePasSword({ g, h, S, ev, stat, heal, weaken: (f, t) => { if (f.dead || f.tough > 0 || f.st === 'weak' || f.st === 'trans' || f.st === 'intro') return false; f.x0 = f.ax = null; f.z = 0; f.hitD = 0; g.zones = g.zones.filter((z) => z.own || (z.k !== 'mark' && z.k !== 'lane')); setF(f, 'weak', 'weak'); f.weakT = t; return true; } }) : null; let par = 0; let a4 = 0; let hitA = ''; let bossT = -9; let fin = ''; let finT = 0; const good = (k) => { S.ok++; S.okAt = g.T0; cnt(k); };
  const shake = (f, cd = 0) => { if (!f || f.dead) return false; if (f.k !== 'boss') { stun(f, cls === 'sword' ? K.off : K.off); return true; } if (f.st !== 'atk' || f.tough > 0 || g.T < bossT) return false; bossT = g.T + cd; f.x0 = f.ax = null; f.z = 0; f.hitD = 0; g.zones = g.zones.filter((z) => z.own || (z.k !== 'mark' && z.k !== 'lane')); setF(f, 'hurt', 'hurt'); f.cd = max(f.cd, 0.9); return true; };
  // ---------- 剑客 ----------
  const full = () => { if (S.v >= cap && !S.lit) { S.lit = 1; A?.full(); ev('way', { k: 'full', x: h.x, y: h.y }); } };
  const guard = (dmg, dir, src) => { // 挨打以前先问：0 照常挨、1 完全弹开、小数是只掉这么多
    if (P) return P.firm(src);
    if (cls !== 'sword' || !(par > 0) || h.inv > 0 || NOPAR.has(src) || (dir === h.face && !A?.back())) return 0; const behind = dir === h.face; if (behind) h.face = -dir; par = 0; S.v = cap; good('弹开'); const hb = g.hb; g.hb = null; h.inv = K.inv; stop(0.09);
    const f = src === 'orb' || src === 'wave' ? null : hb && !hb.dead ? hb : g.foes.filter((q) => !q.dead && q.st === 'atk').sort((a, b) => abs(a.x - h.x) - abs(b.x - h.x))[0]; const near = f && abs(f.x - h.x) < 260 ? f : null; g.later.push(() => { ev('way', { k: 'parry', x: h.x + h.face * 62, y: h.y, z: 84, face: h.face, f: near, orb: !near, ...(behind ? { b: 1 } : {}) }); A?.parry(dmg, near, behind); /* 先算弹开的，再算攒满剑势的：守心只认头一份 */ full(); if (near) shake(near, K.bossCd); }); return K.half || 1; };
  // ---------- 格斗家 ----------
  const boom = () => { const hot = h.rage > 0; good('震开'); P?.boom(); ev('way', { k: 'boom', x: h.x, y: h.y, r: K.r }); let broke = 0; for (const q of [...g.foes]) if (!q.dead && !q.thing && abs(q.x - h.x) < K.r + 20 && abs(q.y - h.y) < 90) { if (q.k === 'boss') { if (q.st === 'atk' && shake(q, K.bossCd)) { broke = 1; cnt('打断大王'); ev('break', { x: q.x, y: q.y, z: q.h }); } } else { q.armor = 0; g.later2.push([0.05, () => stun(q, K.off)]); } } void broke; g.later.push(() => area(h.x, h.y, K.r, { dmg: hot ? 0.2 : K.boom, kind: 'push', heavy: 1, quiet: 1, xq: 1 })); };
  const chain = (key) => { hitA = h.act; if (!key || S.used.has(key)) return; S.used.add(key); S.v++; S.t = S.gap || K.gap; cnt('接招'); if (K.back) for (const s of g.slots) if (s !== key) g.cd[s] = max(0, g.cd[s] - K.back); if (S.v >= cap) { S.v = 0; S.used.clear(); S.t = 0; boom(); } else ev('way', { k: 'chain', n: S.v, x: h.x, y: h.y }); };
  // ---------- 接上手里的武器（wk.js 每一下打完叫一次 on）----------
  const round = () => { if (a4 || S.v >= cap) return; a4 = 1; S.v++; cnt('砍满一轮'); full(); };
  const wear = (wk) => { KW = wk; if (cls === 'sword') { cap = S.cap = of(K.cap); S.win = of(K.win) + (A?.win() || 0); } if (!wk) return;
    const each = K.each?.[wk.kind]; wk.on = (e) => { Q?.on(e); if (!(e.last || each) || !(e.n > 0)) return; if (cls === 'sword') round(); if (cls === 'fist') chain('a'); };
    if (cls === 'gun') { wk.every = of(K.every); wk.power = { big: of(K.big), small: of(K.small) }; wk.shot = (hv) => { S.hitS = new Set(); cnt(hv === 'big' ? '重枪' : '小重枪'); ev('way', { k: hv, x: h.x, y: h.y, face: h.face }); }; wk.hurt = (f, hv) => { if (S.hitS?.has(f)) return; if (S.hitS?.size) { S.hitS.add(f); if (hv === 'big') g.crack?.(f); return; } S.hitS?.add(f); Q?.first(f, hv); /* 在标骷髅以前问：它头上本来有没有 */ cnt(hv === 'big' ? '重枪打中' : '小重枪打中'); if (hv === 'big') g.crack?.(f); ev('way', { k: `${hv}Hit`, x: f.x, y: f.y, z: f.z + min(76, f.h * 0.7), dir: h.face }); }; } Q?.wear(wk); };
  const mul0 = (f, o) => { if (cls !== 'fist') return o.xq ? 1 : f?.k === 'boss' ? kB : kM; if (o.xq) return 1; if (h.rage > 0) return f?.k === 'boss' && stat.lv > 30 ? kB : 1; /* 烧着的时候本来就疼好几倍，不再叠；50 级打大王太快主要是它，所以也压 */ return (f?.k === 'boss' ? kB : 1) * (K.base || 1) * (1 + S.v * K.layer) * (fin && o.sk === fin && g.T < finT ? (f?.k === 'boss' && kF) || K.fin : 1); };
  const lost = () => { if (cls === 'fist' && S.v > 0) { S.v--; const l = [...S.used]; S.used = new Set(l.slice(0, -1)); ev('way', { k: 'lost', n: S.v }); } };
  return { S, guard, wear, lost, less: () => (P ? P.less() : 1), wall: (f) => P?.wall(f), went: (act) => P?.went(act), hop: () => P?.hop(), far: (act) => A?.far(act) ?? 1, charge: () => A?.charge() ?? 1, orb: (s) => { if (A?.orb(s) && S.v < cap) { S.v++; cnt('斩弹攒势'); full(); } },
    mul: (f, o) => { if (P && !o.xq) return mul0(f, o) * P.mul(f, o); if (A && !o.xq) return mul0(f, o) * A.mul(); if (Q && !o.xq) return mul0(f, o) * Q.mul(f, o); return mul0(f, o); },
    hit: (f, o) => { if (o.kind === 'burn' || o.xq) return; P?.threw(f, o); Q?.hit(f, o); A?.hit(f, o); if (cls === 'sword' && h.act === 'a4' && !KW?.has('a4')) round(); /* 开着双刀时是另一套普攻 */ if (cls === 'fist') { const k = o.sk || (FREE.has(h.act) ? h.act : ''); if (k) chain(k); else hitA = h.act; } },
    go: (act) => { if (cls === 'sword' && /^a\d$|^up$|^thrust$/.test(act)) { par = S.win; a4 = 0; } },
    skill: (s) => { if (cls === 'fist' && K.fin > 1 && S.v === cap - 1 && !S.used.has(s)) { fin = s; finT = g.T + 3; cnt('压轴'); ev('way', { k: 'fin', s }); } A?.skill(s, false); },
    // 满势时按住蓄得多快（平常的几倍）；不是满势回 0，照平常的快慢
    rush: (C) => (cls === 'sword' && S.v >= cap ? C.full / (RUSH.ms - C.w) : 0),
    kept: () => { if (cls === 'sword' && S.v >= cap) ev('way', { k: 'kept' }); }, // 点了一下、蓄到一半松手、闪开：满势没花掉，剑上再闪一下告诉孩子还在
    // 松手放出去了：满势到这会儿才用掉，这一刀就是蓄满的
    spend: (s) => { if (cls !== 'sword' || S.v < cap) return; S.v = 0; S.lit = 0; h.cq = 1; good('满势一刀'); A?.skill(s, true); ev('way', { k: 'free', s, x: h.x, y: h.y }); },
    step: (dt) => { par = max(0, par - dt); P?.step(dt); Q?.step(dt); A?.step(dt); if (cls === 'fist') { if (S.v > 0 && (S.t -= dt) <= 0) { if (P?.slip()) lost(); else { S.v = 0; S.used.clear(); ev('way', { k: 'off' }); } } // 打中以后，没用过的招可以半路接上去
      if (hitA && hitA === h.act && !LOCK.has(h.act) && !h.grab && h.st === '' && !(['s8', 's3'].includes(h.act) && h.t < 700)) { const k = g.slots.find((q) => want(q) && q !== h.act && g.cd[q] <= 0); if (k && trySkill()) { cnt('半路接'); hitA = ''; return true; } } if (!h.act) hitA = ''; }
      return false; } };
}
