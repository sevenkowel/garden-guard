// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 剑客四种武器普攻的刀光（12-31 主人第二次说剑客不好，照剑魂的出招路子整套重做）：光绕着身子转一整圈，身后那半圈画在人后面，身前那半圈画在人前面，人夹在中间
//   图 sl_<种类>.webp 是现算的（scripts/ship-dunslash.py fx）：前三格是厚月牙（剑尖那头又宽又实、白芯，往尾巴渐薄渐淡，最后散成光丝），后两格只有一道亮边；这里把它压扁、斜过来、转到剑走到的地方
//   RING 一下一条：x 前后、z 多高、rx ry 圈多大（ry 越小越平）、tilt 斜几度、k 一格一格的「第几毫秒、刀头在几度」（0 朝前、90 朝我们、180 身后、-90 背面；竖着的圈 90 是底下、-90 是头顶）、life 一共留多久
//   三层（01-01 刀光加厚以后定的，再宽也不许盖住人脸和怪）：身后那半圈、竖着的整片 → 画在人和怪后面；身前那半圈 → 紧跟着人画，站得更前的怪在它前面；最上面只有一道细亮边
//   打中会停一下：停住那格的刀头要正好在剑尖上，所以 k 里打中的那一毫秒一定有一格（wk.js 的打中时间改了要一起改）。一直跟着人走；地上有危险圈时淡下去
import { lowMem } from '../../web/platform.js';
const { min, max, PI } = Math; const Q = lowMem ? 192 : 384; const SFX = lowMem ? '_s' : ''; const D = PI / 180;
export const slashImg = (k) => [`sl_${k}${SFX}`, ...(k === 'mac' ? [`sl_maco${SFX}`] : [])];
const RING = {
  kat: {
    1: [{ x: 16, z: 58, rx: 128, ry: 56, tilt: 0, k: [[84, -120], [102, 26], [124, 152], [160, 185]], life: 210 }],
    2: [{ x: 5, z: 78, rx: 102, ry: 58, tilt: 15, k: [[84, -130], [102, 4], [124, 170], [156, 200]], life: 220 }],
    3: [{ x: 2, z: 44, rx: 114, ry: 50, tilt: 0, k: [[88, -120], [106, 25], [128, 155], [164, 185]], life: 220 }],
    4: [{ x: 24, z: 70, rx: 92, ry: 88, tilt: -6, k: [[90, 60], [106, 10], [122, -135], [170, -160]], life: 280, all: 1 }],
  },
  lit: {
    1: [{ x: -5, z: 42, rx: 118, ry: 60, tilt: 0, k: [[44, -110], [62, 38], [92, 152], [124, 185]], life: 190 }],
    2: [{ x: 10, z: 100, rx: 104, ry: 116, tilt: 0, k: [[54, 120], [72, -34], [104, -112], [136, -132]], life: 210, all: 1 }],
    3: [{ x: 16, z: 50, rx: 146, ry: 108, tilt: 0, k: [[84, -170], [104, 12], [150, 26]], life: 250, all: 1 }],
  },
  grt: {
    1: [{ x: 0, z: 84, rx: 146, ry: 52, tilt: 0, k: [[166, -150], [196, 40], [228, 142], [280, 195]], life: 330 }, { x: 128, z: 2, rx: 78, ry: 22, tilt: 0, k: [[200, -60], [420, 170]], life: 340, low: 1, al: 0.5 }],
    2: [{ x: -8, z: 54, rx: 156, ry: 50, tilt: 0, k: [[224, -150], [256, 14], [288, 138], [345, 190]], life: 360 }, { x: 60, z: 1, rx: 150, ry: 38, tilt: 0, k: [[258, -80], [500, 175]], life: 400, low: 1, al: 0.5 }],
    3: [{ x: 4, z: 66, rx: 136, ry: 136, tilt: 0, k: [[366, -150], [392, -45], [422, 29], [470, 42]], life: 270, all: 1 }],
  },
  mac: {
    1: [{ x: 10, z: 66, rx: 106, ry: 98, tilt: 0, k: [[88, -160], [108, -24], [124, 9], [156, 25]], life: 220, all: 1 }],
    2: [{ x: 8, z: 66, rx: 122, ry: 62, tilt: 0, k: [[84, -140], [106, 20], [132, 168], [166, 190]], life: 250 }],
    3: [{ x: 6, z: 56, rx: 120, ry: 44, tilt: 0, k: [[96, -150], [118, 25], [188, 367], [250, 560]], life: 330 }, { x: 6, z: 38, rx: 128, ry: 44, tilt: 0, k: [[102, -190], [118, -15], [188, 327], [256, 530]], life: 350, tex: 'maco' }],
    // 砸地：几道爪痕从天上落到锤头底下，落地那一下贴着地炸开一圈橙火
    4: [{ x: 0, z: 70, rx: 96, ry: 106, tilt: 0, k: [[346, -130], [380, -60], [400, 36], [430, 46]], life: 230, all: 1, al: 0.85 }, { x: 18, z: 72, rx: 70, ry: 120, tilt: 0, k: [[354, -120], [402, 32], [432, 42]], life: 250, all: 1, al: 0.85 }, { x: 36, z: 70, rx: 52, ry: 108, tilt: 0, k: [[362, -110], [404, 34], [434, 42]], life: 250, all: 1, al: 0.8 }, { x: 112, z: 3, rx: 96, ry: 25, tilt: 0, k: [[400, 180], [700, 640]], life: 460, low: 1, tex: 'maco' }],
  },
};
for (const k in RING) for (const i in RING[k]) for (const s of RING[k][i]) { s.at = s.k[0][0]; s.go = s.k[s.k.length - 1][0] - s.at; }
// 第 t 毫秒刀头在几度：一段一段匀速，最后一段越来越慢
const headOf = (s, t) => { const k = s.k; const n = k.length - 1; let i = 1; while (i < n && t > k[i][0]) i++; const p = min(1, max(0, (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))); return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * (i === n ? 1 - (1 - p) ** 1.8 : p); };
export function makeSlash(V) {
  const { c } = V; let l = []; let mid = false;
  const draw = (q, half, rim) => { // half：1 只画身前那半、-1 只画身后那半、0 整圈；rim：只画亮边
    const s = q.s; const im = V.img(`sl_${s.tex || q.k}${SFX}`); if (!V.ok(im)) return; const t = q.t - s.at; const u = t / s.life; const a0 = s.k[0][1]; const dir = s.k[1][1] > a0 ? 1 : -1; const hd = headOf(s, q.t); const far = Math.abs(hd - a0) > 150; if (rim && u > 0.62) return;
    const n = rim ? (far ? 4 : 3) : !far ? 0 : u < 0.55 ? 1 : 2; const a = (s.al || 1) * (rim ? 0.9 * (1 - max(0, u - 0.3) / 0.32) : u < 0.5 ? 1 : 1 - ((u - 0.5) / 0.5) ** 1.5) * (V.zones?.().length ? 0.55 : 1); const head = (hd + dir * 14 * max(0, u - 0.4)) * D; const w = 1 + 0.05 * u; if (a <= 0) return;
    c.save(); c.translate(V.sx(q.h.x + q.f * s.x), V.sy(q.h.y, q.h.z + s.z)); c.scale(q.f, 1); if (s.tilt) c.rotate(s.tilt * D);
    if (half) { c.beginPath(); c.rect(-s.rx * 1.2, half > 0 ? 0 : -s.ry * 1.2, s.rx * 2.4, s.ry * 1.2); c.clip(); }
    c.scale(s.rx * w, s.ry * w * dir); c.rotate(head * dir); c.globalAlpha = a; c.drawImage(im, n * Q, 0, Q, Q, -1, -1, 2, 2); c.restore();
  };
  return {
    get n() { return l.length; }, clear() { l = []; },
    go(k, i, h) { l = l.filter((q) => q.t > q.s.at); for (const s of RING[k]?.[i] || []) l.push({ k, s, t: 0, h, a: h.act, f: h.face }); }, // 还没挥出去时跟着这一招自己的时间走（攻速快就早一点出来）
    stop() { l = l.filter((q) => q.t > q.s.at); }, // 还没挥出去就闪开、放技能了：光不要自己冒出来
    // 这一下还没挥完：刀光跟着人的时间走，打中停顿时人停、刀光也停在剑尖上（不然人还停着、光已经甩到身后去了）；挥完以后才自己散掉
    step(dt) { for (const q of l) { const e = q.s.at + q.s.go; q.t = q.h.act === q.a && q.t < e ? min(e, max(q.t, q.h.t)) : q.t + dt * 1000; } l = l.filter((q) => q.t < q.s.at + q.s.life); },
    under() { mid = true; for (const q of l) if (q.t >= q.s.at) draw(q, q.s.all || q.s.low ? 0 : -1); },
    body() { if (!mid) return; mid = false; const g = c.globalAlpha; for (const q of l) if (q.t >= q.s.at && !q.s.all && !q.s.low) draw(q, 1); c.globalAlpha = g; }, // 人刚画完时叫一次
    over() { for (const q of l) if (q.t >= q.s.at && !q.s.low) draw(q, q.s.all ? 0 : 1, true); c.globalAlpha = 1; },
  };
}
