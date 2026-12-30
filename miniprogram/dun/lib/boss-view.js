// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 大王的画面总管（12-30）：现在这一间的大王有没有自己的画法、用大图还是小图、图没到先用什么顶、用完放掉。每个大王自己的在 boss-<名字>-view.js
//   图没到时：先有道具和顶替小图那一张（几十 KB，最先下）→ 大王先用顶替的几张动；连它也没到，画一团影子写「图还在路上」。规则一直照走，躲得了、打得了，图到齐自动换上
import { KITS, kitOf } from './boss-kits.js'; import { makePoser } from './boss-pose.js'; import { unbake } from './rig.js'; import { lowMem } from '../../web/platform.js';
const NONE = { step() { }, focus: () => null, zone: () => false, items: () => [], lift: () => 0, ev() { }, fx: () => false, shoot: () => false, hide: () => false, away: () => false, hot: () => 0, shot: () => false, bits() { }, over() { }, zoom: () => 0, tips: {}, reset() { } };
// 这个大王要下哪些图；small：小一号的那份（解开占的内存只有一半多），旧手机用（platform.js 的 lowMem）
export const bossImgs = (id, small) => { const k = KITS[id]; return k ? [k.pose.stand, ...k.pose.art.img.map((n) => (small ? `${n}s` : n))] : [id, `key_${id}`]; };
export function makeBossView(V) {
  const { c, img, ok, sx, sy, tx, now } = V; const made = {}; let small = lowMem; let own = []; const cur = () => { const b = V.g?.boss; return b && kitOf(b) ? b.pic : ''; };
  const kit = (id) => (made[id] ||= (() => { const pose = KITS[id].pose; const P = makePoser({ ...V, img, small: () => small, get g() { return V.g; } }, pose); return { ...NONE, P, ...KITS[id].view(V, P, { prop: (n, x, y, q) => prop(pose, n, x, y, q), picOk: () => ok(img(pose.stand)) }) }; })()); const now0 = () => { const id = cur(); return id ? kit(id) : NONE; };
  const prop = (pose, n, x, y, { w, base, sq = 1, sw = 1, a = 1, drop = 6 }) => { const M = pose.art.S[n]; const im = img(pose.stand); if (!M || !ok(im) || a <= 0) return; const k = w / pose.art.S[base || n][2]; c.save(); c.translate(x, y); c.scale(k * sw, k * sq); c.globalAlpha = a; c.drawImage(im, M[0], M[1], M[2], M[3], -M[2] / 2, -M[3] + drop, M[2], M[3]); c.restore(); c.globalAlpha = 1; };
  let miss = 0; const late = (e) => { // 连顶替的小图也没到：先画一团影子；等了 4 秒还没来，就把以前那个样子下来顶上（零件拼的老画法），总之看得见它
    miss ||= now(); if (now() - miss > 4) { for (const n of [e.pic, `key_${e.pic}`]) if (!own.includes(n)) own.push(n); if (V.old?.(e)) return; }
    const x = sx(e.x); const y = sy(e.y, e.z); const h = e.h * (e.st === 'weak' || e.dead ? 0.45 : 1 + 0.02 * Math.sin(now() * 2.4)); c.fillStyle = 'rgba(38,26,58,.88)'; c.beginPath(); c.ellipse(x, y - h * 0.36, e.h * 0.27, h * 0.38, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x, y - h * 0.8, e.h * 0.36, h * 0.24, 0, 0, 7); c.fill(); tx('图还在路上', x, y - h - 18, 14, '#fff6d8', 'center'); };
  return {
    // 下图：到大王前面一间才下；出了这一趟就放掉（连同缩好的、染了色的那些）
    want(id) { return (own = [...new Set([...own, ...bossImgs(id, small)])]); }, get own() { return own; },
    drop() { miss = 0; if (!own.length) return; V.drop?.(own); unbake(own); own = []; for (const k of Object.keys(made)) { made[k].P.drop(); delete made[k]; } },
    set small(v) { small = v; }, get small() { return small; }, // 自测用
    has: (e) => !!kitOf(e), get kit() { return now0(); },
    step(d) { const b = V.g?.boss; const k = now0(); if (b && k.P && d > 0) k.P.step(b, d); k.step(d, b); }, reset() { for (const k of Object.values(made)) { k.P.reset(); k.reset(); } },
    hide: (e) => !!kitOf(e) && kit(e.pic).hide(e),
    draw(e) { const k = kit(e.pic); if (k.hide(e)) return; const shk = e.shake > 0 ? Math.sin(now() * 95) * 1.6 * Math.min(1.4, e.shake) : 0; if (shk) { c.save(); c.translate(shk, 0); } const A = e.atk; const hot = (e.st === 'atk' && A && e.t >= A.warn && e.t < A.hit) || k.hot(e) ? 0.72 + 0.28 * Math.sin(now() * 26) : e.phase === 3 && !e.dead && e.st !== 'weak' ? 0.22 : 0; if (k.P.ready()) k.P.draw(e, { hot, col: '#ff4a38' }); else if (!k.P.stand(e)) late(e); else miss = 0; if (shk) c.restore(); k.over(e); },
    // 镜头：大王和主角都要在画面里，往中间让，主角离边不少于两成
    // open：[左, 右]，画面上没被摇杆和按钮挡住的一段。玩法里要孩子去的地方（focus）尽量放在这一段：平时别的都顾到了再顾它；must 是现在就要用，先顾它，主角在画面里就行
    cam(h, b, VW, to, open) { if (!kitOf(b)) return to; const { min, max } = Math; const keep = (v, x, l, r) => max(x - r, min(x - l, v)); const q = kit(b.pic).focus(b, h, VW); to = (h.x + b.x) / 2 - VW * 0.45; if (q?.all && q.must) to = keep(to, b.x, open[2](60), open[2](VW - 60)); /* all：大王自己也得一直看得见 */ if (q) to = keep(to, q.x, open[0], open[1]); if (q?.must) { const m = max(VW * 0.07, q.side || 0); /* side：平板画面窄，大王自己说要留多少，主角跑起来镜头慢半拍也不出去 */ return keep(to, h.x, m, VW - m); } to = keep(to, b.x, VW * 0.2, VW * 0.7); return keep(to, h.x, VW * 0.16, VW * 0.74); },
    // 远近：这个动作里最高的那一张，头顶也要在血条下面（top：平常 54，血条在第二排时 131）；画面放大时绕着高 320 那条线，缩小时贴着底边 390
    /* 出场特写、打赢以后推近：高个子少放大一点，头别顶出画面 */ intro(b, foot, seq = 'intro', top = 44) { if (!kitOf(b)) return 1.3; const k = kit(b.pic); const D = KITS[b.pic].pose; const h = Math.max(...(seq === 'dead' ? D.SEQ.dead.slice(-1) : D.SEQ[seq]).map((q) => D.art.P[q[1]][4])) * k.P.K(b); const a = (320 - top) / (320 - foot + h); return a > 1 ? a : (390 - top) / (390 - foot + h); }, zoom(b, g, slow, foot, top, VW) { if (!kitOf(b)) return 0; const k = kit(b.pic); const D = KITS[b.pic].pose; if (g.st === 'win') return 1.06; if (k.away(b)) return k.zoom(b, VW); /* 人在画面外面：不用让头顶 */ const l = b.st === 'atk' || b.act === 'mad' ? D.SEQ[b.act] || D.SEQ[D.any] : null; const h = Math.max(l ? Math.max(...l.map((q) => D.art.P[q[1]][4])) : b.st === 'move' ? D.tall : Math.max(D.art.H, D.top?.(b) || 0), top > 100 ? D.tall : 0 /* 血条在第二排时地方紧：远近不跟着动作来回变，一直按走路的高度让 */) * k.P.K(b); const a = (320 - top) / (320 - foot + h); const z = Math.max(0.76, Math.min(1.06, a > 1 ? a : (390 - top) / (390 - foot + h))); return Math.min(z, k.zoom(b, VW) || (slow > 0 ? 1.1 : z)); }, pose: (e) => kit(e.pic).P.pose(e), top: (e) => { const q = kit(e.pic).P; const M = q.ART[q.get(e).n]; return M ? sy(e.y, e.z) - M[6] * q.K(e) : 0; }, /* 头顶在画面上多高（没算放大） */ high: (e) => { if (!kitOf(e)) return 0; const q = kit(e.pic).P; return (q.ART[q.get(e).n]?.[6] || 0) * q.K(e); }, /* 现在这个姿势有多高：趴着、只剩小苗时矮很多 */ at: (e) => kit(e.pic).P.get(e),
  };
}
