// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 滚滚雪球的五个大 Boss（12-26）：第 10、20…50 关各一个，名单在 bosses.js
//   推大雪球撞它；它冲过头、砸下来以后头上冒星星，这时候撞伤害翻倍。场上小怪少了它会自己叫，雪球就从小怪来
//   招：jump 跳起来砸 · snow 抛三个冰球 · dash 贴着地冲，跳到台子上躲 · rock 掉石头，看圈 · fire 两团火平着飞 · drop 飞着的俯冲下来，趴一会儿
import { FX, W, soft } from './kit.js';
import { bossAt, bossImg } from './bosses.js';
import { gdPic, gdSrc, popOf } from './gd.js'; import { drawBoss, downBoss } from './boss-act.js';
// 大雪怪重画了：a 0 站 1、2 走 3 蓄力蹲 4 跳起来 5 砸地；b 0 搓雪 1 举雪 2 扔 3 挨打 4 发怒 5 认输
export const yetiImgs = ['sn_yeti_a', 'sn_yeti_b'].map(gdSrc); const YK = 0.47;
const yeti = (B, K, y0) => {
  const t = K.T; const nx = B.D.do[(B.i + 1) % B.D.do.length]; if (B.hp <= B.max / 2 && !B.rg) B.rg = t; if (B.dizzy > 0 && !(B.dz > 0)) B.dt = t; B.dz = B.dizzy; const idle = B.st === 'idle';
  const [n, i] = B.hurt > 0 ? ['b', 3] : B.dizzy > 0 ? (t - B.dt < 420 ? ['a', 5] : ['b', 3]) : B.st === 'jump' ? ['a', B.vy > 260 ? 5 : 4] : B.act > 0 && idle ? ['b', B.sm ? 4 : 2] : B.rg && t - B.rg < 900 ? ['b', 4] : idle && B.t < 520 && nx === 'snow' ? ['b', B.t > 230 ? 0 : 1] : idle && B.t < 230 && nx === 'jump' ? ['a', 3] : ['a', 0];
  const [a, b] = popOf(B, n + i, t, 0.07); const br = n === 'a' && i === 0 ? Math.sin(t / 330) * 0.012 : 0; const sh = (n === 'b' && i === 4) || (n === 'a' && i === 3) ? Math.sin(t / 17) * 1.6 : 0; return gdPic(K, `sn_yeti_${n}`, i, B.x + sh, y0 + B.y + 6, YK, { face: B.f > 0 ? -1 : 1, sx: a - br * 0.6, sy: b + br, a: B.hurt > 0 && Math.floor(t / 80) % 2 ? 0.6 : 1 });
};
export const downYeti = (B, K, x, y) => (u) => gdPic(K, 'sn_yeti_b', 5, x, y, YK, { face: B.f > 0 ? -1 : 1, a: Math.min(1, (1 - u) * 3), sy: u < 0.12 ? 0.8 + u * 1.6 : 1 });
// 请来的四个大王这一刻什么样子
const look = (B, K) => {
  const t = K.T; if (B.dizzy > 0 && !(B.dz > 0)) { B.dt = t; B.dq = B.dizzy; } B.dz = B.dizzy; if (B.hp <= B.max / 2 && !B.rg) B.rg = t; const calm = B.D.fly ? 'walk' : B.rg ? 'rage' : 'idle';
  if (B.hurt > 0) return 'hurt'; if (B.dizzy > 0) { const e = t - B.dt; return B.dq > 1650 && !B.D.fly ? 'hurt' : e < 380 ? 'slam' : B.D.fly ? 'down' : e < 640 ? 'rec' : calm; } if (B.rg && t - B.rg < 800) return 'roar';
  if (B.st === 'jump') return B.y < GR - 34 ? 'roar' : B.vy > 0 ? 'slam' : 'wind'; if (B.st === 'dash') return B.t > 0 ? 'wind' : 'walk'; if (B.st === 'drop') return B.t > 0 ? 'wind' : 'slam'; if (B.act > 0) return B.sm ? 'roar' : B.act > 180 ? 'slam' : 'rec'; if (B.st === 'fire') return 'wind'; return B.st === 'idle' && B.t < 280 ? 'wind' : calm;
};
export const downSnow = (B, K, x, y) => downBoss(K, B.D, x, y, B.w * 1.25, { flip: B.f > 0 });
const { min, max, abs, floor, sin, sign, random } = Math; const FH = 470; const GR = FH - 14; const HIGH = 176;
export function bornSnow(lv, easy) { const D = bossAt('snow', lv); const L = soft(lv, 20); const hp = 5 + floor(lv > 20 ? L / 5 - 2 : lv / 10) * 2; return { D, easy, x: 300, y: D.fly ? HIGH : GR, vy: 0, w: D.w || 130, hp, max: hp, f: -1, hurt: 0, st: 'idle', t: 900, i: -1, dizzy: 0, marks: [], act: 0 }; }
export const hitSnow = (B, o) => B.hp > 0 && B.hurt <= 0 && abs(B.x - o.x) < 52 && o.y > B.y - 96 && o.y - 30 < B.y + 6;
export function stepSnow(B, dt, E) {
  const { K, me, Y0, foes, add, fire } = E; const q = dt / 1000; B.hurt -= dt; B.act -= dt; const rage = B.hp <= B.max / 2; const fast = (rage ? 0.75 : 1) * (B.easy ? 1.35 : 1); const wait = (ms) => { B.st = 'idle'; B.t = ms * fast; }; const land = () => { K.shake(9); K.sfx.boom(); K.fx({ i: FX('fx_dust'), x: B.x, y: Y0() + GR, s: 150, T: 400 }); };
  if (B.dizzy > 0) { B.dizzy -= dt; if (B.dizzy <= 0) wait(500); } else {
    B.t -= dt; if (B.st !== 'dash') B.f = sign(me.x - B.x) || 1;
    if (B.st === 'idle') {
      if (B.D.fly) { B.y += (HIGH + sin(K.T / 300) * 8 - B.y) * min(1, dt / 400); B.x += sign(me.x - B.x) * 44 * q; }
      if (B.t <= 0) { if (foes.length < 2 || (foes.length < 4 && random() < 0.35)) { B.act = 400; B.sm = 1; for (let i = 0; i < 2; i++) { add(floor(random() * 4), max(20, min(W - 20, B.x + (i ? 30 : -30))), B.y - 80); const o = foes[foes.length - 1]; o.vy = -260; o.f = i ? 1 : -1; o.in = 500; } wait(1500); } else { B.i = (B.i + 1) % B.D.do.length; const a = B.D.do[B.i]; B.act = 500; B.sm = 0; B.n = 0; B.st = a; B.t = 700;
        if (a === 'jump') { B.vy = -520; B.jx = (me.x - B.x) / 950; B.y -= 1; } else if (a === 'snow') { for (let i = -1; i < 2; i++) fire({ x: B.x, y: B.y - 80, vx: B.f * (90 + i * 50), vy: -300, t: 3000, ice: 1 }); wait(1700); } else if (a === 'dash') { B.t = 750; K.say('要冲过来了，跳到台子上！', 1200); } else if (a === 'rock') { for (const x of [me.x, me.x + 90, me.x - 90, ...(rage ? [me.x + 170] : [])]) if (x > 14 && x < W - 14) B.marks.push({ x, t: B.easy ? 1200 : 950 }); wait(2100); } else if (a === 'drop') { B.t = 650; B.to = me.x; B.marks.push({ x: B.to, t: 650, soft: 1 }); } } }
    } else if (B.st === 'jump') { B.vy += dt * 1.1; B.y += B.vy * q; B.x = max(56, min(W - 56, B.x + B.jx * dt)); if (B.y >= GR) { B.y = GR; B.vy = 0; land(); B.dizzy = 900; B.st = 'idle'; } } else if (B.st === 'dash') { if (B.t > 0) B.f = sign(me.x - B.x) || 1; else { B.x += B.f * (rage ? 400 : 330) * q; B.act = 200; if (B.x < 54 || B.x > W - 54) { B.x = max(54, min(W - 54, B.x)); K.shake(8); K.sfx.hit(); B.dizzy = 1700; B.st = 'idle'; } } } else if (B.st === 'fire') { if (B.t < 400 - B.n * 420 && B.n < (rage ? 3 : 2)) { B.n++; fire({ x: B.x + B.f * 50, y: B.n % 2 ? me.y - 16 : GR - 16, vx: B.f * 150, t: 3200 }); K.sfx.fire(); B.act = 300; } if (B.t < -900) wait(1400); } else if (B.st === 'drop') { if (B.t > 0) B.x += (B.to - B.x) * min(1, dt / 200); else { B.y += 520 * q; B.act = 100; if (B.y >= GR) { B.y = GR; land(); B.dizzy = 2400; B.st = 'idle'; } } }
  }
  for (const m of B.marks) if ((m.t -= dt) <= 0) { m.dead = 1; if (!m.soft) fire({ x: m.x, y: 8, vx: 0, vy: 160, t: 3000, rock: 1 }); } B.marks = B.marks.filter((m) => !m.dead);
  if (abs(B.x - me.x) < 48 && me.y > B.y - 84 && me.y - 44 < B.y) E.hurt();
}
export function drawSnow(B, K, y0) {
  for (const m of B.marks) K.pic(FX('fx_warn_ring'), m.x, y0 + GR - 2, 56, { sy: 0.42, a: 0.65 + 0.35 * sin(K.T / 70) }); K.shadow(B.x, y0 + GR + 4, B.y < GR - 30 ? 32 : 46); const src = B.D.src ? K.src(B.D.src) : bossImg(B.D, B.act > 0); const j = B.D.src ? null : K.img(bossImg(B.D, 0)); const i = K.img(src); const w = B.w * (j && j.width ? i.width / j.width : 1) * (B.D.src ? 1 : 1.25); const sh = B.st === 'dash' && B.t > 0 ? sin(K.T / 16) * 3 : 0;
  if (!(B.D.src ? yeti(B, K, y0) : drawBoss(K, B, B.D, look(B, K), B.x, y0 + B.y + 6, B.w * 1.25, { flip: B.f > 0, fly: B.D.fly, a: B.hurt > 0 && floor(K.T / 80) % 2 ? 0.6 : 1 }))) K.pic(src, B.x + sh, y0 + B.y + 6, w, { foot: B.D.src ? 1 : B.D.foot, flip: B.f > 0, a: B.hurt > 0 && floor(K.T / 80) % 2 ? 0.5 : 1, sy: B.dizzy > 0 ? 0.94 : 1 }); if (B.dizzy > 0) K.pic(FX('emo_dizzy'), B.x, y0 + B.y - 118, 46, { rot: sin(K.T / 120) * 0.2 });
  K.pill(100, y0 - 14, 200, 14); K.pill(102, y0 - 12, max(10, (196 * B.hp) / B.max), 10, B.dizzy > 0 ? '#ffd23f' : '#ff5a3c');
}
