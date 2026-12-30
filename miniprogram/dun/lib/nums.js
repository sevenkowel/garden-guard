// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 雾海传说：伤害数字（12-30 重做，原来每一下都蹦一个，连打时叠成一团、盖住人和怪）
//   · 一只怪头顶只有一个数：连着打就往上加，停手 0.4 秒后飘走；暴击那一下变大变金
//   · 画之前先排好：谁都不压谁，也不压主角、连击数、按钮、血条、屏幕边；挪到最近的空地方，附近没有空地方就不画
//   · 自测 node scripts/test-dun-nums.mjs（只算位置）、mini-test/bg-dunnums.mjs（真的打，量画出来的字）
const { min, max, abs, round } = Math;
const cl = (v, a, b) => min(b, max(a, v));
// 这一块空着吗：整个在 box 里，跟 keep 里哪一块都不碰
export const free = (x, y, w, h, box, keep) => { const l = x - w / 2; const r = x + w / 2; const t = y - h / 2; const b = y + h / 2; if (l < box[0] - 0.01 || r > box[2] + 0.01 || t < box[1] - 0.01 || b > box[3] + 0.01) return false; for (const k of keep) if (r > k[0] && l < k[2] && b > k[1] && t < k[3]) return false; return true; };
// 离 (x, y) 最近的空地方：先看上一帧待的地方（不来回跳），再看紧挨着每一块障碍的上下左右；far 以内都没有就给 null
export const place = (x, y, w, h, box, keep, was = null, far = 250) => {
  if (was && free(was[0], was[1], w, h, box, keep) && abs(was[0] - x) + abs(was[1] - y) < far) { if (!free(x, y, w, h, box, keep)) return was; } if (free(x, y, w, h, box, keep)) return [x, y];
  const X = [x]; const Y = [y]; for (const k of keep) { X.push(k[0] - w / 2 - 2, k[2] + w / 2 + 2); Y.push(k[1] - h / 2 - 2, k[3] + h / 2 + 2); }
  let best = null; let d = far * far; for (const px of X) { const a = (px - x) ** 2; if (a >= d) continue; for (const py of Y) { const e = a + (py - y) ** 2 * (py > y ? 2 : 1); /* 宁可往上，不往下盖住怪 */ if (e < d && free(px, py, w, h, box, keep)) { d = e; best = [px, py]; } } } return best;
};
export const makeNums = ({ c, sx, sy, tx }) => {
  let L = [];
  const wide = (t, s) => { let w = 0; for (const k of t) w += k > '⺀' ? 1 : 0.64; return w * s + s * 0.2 + 3; };
  const shut = (n) => { if (n.open) { n.open = 0; n.out = 0; } };
  return {
    clear() { L = []; },
    // 打中：f 打的是谁，s 这一下多大（暴击 > 重击 > 普通）
    hit(f, dmg, s, crit, col = '#fff') {
      let n = L.find((q) => q.f === f && q.open);
      if (n && (n.idle > 0.4 || n.a > 1.7)) { shut(n); n = null; } if (!n) for (const q of L) if (q.f && !q.open) q.out = max(q.out, 0.3); /* 新的来了，旧的赶紧让开 */
      if (!n) { n = { f, open: 1, sum: 0, v: 0, hits: 0, a: 0, idle: 0, s: 0, hot: 0, pop: 0, out: 0, col }; L.push(n); if (L.length > 24) L.shift(); }
      n.sum += dmg; n.hits++; n.idle = 0; n.pop = 1; n.s = max(n.s, s); if (crit) n.hot = 1; n.one = n.hits === 1 && crit; if (n.hits === 1) n.v = dmg;
    },
    // 一句话（挡住了、破招、加血……）：飘一下就走
    word(t, x, y, z, s, col, big) { const same = L.find((q) => q.t === t && q.a < 0.12 && abs(q.x - x) < 60); if (same) return; L.push({ t, x, y, z, s, col, big, a: 0, pop: 1, hot: 0, open: 0, out: big ? -0.5 : -0.3 }); if (L.length > 24) L.shift(); },
    step(dt) { for (const n of L) { n.a += dt; n.idle = (n.idle || 0) + dt; n.pop = max(0, n.pop - dt * 8); n.hot = max(0, n.hot - dt * 2.6); if (n.sum) { const d = n.sum - n.v; n.v = abs(d) < 1 ? n.sum : n.v + d * min(1, dt * 34); } if (n.open && n.idle > 0.4) shut(n); if (!n.open) n.out += dt; } L = L.filter((n) => n.open || n.out < 0.42); },
    // box 画面能用的范围 [左, 上, 右, 下]；keep 不能压的地方（按钮、连击、血条、主角……），一样的写法。都是屏幕上的位置，不跟着镜头放大
    draw(box, keep) {
      const done = keep.slice(); const P = []; const out = [];
      for (const n of L) {
        if (n.f) { n.x = n.f.x; n.y = n.f.y; n.z = (n.f.z || 0) + n.f.h * 1.02; }
        const s = n.sum ? min(38, n.s + min(5, n.hits * 0.4)) * (1 + 0.24 * n.hot) : n.s; const t = n.sum ? `${round(n.v)}` : n.t; const up = n.open ? 0 : 30 * (1 - (1 - cl((n.out + (n.sum ? 0 : 0.5)) / 0.7, 0, 1)) ** 2);
        P.push({ n, t, s, w: wide(t, s * 1.16), h: s * 1.24, x: sx(n.x), y: sy(n.y, n.z) - (n.f ? 26 : 6) - s * 0.5 - up }); // 宽高按蹦到最大的时候算
      }
      P.sort((a, b) => b.n.open - a.n.open || b.s - a.s);
      for (const p of P) {
        const { n } = p; if (p.x < box[0] - 60 || p.x > box[2] + 60) continue; if (!n.open && n.f && n.out > 0.24 && P.some((q) => q.n.open && q.n.a < 0.4)) { n.out = 9; continue; }
        const x0 = cl(p.x, box[0] + p.w / 2, box[2] - p.w / 2); const y0 = cl(p.y, box[1] + p.h / 2, box[3] - p.h / 2);
        const at = place(x0, y0, p.w, p.h, box, done, n.ox == null ? null : [x0 + n.ox, y0 + n.oy], n.f ? 250 : 400); if (!at) { if (!n.open) n.out = 9; n.ox = n.dx = null; continue; } // 附近真的没有空地方：这一下不画，也不压着别的
        n.ox = at[0] - x0; n.oy = at[1] - y0; if (n.dx == null) { n.dx = n.ox; n.dy = n.oy; } else { n.dx += (n.ox - n.dx) * 0.35; n.dy += (n.oy - n.dy) * 0.35; }
        if (!free(x0 + n.dx, y0 + n.dy, p.w, p.h, box, done)) { n.dx = n.ox; n.dy = n.oy; } // 滑过去的路上会压到别人，就直接到位
        const x = x0 + n.dx; const y = y0 + n.dy; const r = [x - p.w / 2, y - p.h / 2, x + p.w / 2, y + p.h / 2]; done.push(r); out.push({ t: p.t, r });
        const a = n.open ? 1 : cl((0.42 - n.out) / 0.26, 0, 1); if (a <= 0) continue; const z = p.s * (1 + 0.16 * n.pop); const gold = n.sum && (n.one || n.hot > 0.15);
        c.globalAlpha = a; tx(p.t, x, y, z, gold ? '#ffd23f' : n.col, 'center', 900, gold || n.big ? 'rgba(96,36,0,.95)' : 'rgba(14,22,30,.92)', max(3.5, z * 0.2)); c.globalAlpha = 1;
      }
      return out;
    },
  };
};
