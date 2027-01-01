// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 蘑菇跑跑的五个大 Boss（12-26）：第 10、20…50 关，旗子前面的一小块场地。踩三下脑袋就倒；丢火球五下顶一下
//   招：walk 走过来 · jump 跳起来砸 · dash 冲，撞到边会晕 · seed 抛三颗种子 · call 叫两只小怪。踩一下它就跳到另一头去，再快一点（跳过去的时候碰到不疼，不会一落地就撞上）
import { FX, W } from './kit.js';
import { bossAt, bossImg } from './bosses.js'; import { drawBoss, downBoss } from './boss-act.js';
const { min, max, abs, floor, sin, sign, random } = Math; const G = 1650;
export const bornMush = (lv, easy, a) => ({ D: bossAt('mush', lv), easy, a, x: a + 330, y: 0, vx: 0, vy: 0, w: 74, h: 76, hp: 3, burn: 0, f: -1, st: 'idle', t: 900, i: -1, n: 0, hurt: 0, dizzy: 0, bul: [], act: 0 });
export function hitMush(B, K, sx, sy, me) { B.hp--; B.burn = 0; B.hurt = 1100; B.dizzy = 0; B.st = 'hop'; B.t = 900; B.from = B.x; B.to = me.x < B.a + W / 2 ? B.a + W - 60 : B.a + 60; B.vx = 0; B.vy = 0; B.act = 0; K.shake(8); K.stop(90); K.sfx.zombieDown(); K.fx({ i: FX('fx_impact'), x: sx(B.x), y: sy(-70), s: 90, T: 280 }); if (B.hp > 0) K.num(`还差 ${B.hp} 下`, sx(B.x), sy(-130), '#ffe27a', 22); }
export function stepMush(B, dt, E) {
  const { K, me } = E; const q = dt / 1000; B.hurt -= dt; B.act -= dt; const v = (1 + (3 - B.hp) * 0.22) * (B.easy ? 0.75 : 1); const lo = B.a + 46; const hi = B.a + W - 46; const next = (ms = 600) => { B.st = 'idle'; B.t = ms / v; B.vx = 0; };
  if (B.st === 'hop') { B.t -= dt; const p = min(1, 1 - B.t / 900); const k = max(0, (p - 0.2) / 0.8); B.x = B.from + (B.to - B.from) * k; B.y = -sin(k * Math.PI) * 130; B.vy = 0; if (B.t <= 0) { B.y = 0; next(700); } } else if (B.dizzy > 0) { B.dizzy -= dt; B.vx = 0; if (B.dizzy <= 0) next(300); } else {
    B.t -= dt; if (B.st !== 'dash') B.f = sign(me.x - B.x) || -1;
    if (B.st === 'idle') { B.vx = 0; if (B.t <= 0) { B.i = (B.i + 1) % B.D.do.length; B.st = B.D.do[B.i]; B.n = 0; B.t = { walk: 2300, jump: 500, dash: 800, seed: 600, call: 600 }[B.st]; if (B.st === 'dash') K.say('要冲过来了，跳起来！', 1100); } }
    else if (B.st === 'walk') { B.vx = B.f * 72 * v; if (B.t <= 0) next(500); } else if (B.st === 'jump') { if (!B.n && B.t <= 0) { B.n = 1; B.vy = -720; B.vx = max(-190, min(190, (me.x - B.x) / 0.87)); B.act = 900; } } else if (B.st === 'dash') { if (B.t <= 0) { B.vx = B.f * 290 * v; B.act = 200; if (B.x <= lo + 1 || B.x >= hi - 1) { if ((B.f < 0) === (B.x <= lo + 1)) { K.shake(8); K.sfx.hit(); B.dizzy = 1600; B.st = 'idle'; } } } } else if (B.st === 'seed') { if (B.t <= 0 && B.n < 3) { B.n++; B.t = 330; B.act = 400; B.bul.push({ x: B.x + B.f * 30, y: -70, vx: B.f * (70 + B.n * 52), vy: -330 }); K.sfx.swing?.(); K.sfx.pop(); } if (B.n >= 3 && B.t <= 0) next(900); } else if (B.st === 'call') { if (B.t <= 0) { B.act = 500; for (const o of [-1, 1]) E.foe(0, max(lo, min(hi, B.x + o * 60))); next(1300); } }
  }
  if (B.st !== 'hop') { B.vy += G * q; B.y += B.vy * q; } B.x = max(lo, min(hi, B.x + B.vx * q)); if (B.y >= 0) { if (B.st === 'jump' && B.n) { K.shake(7); K.sfx.boom?.(); K.fx({ i: FX('fx_dust'), x: E.sx(B.x), y: E.sy(-6), s: 120, T: 340 }); next(900); } B.y = 0; B.vy = 0; }
  for (const b of B.bul) { b.vy += 760 * q; b.x += b.vx * q; b.y += b.vy * q; if (b.y > -4) { b.dead = 1; K.fx({ i: FX('fx_dust'), x: E.sx(b.x), y: E.sy(-6), s: 40, T: 220 }); } else if (abs(b.x - me.x) < 22 && b.y > me.y - me.h - 6 && b.y < me.y + 4) { b.dead = 1; E.hurt(); } } B.bul = B.bul.filter((b) => !b.dead);
  // 踩到脑袋、撞上
  if (B.hurt <= 0 && B.vy >= -60 && abs(B.x - me.x) < (B.w + me.w) / 2 - 8 && me.y > B.y - B.h && me.y - me.h < B.y) { if (me.star > 0 || (me.vy > 40 && me.y < B.y - B.h * 0.4)) { E.stomp(); return true; } E.hurt(); } return false;
}
const look = (B, K) => { // 这一刻什么样子
  const t = K.T; if (B.st !== B.st0) { if (B.st0 === 'hop' || (B.st0 === 'jump' && B.st === 'idle')) B.land = t; B.st0 = B.st; } const calm = B.hp === 1 ? 'rage' : 'idle'; if (B.st === 'hop' || B.dizzy > 0) return 'hurt'; if (t - (B.land ?? -1e9) < 300) return B.hurt > 0 || t - B.land > 170 ? 'rec' : 'slam';
  if (B.st === 'walk') return 'walk'; if (B.st === 'jump') return !B.n ? 'wind' : B.y < -30 ? 'roar' : B.vy > 0 ? 'slam' : 'wind'; /* 人在半空张嘴扑下来，快落地才换成砸地那张 */ if (B.st === 'dash') return B.t > 0 ? 'wind' : 'walk'; if (B.st === 'seed') return B.n && B.t > 150 ? 'slam' : B.n >= 3 ? 'rec' : 'wind'; if (B.st === 'call') return 'wind'; if (B.act > 0) return 'roar'; return calm;
};
export const downMush = (B, K, x, y) => downBoss(K, B.D, x, y, 132, { flip: B.f > 0 });
export function drawMush(B, K, sx, sy) {
  const src = bossImg(B.D, B.act > 0 || B.hp === 1); const j = K.img(bossImg(B.D, 0)); const i = K.img(src); const x = sx(B.x) + (B.st === 'dash' && B.t > 0 ? sin(K.T / 16) * 3 : 0); K.shadow(sx(B.x), sy(0), 38, 0.24); const sq = B.st === 'hop' ? 1 - 0.36 * max(0, 1 - (900 - B.t) / 180) : 1; if (!drawBoss(K, B, B.D, look(B, K), sx(B.x), sy(B.y + 2), 132, { wx: B.x, flip: B.f > 0, sy: sq, a: B.hurt > 0 && floor(K.T / 80) % 2 ? 0.6 : 1 })) K.pic(src, x, sy(B.y + 2), 132 * (j.width ? i.width / j.width : 1), { foot: B.D.foot, flip: B.f > 0, sy: B.hurt > 800 ? 0.6 : B.dizzy > 0 ? 0.94 : 1 + sin(K.T / 200) * 0.015, a: B.hurt > 0 && floor(K.T / 80) % 2 ? 0.55 : 1 }); if (B.dizzy > 0) K.pic(FX('emo_dizzy'), x, sy(B.y - 112), 46, { rot: sin(K.T / 120) * 0.2 });
  for (const b of B.bul) K.pic(FX('fx_acorn'), sx(b.x), sy(b.y), 26, { rot: K.T / 120 }); K.pill(W / 2 - 78, K.y0 + 58, 156, 30, 'rgba(74,44,16,.86)'); K.tx(B.D.n, W / 2 - 24, K.y0 + 74, 16, '#fff'); for (let k = 0; k < 3; k++) K.cell('brick_item', 3, 4, 1, W / 2 + 28 + k * 18, K.y0 + 73, 18, { a: k < B.hp ? 1 : 0.25 });
}
