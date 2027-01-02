// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 雾海传说的十二种武器（12-31，主人看过图和录像点头）：普攻一下一下怎么打。武器只管普攻，**技能多疼、多快都不看武器种类**
//   n 名字；k 普攻多疼（试算几百趟量出来的）；take 挨打掉血乘几；px「每次打中有机会……」的机会乘几（打得快的少一点，一分钟触发的次数才一样）；mv 走路几成；cap 一下最多打几只；armor 打不断；ease：普通、勇士里头两下不打断大王的招，打不断只到最后一下打出去为止、挨打不少疼（01-01，以前手慢的孩子拿臂铠打大王太容易；王者不动）
//   枪手没有子弹数、不装弹（主人 12-31 定：打起来要连贯），按住就一直打；big 后跳、闪开以后接着的那一下大子弹（左轮两发），gap 两次大子弹至少隔几秒（没到时间就跳的先记着，到了马上给）；walk 边打边走几成
//   acts 一下一下（每下还能写 cap 这一下最多几只、hold 打中停几秒）：[多长, 从哪儿能接下一下, [从, 到, 往前多远], [[第几毫秒, 做什么]], 1 = 穿过怪]
//   职业特色以后接在这里：每一下打完叫一次 on({ i 第几下, last 是不是最后一下, n 打中几只, kind 哪种武器, x, y })，没打中 n 是 0；子弹要等飞到才叫
//   枪手的特色还要这几样：every 每打中几发，下一发是小重枪（打空的不算，也不清零；不写就没有）、power 两种重枪各乘几（big 跳开后的大子弹、small 小重枪）、hurt(f, 哪种) 重枪打中谁；ready() 下一枪是不是重枪。都不给就是平常的规矩
//   hold / holdB 打中停几秒（平常的、重的）；shove 怪贴到身上时开枪往后滑一步、把怪顶开，至少隔几秒（不加伤害）
//   量难度 WK=mace CLS=gun node scripts/sim-dun.mjs；画面在 wk-view.js（时间对着这里的 at），图和握的位置在 wk-art.js
const { min, max, abs, round } = Math;
const S = (box, dmg, kind = 'light', o = {}) => ({ t: 'swing', box, dmg, kind, ...o }); const B = (dmg, R, o = {}) => ({ t: 'shot', dmg, R, ...o }); const A = (dx, r, dmg, o = {}) => ({ t: 'area', dx, r, dmg, ...o });
import { YM, HY, SLIDE, SLR, YB, SB } from './deep.js';
export const KIND = {
/* 剑客四种（12-31 照剑魂的出招路子重排，一套一共多疼 ÷ 一共多久和以前一样）：太刀四下轻快连贯，前三下绕着身子转、身后也扫得到一点 */
  kat: { n: '太刀', jmp: 36 /* 站着按第一下跳过几毫秒，直接从抡起来那格开始，按下去就有反应 */, k: 1.029, take: 0.92, px: 0.9, mv: 1.1, cap: 3, acts: [[330, 220, [40, 130, 40], [[102, S([158, 30, 130], 1.5, 'light', { back: 50 })]]], [330, 220, [40, 130, 36], [[102, S([154, 30, 160], 1.5, 'light', { back: 50 })]]], [340, 232, [40, 135, 44], [[106, S([164, 34, 110], 1.66, 'light', { back: 60 })]]], [640, 330, [60, 160, 40], [[122, S([150, 34, 210], 2.6, 'push', { heavy: 1, back: 60 })]]]] },
/* 巨剑三下：从肩上过头顶往前劈 → 剑拖在身后、转胯横抡一圈 → 举高砸进地里。分量在蓄力、身子被剑带着走、收势长 */
  grt: { n: '巨剑', k: 1.031, take: 0.92, px: 1.3, mv: 0.8, armor: 1, acts: [[640, 440, [150, 260, 44], [[196, S([236, 62, 150], 2.95, 'push', { heavy: 1, back: 120, hold: 0.11 })]]], [860, 600, [215, 330, 44], [[256, S([240, 62, 100], 3.25, 'push', { heavy: 1, ground: 1, back: 140, hold: 0.13 })]]], [1150, 880, [330, 440, 56], [[424, S([215, 54, 230], 4.1, 'blow', { heavy: 1, ground: 1, hold: 0.17 })], [484, A(150, 100, 1, { kind: 'light' })]]]] },
/* 钝器四下，越抡越猛：抡过头顶砸 → 弹回来反手横着砸 → 连砸两下 → 高高举起停住，砸地 */
  mac: { n: '钝器', k: 1, take: 1, px: 1.15, mv: 0.92, acts: [[420, 280, [60, 150, 36], [[108, S([134, 42, 170], 1.75, 'light', { heavy: 1, stun: 20 })]]], [430, 290, [60, 160, 38], [[106, S([140, 44, 150], 1.85, 'light', { heavy: 1, back: 70, stun: 20 })]]], [500, 330, [60, 220, 36], [[118, S([146, 48, 110], 1.25, 'light', { heavy: 1, back: 120 })], [188, S([146, 48, 110], 1.15, 'light', { heavy: 1, back: 120 })]]], [980, 640, [340, 440, 54], [[400, S([144, 48, 230], 3.66, 'light', { heavy: 1, ground: 1, stun: 100, st: 1.3 })]]]] },
/* 光剑三下，最快最利落：斜着一圈 → 从身后低处撩到头顶 → 大跨步劈到贴地停住 */
  lit: { n: '光剑', k: 0.88, take: 1.05, px: 0.6, mv: 1.12, cap: 2, acts: [[250, 140, [10, 90, 30], [[62, S([176, 34, 150], 0.62, 'light', { pen: 1 })], [92, S([176, 34, 150], 0.5, 'light', { pen: 1 })]]], [280, 165, [10, 90, 22], [[72, S([172, 34, 190], 0.65, 'light', { pen: 1 })], [104, S([172, 34, 190], 0.5, 'light', { pen: 1 })]]], [470, 265, [50, 150, 66], [[104, S([214, 34, 160], 1.18, 'light', { pen: 1 })], [150, S([214, 34, 90], 1, 'light', { pen: 1 })]]]] },
/* 拳套五下（12-31 主人：「普攻不流畅，现在是连着几拳脚踢一下」）：前手直拳 → 后手直拳 → 转腰摆拳 → 借转身回旋踢 → 落脚顺势上勾，一下比一下重；一套多长、一共多疼和以前一样 */
  glv: { n: '拳套', k: 1, take: 1, px: 0.95, mv: 1.05, cap: 1, acts: [[190, 110, [10, 60, 22], [[48, S([112, 30, 130], 0.72)]]], [200, 120, [10, 70, 24], [[54, S([116, 30, 130], 0.86)]]], [230, 140, [10, 90, 20], [[68, S([112, 36, 130], 1.06)]]], [320, 190, [20, 110, 34], [[120, S([138, 40, 150], 1.5, 'light', { heavy: 1, cap: 2 })]]], [400, 215, [20, 120, 30], [[106, S([132, 40, 170], 1.8, 'blow', { heavy: 1, ground: 1 })]]]] },
/* 臂铠三下（同一天）：转腰一拳 → 家伙带着人转过去反手抡 → 顺势抡起来跳砸。以前是停一下打一下的两下，总时长、总伤害没变 */
  arm: { n: '臂铠', k: 1.346, take: 1, px: 1.25, mv: 0.85, armor: 1, ease: 1, acts: [[600, 390, [120, 240, 74], [[240, S([158, 44, 140], 2.5, 'light', { heavy: 1 })]]], [560, 350, [60, 200, 40], [[190, S([150, 50, 150], 2.75, 'push', { heavy: 1, back: 120 })]]], [980, 620, [120, 340, 74], [[370, S([130, 60, 160], 2.4, 'blow', { heavy: 1, ground: 1, back: 60 })], [450, A(170, 80, 1.2, { kind: 'light' })], [540, A(270, 80, 1.2, { kind: 'light' })]]]] },
  ton: { n: '旋棍', k: 1.238, take: 1, px: 1.05, mv: 1, acts: [[300, 186, [30, 110, 20], [[88, S([126, 44, 140], 0.86, 'light', { back: 126 })]]], [330, 206, [30, 120, 20], [[95, S([126, 44, 140], 1, 'light', { back: 126 })]]], [370, 240, [30, 125, 22], [[115, S([126, 44, 140], 1.3, 'light', { back: 126 })]]], [560, 418, [80, 220, 40], [[210, S([150, 50, 170], 2.67, 'push', { heavy: 1, back: 120, stun: 20 })]]]] },
  claw: { n: '手爪', k: 0.826, take: 1, px: 0.95, mv: 1.12, cap: 2, acts: [[205, 112, [10, 65, 44], [[46, S([124, 30, 120], 0.54, 'light', { bleed: 1 })]]], [218, 122, [10, 70, 14], [[50, S([124, 30, 150], 0.62, 'light', { bleed: 1 })]]], [245, 146, [10, 80, 16], [[62, S([124, 30, 120], 0.76, 'light', { bleed: 1 })]]], [480, 335, [60, 190, 64], [[150, S([150, 40, 150], 1.7, 'light', { heavy: 1, bleed: 2 })]]]] },
  rev: { n: '左轮', k: 0.745, take: 0.87, px: 1, mv: 1.06, walk: 0.7, gap: 1.5, hold: 0.022, holdB: 0.09, shove: 1.1, big: B(2.4, 430, { kind: 'push', n: 2 }), acts: [[210, 118, null, [[45, B(0.64, 430)]]], [210, 118, null, [[45, B(0.64, 430)]]], [210, 118, null, [[45, B(0.64, 430)]]], [430, 290, null, [[60, B(0.64, 430)], [110, B(0.64, 430)], [160, B(0.64, 430)]]]] },
  rfl: { n: '步枪', k: 0.7, take: 1, px: 1.45, mv: 0.92, walk: 0, gap: 1.5, hold: 0.06, holdB: 0.06, shove: 1.3, big: B(8.4, 700, { kind: 'push', pierce: 2, far: 1 }), acts: [[700, 600, [130, 220, -14], [[130, B(3.0, 660, { kind: 'push', far: 1 })]]]] },
  can: { n: '手炮', k: 0.74, take: 0.97, px: 1.45, mv: 0.82, walk: 0, gap: 1.5, hold: 0.1, holdB: 0.1, big: B(9.2, 420, { kind: 'blow', blast: 130 }), acts: [[1000, 860, [300, 420, -30], [[260, B(3.87, 380, { kind: 'blow', blast: 88 })]]]] },
  xbo: { n: '弩', k: 0.66, take: 0.86, px: 1.05, mv: 1, walk: 0.35, gap: 1.5, hold: 0.022, holdB: 0.09, shove: 1.1, big: B(4.1, 520, { kind: 'push', pierce: 9 }), acts: [[470, 390, null, [[90, B(0.74, 470, { pierce: 3, stick: 1 })], [150, B(0.74, 470, { pierce: 3, stick: 1 })]]]] },
};
// 哪个职业的哪一类 → 上面哪一种。sword 是出发时送的那把，和 katana 一类；ext 是第四种
const OF = { sword: { sword: 'kat', katana: 'kat', great: 'grt', mace: 'mac', ext: 'lit' }, fist: { sword: 'glv', katana: 'glv', great: 'arm', mace: 'ton', ext: 'claw' }, gun: { sword: 'rev', katana: 'rev', great: 'rfl', mace: 'can', ext: 'xbo' } };
export const kindOf = (cls, type) => OF[cls]?.[type || 'sword'] || '';
export const isWk = (a) => a.length === 2 && a[0] === 'a' && a[1] >= '1' && a[1] <= '9';
export function makeWk(cls, kind, K) {
  const T = KIND[kind]; if (!T) return null; const G = cls === 'gun';
  const MU = T.k; const { g, h, ev, swing, area, hitFoe, stun, go, eat, want, tryBack, tryDodge, trySkill, tryJump, stat, PR, stop } = K; const E9 = T.ease && g.diff < 2; const n = T.acts.length;
  let last = ''; let prv = ''; const jmp = T.jmp || 0; let big = 0; let wt = 0; let hits = 0; let shoveT = -9; let owe = 0; /* 打中停住欠下的毫秒 */ /* 枪手：big 跳过了、下一枪是大子弹；wt 离能再出大子弹还有几秒；hits 打中了几发 */ const later = (t, fn) => g.later2.push([t, fn]); const on = (i, k) => W.on?.({ i, last: i === n, n: k, kind, x: h.x, y: h.y }); const shotOn = (i, k) => { if (k > 0) hits++; on(i, k); };
  const far = (f, o) => (o.far ? (abs(f.x - h.x) > 260 ? 1.25 : abs(f.x - h.x) < 120 ? 0.7 : 1) : 1); // 步枪：越远越疼，贴脸变弱
  const wound = (f, k) => { if (f.thing) return; f.wkB = min(5, (f.wkB || 0) + k); f.wkT = 4; }; // 手爪：抓中了一直流血，最多叠 5 层
  // 开一枪：自己看准前面最近的；没人也打出去，路上的罐子照样碎。等枪口那一帧再画，见 wk-view.js
  const up = (f) => (f.z > 90) + (f.z > h.z + 200);
  const seek = (R) => g.foes.filter((f) => !f.dead && (f.x - h.x) * h.face > -10 && abs(f.x - h.x) < R && abs(f.y - h.y) / HY < 62).sort((a, b) => abs(a.x - h.x) - abs(b.x - h.x) + (up(a) - up(b)) * 300); /* 先打地上的，再打半空的，飞到屏幕顶上的最后（以前子弹追着天上那只，眼前这只没反应）。只排先后，不许排除：多高都打得到，和以前一样（test-dun-gunair.mjs 会查） */
  // 子弹路上的罐子、桶、矿石、开着的宝箱，由近到远（TAI-139：以前要走到跟前才打得碎）。有怪：只算正好挡在人和怪中间的；没怪：前面最近的，上下能差一点。
  //   碰到它和碰到怪一样：只打一只的停在这里，能穿几只的接着穿。on：已经有一颗正飞过去的，后面的不再为它停。secret 是藏着暗门的那只，看着就是罐子，一样打得碎
  const JAR = { barrel: 1, jar: 1, ore: 1, chest: 1, secret: 1 }; const jars = (R, t) => g.props.filter((p) => { const d = (p.x - h.x) * h.face; if (!JAR[p.k] || p.broken || p.on || (p.k === 'chest' && !g.open) || d < 20 || (t && t.z > 60) || d >= (t ? abs(t.x - h.x) : R)) return false; const y = p.y + 14 - h.y; return t ? abs(y - ((t.y - h.y) * d) / max(1, abs(t.x - h.x))) / HY < 14 : abs(y) / HY < 40; }).sort((a, b) => abs(a.x - h.x) - abs(b.x - h.x));
  const dummy = (p) => ({ x: p.x, y: p.y + 8, z: 0, h: 84, w: 36, jar: 1 }); // 给画面看的：枪和子弹朝罐子中间打
  const fire = (o, i, own = 1, hv = '') => { const pw = (hv && W.power?.[hv]) || 1;
    const dir = h.face; const l = seek(o.R); const x0 = h.x; const bg = hv === 'big'; K.bust(h.x + (l.length ? dir * 34 : 0), h.y, l.length ? 46 : 62);
    for (let q = 0; q < (o.n || 1); q++) {
      let b9 = null; /* 这一颗是不是正中红心、会不会弹 */
      const hit = (f, m = 1, pc = 0) => { const r = hitFoe(f, { wk: 1, ...(b9 ? { b9 } : {}), ...(pc ? { pc: 1 } : {}), dmg: o.dmg * MU * pw * far(f, o) * m, kind: o.kind || 'light', heavy: o.kind && o.kind !== 'light', dir, any: o.blast ? 1 : 0, ground: o.blast ? 1 : 0 }); if (r && T.hold && own) { const h0 = max(0, g.hold); stop(o.kind || hv ? T.holdB : T.hold); const q = max(0, g.hold - h0); owe += q * 1000; for (const m of g.foes) if (m.k !== 'boss') m.lag = (m.lag || 0) + q; /* 飞着、躺着的怪也把停的那一下补回来，不然手炮正好赶在它刚爬起来时打空 */ } if (r && hv) W.hurt?.(f, hv); if (r && o.stick && !f.thing) { f.wkS = (f.wkS || 0) + 1; if (f.wkS >= 6) { f.wkS = 0; hitFoe(f, { wk: 1, dmg: 1.6 * MU, kind: 'light', heavy: 1, dir, any: 1 }); } } return r ? 1 : 0; };
      const js = jars(o.R, l[0]); const P1 = o.blast ? 1 : o.pierce || 1; const go1 = (p) => { p.on = 1; later(o.far ? 0.03 : abs(p.x - x0) / (o.blast ? 760 : 1000), () => { if (!o.blast) return K.crush(p); const x = p.x; const y = p.y + 14; let c = 0; ev('wkboom', { f: dummy(p), x, y, r: o.blast, big: bg }); for (const f of g.foes) if (!f.dead && abs(f.x - x) < o.blast + f.w * 0.5 && abs(f.y - y) / HY < o.blast * 0.62) c += hit(f, 0.7); K.crush(p); K.bust(x, y, o.blast); if (own) shotOn(i, c); }); };
      if (js.length && (!l.length || js.length >= P1)) { /* 停在罐子这里，打不到后面的怪 */ const p = js[0]; const end = js.slice(0, P1); ev('wkshot', { f: dummy(p), ...(end.length > 1 ? { l: dummy(end[end.length - 1]) } : {}), i, d: abs(p.x - x0), y: p.y + 14, z: 0, big: bg, q, blast: o.blast, up: o.up, hv }); if (hv && !q) W.shot?.(hv); end.forEach(go1); if (own && !o.blast) shotOn(i, 0); continue; }
      if (!l.length) { ev('wkshot', { i, d: o.R * 0.9, y: h.y, big: bg, q, blast: o.blast, up: o.up, hv }); if (hv && !q) W.shot?.(hv); if (own) shotOn(i, 0); return; }
      const t0 = l[0]; b9 = own ? W.bullet?.(t0) : null; const PC = own ? W.pierce?.() : null; /* 穿甲弹：多打穿几只、后面的几成疼 */ ev('wkshot', { f: t0 /* 打的是哪只：画面照它的胸口瞄 */, i, d: abs(t0.x - x0), y: t0.y, z: t0.z, big: bg, q, blast: o.blast, up: o.up, hv, ...(b9?.bull ? { bull: 1 } : {}), ...(b9?.hop ? { hop: 1 } : {}) }); if (T.shove && own && !q && !t0.thing && t0.z < 8 && abs(t0.x - h.x) < 56 + t0.w * 0.5 && g.T > shoveT) { shoveT = g.T + T.shove; h.gx = -dir * 560; if (t0.k !== 'boss' && !t0.armor) later(0.03, () => { if (!t0.dead && t0.st === 'hurt') t0.vx = dir * (t0.elite ? 170 : 300); }); ev('wkback', { x: h.x, y: h.y }); } if (hv && !q) W.shot?.(hv);
      if (o.blast) later(abs(t0.x - x0) / 760, () => { const x = t0.x; const y = t0.y; let c = 0; ev('wkboom', { f: t0, x, y, r: o.blast, big: bg }); for (const f of g.foes) if (!f.dead && abs(f.x - x) < o.blast + f.w * 0.5 && abs(f.y - y) / HY < o.blast * 0.62) c += hit(f, f === t0 ? 1 : 0.7); K.bust(x, y, o.blast); if (PC) { const more = g.foes.filter((f) => !f.dead && !f.thing && (f.x - x) * dir > 0 && abs(f.x - x) >= o.blast + f.w * 0.5 && abs(f.x - x) < 330 && abs(f.y - y) / HY < 40).sort((a, b) => abs(a.x - x) - abs(b.x - x)).slice(0, PC[0]); if (more.length) W.pierced(x, y, 70); more.forEach((f, j) => later(0.05 + j * 0.05, () => { if (!f.dead) hit(f, PC[1], 1); })); } /* 手炮的炮弹炸开以后，弹芯接着往后穿 */ if (own) shotOn(i, c); });
      else { js.forEach(go1); const P0 = P1 - js.length; /* 穿过罐子也算穿过一只 */ const to = l.filter((f) => abs(f.y - t0.y) / HY < 40).slice(0, P0 + (PC ? PC[0] : 0)); let c = 0; if (to.length > P0) W.pierced(to[P0 - 1].x, t0.y, 70); to.forEach((f, j) => later(o.far ? 0.03 : abs(f.x - x0) / 1000 /* 步枪的光一出来就到了，掉血也跟着马上掉；画面那边的 dly 也是 0.03 */, () => { if (!f.dead) c += j >= P0 ? hit(f, PC[1], 1) : hit(f, 1 - min(0.3, (j + js.length) * 0.15)); if (own && j === to.length - 1) shotOn(i, c); })); }
    }
  };
  // 一下最多打几只；钝器砸晕、手爪流血、光剑穿过举着的盾
  const capped = (o) => { let c = 0; return (f) => { if ((o.cap || T.cap) && o.kind !== 'blow' && ++c > (o.cap || T.cap)) return false; if (o.stun && !f.thing && K.R() * 100 < o.stun) g.later.push(() => stun(f, o.st || 0.8)); if (o.bleed && !f.armor) wound(f, o.bleed); if (o.pen && f.st === 'guard') f.st = 'move'; return true; }; };
  const act = (o, i) => {
    ev('wk', { i, q: o.t, dx: o.dx || 0, x: h.x, y: h.y, face: h.face });
    if (o.t === 'shot') { const hv = W.ready(); if (hv === 'big') { big = 0; wt = T.gap; fire(T.big, i, 1, hv); } else { if (hv) hits = 0; fire(o, i, 1, hv); } if (h.rage > 0) later(0.07, () => fire({ dmg: o.dmg * 0.34, R: o.R, up: 1 }, i, 0)); /* 强化弹药：每一枪再补一颗 */ return; }
    const c0 = g.combo; if (o.t === 'area') area(h.x + h.face * o.dx, h.y, o.r, { wk: 1, dmg: o.dmg * MU, kind: o.kind }); else swing({ wk: 1, dmg: o.dmg * MU, kind: o.kind, heavy: o.heavy, ground: o.ground, hold: o.hold, vz: 440, ang: 20, back: o.back, nb: E9 && i < 3 ? 1 : 0 }, [o.box[0], o.box[1] * YB, o.box[2]], h.face, capped(o)); on(i, max(0, g.combo - c0));
  };
  const W = { T, kind, seek, mv: T.mv, on: null, ready: () => (!G ? '' : big > 0 && wt <= 0 ? 'big' : W.every && hits >= W.every - 1 ? 'small' : ''), wait: () => wt, has: (a) => isWk(a) && (cls !== 'sword' || !(h.rage > 0)) /* 开着双刀时照旧是双刀那一套 */, armor: () => (T.armor && isWk(h.act) ? (E9 ? (h.t < T.acts[+h.act[1] - 1][3].slice(-1)[0][0] ? 1 : 0) : 0.85) : 0), /* 0 = 会被打断，别的数 = 打不断、伤害乘几 */
    tick(dt) {
      for (const f of g.foes) if (f.wkB > 0 && !f.dead) { f.wkT -= dt; f.wkA = (f.wkA || 0) + dt; if (f.wkA > 0.5) { f.wkA = 0; if (!(f.inv > 0) && f.st !== 'intro' && f.st !== 'trans') { const hp = f.hp; const d = round(stat.atk * MU * 0.3 * f.wkB * 0.5 * (1 + (stat.dmg || 0) / 100) * (f.hard || 1)); f.hp = max(1, hp - d); g.s.dmg += hp - f.hp; } } if (f.wkT <= 0) f.wkB = 0; }
      if (G) { wt = max(0, wt - dt); if ((h.act === 'dodge' || h.act === 'back') && last !== h.act) big = 1; } last = h.act; if (!isWk(h.act)) owe = 0; if (h.act !== 'a1') prv = h.act;
    },
    step(dt, ms, t0, mx, my) {
      const i = +h.act[1] - 1; const M = T.acts[i]; if (!M) { h.act = ''; return true; } if (jmp && !i && !h.t && prv !== 'a4') h.t = t0 = jmp; if (g.way?.fast > 1) ms *= g.way.fast; /* 枪手的「快枪手」、格斗家的「连打」 */ const wl = T.walk; if (owe > 0) { const q = min(owe, ms * 0.7); ms += q; owe -= q; } /* 停的那一下补回来，一秒打几枪和不停的时候一样 */ h.t += ms; h.x += h.gx * dt; h.gx *= 1 - min(1, dt * 13);
      const al = g.foes.filter((f) => !f.dead && (f.x - h.x) * h.face > 0); const wall = !M[4] && al.find((f) => f.z < 60 && abs(f.x - h.x) < 34 + f.w && abs(h.y - f.y) < 24); if (M[2] && h.t > M[2][0] && h.t < M[2][1] && !(wall && M[2][2] > 0)) h.x += h.face * (M[2][2] / (M[2][1] - M[2][0])) * ms;
      const tg = G ? null : al.filter((f) => abs(f.x - h.x) < 190 && abs(f.y - h.y) / HY < max(SLR, (M[3][0]?.[1].box?.[1] || 0) * SB)).sort((a, b) => abs(a.x - h.x) - abs(b.x - h.x))[0]; if (tg && h.t < max(160, (M[3][0]?.[0] || 0) * 0.7)) h.y += max(-SLIDE * dt, min(SLIDE * dt, tg.y + 2 - h.y));
      if (wl && abs(mx) + abs(my) > 0.2) { h.x += mx * 225 * T.mv * wl * dt; h.y = min(YM, max(4, h.y + my * 130 * wl * dt)); h.mv = Math.hypot(mx * 225 * T.mv, my * 130) * wl * dt * (mx * h.face < -0.1 ? -1 : 1); /* 走了多远要告诉画面，腿才跟着迈步，不然脚在地上滑 */ }
      for (const [at, o] of M[3]) if (t0 < at && h.t >= at) {
        h.did = 1; act(o, i + 1);
        if (i === n - 1 && at === M[3][0][0] && PR.a4wave) { if (G) fire({ dmg: PR.a4wave / 100 / MU, R: 480, pierce: 9, up: 1 }, i + 1, 0); else g.shots.push({ me: 1, k: 'qi', q: PR.a4wave / 100, x: h.x + h.face * 90, y: h.y, z: 40, vx: h.face * 560, vy: 0, t: 0, life: 0.6, hit: [] }); }
      }
      if (tryBack() || tryDodge()) return true; if ((h.did || h.t < 60) && trySkill()) return true; if (h.did && h.t > M[1] && tryJump()) return true;
      if (h.t >= M[1] && want('atk')) { eat('atk'); if (my < -0.55 && abs(mx) < 0.6) { go('up'); return true; } go(`a${((i + 1) % n) + 1}`); return true; } if (h.t >= M[0]) { h.act = ''; h.combo = 0; } return true;
    } };
  return W;
}
