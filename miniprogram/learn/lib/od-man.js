// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 旧地下城、爬塔的主角（2027-01-01 重画）：每个动作一张整张画的姿势，武器单独叠在拳头里（换哪件就是哪件）
// 图：/sprites/gd/（和闯塔共用的动作）、/sprites/od/（地下城自己补的：跑着打、转圈、套装转身），格子和拳头的位置在 od-map.js（scripts/od-map.py 生成）
// 用法：const m = makeOdMan(); m.draw({ ctx, img, ok }, { look, wear, weapon, x, y, h, face, now, act, t, … })；图没到返回 false
//   act：idle 站 | ready 端着家伙等 | run 跑（p = 走了几步） | atk 出手（n 第几下、fin 收尾那一下、aim 往哪打、legs 边跑边打时的步子） | dash 闪 | skill 放招（T 多久） | spin 旋风斩（a 转到几度，弧度） | hurt | cheer | down
import { MAN, GRIP, GUN } from './od-map.js';
const { sin, cos, PI, min, max, floor, abs } = Math; const D = PI / 180; const TALL = 234; const FIST = 13; const ARM = 0.5;
const cl = (v, a = 0, b = 1) => max(a, min(b, v)); const mix = (a, b, u) => a + (b - a) * u; const out = (u) => 1 - (1 - cl(u)) ** 3;
const WEAR = { set_nut: 'nut', set_frost: 'frost', set_flame: 'flame', set_scarecrow: 'scare' }; const HOLD = { ...WEAR, '': 'shovel' };
export const gunOf = (w) => HOLD[w || ''] || (GUN[w] ? w : 'shovel'); const whoOf = (look, wear) => `${look === 'girl' ? 'girl' : 'boy'}${WEAR[wear] ? `_${WEAR[wear]}` : ''}`;
const urlOf = (n) => `/sprites/${MAN[n]?.[6] || 'gd'}/${n}.webp`; const ARMS = '/sprites/od/arms.webp';
// 哪件武器怎么出手
const HIT = { hammer: 'smash', frost_hoe: 'smash', thunder_rake: 'smash', nut: 'smash', scare: 'smash', shovel: 'smash', bow: 'bow', slingshot: 'sling', staff: 'cast', sun_staff: 'cast', flame: 'cast', can: 'pour', comet_can: 'pour' }; const hitOf = (g) => HIT[g] || 'cut';
// LOW：端着等的时候武器放低、朝前，露出整张脸（那一格拳头朝上，不转就挡住脸）
const LOW = 64; const SMALL = { can: 0.8, comet_can: 0.8 };
// 站着打：[到第几毫秒, 图, 第几格, 武器先差几度, 后差几度]；先攒劲 → 55 毫秒那下打出去 → 停住 → 收回来
const SEQ = {
  cut: [[[45, 'cut', 1, 0, -28], [100, 'cut', 2, -125, 0], [235, 'cut', 2, 6, 0], [330, 'cut', 0, 80, LOW]], [[45, 'cut', 3, 0, 22], [100, 'cut', 4, 120, 0], [235, 'cut', 4, -8, 0], [330, 'cut', 0, 30, LOW]]],
  smash: [[[48, 'smash', 0, 0, -20], [100, 'smash', 1, -110, 0], [245, 'smash', 1, 5, 0], [330, 'smash', 5, 12, 0]]],
  bow: [[[50, 'shoot', 0, 0, 0], [220, 'shoot', 1, -10, 0], [330, 'shoot', 0, 0, 0]]],
  sling: [[[50, 'shoot', 0, -20, -24], [220, 'shoot', 1, -14, 0], [330, 'cut', 0, 0, 4]]],
  cast: [[[50, 'shoot', 2, 0, -14], [105, 'shoot', 3, -80, 0], [250, 'shoot', 3, -10, 0], [330, 'cut', 0, 50, LOW]]],
  pour: [[[50, 'cut', 0, 4, -16], [110, 'shoot', 4, -10, 42], [250, 'shoot', 4, 42, 38], [330, 'cut', 0, 24, 4]]],
};
const FIN = { cut: [[90, 'cut', 1, 0, -40], [145, 'cut', 5, -95, 0], [400, 'cut', 5, 5, 0], [490, 'cut', 0, 50, LOW]], smash: [[90, 'smash', 2, 0, -14], [140, 'smash', 1, -120, 0], [400, 'smash', 1, 6, 0], [490, 'smash', 5, 0, 0]] };
const CAST = { cut: [['cut', 1], ['cut', 5]], smash: [['smash', 2], ['smash', 1]], bow: [['shoot', 0], ['shoot', 1]], sling: [['shoot', 0], ['shoot', 1]], cast: [['shoot', 2], ['shoot', 3]], pour: [['shoot', 2], ['shoot', 4]] };
// 打架的整张画（连人带家伙，<人>_f_<武器>，9 格；2027-01-01）：站直了打、跨半步转腰、表情跟着变。有图的那几套不再叠武器、不往下压；没图的照旧用老画面
//   on 改成 false 就全部退回老画面。9 格每套一样：0 等着打 1 抬手 2 打出去 3 打到底 4 收回来 5 第二下往后拉 6 第二下 7 大抬手 8 最后重击（最多停 110 毫秒）
export const NEWF = { on: true, run: true }; const fig = (who, gun) => (NEWF.on && ['2', ''].map((v) => `f_${gun}${v}`).find((n) => MAN[`${who}_${n}`])) || ''; // 名字带 2 的是后来重切的（换名字，不盖线上同名的）
// 跑着打、挨打、转身（<人>_r_<武器>，9 格，run 改成 false 就退回老办法；和上面那套配着用，头和人一样大）：0～2 端着家伙跑（循环） 3 抬手 4 打出去 5 收势（腿接着跑） 6 挨打往后一仰 7 站回来 8 转身露正面
const mov = (who, gun) => (NEWF.run && fig(who, gun) && MAN[`${who}_r_${gun}`] ? `r_${gun}` : '');
export const planted = (look, wear) => !!fig(whoOf(look, wear), gunOf(wear)); // 步子画在图里了，外面别再把整个人往前推
const FSEQ = { // [到第几毫秒, 第几格]
  hit: [[[45, 1], [100, 2], [205, 3], [290, 4], [330, 0]], [[45, 5], [165, 6], [270, 4], [330, 0]]], fin: [[90, 7], [200, 8], [290, 3], [400, 4], [490, 0]], cast: [[260, 7], [370, 8], [450, 3], [540, 4], [620, 0]],
};
const FLAT = { bow: 1, sling: 1, pour: 1 }; // 这几样在手里总是正着的（弓、弹弓竖着，水壶放平），角度只看动作给的，不跟拳头转
const step = (S, t) => { let a = 0; for (const [b, n, i, f, g] of S) { if (t < b) return [n, i, mix(f, g, out((t - a) / (b - a)))]; a = b; } const e = S[S.length - 1]; return [e[1], e[2], e[4]]; };
// 这个人要下的图
export const odImgs = (look, wear) => { const w = whoOf(look, wear); const g = [fig(w, gunOf(wear)), mov(w, gunOf(wear))].filter(Boolean); return [ARMS, ...g.map((a) => urlOf(`${w}_${a}`)), ...['runh', 'runatk', 'cut', 'smash', 'shoot', 'idle', 'turn', 'hurt', 'joy', 'spin'].map((a) => `${w}_${a}`).filter((n) => MAN[n]).map(urlOf)]; };
export function makeOdMan() {
  let f0 = 0; let turn = -1e4; let cur = null; let lastT = 0; let off = 0;
  const fight = (o, n, m) => { // 整张画的打架：站着打、等着打、放招；有 m（<人>_r_<武器>）的，跑着打、挨打、闪开也是整张画
    const { t = 0 } = o;
    if (m && o.act === 'hurt') return { n: m, i: t < 130 ? 6 : 7, w: 0, dx: -7 * sin(cl(t / 240) * PI) };
    if (m && o.act === 'dash') { const k = sin(cl(t / 200) * PI); return { n: m, i: 2, w: 0, r: 15 * k, sx: 1 + 0.12 * k, sy: 1 - 0.09 * k }; }
    if (o.legs != null) { // 出手那一圈：抬手、打出去、收势各跨一步；收完从「脚跟落地」那格接着跑，腿不断
      if (!m || (o.act !== 'atk' && o.act !== 'ready')) return null; const L = o.legs * 6; if (o.act === 'atk' && t < 250) { off = L; return { n: m, i: t < 50 ? 3 : t < 155 ? 4 : 5, w: 0, tip: 1 }; }
      return { n: m, i: ((floor(L - off) % 3) + 3) % 3, w: 0 };
    }
    const Q = FSEQ; const at = (L, x = t) => (L.find(([b]) => x < b) || L[L.length - 1])[1];
    // 攒劲慢慢压下去；打中那一下往前顶住，再弹回来晃一小下（0.2 秒里停住）：脚钉在地上，只有上身动
    const spring = (a, m, x = t) => { const k = x < a ? -out(x / a) * 0.8 : Math.exp(-(x - a) / 75) * cos((x - a) / 36); return { shear: m * k, sy: x < a ? 1 - 0.012 * out(x / a) : 1 - 0.02 * k, sx: x < a ? 1 : 1 + 0.015 * k }; };
    if (o.act === 'atk') { const L = o.fin ? Q.fin : Q.hit[(o.n || 0) % Q.hit.length]; return { n, i: at(L), w: 0, tip: 1, ...spring(L[0][0], o.fin ? 5 : 4) }; }
    if (o.act === 'ready') { const b = sin(t / 190); return { n, i: 0, w: 0, sy: 1 + 0.012 * b, sx: 1 - 0.008 * b, shear: 0.9 * sin(t / 190 - 0.9) }; }
    if (o.act === 'skill') { const x = (t / (o.T || 420)) * 620; return { n, i: at(Q.cast, x), w: 0, ...spring(260, 5, x) }; }
    return null;
  };
  const pick = (o, S) => { // → { n 图, i 第几格, w 武器再转几度, sx, sy 压扁拉长, dx 往前递, up 抬高, r 整个人歪几度 }
    const { t = 0 } = o; const p6 = (p) => ((floor(p * 6) % 6) + 6) % 6;
    if (o.act === 'run') return { n: 'runh', i: p6(o.p), w: 0 };
    if (o.act === 'dash') { const u = cl(t / 200); return { n: 'runh', i: 2, w: FLAT[S] ? 0 : 12, r: 15 * sin(u * PI), sx: 1 + 0.12 * sin(u * PI), sy: 1 - 0.09 * sin(u * PI) }; }
    if (o.act === 'atk') {
      if (o.legs != null) { // 边跑边打：腿照跑，胳膊往前伸着，武器甩过去；远程的那下往回顿一顿
        const far = S === 'bow' || S === 'sling' || S === 'cast'; if (S === 'pour') return { n: 'runatk', i: p6(o.legs), w: t < 45 ? -18 * out(t / 45) : t < 110 ? mix(-18, 40, out((t - 45) / 65)) : mix(40, 4, cl((t - 200) / 130)) }; const w = far ? (t < 45 ? (S === 'cast' ? -70 * out(t / 45) : 0) : t < 95 ? mix(S === 'cast' ? -70 : 0, 0, out((t - 45) / 50)) : -9 * (1 - cl((t - 95) / 160))) : t < 45 ? mix(-28, -66, out(t / 45)) : t < 105 ? mix(-66, 26, out((t - 45) / 60)) : t < 240 ? mix(26, 18, (t - 105) / 135) : mix(18, -28, cl((t - 240) / 90)); const kick = far && t > 50 ? -5 * (1 - cl((t - 50) / 140)) : 0;
        return { n: 'runatk', i: p6(o.legs), w, dx: kick, aim: 1 };
      }
      const L = SEQ[S] || SEQ.cut; const Q = o.fin && FIN[S] ? FIN[S] : L[(o.n || 0) % L.length]; const [n, i, w] = step(Q, t); const hit = Q[1][0]; const u = cl((t - Q[0][0]) / 150); return { n, i, w, aim: i && n !== 'cut' ? 0.6 : 0, sy: t > Q[0][0] && t < hit + 120 ? 1 - 0.05 * sin(u * PI) : 1, sx: t > Q[0][0] && t < hit + 120 ? 1 + 0.05 * sin(u * PI) : 1 };
    }
    if (o.act === 'ready') { const b = sin(t / 190); return o.legs != null ? { n: 'runatk', i: p6(o.legs), w: FLAT[S] ? 0 : -28, aim: S === 'pour' ? 0 : 0.5 } : { ...(S === 'bow' ? { n: 'shoot', i: 0, w: 0 } : { n: 'cut', i: 0, w: (FLAT[S] ? 4 : LOW) + b * 3 }), sy: 1 + 0.018 * b, sx: 1 - 0.012 * b }; }
    if (o.act === 'skill') { const u = t / (o.T || 420); const C = CAST[S] || CAST.cut; const [n, i] = C[u < 0.42 ? 0 : 1]; const v = u < 0.42 ? out(u / 0.42) : out((u - 0.42) / 0.14); return { n, i, w: S === 'pour' ? (u < 0.42 ? -10 : 45 * v) : FLAT[S] ? (S === 'sling' && u < 0.42 ? -22 : 0) : u < 0.42 ? -16 * v : -100 * (1 - v), up: n === 'smash' && u < 0.42 ? 14 * v : 0, sy: u < 0.42 ? 1 + 0.04 * v : 1 - 0.06 * sin(cl((u - 0.42) / 0.4) * PI) }; }
    if (o.act === 'spin') return { n: 'spin', i: p6((o.a || 0) / (2 * PI)), w: 0 };
    if (o.act === 'hurt') return { n: 'hurt', i: t < 150 ? 0 : 1, w: 0, dx: -7 * sin(cl(t / 240) * PI) };
    if (o.act === 'down') return { n: 'hurt', i: t < 130 ? 0 : t < 330 ? 3 : t < 720 ? 4 : 5, w: 0, dx: -10 * out(t / 330), up: t > 130 && t < 330 ? 10 * sin(((t - 130) / 200) * PI) : 0 };
    if (o.act === 'cheer') { const u = t % 760; return u < 150 ? { n: 'joy', i: 0, w: 0 } : u < 560 ? { n: 'joy', i: 1, w: 0, up: 26 * sin(((u - 150) / 410) * PI) } : { n: 'joy', i: 2, w: 0 }; }
    const b = sin(t / 330); return { n: 'idle', i: 0, w: FLAT[S] ? 0 : 38, sy: 1 + 0.016 * b, sx: 1 - 0.01 * b };
  };
  function draw(K, o) {
    const { ctx } = K; const who = whoOf(o.look, o.wear); const gun = gunOf(o.weapon || o.wear); const S = hitOf(gun); const now = o.now ?? Date.now(); let f = o.face < 0 ? -1 : 1; const fg = fig(who, gun); const mg = mov(who, gun); let q = (fg && fight(o, fg, mg)) || pick(o, S); lastT = now;
    // 转身：侧脸 → 正脸 → 另一边侧脸，约 0.1 秒；出手、挨打的时候只露一格正脸，不耽误打
    if (f !== f0) { if (f0) turn = now; f0 = f; } const dt = now - turn; const quick = o.act === 'atk' || o.act === 'dash'; if (dt >= 0 && o.act !== 'spin' && o.act !== 'down' && o.act !== 'hurt') { if (mg && o.act !== 'run' && o.act !== 'idle') { if (dt < (quick ? 26 : 70)) q = { n: mg, i: 8, w: 0 }; } else if (quick ? dt < 26 : dt < 105) { const k = quick ? 1 : dt < 35 ? 0 : dt < 72 ? 1 : 2; q = { n: 'turn', i: k === 1 ? 2 : 1, w: 0 }; if (k === 0) f = -f; } }
    if (q.tip && o.aim != null) { let r = f > 0 ? o.aim : PI - o.aim; r = ((((r + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI; q.shear = (q.shear || 0) + cl(r / D, -40, 40) * 0.14; }
    let n = `${who}_${q.n}`; if (!MAN[n]) { n = `${who}_${q.n === 'runatk' ? 'runh' : q.n === 'spin' ? 'cut' : 'idle'}`; q = { ...q, i: MAN[n] ? q.i : 0 }; } if (!MAN[n]) return false; const u = urlOf(n); if (!K.ok(u)) { K.img(u); return false; } const im = K.img(u);
    const [, w, h, ax, ay, c] = MAN[n]; const z = o.h / TALL; const G = GRIP[n]?.[q.i]; const am = K.img(ARMS); cur = { n: q.n, i: q.i, w: q.w, a1: q.w, l1: q.i * 9, l2: 0, b: q.r || 0, f };
    const man = () => ctx.drawImage(im, (q.i % c) * w, floor(q.i / c) * h, w, h, -ax, -ay, w, h);
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(z * f, z); ctx.translate(q.dx || 0, -(q.up || 0)); if (q.r) ctx.rotate(q.r * D); if (q.shear) ctx.transform(1, 0, -Math.tan(q.shear * D), 1, 0, 0); ctx.scale(q.sx || 1, q.sy || 1);
    const A = GUN[gun]; const hold = G && A && !o.bare && K.ok(ARMS); let ang = 0; if (hold) { ang = (FLAT[S] && q.n !== 'spin' ? 0 : G[2]) + (q.w || 0); if (q.aim && o.aim != null) { let r = o.aim; r = f > 0 ? r : PI - r; r = ((((r + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI; ang += cl(r / D, -55, 55) * q.aim; } }
    // 弓弦：平时是直的，瞄准那一格拉到脸边，搭着一支箭（两个弓梢离握把多远是照图量的）
    const string = (pl) => { const x = -47 - 150 * pl; ctx.lineJoin = 'round'; for (const [c2, lw] of [['#3c2a0c', 8], ['#8ccf38', 4]]) { ctx.strokeStyle = c2; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(-43, -80); ctx.lineTo(x, 0); ctx.lineTo(-43, 68); ctx.stroke(); } if (pl) { const [ax2, ay2, aw, ah, , apy] = GUN.arrow; ctx.drawImage(am, ax2, ay2, aw, ah, x - 2, -apy, aw, ah); } };
    const arm = () => { const [x, y, gw, gh, px, py] = A; ctx.save(); ctx.translate(G[0], G[1]); ctx.rotate(ang * D); if (q.n === 'spin') ctx.scale(abs(cos(q.i * PI / 3)) * 0.35 + 0.65, 1); { const z2 = ARM * (SMALL[gun] || 1); ctx.scale(gun === 'slingshot' && !(q.n === 'shoot' && q.i === 0) ? -z2 : z2, z2); } /* 弹弓：拉的那一格皮兜在脸边，别的时候皮兜朝前弹，不横在脸上 */ if (gun === 'bow') string(q.n === 'shoot' && q.i === 0 ? 1 : 0); ctx.drawImage(am, x, y, gw, gh, -px, -py, gw, gh); ctx.restore(); };
    const deg = ((ang % 360) + 540) % 360 - 180; const back = G?.[3] || (!FLAT[S] && (q.n === 'runatk' || q.n === 'shoot' || q.n === 'cut') && deg < -62 && deg > -150); // 举过头的那一下画在头后面，不挡脸
    if (hold && back) arm(); man(); if (hold && !back) { arm(); ctx.save(); ctx.beginPath(); ctx.arc(G[0], G[1], FIST, 0, 6.29); ctx.clip(); man(); ctx.restore(); }
    ctx.restore(); return true;
  }
  return { draw, get pose() { return cur; }, reset() { f0 = 0; turn = -1e4; } };
}
