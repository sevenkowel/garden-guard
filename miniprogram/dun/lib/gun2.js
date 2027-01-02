// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 枪手 35 级的尼尔狙击 sn、45 级的量子爆弹 nk 的规则（12-29）。只算数，Node 里能跑；画面在 gun2-view.js
//   狙击：瞄准时不会受伤，摇杆推准星，普攻键开枪。爆弹：点一下砸最近的怪，按住能自己选地方，松手才扔
import { YM, HY } from './deep.js'; const { min, max, abs, sign, floor } = Math; const cl = (v, a, b) => max(a, min(b, v));
export const shotsOf = (lv) => min(8, 3 + floor(lv / 2)); // 1 级 3 发，每 2 级多 1 发，最多 8 发
// 松手后几秒看得见炸弹、几秒扎进地里、插在地上停几秒才炸（wait，想改停多久只改它）、火球以后几秒蘑菇云；能选多远；两下各炸多大
export const NK = { show: 0.86, land: 1.16, wait: 0.6, two: 0.56, rx: 330, r1: 130, r2: 225 }; export const BOOM = NK.land + NK.wait; // 松手到火球
export function gun2({ g, h, ev, hitFoe, area, stop, eat, want, HOLD, burn, pk, up5, skl, aim, bust, crush }) {
  const later = (t, fn) => g.later2.push([t, fn]);
  // 从瞄准的那一点打出去：准星压着哪只打哪只，压到头就是要害
  const fire = (q) => { q.n--; q.cd = up5('sn') ? 0.34 : 0.46; q.e = 0; h.t = 1000; const l = g.foes.filter((f) => !f.dead && abs(f.x - q.x) < f.w * 0.5 + 24 && q.v < f.y * 1.04 - f.z + 14 && q.v > f.y * 1.04 - f.z - f.h - 16).sort((a, b) => abs(a.x - q.x) - abs(b.x - q.x)); const f = l[0]; const head = !!f && q.v < f.y * 1.04 - f.z - f.h * 0.6; ev('snFire', { x: q.x, v: q.v, y: f ? f.y : h.y, hit: !!f, head, n: q.n, max: q.max, gap: q.gap }); q.gap = 0;
    if (f) { hitFoe(f, { sk: 'sn', dmg: 3.6, kind: 'push', heavy: 1, skill: 1, any: 1, ground: 1, dir: sign(f.x - h.x) || 1, ang: -8, crit: head ? 100 : 0, up: head && pk('sn', 'a') ? 60 : 0 }); if (pk('sn', 'b')) area(f.x, f.y, 110, { sk: 'sn', dmg: 1.6, kind: 'push', skill: 1, ang: -30 }, (o) => o !== f); if (pk('sn', 'b')) bust(f.x, f.y, 110); stop(HOLD.heavy); return; }
    // 准星底下没有怪，有罐子、矿石：打碎它（TAI-139）
    const p = g.props.find((o) => !o.broken && o.k !== 'lamp' && abs(o.x - q.x) < 42 && q.v < o.y * 1.04 + 14 && q.v > o.y * 1.04 - 84); if (p) { crush(p); if (pk('sn', 'b')) bust(p.x, p.y + 14, 110); } };
  return {
    sn: { inv: 0.3, tick(dt, ms, t0, mx, my) { const q = g.sn; h.inv = max(h.inv, 0.12); h.gx = 0; q.e += dt; q.gap += dt; q.cd -= dt;
      if (q.st === 'in') { if (h.t > 470) q.st = 'aim'; }
      if (q.st === 'aim') { q.t += dt; q.vx += (mx * 330 - q.vx) * min(1, dt * 11); q.vy += (my * 250 - q.vy) * min(1, dt * 11); const [a, b] = g.lock || [0, g.D.w]; q.x = cl(q.x + q.vx * dt, a + 10, b - 10); q.v = cl(q.v + q.vy * dt, -126, (YM - 98) * 1.04 + 34); if (h.t > 1400 || (h.t > 880 && h.t < 1000)) h.t = 880;
        if (q.n > 0 && q.cd <= 0 && want('atk')) { eat('atk'); fire(q); } if ((!q.n && q.e > 0.62) || q.t > q.T || (g.open && q.e > 0.62 && q.t > 0.5)) { q.st = 'out'; h.t = 2000; q.e = 0; ev('snOut'); } }
      if (q.st === 'out' && h.t > 2560) { h.act = ''; g.sn = null; } return false; } },
    nk: { inv: 0, tick(dt, ms, t0, mx, my) { const q = g.nk; q.t += dt; h.gx = 0;
      if (q.st === 'aim') { const v = g.aimV || { x: mx, y: my }; if (abs(v.x) + abs(v.y) > 0.12) q.me = 1; const f = q.me ? null : aim(NK.rx); /* 没选过地方：自己找前面最近的怪 */ const tx = q.me ? h.x + v.x * NK.rx : f ? f.x : h.x + h.face * 170; const ty = cl(q.me ? h.y + v.y * 80 * HY : f ? f.y : h.y, 8, YM - 2); q.x += (tx - q.x) * min(1, dt * 14); q.y += (ty - q.y) * min(1, dt * 14); if (abs(q.x - h.x) > 20) h.face = sign(q.x - h.x); if (h.t > 300) h.t = 300;
        if (q.t > 0.14 && !g.held?.nk) { q.st = 'go'; h.t = 310; const { x, y } = q; const face = h.face; ev('nkGo', { x, y, face });
const room = g.room; const big = up5('nk') ? 1.2 : 1; const here = (fn) => () => { if (g.room === room) fn(); }; // 换了房间就不炸了
          const hit = (r, o, test) => area(x, y, r * big, { sk: 'nk', heavy: 1, skill: 1, ...o }, test);
          later(NK.land, here(() => ev('nkStick', { x, y, face })));
          later(BOOM, here(() => { ev('nkHit', { x, y, i: 0, big }); hit(NK.r1, { dmg: 6, kind: 'launch', vz: 260, ang: -80 }); bust(x, y, NK.r1 * big); }));
          later(BOOM + NK.two, here(() => { ev('nkHit', { x, y, i: 1, big }); const far = (f) => abs(f.x - x) > NK.r1 * big; hit(NK.r2, { dmg: 14, kind: 'blow', ang: -70 }, (f) => !far(f)); hit(NK.r2, { dmg: 9, kind: 'blow', ang: -40 }, far); bust(x, y, NK.r2 * big); if (pk('nk', 'a')) for (const f of g.foes) if (!f.dead && abs(f.x - x) < NK.r2 * big + 30) burn(f, 6); stop(0.09); })); } }
      if (q.st === 'go' && h.t > 700) { h.act = ''; g.nk = null; } return false; } },
    // 正瞄着被打断了：收起来；炸弹还没叫就被打断的，2 秒后就能再用，不白等 30 秒
    tidy() { if (g.sn && h.act !== 'sn') g.sn = null; if (g.nk && h.act !== 'nk') { if (g.nk.st === 'aim') g.cd.nk = min(g.cd.nk, 2); g.nk = null; } },
    // 按下技能键那一刻（core.js 的 trySkill 已经扣了冷却）
    start(k) { h.gx = 0; g.aimV = null; if (k === 'sn') { const n = shotsOf(skl(k)); g.sn = { st: 'in', n, max: n, x: h.x + h.face * 130, v: cl(h.y * 1.04 - 44, -126, (YM - 98) * 1.04 + 34), vx: 0, vy: 0, t: 0, T: 3.6 + n * 0.7, cd: 0, e: 9, gap: 9 }; } else g.nk = { st: 'aim', x: h.x + h.face * 40, y: h.y, t: 0 }; ev('snd', { n: 'charge', rate: 1.2 }); },
  };
}
