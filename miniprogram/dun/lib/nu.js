// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 剑客「怒气爆发」nu（12-29，40 级学，主人看过样片点头）：时间表和规则。只算数，Node 里能跑；姿势和画面在 nu-view.js
//   起手 蹲下，脚下推出一圈红光 → 站直握拳，红气绕着脚收紧 → 爆开 碎片往上炸，怪掀起来 → 停留 人撑着不动 → 收招。大王掀不起来，只掉血
//   怎么跟画面说：ev('nu', { k: 'on|disc|swirl|burst|pulse|again', x, y, face, R })
const { min, max } = Math;
export const NU = { disc: 110, swirl: 340, burst: 680, pulse: 1060, down: 1260, end: 1560, free: 960, next: 1150, R: 190, R5: 240, d1: 0.9, d2: 4.6, d3: 1.8, cut: 5 }; // 毫秒；R 炸多大（5 级 R5）；d1 d2 两下几倍攻击，d3 10 级「再爆一次」那一下；cut「越打越快」冷却最多少几秒
export function nuStep({ g, h, ev, area, stop, HOLD, up5, pk, tryBack, tryDodge, trySkill, want, eat, go }, dt) {
  const t0 = h.t; h.t += dt * 1000; const at = (t) => t0 < t && h.t >= t; h.gx = 0; if (h.t < NU.burst + 60) h.inv = max(h.inv, 0.08); const R = up5('nu') ? NU.R5 : NU.R; const { x, y } = h; const E = (k) => ev('nu', { k, x, y, face: h.face, R }); const hit = (r, o) => area(x, y, r, { sk: 'nu', skill: 1, ...o });
  if (t0 === 0) E('on'); if (at(NU.disc)) { E('disc'); hit(R * 0.7, { dmg: NU.d1, kind: 'light', ang: 10 }); stop(HOLD.light); } if (at(NU.swirl)) E('swirl');
  if (at(NU.burst)) { E('burst'); const n = hit(R, { dmg: NU.d2, kind: 'launch', vz: 560, heavy: 1, ang: 86 }); stop(HOLD.crit); if (pk('nu', 'b')) g.cd.nu = max(0, g.cd.nu - min(NU.cut, n)); /* 再爆一次：留在原地炸，人先走开也照样炸 */ if (pk('nu', 'a')) g.later2.push([(NU.pulse - NU.burst) / 1000, () => { E('again'); hit(R, { dmg: NU.d3, kind: 'launch', vz: 380, heavy: 1, ang: 86 }); stop(HOLD.heavy); }]); }
  if (at(NU.pulse) && !pk('nu', 'a')) E('pulse');
  if (h.t > NU.free && (tryBack() || tryDodge())) return; if (h.t > NU.next) { if (trySkill()) return; if (want('atk')) { eat('atk'); go('a1'); return; } } if (h.t >= NU.end) h.act = '';
}
