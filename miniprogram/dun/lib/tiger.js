// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 格斗家的虎啸 s6（12-31 主人要的：能蓄力）。这里只算数，画面在 tiger-view.js，姿势在 acts2.js（s6 点一下、s6c 蓄着、s6x 放出去）
//   轻点一下：第 262 毫秒老虎出来，和以前一模一样。按住超过 w 才算蓄力；松手得早（不到四分之一）还是点一下的那头，接着刚才的时间走，一毫秒都不多等
//   蓄着：站着不动，能转身，打不断、少疼四成（core.js 的 hurtMe 认 chgOf）；后跳、闪、跳能取消，冷却只剩 1 秒；按满 5 秒自己放
//   放出去：q 是蓄了几成，老虎多大、多疼、推多远都按它算。「双虎」前后各一头，「连啸」多吼两声，都跟着一样大
import { HY } from './deep.js'; export const TG = { w: 110, full: 1000, tap: 0.25, wait: 5000, hit: 262, more: [158, 278], x0: 60, xd: 700, xnext: 470, xout: 350,
  dmg: 3.4, dmgX: 7.8, again: 0.9, againX: 2, far: 360, farX: 620, push: 640, pushX: 1180, up5: 1.25 };
const { min, max, abs, sign } = Math; const mix = (a, b, u) => a + (b - a) * u; const cl = (v, a = 0, b = 1) => max(a, min(b, v));
export function makeTiger({ g, h, ev, swing, stop, HOLD, up5, pk, eat, go, want, tryBack, tryDodge, tryJump, trySkill, fx, snd, rest }) {
  const at = (q) => ({ dmg: mix(TG.dmg, TG.dmgX, q), again: mix(TG.again, TG.againX, q), far: mix(TG.far, TG.farX, q), push: mix(TG.push, TG.pushX, q) });
  const roar = (i, q) => { const K = at(q); const k = up5('s6') ? TG.up5 : 1; const R = K.far * k; const H = 62 + 14 * q; const n = i ? K.again : K.dmg;
    for (const d of pk('s6', 'a') ? [h.face, -h.face] : [h.face]) {
      if (q > 0) ev('tiger', { x: h.x, y: h.y, face: d, i, q, k }); else { fx('tiger', { x: h.x + d * 120, z: 72, w: (i ? 190 : 250) * k, go: d * 170, face: d, d: i ? 0.26 : 0.36 }); if (!i) fx('blastw', { x: h.x + d * 70, z: 70, w: 150, face: d, d: 0.2 }); }
      const l = g.foes.filter((f) => !f.dead && (f.x - h.x) * d > -20 && abs(f.x - h.x) < R && abs(f.y - h.y) / HY < H); swing({ sk: 's6', dmg: n, kind: 'push', heavy: 1, skill: 1, any: 1, ground: 1, ang: 0 }, [R, H, 200 + 40 * q], d); if (!i) for (const f of l) if (!f.dead && f.k !== 'boss' && !f.armor) f.vx = d * K.push; }
    if (q > 0.6 && !i) stop(HOLD.crit); snd('tiger', i ? 1.2 : 1 - 0.14 * q); ev('kick', { dir: h.face, v: i ? 0.7 + q * 0.5 : 1.7 + q * 1.1 }); };
  const shots = (t0, t1, a, q) => { const l = pk('s6', 'b') ? [0, ...TG.more] : [0]; l.forEach((d, i) => { if (t0 < a + d && t1 >= a + d) { roar(i, q); h.did = 1; } }); return a + l[l.length - 1]; };
  const after = (next, out, d) => { if (h.t > out && (tryBack() || tryDodge() || tryJump())) return true; if (h.t > next && trySkill()) return true; if (h.t > next && want('atk')) { eat('atk'); go('a1'); return true; } if (h.t >= d) { h.act = ''; h.combo = 0; } return false; };
  // 刚出手的一瞬间往前面那只怪的高低对一对；跑着放的，脚下滑一点点停住（两样都是原来就有的）
  const slide = (dt) => { h.x += h.gx * dt; h.gx *= 1 - min(1, dt * 13); }; const line = (dt) => { const f = g.foes.filter((e) => !e.dead && (e.x - h.x) * h.face > 0 && abs(e.x - h.x) < 180 && abs(e.y - h.y) / HY < 48).sort((a, b) => abs(a.x - h.x) - abs(b.x - h.x))[0]; if (f) h.y += cl(f.y + 2 - h.y, -180 * dt, 180 * dt); };
  const T = {
    s6: { d: 760, tick(dt, ms, t0) { if (t0 > TG.hit + TG.more[1]) ms *= rest(); const t1 = h.t + ms; slide(dt); if (t1 < 150) line(dt); if (h.cw && t1 >= TG.w) { h.cw = 0; if (g.held.s6) { h.act = 's6c'; h.cr = h.ct = t1 - TG.w; h.t = h.cq = 0; ev('chg', { s: 's6', full: TG.full, x: h.x, y: h.y }); return true; } } h.t = t1; if (t0 < 70 && t1 >= 70) snd('charge'); shots(t0, h.t, TG.hit, 0); return after(560, 460, 760); } },
    s6c: { d: 1e9, tick(dt, ms, t0, mx) { const c0 = h.ct; h.cr += ms; h.ct += dt * 1000 * (1 + min(40, g.stat.aspd || 0) / 100); h.t = min(h.ct, TG.full); h.cq = cl(h.ct / TG.full); g.cd.s6 = g.cdOf('s6'); slide(dt); if (abs(mx) > 0.5) h.face = sign(mx); if (c0 < TG.full && h.ct >= TG.full) ev('chgFull', { s: 's6', x: h.x, y: h.y });
      if (tryBack() || tryDodge() || tryJump()) { drop(1); return true; }
      if (g.held.s6 && h.ct <= TG.full + TG.wait) return false; ev('chgOff'); if (h.cq < TG.tap) { h.act = 's6'; h.t = min(TG.w + h.cr - ms, TG.hit - 1); h.cq = 0; h.did = 0; return T.s6.tick(dt, ms, h.t); } else { h.act = 's6x'; h.t = 0; h.did = 0; ev('chgGo', { s: 's6', q: h.cq, x: h.x, y: h.y, face: h.face }); } return true; } },
    s6x: { d: TG.xd, tick(dt, ms, t0) { const last = TG.x0 + (pk('s6', 'b') ? TG.more[1] : 0); if (t0 > last) ms *= rest(); h.t += ms; if (h.t < TG.x0) line(dt); const e = shots(t0, h.t, TG.x0, h.cq); return after(max(TG.xnext, e + 130), max(TG.xout, e + 60), TG.xd); } },
  };
  const drop = (cd) => { on = 0; g.cd.s6 = min(g.cd.s6, cd); ev('chgOff'); };
  let on = 0; // 正蓄着：被打倒、换房间、过关这些从外面打断的，下一步就收拾干净，冷却最多 2 秒
  return { has: (a) => !!T[a], start: (a) => { if (a === 's6') { h.cw = 1; h.cq = 0; h.ct = 0; } }, tick: (...a) => T[h.act].tick(...a), tidy() { if (h.act === 's6c') { on = 1; return; } if (on && h.act !== 's6' && h.act !== 's6x') drop(2); on = 0; } };
}
