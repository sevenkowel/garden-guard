// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 雾海传说：弑王套装背后的国王（01-01 主人从两种里选的：身后站着一个国王的虚影）
//   位置只跟着人的脚走，跟称号、名字、头抬多高都没关系，所以不会跳、不会挪。全部画在人、镇上的人、牌子后面
//   国王是十一张画好的姿势（scripts/ship-dunking.py 切，位置在 king-art.js）：呼吸、转身、挥剑、举剑，两张之间化过去，不拿一张图硬晃。朝左是翻过来的，中间一定经过正面那张，所以不像纸片翻面
//   挥剑、举剑只是好看，不打怪、不动规则
import { ART } from './king-art.js';
const { sin, cos, PI, min, max, abs, exp, ceil } = Math; const cl = (u, a = 0, b = 1) => max(a, min(b, u)); const mix = (a, b, u) => a + (b - a) * u; const io = (u) => { u = cl(u); return u * u * (3 - 2 * u); };
const S = 39 / ART.cw; // 国王多大：冠尖离脚底 212（人高 118），下巴在 162，称号牌子在 123～165，所以脸和王冠一直露在牌子上面
// 换到这一张要化多久（秒）
const FADE = { i0: 0.9, i1: 0.9, i2: 0.9, t1: 0.1, t0: 0.1, wind: 0.11, cut: 0.045, low: 0.07, back: 0.09, lift: 0.14, high: 0.12 };
const CALM = ['i0', 'i1', 'i0', 'i2']; // 一口气：平、吸、平、呼
export function makeKing({ c, pic, buf }) {
  let T = 0; let cur = null; let from = null; let u = 1; let dur = 1; let F = 1; let F1 = 1; let turnT = -1; let act = ''; let at = 0; let more = false; let calm = 0; let dx = 0; let dy = 0; let off = null; let eye = 0; let lastA = '';
  const go = (n, f) => { if (cur && cur[0] === n && cur[1] === f) return; from = u > 0.5 || !from ? cur : from; cur = [n, f]; u = from ? 0 : 1; dur = FADE[n] || 0.2; if (calm < 0.5 && n[0] === 'i') dur = 0.22; /* 收招回来快一点，平常呼吸才慢慢化 */ };
  // 现在该是哪一张：举剑 > 挥剑 > 转身 > 呼吸
  const think = (dt, v) => {
    if (v.act && v.act !== lastA) { if (v.act[0] === 'R') { act = 'raise'; at = 0; } else if (act !== 'raise') { if (act === 'cut' && at > 0.1) more = true; else if (act !== 'cut') { act = 'cut'; at = 0; more = false; } } } lastA = v.act || ''; at += dt;
    if (v.face !== F1 && act !== 'raise') { F1 = v.face; turnT = 0; if (act === 'cut' && at < 0.17) act = ''; }
    if (turnT >= 0) { turnT += dt; if (turnT > 0.44) { turnT = -1; } else if (!act) { const k = turnT / 0.11; F = k < 2 ? -F1 : F1; calm = 0; return go(k < 1 || k >= 3 ? 't1' : 't0', k < 1 ? -F1 : F1); } } F = F1;
    if (act === 'raise') { calm = 0; const n = at < 0.16 ? 'lift' : at < 1.05 ? 'high' : at < 1.25 ? 'lift' : ''; if (n) return go(n, F); act = ''; }
    if (act === 'cut') { calm = 0; if (at >= 0.5 && more) { more = false; at = 0.1; } const n = at < 0.15 ? 'wind' : at < 0.22 ? 'cut' : at < 0.38 ? 'low' : at < 0.56 ? 'back' : ''; if (n) return go(n, F); act = ''; }
    calm += dt; go(CALM[(calm / 1.25 | 0) % 4], F);
  };
  const one = (g, q, a, Z, X0, Y0) => { const P = ART.P[q[0]]; const im = P && pic(ART.img[P[0]]); if (!im || a < 0.01) return; const s = S * Z; g.globalAlpha = a; g.setTransform(q[1] * s, 0, 0, s, X0, Y0); g.drawImage(im, P[1], P[2], P[3], P[4], -P[5], -P[6], P[3], P[4]); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; };
  // 画进一张小图再整个盖上去：两张化着过去的时候不会中间忽然变淡，浓淡也只有一个数
  //   小图只开到站着要用的大小，挥剑、举剑才换大的；样子没变就不重画。简单版（旧手机）小图更小，化过去分 5 档、眼睛不闪
  let last = ''; let old = null; let W2 = 96; let UP = 216;
  const paint = (Z, lite) => {
    const calmQ = (q) => !q || /^[it]/.test(q[0]); const S1 = calmQ(cur) && (calmQ(from) || u >= 1); W2 = S1 ? 96 : 158; UP = S1 ? 216 : 354; const n = lite ? 5 : 32; const w = from ? Math.round(io(u) * n) / n : 1; const ey9 = lite ? 0 : Math.round(eye * 20) / 20; const W = ceil(W2 * 2 * Z); const H = ceil(UP * Z); const key = `${cur}|${w < 1 ? from : ''}|${w}|${ey9}|${W}|${ART.img.map((m) => !!pic(m))}`; if (key === last && old?.width === W && old.height === H) return old; last = key;
    const [cv, g] = buf(S1 ? 'king' : 'king2', W, H); old = cv; const X0 = W2 * Z; const Y0 = UP * Z; g.globalCompositeOperation = 'source-over'; if (w < 1) one(g, from, 1 - w, Z, X0, Y0); g.globalCompositeOperation = 'lighter'; one(g, cur, w, Z, X0, Y0);
    const E = ART.P[cur[0]]?.[7]; if (E && ey9 > 0.02) for (const [ex, ey] of E) { /* 眼睛亮一下 */ const s = S * Z; const x = X0 + cur[1] * ex * s; const y = Y0 + ey * s; const r = 4.6 * Z; const gd = g.createRadialGradient(x, y, 0, x, y, r); gd.addColorStop(0, `rgba(255,255,255,${ey9})`); gd.addColorStop(0.3, `rgba(226,190,255,${0.75 * ey9})`); gd.addColorStop(1, 'rgba(170,90,255,0)'); g.fillStyle = gd; g.fillRect(x - r, y - r, r * 2, r * 2); }
    /* 脚底慢慢淡掉：只擦最下面那一条 */ g.globalCompositeOperation = 'destination-out'; const gd = g.createLinearGradient(0, Y0 - 62 * Z, 0, Y0 - 2 * Z); gd.addColorStop(0, 'rgba(0,0,0,0)'); gd.addColorStop(1, '#000'); g.fillStyle = gd; g.fillRect(0, Y0 - 62 * Z, W, 63 * Z); g.globalCompositeOperation = 'source-over'; return cv;
  };
  const put = (cv, Z, x, y, k, a, z = 1) => { c.save(); c.translate(x, y); c.scale(k * z, k * z); c.globalAlpha *= a; c.drawImage(cv, -W2, -UP, cv.width / Z, cv.height / Z); c.restore(); };
  const step = (dt, v) => { T += dt; u = min(1, u + dt / dur); think(dt, v); const e = 1 - exp(-dt * 16); const tx = act === 'cut' ? (at < 0.15 ? -5 : at < 0.38 ? 9 : 3) : 0; dx += (tx * F - dx) * e; off = off == null ? -7 * F : off + cl(-7 * F - off, -dt * 46, dt * 46); /* 站在人身后一点：转身时慢慢换到另一边，不一下子跳过去 */ dy += ((act === 'raise' && at < 1.1 ? 12 : 0) - dy) * e; const b = (T % 4.6) / 0.9; const e0 = act ? 0.95 : b < 1 ? sin(PI * b) * 0.9 : 0; eye += (e0 - eye) * (1 - exp(-dt * 12)); };
  // 背包、结算里地方窄，称号牌子一直全亮：国王小一点、站高一点，脸还是在牌子上面。戴不戴称号都一样。回答 [多大, 抬多高, 往右让多少]
  //   结算：左上角写着「打赢了谁」。名字长的会伸到王冠底下，国王就往右让到一个字都碰不到（o.hall 是 [大字到哪儿, 小字到哪儿]；冠半宽 21、肩半宽 54）。字是定的，所以站好以后不会挪
  const fitIn = (o) => { if (o.room) return [0.6, 160 * (o.tall || 1) - 97, 0]; if (!o.hall) return [1, 0, 0]; const [t, s] = o.hall; const z = 0.8; const x = o.x - 7 * o.k; return [z, 57, max(0, t + 7 - (x - 21 * z * o.k), s + 6 - (x - 54 * z * o.k)) / o.k]; }; let pos = null;
  return {
    king(dt, v, o, k, Z, a) { step(dt, v); pos = null; if (!cur || a < 0.01) return; const [z, up, rt] = fitIn(o); pos = { x: o.x + (dx + off + rt) * k, y: o.y - o.z * 0.9 + (dy - up) * k, z: k * z, a }; const Z1 = Z * z * (o.lite ? 0.6 : 1); put(paint(Z1, o.lite), Z1, pos.x, pos.y, k, a, z); },
    get see() { return { cur, from, u, act, F, dx, dy, pos }; }, // 自测用：pos 是国王脚底在哪儿、多大、多浓；冠尖在上面 212 × z，下巴在 162 × z
  };
}
