// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document } from '../dom/globals.js';
// 打击感（2026-12-06）：怪物一步一步走、挨打压扁 / 闪白 / 往后一退、倒下被打飞。每日对战、冒险共用，只做计算和画布小工具
// 尺寸都按怪物图的大小（sz）算比例，调用方自己乘

// 步子：step 一步多少毫秒；hop 跳多高；squash 落地压多扁；surge 一步里快慢差多少（平均速度不变）；tilt 左右摇摆；lean 往前倾
// 12-13 动作加强：sway 上半身往迈步那边挪重心（脚不动，按横条弯着画，见 drawBent）；limp 一瘸一拐（两步一长一短）
// 以前每一步都往上跳（hop 0.09），孩子说「只会蹦蹦跳跳」：走路的基本不离地了，只有跑的还有一点起伏
const GAIT = {
  walk: { step: 600, hop: 0.012, squash: 0.06, surge: 0.6, tilt: 0.03, lean: 0, sway: 0.1, limp: 0.28 },
  tough: { step: 760, hop: 0.02, squash: 0.12, surge: 0.75, tilt: 0.02, lean: 0, sway: 0.06, limp: 0, dust: true },
  fast: { step: 300, hop: 0.06, squash: 0.07, surge: 0.4, tilt: 0.03, lean: 0.1, sway: 0.05, limp: 0 },
  fly: { step: 1300, hop: 0.06, squash: 0.05, surge: 0.18, tilt: 0.05, lean: 0, sway: 0.05, limp: 0, fly: true },
  boss: { step: 980, hop: 0.018, squash: 0.15, surge: 0.8, tilt: 0.02, lean: 0, sway: 0.07, limp: 0, dust: true },
};
export const gaitOf = (arch) => GAIT[arch] || GAIT.walk;

// 新出来的怪：挂上步子（相位随机，免得一排怪同步跳）
export function initFeel(z, arch) {
  z.g = gaitOf(arch);
  z.arch = arch;
  z.ph = Math.random();
  z.stepMs = z.g.step * (0.9 + Math.random() * 0.2);
  z.side = Math.random() < 0.5 ? 1 : -1;
  z.hitT = -1e9; z.hitK = 0; z.kbA = 0;
}

// 走一帧：k 是慢下来的倍数（减速时步子也慢）。返回这一帧的速度倍数（一步里平均是 1）和是不是刚落地
export function advance(z, dt, k = 1) {
  if (!z.g) initFeel(z, 'walk');
  // 一瘸一拐：拖着的那条腿那一步慢一点
  const lm = z.g.limp ? (z.side > 0 ? 1 + z.g.limp : 1 - z.g.limp * 0.6) : 1;
  z.ph += (dt * k) / (z.stepMs * lm);
  let landed = false;
  if (z.ph >= 1) { z.ph -= Math.floor(z.ph); z.side = -z.side; landed = true; }
  return { mul: 1 - z.g.surge * Math.cos(z.ph * Math.PI * 2), landed };
}

// 挨了一下：k 0～1 多重（决定压多扁），kb 往后退多少像素
export function hitFeel(z, clock, k = 0.6, kb = 0) {
  // 上一下还没缓过来又挨打：取重的那下，退的距离不叠加（不然一串小伤害能把怪顶出很远）
  const fresh = clock - z.hitT > 120;
  z.hitK = fresh ? k : Math.max(z.hitK * 0.7, k);
  z.kbA = fresh ? kb : Math.max(z.kbA, kb);
  z.hitT = clock;
}

