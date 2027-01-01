// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 二十四个被动怎么起作用（名字、数字、说明在 pas.js，画面在 pas-view.js）。只算数，Node 里能跑；由 way.js 调
//   一个都没学时 makePas 回 null，每个挂接点都先看它在不在：没学就一个数都不变
//   **自己放出来的不再引发自己**：剑气、剑痕炸开、影子、飞剑、爆裂拳、撞倒、武神、弹珠、导弹、大炮打的都带 ps（是哪一个被动），不算「砍中几下」、不涨连击、不攒气、不吸血、不触发武器上的本事
//   S.help 记每个被动帮了多少（打完一关算账用，result.js）：dmg 多打的、hp 回的血、cut 挡掉的、n 起作用几次
//   画面要知道的都在 S 里（影子、武神、飞剑、导弹…的位置和还剩几秒）和 pas 事件里：{ k: 哪一个, … }
import { PASSIVE, pasV, pasN, NEED } from './pas.js'; import { REG } from './data.js';
const { max, min, abs, sign } = Math;
export const PR9 = {
  tap: 0.07, // 两次「打中」至少隔几秒才算两下：一刀扫到三只算一下，连着好几下的招不会一下子攒满
  wave: { v: 620, life: 0.5, y: 32, fan: [0, 60, -60] }, leech: { hits: 12, pot: 9, back: 0.9 }, // 吸血：pot 一口气最多回百分之几的血，以后每秒长回 back：不会站着不死
  scar: 5, scarT: 5, scarA: 0.16, shade: 3, echo: 0.09, sw: { per: 3, max: 6, far: 560, v: 1750, wait: 0.16, gap: 0.052 }, rage: 0.65, // 掉了这么多血就是最疼
  crack: 5, crackT: 4, combo: 30, dash: 0.06, stand: [1.5, 270], blast: [4, 112, 0.12], chain: [0.9, 130], chainCd: 1, god: [3, 6], // god：几套连招、出来几秒
  hop: [4, 250, 0.1], shield: 10, mis: [10, 0.5, 0.09], ars: [6, 0.1, 0.5, 560], cd: { fire: 1, ice: 4, light: 1.8, dark: 1.2 }, bulA: 0.2, bolt: 0.5, sip: 0.8, // 属性子弹：几秒起作用一次、小闪电多疼、暗一次回几成血（%），隔的时间就是上限
};
export function makePas({ cls, g, h, S, ev, stat, hitFoe, burn, freeze, boltAt, addSh, R }) {
  const Q = PR9; const L = (k) => (PASSIVE[k].c === cls && stat.pas?.[k]) || 0; if (!Object.keys(PASSIVE).some(L)) return null; const V = (k) => pasV(k, L(k)); const N = (k) => pasN(k, L(k));
  const help = S.help = {}; const aid = (k, t, v) => { const q = (help[k] ??= { dmg: 0, hp: 0, cut: 0, n: 0 }); q[t] += v; }; const say = (k, o = {}) => { aid(k, 'n', 1); ev('pas', { k, x: h.x, y: h.y, face: h.face, ...o }); };
  let wk = null; let PU = 1; let DPS = 4; let kind = ''; // PU：手里这把武器普攻平均一下多疼，「有普攻几成疼」都照它算；DPS：一直打普攻一秒有几个 PU，大炮照它算
  const live = (f) => !f.dead && !f.thing && !(f.inv > 0) && f.st !== 'intro' && f.st !== 'trans'; const mid = (f) => f.z + min(76, f.h * 0.55); const later = (t, fn) => g.later2.push([t, fn]); const near = (r, x = h.x, y = h.y, no = null) => g.foes.filter((f) => live(f) && f !== no && abs(f.x - x) < r).sort((a, b) => abs(a.x - x) + abs(a.y - y) * 1.5 - abs(b.x - x) - abs(b.y - y) * 1.5);
  const sec = (k, f, pc, o = {}) => hitFoe(f, { ps: k, wk: 1, quiet: 1, any: 1, ground: 1, kind: 'ps', dmg: (pc / 100) * PU, dir: sign(f.x - h.x) || h.face, ...o }); const heal = (k, p) => { if (h.hp <= 0 || h.hp >= h.max) return 0; const v = min(h.max - h.hp, (h.max * p) / 100); h.hp += v; aid(k, 'hp', v); return v; };
  let tapT = -9; let acts = 0; let acted = false; let bossN = 0; let pot = Q.leech.pot; let shN = 0; let swN = 0; let fist = 0; let sets = 0; let setA = false; let dash = null; let used = 0; let chT = -9; let fired = 0; let hopN = 0; let misN = 0; let arsN = 0; let gunT = 0; let gmT = 0; let calm = 0; let bulT = -9; let elT = -9; let elV = -9; let bk = []; let mine = 0;
  Object.assign(S, { waves: [], fly: [], mis: [], hops: [], swords: 0, shade: 0, god: 0, ars: 0, shOn: 0, shW: 0 }); const EL = L('elem') ? stat.el || 'fire' : ''; const weak = REG[g.reg]?.weak === EL ? 2 : 1; const fast = () => { S.fast = 1 + (L('quick') ? V('quick') / 100 : 0) + (L('combo') ? (V('combo') / 150) * min(1, g.combo / Q.combo) : 0); }; fast();
  // 打中了一下（一刀扫到几只只算一下）：各样「打中几下」都从这里数
  const tap = (f) => { if (g.T0 - tapT < Q.tap) return; tapT = g.T0;
    if (L('leech') && f.k === 'boss' && ++bossN >= Q.leech.hits) { bossN = 0; suck(f, V('leech')); }
    if (L('shade') && !(S.shade > 0) && ++shN >= (NEED.shade[kind] ?? 10)) { shN = 0; S.shade = Q.shade; say('shade'); }
    if (L('swords') && S.swords < Q.sw.max && ++swN >= Q.sw.per) { swN = 0; S.swords++; ev('pas', { k: 'swords', up: S.swords }); }
    if (L('missile') && ++misN >= Q.mis[0]) { misN = 0; fire(N('missile'), V('missile')); say('missile'); }
    if (L('arsenal') && !(S.ars > 0) && ++arsN >= (NEED.arsenal[kind] ?? 50)) { arsN = 0; S.ars = Q.ars[0]; gunT = 0.45; gmT = 0.7; say('arsenal'); } };
  const suck = (f, p) => { const q = min(p, pot); if (q < 0.2) return; const v = heal('leech', q); if (v > 0) { pot -= q; say('leech', { f, x0: f.x, y0: f.y, z0: mid(f), v: Math.round(v) }); } };
  let gmN = 0; const fire = (n, pc, from = '') => { const l = near(700); if (!l.length) return; for (let j = 0; j < n; j++) { const i = from ? gmN++ % 2 : j; S.mis.push({ i, t: -j * Q.mis[2], d: Q.mis[1] + i * 0.05, f: l[i % min(l.length, 2)], pc, k: from || 'missile', x0: h.x - h.face * (18 + i * 5), y0: h.y, z0: 104 + i * 9, s: [1, 0.55, 1.3][i % 3], face: h.face }); } };
  const volley = () => { const l = near(Q.sw.far); if (!l.length) return; const n = S.swords; S.swords = 0; swN = 0; const big = l.find((f) => f.k === 'boss'); for (let i = 0; i < n; i++) { const f = big && i % 2 ? big : l[i % l.length]; S.fly.push({ i, t: -Q.sw.wait - i * Q.sw.gap, d: max(0.07, (abs(f.x - h.x) + 60) / Q.sw.v), f, face: h.face }); }; say('swords', { go: 1 }); };
  const flat = (f) => { bk = []; const b = []; if (L('whet')) b.push(['whet', V('whet') / 100]); if (L('rage')) { const u = min(1, (1 - h.hp / h.max) / Q.rage); if (u > 0.02) b.push(['rage', (V('rage') / 100) * u]); } if (L('crack') && f?.ck > 0) b.push(['crack', (V('crack') / 100) * f.ck]); if (L('combo')) { const u = min(1, g.combo / Q.combo); if (u > 0) b.push(['combo', (V('combo') / 100) * u]); } return b; };
  const pass = (b) => { let m = 1; for (const [, v] of b) m *= 1 + v; bk = b; return m; };
  return {
    wear: (q) => { wk = q; kind = q?.kind || ''; if (!q) return; let n = 0; let d = 0; for (const a of q.T.acts) for (const [, o] of a[3]) { d += o.dmg; if (o.t === 'shot') n++; } PU = (d * q.T.k) / (n || q.T.acts.length); DPS = (d * q.T.k) / q.T.acts.reduce((t, a) => t + a[1] / 1000, 0) / PU; },
    // 这一下一共乘几。o.gold：会心一剑，画面上跳金色大数字
    mul: (f, o) => { if (o.ps) return o.raw ? 1 : pass(flat(f)); const b = flat(f); o.gold = 0; if (L('crit') && R() * 100 < V('crit')) { o.gold = 1; b.push(['crit', 1]); } if (dash && dash.act === h.act && (dash.at < 0 || g.T0 - dash.at < Q.dash)) { b.push(['godstep', V('godstep') / 100]); if (dash.at < 0) { dash.at = g.T0; say('godstep', { f, x0: f.x, y0: f.y, z0: mid(f) }); } } if (EL) b.push(['elem', (V('elem') / 100) * weak]); if (L('bull') && !o.wk && !f.thing && o.kind !== 'burn' && g.T0 - bulT > Q.bulA) { bulT = g.T0; if (++fired >= V('bull')) { fired = 0; b.push(['bull', 1]); o.gold = 1; say('bull', { f, x0: f.x, y0: f.y, z0: mid(f) }); } } /* 技能打的也算枪：隔一小会儿算一枪 */ if (o.b9?.bull) { b.push(['bull', 1]); o.gold = 1; } if (o.pc) b.push(['pierce', 0]); return pass(b); },
    hit: (f, o, dmg) => { if (f.thing) return; if (f.hp <= 0 && !f.kd) { f.kd = 1; if (L('leech')) suck(f, V('leech')); } if (o.kind === 'burn') return; for (const [k, b] of bk) { const v = dmg - dmg / (1 + b); aid(k, 'dmg', v); dmg -= v; } if (o.ps) { aid(o.ps, 'dmg', dmg); return; } if (o.pc) aid('pierce', 'dmg', dmg);
      const d = o.dir || sign(f.x - h.x) || 1; if (o.gold && cls === 'sword') say('crit', { f, x0: f.x, y0: f.y, z0: mid(f), d }); if (!o.wk && !acted && L('blast')) { acted = true; punch(); } /* 放一招打中了也算一拳 */ if (L('whet')) ev('pas', { k: 'whet' }); if (o.wk && L('quick')) aid('quick', 'dmg', dmg * (1 - 1 / (1 + V('quick') / 100))); tap(f);
      // 同一只身上一层层加的：一下算一层
      if (L('scar') && f.hp > 0 && g.T0 - (f.scA ?? -9) >= Q.scarA) { f.scA = g.T0; f.sc = (f.scT > g.T0 ? f.sc || 0 : 0) + 1; f.scT = g.T0 + Q.scarT; f.scD = d; if (f.sc >= Q.scar) { f.scB = g.T0; later(0.08, () => { f.sc = 0; if (f.dead) return; say('scar', { f, x0: f.x, y0: f.y, z0: mid(f) }); sec('scar', f, V('scar'), { heavy: 1 }); }); } }
      if (L('crack') && f.hp > 0 && g.T0 - (f.ckA ?? -9) >= Q.tap) { f.ckA = g.T0; const was = f.ckT > g.T0 ? f.ck || 0 : 0; f.ck = min(Q.crack, was + 1); f.ckT = g.T0 + Q.crackT; if (f.ck === Q.crack && was < Q.crack) say('crack', { f, x0: f.x, y0: f.y, z0: mid(f) }); }
      if (L('combo') && g.combo > 2) { aid('combo', 'n', 1); ev('pas', { k: 'combo', n: g.combo }); }
      // 影子、武神：你打中什么，它慢一点点也打一下
      for (const [k, on] of [['shade', S.shade], ['wargod', S.god]]) if (on > 0 && f.hp > 0) { const raw = (dmg * V(k)) / 100; later(k === 'wargod' ? 0.05 : Q.echo, () => { if (!f.dead) sec(k, f, 0, { raw, dir: d, heavy: k === 'wargod' }); }); }
      // 打飞的怪一路撞过去；大王推不动，改成多疼一下
      if (L('chain') && ['blow', 'push', 'launch'].includes(o.kind)) { if (f.k === 'boss') { if (g.T0 - chT > Q.chainCd) { chT = g.T0; later(0.06, () => { if (f.dead) return; say('chain', { f, x0: f.x, y0: f.y, z0: mid(f) }); sec('chain', f, V('chain'), { heavy: 1 }); }); } } else if (o.kind !== 'launch') f.bowl = { t: g.T0 + Q.chain[0], G: { n: N('chain'), l: new Set([f]) } }; }
      if (o.b9?.hop && !o.b9.did) { o.b9.did = 1; S.hops.push({ f, n: N('hop'), t: 0, x: f.x, y: f.y, z: mid(f), to: null, l: new Set([f]) }); say('hop'); }
      if (!EL) return; const at = { f, x0: f.x, y0: f.y, z0: mid(f), d, el: EL }; if (g.T0 - elV > 0.09) { elV = g.T0; ev('pas', { k: 'elem', ...at }); } if (g.T0 - elT < Q.cd[EL]) return; elT = g.T0; aid('elem', 'n', 1);
      if (EL === 'fire') g.later.push(() => burn(f)); else if (EL === 'ice') g.later.push(() => freeze(f, 0.9)); else if (EL === 'light') { const q = near(200, f.x, f.y, f)[0] || f; g.later.push(() => boltAt(q.x, q.y, Q.bolt, { ps: 'elem', wk: 1, kind: 'ps' })); } else { heal('elem', Q.sip); ev('pas', { k: 'elem', sip: 1, ...at }); } },
    // 出手了（go 之后）：跑着打的第一下
    went: (act) => { acted = setA = false; dash = L('godstep') && h.runT > 0.36 && act !== 'back' && act !== 'bcut' && act !== 's7' ? { act, at: -1 } : null; },
    // 普攻一下一下：n 打中几只（0 也会叫）。一下里有好几段的只算头一段
    on: (e) => { if (e.n > 0 && e.last && !setA) { setA = true; set(); } if (acted && cls !== 'gun') return; if (L('wave') && ++acts >= 3) { acts = 0; acted = true; cast(); } if (e.n > 0) { acted = true; punch(); } else if (cls === 'sword') acted = true; },
    set, // 打完一套：普攻打到最后一下，或者接满一轮招把怪震开（way.js），都算
    swung: () => { if (!acted && L('wave') && ++acts >= 3) { acts = 0; cast(); } acted = true; }, // 开着双刀时是另一套普攻，不走 wk.js
    // 枪手：这一颗子弹是不是正中红心、弹不弹
    bullet: (f) => { const o = {}; if (L('bull') && ++fired >= V('bull')) { fired = 0; o.bull = 1; if (f) say('bull', { f, x0: f.x, y0: f.y, z0: mid(f) }); } if (L('hop') && ++hopN >= Q.hop[0]) { hopN = 0; o.hop = 1; } return o; },
    pierce: () => (L('pierce') ? [N('pierce'), V('pierce') / 100] : null), pierced: (x, y, z) => say('pierce', { x0: x, y0: y, z0: z }),
    less: (d) => { calm = 0; if (!L('iron')) return 1; aid('iron', 'cut', (d * V('iron')) / (100 - V('iron'))); return 1 - V('iron') / 100; }, hurt: () => { if (L('iron')) say('iron'); }, run: () => N('godstep'),
    shut: (a, left) => { if (!(mine > 0)) return; const q = min(a, mine); mine -= q; aid('shield', 'cut', q); S.shOn = left > 0 ? 1 : 0; if (left <= 0) { mine = 0; say('shield', { off: 1 }); } else ev('pas', { k: 'shield', hit: 1 }); },
    // 血打光的那一下：站稳、回血，把旁边的全震飞
    save: () => { if (!L('stand') || used) return false; used = 1; h.hp = 1; const v0 = Math.round(heal('stand', V('stand'))); h.inv = Q.stand[0]; h.act = h.z > 1 ? 'jump' : ''; h.t = h.z > 1 ? 600 : 0; h.st = ''; h.vx = h.gx = h.gy = 0; h.chill = 0; say('stand', { v: v0 }); g.later.push(() => { for (const f of g.foes) if (live(f) && abs(f.x - h.x) < Q.stand[1]) { if (f.k === 'boss') continue; f.armor = 0; sec('stand', f, 50, { kind: 'blow', heavy: 1, dir: sign(f.x - h.x) || 1 }); } }); return true; },
    firm: () => (S.god > 0 && h.inv <= 0 && h.st === '' && h.act !== 's9' ? 0.999 : 0),
    step: (dt) => { fast(); pot = min(Q.leech.pot, pot + Q.leech.back * dt); S.shade = max(0, S.shade - dt); S.god = max(0, S.god - dt); S.rage = L('rage') ? min(1, (1 - h.hp / h.max) / Q.rage) : 0; for (const f of g.foes) { if (f.ck && f.ckT < g.T0) f.ck = 0; if (f.sc && f.scT < g.T0) f.sc = 0; if (f.bowl) bowl(f); if (f.hp <= 0 && !f.kd && !f.thing) { f.kd = 1; if (L('leech')) suck(f, V('leech')); } /* 流血、斩杀倒下的也算 */ }
      if (L('shield') && h.hp > 0) { calm += dt; const w = Math.round((h.max * V('shield')) / 100); if (calm >= Q.shield && mine < w && g.sh < w) { addSh(V('shield')); mine = w; S.shOn = 1; S.shW = w; say('shield', { on: 1 }); } }
      for (const s of S.waves) { s.t += dt; if (s.t < 0) continue; s.x += s.vx * dt; s.y += s.vy * dt; for (const f of g.foes) if (live(f) && !s.hit.has(f) && f.z < 130 && abs(f.x - s.x) < 26 + f.w * 0.5 && abs(f.y - s.y) < Q.wave.y) { s.hit.add(f); ev('pas', { k: 'wave', hit: 1, x0: f.x, y0: f.y, z0: 62, d: s.dir }); sec('wave', f, V('wave'), { dir: s.dir }); } } S.waves = S.waves.filter((s) => s.t < Q.wave.life);
      if (S.swords >= Q.sw.max) volley(); for (const s of S.fly) { s.t += dt; if (s.t >= s.d) { let f = s.f; if (!live(f)) f = near(Q.sw.far)[0]; s.end = 1; if (f) { ev('pas', { k: 'swords', hit: 1, r: s.r, f, x0: f.x, y0: f.y, z0: mid(f), i: s.i }); sec('swords', f, V('swords')); } } } S.fly = S.fly.filter((s) => !s.end);
      for (const s of S.mis) { s.t += dt; if (!live(s.f)) { const q = near(700, s.f.x, s.f.y)[0]; if (q) s.f = q; } if (s.t >= s.d) { s.end = 1; ev('pas', { k: 'missile', hit: 1, f: s.f, x0: s.f.x, y0: s.f.y, z0: mid(s.f) }); if (live(s.f)) sec(s.k, s.f, s.pc); } } S.mis = S.mis.filter((s) => !s.end);
      for (const s of S.hops) { if (!s.to) { const q = near(Q.hop[1], s.x, s.y).find((f) => !s.l.has(f)) || (live(s.f) && !s.back ? s.f : null); /* 旁边没有别的怪：弹回来再打它一下 */ if (!q || s.n <= 0) { s.end = 1; continue; } s.back = q === s.f; s.to = q; s.t = 0; s.x0 = s.x; s.y0 = s.y; s.z0 = s.z; } s.t += dt; if (s.t >= Q.hop[2]) { const f = s.to; s.l.add(f); s.x = f.x; s.y = f.y; s.z = mid(f); s.to = null; s.n--; if (live(f)) { ev('pas', { k: 'hop', hit: 1, d: sign(f.x - s.x0), f, x0: f.x, y0: f.y, z0: mid(f) }); sec('hop', f, V('hop')); } } } S.hops = S.hops.filter((s) => !s.end);
      if (S.ars > 0) { S.ars = max(0, S.ars - dt); gunT -= dt; gmT -= dt; if (gunT <= 0 && S.ars > 0.3) { gunT += Q.ars[1]; const f = near(Q.ars[3]).find((q) => (q.x - h.x) * h.face > -20) || near(Q.ars[3])[0]; S.arsF = f || null; if (f) { ev('pas', { k: 'arsenal', shot: 1, f, x0: f.x, y0: f.y, z0: mid(f) }); sec('arsenal', f, V('arsenal') * DPS * Q.ars[1] * 0.75); } } if (gmT <= 0 && S.ars > 0.6) { gmT = Q.ars[2]; fire(1, V('arsenal') * DPS * 0.25 * Q.ars[2], 'arsenal'); } } else S.arsF = null; },
  };
  function set() { if (L('wargod') && !(S.god > 0) && ++sets >= Q.god[0]) { sets = 0; S.god = Q.god[1]; say('wargod'); } }
  function cast() { const n = N('wave'); const hit = new Set(); say('wave', { n }); for (let i = 0; i < n; i++) S.waves.push({ i, n, t: -i * 0.045, x: h.x + h.face * 84, y: min(96, max(6, h.y)), y0: h.y, dir: h.face, vx: h.face * Q.wave.v * (1 - abs(sign(Q.wave.fan[i])) * 0.06), vy: n === 2 ? (i ? 40 : -40) : Q.wave.fan[i], hit }); } // 几道共用一份打过的名单：同一只一次只吃一道
  function punch() { if (!L('blast') || ++fist < Q.blast[0]) return; fist = 0; later(0.01, () => boom(0)); /* 等这一下打完再炸：正打着就把抱着的怪炸死，那一招接着摆它的姿势，会变成打不死的怪 */ if (L('blast') > 4) later(Q.blast[2] + 0.01, () => boom(1)); }
  function boom(i) { const x = h.x + h.face * (96 + i * 46); const y = h.y; say('blast', { x0: x, y0: y, z0: 72, i }); for (const f of [...g.foes]) if (live(f) && f.z < 170 && abs(f.x - x) < Q.blast[1] + f.w * 0.5 && abs(f.y - y) < Q.blast[1] * 0.6) sec('blast', f, V('blast'), { kind: f.k === 'boss' ? 'ps' : 'light', dir: h.face }); }
  // 飞着的这只撞到谁，谁也倒，还能接着撞下一只；一串一共就那么几只
  function bowl(f) { const b = f.bowl; if (g.T0 > b.t || b.G.n <= 0 || (f.st !== 'air' && f.act !== 'push')) { if (g.T0 > b.t || b.G.n <= 0) f.bowl = null; return; } if (abs(f.vx) < Q.chain[1] || f.z > 120) return; const d = sign(f.vx); const q = g.foes.find((p) => p !== f && live(p) && p.k !== 'boss' && !b.G.l.has(p) && p.st !== 'down' && p.z < 60 && (p.x - f.x) * d > -30 && abs(p.x - f.x) < (p.w + f.w) * 0.5 + 30 && abs(p.y - f.y) < 50); if (!q) return; b.G.n--; b.G.l.add(q); say('chain', { f: q, x0: (q.x + f.x) / 2, y0: q.y, z0: 56, d }); sec('chain', q, V('chain'), { kind: 'blow', heavy: 1, dir: d }); q.bowl = { t: g.T0 + Q.chain[0], G: b.G }; if (!f.dead) f.vx *= 0.7; }
}
