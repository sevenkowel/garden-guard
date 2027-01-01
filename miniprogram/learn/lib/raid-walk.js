// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园行动的走路（12-22）：有步态图就一帧一帧走，没有就用老图晃（old）。图由 scripts/raid-walk.py 切好，有哪些记在 raid-art.js
//   一张图一行：干员 6 格（0 站、1～4 跑、5 翻滚，脸朝右），怪 4 格（脸朝左）；站着的身高 = 格子高的 FIG，地面线在格子高的 GROUND 处
//   迈到第几格只看走了多远（ph，单位是「一整圈」），所以脚不打滑；往后退 ph 倒着走
import { ownArt } from '../../web/redraw.js';
import { HAVE } from './raid-art.js';
const FIG = 0.84; const GROUND = 0.94; const D = '/sprites/raid/';
export const have = (n) => HAVE.has(n);
export const art = (n, old) => (HAVE.has(n) ? `${D}${n}.webp` : old); // 新图标：没到就用 old
export const opSheet = (op, gun) => (HAVE.has(`walk_${op}_${gun}`) ? `${D}walk_${op}_${gun}.webp` : null);
const base = (src) => /([^/]+)\.webp$/.exec(src)?.[1];
// 2027-01-01 重画的三张（叫 _v2）：几格、宽是高的几倍以上才是新图（没下到会退回旧图）、身高和地面线在格子高的几成
const NEW = { walk_boss_ice_own: [4, 3.4, 0.98, 0.991], walk_mob_ice_sprite: [6, 6, 0.79, 0.894], walk_boss_ice: [4, 3.4, 0.9, 0.952], walk_mob_castle_knight: [4, 3.8, 0.89, 0.967] };
export const foeSheet = (src) => { const n = [`walk_${base(ownArt(src))}`, `walk_${base(src)}`].find((k, i) => HAVE.has(k) && (!i || k === 'walk_mob_castle_knight')); return n ? `${D}${n}${NEW[n] && !n.endsWith('_own') ? '_v2' : ''}.webp` : null; }; // 换了新样子（redraw.js）还没有新走路图的，用新的站立图晃着走，别走出老样子
export const CYCLE = { op: 1.22, foe: 1.36 }; // 走一整圈（左右脚各一步）是身高的几倍
export const legs = (ph) => ((Math.floor(ph * 4) % 4) + 4) % 4;
// 画一格：脚底中间放在 (0, 0)，身高 fh
export function drawFrame(ctx, i, n, f, fh, fig = FIG, gd = GROUND) { const cw = i.width / n; const k = fh / (i.height * fig); ctx.drawImage(i, Math.round(f * cw), 0, Math.floor(cw), i.height, (-cw * k) / 2, -i.height * k * gd, cw * k, i.height * k); }
// 怪走路的一格；站着不动时用哪一格：旧图第 2 格两脚并着，新图第 1 格两脚都着地
export function foeFrame(ctx, src, i, ph, run, fh) { const m = NEW[base(src)?.replace('_v2', '')]; if (!m || i.width / i.height < m[1]) { drawFrame(ctx, i, 4, run ? legs(ph) : 1, fh); return; } const n = m[0]; drawFrame(ctx, i, n, run || n === 6 ? ((Math.floor(ph * n) % n) + n) % n : 0, fh, m[2], m[3]); }
// 上半身绕着腰转 a（正的往前弯），腿不动；腰那儿叠一点，转起来不露缝（12-26）
const WAIST = 0.665;
export function drawBent(ctx, i, n, f, fh, a) {
  if (Math.abs(a) < 0.008) { drawFrame(ctx, i, n, f, fh); return; } const cw = i.width / n; const H = i.height; const k = fh / (H * FIG); const sx = Math.round(f * cw); const sw = Math.floor(cw); const y = (v) => (v - GROUND) * H * k; const cut = (p, q) => ctx.drawImage(i, sx, Math.round(p * H), sw, Math.round((q - p) * H), (-cw * k) / 2, y(p), cw * k, (q - p) * H * k);
  cut(WAIST - 0.035, 1); ctx.save(); ctx.translate(0, y(WAIST)); ctx.rotate(a); ctx.translate(0, -y(WAIST)); cut(0, WAIST + 0.02); ctx.restore();
}
// 一段一段的动作：[[走到几成, 角度]…]，中间平滑过去
export const curve = (L, p) => { let q = L[0]; for (const c of L) { if (p <= c[0]) { const u = c[0] === q[0] ? 1 : (p - q[0]) / (c[0] - q[0]); return q[1] + (c[1] - q[1]) * u * u * (3 - 2 * u); } q = c; } return q[1]; };
// 干员上半身弯多少：换弹低头、掏弹匣、插进去；扔东西先往后带再甩出去；打药、搜箱子弯腰；挨打后仰；开枪后坐；跑起来跟着步子晃
const RELOAD = [[0, 0], [0.14, 0.2], [0.34, 0.16], [0.42, 0.25], [0.6, 0.15], [0.7, 0.27], [0.78, 0.17], [0.9, -0.09], [1, 0]]; const TOSS = [[0, 0], [0.14, -0.22], [0.36, 0.3], [0.55, 0.24], [1, 0]];
export const bend = (me, clock, { run, rec, hurt, loot }) => (hurt > 0 ? -0.24 * hurt : 0) + (me.relT ? curve(RELOAD, 1 - me.relT / me.relMax) : clock - me.nadeAt < 420 ? curve(TOSS, (clock - me.nadeAt) / 420) : me.medT || loot ? 0.2 + Math.sin(clock / 110) * 0.035 : -rec * 0.11 + (run ? 0.05 + Math.sin(me.ph * 12.566) * 0.035 : Math.sin(clock / 520) * 0.012));
// 翻滚那一格：身子中间放在 (0, 0)
export function drawBall(ctx, i, n, f, fh) { const cw = i.width / n; const k = fh / (i.height * FIG); ctx.drawImage(i, Math.round(f * cw), 0, Math.floor(cw), i.height, (-cw * k) / 2, -i.height * k * (GROUND - FIG * 0.375), cw * k, i.height * k); }