// 这一帧的样子：dy 往上跳（比例，负数是往上）、sx / sy 压扁拉长、rot 摇摆、back 往后退的像素、shadow 影子大小
// bend：上半身往旁边弯多少（按图大小的比例，正数往右；脚不动，画的时候用 drawBent）；hitBend：挨打往后仰多少（调用方乘「往后」的方向）
// act：在打（啃）东西，{ dir: 1 往右 / -1 往左, t: 时钟 }，一下一下往前扑
// calm：走路的起伏、摇摆留几成（转身那会儿收掉，转完慢慢放开；挨打那一下不收）
export function pose(z, clock, moving = true, act = null, calm = 1) {
  const g = z.g || GAIT.walk;
  const ph = z.ph || 0;
  let dy = 0; let sx = 1; let sy = 1; let rot = 0; let shadow = 1; let bend = 0;
  if (g.fly) {
    // 会飞的：慢慢上下飘，翅膀扇动时身子微微一缩
    dy = Math.sin(ph * Math.PI * 2) * g.hop;
    const flap = Math.sin(ph * Math.PI * 8);
    sx = 1 + flap * g.squash * 0.5; sy = 1 - flap * g.squash * 0.5;
    rot = Math.sin(ph * Math.PI * 2 + 1) * g.tilt;
    bend = Math.sin(ph * Math.PI * 2) * g.sway;
    shadow = 1 - (dy + g.hop) * 1.5;
  } else if (act) {
    // 扑咬：往后仰着蓄力 → 猛地往前扑（拉长）→ 收回来；一下 640 毫秒
    const t = ((clock + (z.wob || 0) * 97) % 640) / 640;
    const f = t < 0.45 ? -Math.sin((t / 0.45) * Math.PI / 2) * 0.6 : t < 0.6 ? -0.6 + ((t - 0.45) / 0.15) * 1.6 : 1 - ((t - 0.6) / 0.4);
    bend = act.dir * f * 0.16;
    sy = 1 + Math.max(0, -f) * 0.04 - Math.max(0, f) * 0.06; sx = 1 + Math.max(0, f) * 0.06;
  } else if (moving) {
    const air = Math.sin(ph * Math.PI); // 0 = 脚着地，1 = 一步走到一半
    dy = -air * g.hop;
    const land = Math.max(0, 1 - ph / 0.22); // 刚落脚那一下：往下一沉
    sy = 1 - g.squash * land + 0.025 * air;
    sx = 1 + g.squash * land * 0.7 - 0.02 * air;
    rot = z.side * g.tilt * air + g.lean;
    bend = z.side * g.sway * air; // 重心挪到迈出去的那条腿上，两步一个来回
    shadow = 1 - air * g.hop * 4;
  } else {
    // 站着（被晕、被挡住）：慢慢喘气
    const br = Math.sin(clock / 520 + (z.wob || 0));
    sy = 1 + br * 0.018; sx = 1 - br * 0.01; bend = Math.sin(clock / 900 + (z.wob || 0)) * 0.025;
  }
  if (calm < 1) { dy *= calm; sx = 1 + (sx - 1) * calm; sy = 1 + (sy - 1) * calm; rot *= calm; bend *= calm; shadow = 1 + (shadow - 1) * calm; }
  const gsx = sx; const gsy = sy; // 走路那一份的胖瘦、高矮（不算挨打）：转身第一张要接着它
  // 挨打：压扁再弹回来（弹两下），上半身往后一仰，同时往后退一下再走回来
  let back = 0; let hitBend = 0;
  const t = clock - (z.hitT ?? -1e9);
  if (t >= 0 && t < 320) {
    const k = z.hitK || 0;
    const wob = Math.cos((t / 320) * Math.PI * 2.5) * (1 - t / 320);
    sx *= 1 + 0.16 * k * wob; sy *= 1 - 0.14 * k * wob;
    hitBend = k * 0.2 * Math.max(0, wob);
    back = (z.kbA || 0) * (t < 50 ? t / 50 : Math.max(0, 1 - (t - 50) / 230));
  }
  return { dy, sx, sy, gsx, gsy, rot, back, shadow, bend, hitBend };
}

// 倒下：f 从 0 到 1（12-13 改：以前是被打飞成弧线转着飞出去，像弹起来）
// 0～0.15 被打得往后踉跄；0.15～0.55 往后倒（越倒越快，绕着脚转）；0.55～0.68 砸地弹一下；0.68～0.82 躺着、变灰；0.82～1 化成一股烟
// grey 0～1 变灰多少；poof 0～1 烟（调用方画 fx_poof）
export function deathPose(f) {
  const ease = (x) => x * x;
  let rot = 0; let back = 0; let up = 0; let sx = 1; let sy = 1; let alpha = 1; let grey = 0; let poof = 0;
  if (f < 0.15) { const a = f / 0.15; back = 0.12 * Math.sin(a * Math.PI / 2); rot = 0.18 * a; sy = 1 + 0.05 * Math.sin(a * Math.PI); }
  else if (f < 0.55) { const a = (f - 0.15) / 0.4; back = 0.12 + 0.1 * a; rot = 0.18 + ease(a) * 1.22; }
  else if (f < 0.68) { const a = (f - 0.55) / 0.13; back = 0.22; rot = 1.4 - Math.sin(a * Math.PI) * 0.12; up = Math.sin(a * Math.PI) * 0.05; sy = 1 - 0.12 * Math.sin(a * Math.PI); }
  else { back = 0.22; rot = 1.4; grey = Math.min(1, (f - 0.68) / 0.14); }
  if (f >= 0.82) { const a = (f - 0.82) / 0.18; alpha = 1 - a; poof = a; sx = 1 + a * 0.1; sy = 1 - a * 0.3; }
  return { back, up, rot, sx, sy, alpha, grey, poof };
}
// 倒下一共多少毫秒（以前 560 / 900，现在多了躺下和化烟）
export const DIE_MS = { mob: 950, boss: 1400 };

