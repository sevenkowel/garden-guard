// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 剑客「银光落刃」的时间表和规则：压低攒劲 → 蹬地上去、越高越慢 → 停在空中 → 先慢后快扎下来 → 收势
//   go 离地，top 到最高，drop 开始往下，hit 落地（毫秒）；落地以后几毫秒能接招和原来一样
export const T0 = { go: 70, top: 370, drop: 530, hit: 700 }; export const UP0 = 150; export const END0 = 540;
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const zAt = (t, z0, H) => { const { go, top, drop, hit } = T0; if (t <= go) return z0; if (t < top) return z0 + (H - z0) * (1 - (1 - (t - go) / (top - go)) ** 2.3); if (t < drop) return H + 5 * Math.sin(Math.PI * (t - top) / (drop - top)); return H * (1 - cl((t - drop) / (hit - drop)) ** 2.4); };
// K：core.js 里的那些小工具。返回 true = 换成别的招了
export function s0Step(K, dt, mx, my) { const { g, h, ev, area, stop, pk, up5, HOLD, boltAt } = K; const t0 = h.t; h.t += dt * 1000; const H = Math.max(UP0, Math.min(h.z0 + 30, 180)); const { go, top, drop, hit } = T0;
  if (!h.did) { const on = (t) => t0 < t && h.t >= t; h.inv = Math.max(h.inv, 0.1); if (h.t > go && h.t < drop) { const s = 31 / (drop - go) * 1000; h.x += (h.face * s + mx * 90) * dt; h.y += my * 80 * dt; } h.z = zAt(h.t, h.z0, H);
    if (on(go)) ev('s0go', { x: h.x, y: h.y }); if (on(top)) ev('s0top', {}); if (on(drop)) ev('s0drop', { d: (hit - drop) / 1000 });
    if (h.t >= hit) { h.z = 0; h.did = 1; h.t = hit; h.inv = Math.max(h.inv, 0.15); const r = up5('s0') ? 210 : 150; ev('fall', { x: h.x, y: h.y, r }); area(h.x, h.y, r, { sk: 's0', dmg: 3.1, kind: 'blow', heavy: 1, skill: 1, ang: 86 }); stop(HOLD.heavy); ev('kick', { dir: 0, v: 1.5, down: 1 }); if (pk('s0', 'a')) for (let i = 0; i < 3; i++) g.later2.push([0.14 + i * 0.13, () => boltAt(h.x + (i - 1) * 120, h.y + (i % 2 ? 18 : -14), 1.1, { sk: 's0', skill: 1 })]); } return false; }
  const u = h.t - hit; if (u > (pk('s0', 'b') ? 30 : 120) && (K.tryBack() || K.tryDodge() || K.tryJump() || K.trySkill())) return true; if (u > 140 && K.want('atk')) { K.eat('atk'); K.go('a1'); return true; } if (u > END0 || (u > 300 && Math.hypot(mx, my) > 0.3)) h.act = ''; return false; }
