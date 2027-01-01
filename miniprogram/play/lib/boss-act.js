// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 小游戏里请来的大王怎么动（2027-01-01）：和每日对战、冒险用同一套图，这里只管「这一刻画哪一张、怎么摆」，血量、招式、快慢、碰撞一样都不碰
//   两种图：老 Boss 有 12 张姿势（boss-pose.js 的 BOSS_POSED，zombies/boss_<名>_own_<姿势>.webp，脚在 85% 高）；冒险的十个大王是一行六格（hall1/boss_<名>_6.webp：站、跨左、跨右、出招、挨打、倒下）
//   用法：每帧算出现在是什么样子 p（idle、walk、wind 蓄力、slam 打出去、rec 收回、hurt、rage、roar、down），再 drawBoss(K, B, d, p, x, 脚底 y, 平时那张图多宽, { flip, a, face })；d 是名单里那一行（有 img）
import { BOSS_POSED } from '../../web/boss-pose.js';
import { popOf } from './gd.js';
const { abs, floor, min, max, sin, cos, exp, sign } = Math;
const nameOf = (d) => d.img[0].replace(/_a$/, ''); const Z = (n, p) => `/sprites/zombies/boss_${n}_own${p ? `_${p}` : ''}.webp`;
const SIX = { idle: 0, w1: 1, w2: 0, w3: 2, w4: 0, wind: 0, slam: 3, rec: 3, hurt: 4, rage: 0, roar: 3, down: 5 }; const CELL = 515 / 384; const SIXF = 0.979; const CF = 0.944; // 一格比平时那张大一圈；脚在平时那张、这一格的几成高
export const isPosed = (d) => !!d?.img && BOSS_POSED.has(d.img[0]); const isSix = (d) => /_a$/.test(d?.img?.[0] || '');
const sixSrc = (d) => `/sprites/hall1/boss_${nameOf(d)}_6.webp`;
const MAIN = ['', 'w1', 'w2', 'w3', 'w4', 'wind', 'slam', 'rec', 'hurt']; const MORE = ['rage', 'roar', 'down'];
// 进这一关前要下好的图；发怒、倒下的那几张后下也来得及，但都写在这里，免得打到一半才有
export const posePics = (d) => (isPosed(d) ? [...MAIN, ...MORE].map((p) => Z(nameOf(d), p)) : isSix(d) ? [sixSrc(d)] : []);

// 走路按走了多少路换格：w 是身子多宽，一步大约四分之一个身子多一点；倒着走就倒着放
function stepOf(B, x, w, f) { const o = (B.wk ||= { x, d: 0 }); const dx = x - o.x; o.x = x; if (abs(dx) < w) o.d += dx * -f; const n = floor(o.d / (w * 0.17)); return `w${1 + (((n % 4) + 4) % 4)}`; }
// 一下一下地打：u 离上一下多久，left 离下一下多久（没有下一下写 9999）
export const beat = (u, left) => (u < 170 ? 'slam' : left < 420 ? 'wind' : u < 420 ? 'rec' : 'idle');
// 挨打的图换一次歇一会儿：一直有子弹打着的时候不抽搐
export const flinch = (B, t, hit, gap = 1100, T = 190) => { if (hit && t - (B.fl ?? -1e9) > gap) B.fl = t; return t - (B.fl ?? -1e9) < T; };

// o：flip 朝右；a 透明度；face 走路时脸朝哪（-1 左、1 右）；fly 会飞（走路那四张是扇翅膀，按时间换）；mid 给的 y 是身子中间不是脚底；r 歪多少（弧度）；sy 另外压扁多少
export function drawBoss(K, B, d, p, x, y, w, o = {}) {
  const t = K.T; const own = isPosed(d); const six = !own && isSix(d); if (!own && !six) return false;
  const q = p === 'walk' ? (o.fly ? `w${1 + (floor(t / 105) % 4)}` : stepOf(B, o.wx ?? x, w, o.face ?? (o.flip ? 1 : -1))) : p; if (p !== 'walk' && B.wk) B.wk.x = o.wx ?? x;
  const [sx, sy] = popOf(B, p === 'walk' ? 'walk' : q, t, p === 'slam' ? 0.09 : 0.055); let kx = 1; let ky = o.sy ?? 1; let r = o.r || 0; const s = o.flip ? 1 : -1;
  if (p === 'idle' || p === 'rage') ky *= 1 + sin(t / (p === 'rage' ? 110 : 270)) * 0.014; if (p === 'roar') ky *= 1 + sin(t / 38) * 0.012;
  if (six) { // 六格里没有蓄力、收回：用站着的那张往下压、往后仰，再带着劲弹出去
    const e = min(1, (t - (B.pt ?? t)) / 200); if (p === 'wind') { ky *= 1 - 0.1 * e; kx *= 1 + 0.06 * e; r -= s * 0.07 * e; } if (p === 'rec') { ky *= 1 - 0.03 * e; r -= s * 0.02; }
  }
  if (p === 'wind') x += sin(t / 17) * 1.6;
  const at = o.mid ? y + ((own ? 0.849 : SIXF) - 0.5) * w : y; const op = { foot: own ? 0.849 : SIXF, flip: o.flip, sx: sx * kx, sy: sy * ky, a: o.a ?? 1, rot: r };
  if (own) {
    const n = nameOf(d); const one = K.img(Z(n)); if (!K.ok(Z(n))) return false; let u = Z(n, q === 'idle' ? '' : q); if (!K.ok(u)) u = B.okp && K.ok(B.okp) ? B.okp : Z(n); B.okp = u; const i = K.img(u); return K.pic(u, x, at, (w * i.width) / one.width, op);
  }
  const u = sixSrc(d); const i = K.img(u); if (!K.ok(u)) return false; const c = i.width / 6; const W = w * CELL; const { ctx } = K; ctx.save(); ctx.translate(x, at); if (r) ctx.rotate(r); ctx.scale((o.flip ? -1 : 1) * op.sx, op.sy); ctx.globalAlpha *= op.a; ctx.drawImage(i, SIX[q] * c, 0, c, i.height, -W / 2, -W * CF, W, W); ctx.restore(); return true;
}
// 倒下：先往后一仰，再坐倒、弹两下，最后淡掉。交给 K.fx({ T: 1500, draw: downBoss(…) })；镜头会动的游戏把 x 写成函数
export function downBoss(K, d, x, y, w, o = {}) {
  const B = {}; const X = () => (typeof x === 'function' ? x() : x); return (u) => { const k = min(1, max(0, (u - 0.16) / 0.5)); const b = exp(-k * 7) * cos(k * 22) * 0.1; drawBoss(K, B, d, u < 0.16 ? 'hurt' : 'down', X(), u < 0.16 ? y - sin((u / 0.16) * Math.PI) * w * 0.1 : y, w, { ...o, sy: u < 0.16 ? 1 : 1 - b, a: min(1, (1 - u) / 0.22) }); };
}