// 歪着画一张图：脚（pivot 那一行，默认底边）不动，越往上往旁边挪得越多，看起来像身子在挪重心，而不是整张图在飘
//   01-01 以前是横着切成 6～8 条、一条一条错开画，放大看勺子、帽子上有一道道断口。现在整张图一次斜着画：没有接缝，半透明的闪光也没有横纹，还少画几次
// bend：最顶上一行挪多少像素（正数往右）；n 不用了，留着位置
export function drawBent(ctx, img, x, y, w, h, bend, n = 0, pivot = 1) {
  if (!img) return;
  if (!bend || Math.abs(bend) < 0.4) { ctx.drawImage(img, x, y, w, h); return; }
  const k = bend / (pivot * h);
  ctx.save(); ctx.transform(1, 0, -k, 1, k * (y + pivot * h), 0); ctx.drawImage(img, x, y, w, h); ctx.restore();
}

// 单色剪影（闪白 / 挨打闪元素色 / 中了状态身上染色用）：按「图片 + 颜色」做一次存起来；图片还没加载好 / 画布不支持就返回 null（调用方跳过）
const tints = new Map();
// 12-13：以前只加不删（每张怪物图 × 十几种颜色，各一块画布），换着地图打会一直涨：对战结束清掉，平时最多留 48 张图的
export function clearTints() { tints.clear(); }
export function tintOf(img, color = '#fff') {
  if (!img || !(img.width > 0) || !(img.height > 0)) return null;
  const key = img.src || img;
  let m = tints.get(key);
  if (!m) { if (tints.size >= 48) tints.delete(tints.keys().next().value); tints.set(key, (m = new Map())); }
  if (m.has(color)) return m.get(color);
  let c = null;
  try {
    const s = Math.min(1, 200 / Math.max(img.width, img.height));
    c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s));
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-over';
  } catch { c = null; }
  m.set(color, c);
  return c;
}
export const whiteOf = (img) => tintOf(img, '#fff');

// 图片底下空了多少（0～0.5，按图高的比例）：怪物图脚底下常有一截透明边，影子要贴着脚画。量不出来就当 0
const feet = new Map();
export function footPad(img) {
  if (!img || !(img.width > 0) || !(img.height > 0)) return 0;
  const key = img.src || img;
  if (feet.has(key)) return feet.get(key);
  let pad = 0;
  try {
    const c = document.createElement('canvas'); c.width = 48; c.height = 48;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, 48, 48);
    const d = x.getImageData(0, 0, 48, 48).data;
    let row = 47;
    for (; row > 24; row--) { let n = 0; for (let i = 0; i < 48; i++) if (d[(row * 48 + i) * 4 + 3] > 60) n++; if (n >= 3) break; }
    pad = (47 - row) / 48;
  } catch { pad = 0; }
  feet.set(key, pad);
  return pad;
}

// 图片顶上空了多少（0～1，按图高的比例）：转身第一张要和刚才走路那张一样高，靠它量。量不出来就当 0
const tops = new Map();
export function headPad(img) {
  if (!img || !(img.width > 0) || !(img.height > 0)) return 0;
  const key = img.src || img;
  if (tops.has(key)) return tops.get(key);
  let pad = 0; const n = 96;
  try {
    const c = document.createElement('canvas'); c.width = n; c.height = n;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, n, n);
    const d = x.getImageData(0, 0, n, n).data;
    let row = 0; for (; row < n * 0.7; row++) { let q = 0; for (let i = 0; i < n; i++) if (d[(row * n + i) * 4 + 3] > 60) q++; if (q >= 3) break; }
    pad = row / n;
  } catch { pad = 0; }
  tops.set(key, pad);
  return pad;
}

// 脚底正中离图正中多远（按图宽的比例，右边是正）：换边翻图时按它对准，脚才不挪地方。量不出来就当 0
const mids = new Map();
export function footMid(img) {
  if (!img || !(img.width > 0) || !(img.height > 0)) return 0;
  const key = img.src || img;
  if (mids.has(key)) return mids.get(key);
  let mid = 0; const n = 96;
  try {
    const c = document.createElement('canvas'); c.width = n; c.height = n;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, n, n);
    const d = x.getImageData(0, 0, n, n).data; const on = (r, i) => d[(r * n + i) * 4 + 3] > 110;
    let row = n - 1; for (; row > n / 2; row--) { let q = 0; for (let i = 0; i < n; i++) if (on(row, i)) q++; if (q >= 3) break; }
    let a = n; let b = -1; for (let r = row; r > row - 4; r--) for (let i = 0; i < n; i++) if (on(r, i)) { a = Math.min(a, i); b = Math.max(b, i); }
    if (b >= 0) mid = (a + b + 1) / 2 / n - 0.5;
  } catch { mid = 0; }
  mids.set(key, mid);
  return mid;
}

// 地上的椭圆影子
export function shadowAt(ctx, x, y, rx, k = 1, a = 0.22) {
  if (k <= 0) return;
  ctx.globalAlpha = a * Math.min(1, k);
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.ellipse(x, y, rx * k, rx * 0.32 * k, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
}
