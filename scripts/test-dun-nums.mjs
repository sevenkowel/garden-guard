// 伤害数字怎么排（只算位置，不到 1 秒）：node scripts/test-dun-nums.mjs
//   把怪放在屏幕右边、上边、角落、按钮底下，用一位到七位的数字和字，查：不压连击、按钮、血条、主角，不出屏幕，互相不压
import { makeNums, place, free } from '../public/js/dun/nums.js';
let bad = 0; const ok = (c, s) => { console.log(c ? '✓' : '✗', s); if (!c) bad++; };
const hit = (a, b) => a[2] > b[0] + 0.05 && a[0] < b[2] - 0.05 && a[3] > b[1] + 0.05 && a[1] < b[3] - 0.05;
const c = { globalAlpha: 1 }; const SIZES = [[844, 390], [667, 375], [932, 430], [740, 340]];
const FOES = (W, H) => { const l = []; for (const x of [40, W * 0.3, W * 0.5, W * 0.7, W * 0.85, W - 90, W - 30, W + 20]) for (const y of [30, 90, 150, H * 0.6, H - 70]) l.push([x, y]); return l; };
let far = 0; let shown = 0; let all = 0; const lose = new Set(); let seed = 5; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
for (const [W, H] of SIZES) { const P = [W - 62, H - 66]; const btn = [[0, 0, 42], [-89, 25, 27], [-87, -32, 27], [-147, 37, 27], [22, -158, 33], [-54, -78, 26], [3, -95, 26], [-148, -22, 26], [-134, -79, 26], [-96, -124, 26], [-41, -150, 26], [-193, -68, 26]].map(([x, y, r]) => [P[0] + x - r - 9, P[1] + y - r - 9, P[0] + x + r + 9, P[1] + y + r + 9]);
  const box = [8, 8, W - 8, H - 8]; const hud = { 上面一排: [0, 0, W, 38], 自己的血条: [0, 0, 262, 72], 大王血条: [300, 4, W - 60, 72], 连击: [W - 230, 36, W, 134], 摇杆: [26, H - 138, 138, H - 26] };
  for (let round = 0; round < 60; round++) { const N = makeNums({ c, sx: (x) => x, sy: (y, z) => y - z, tx() {} }); const F = FOES(W, H); const n = 1 + (round % 5); const fs = Array.from({ length: n }, () => { const [x, y] = F[Math.floor(R() * F.length)]; return { x, y, z: 0, h: 40 + R() * 60 }; }); const hero = [W * 0.3, H - 200, W * 0.3 + 48, H - 76];
    const keep = [...Object.values(hud), ...btn, hero];
    for (let i = 0; i < 90; i++) { if (i < 60 && i % 7 === 0) for (const f of fs) N.hit(f, Math.round(10 ** (R() * 6.6)), 19 + R() * 15, R() < 0.3); if (i === 20) N.word('挡住了', fs[0].x, fs[0].y, 60, 20, '#fff'); for (const f of fs) f.x += (R() - 0.4) * 5; N.step(1 / 60); const out = N.draw(box, keep); all += n; shown += Math.min(n, out.length);
      out.forEach((q, k) => { if (q.r[0] < 7.9 || q.r[1] < 7.9 || q.r[2] > W - 7.9 || q.r[3] > H - 7.9) lose.add('屏幕边'); for (const [name, z] of Object.entries(hud)) if (hit(q.r, z)) lose.add(name); if (btn.some((z) => hit(q.r, z))) lose.add('按钮'); if (hit(q.r, hero)) lose.add('主角'); if (out.slice(k + 1).some((w) => hit(q.r, w.r))) lose.add('别的数字'); }); } } }
ok(!lose.size, `四种屏幕、怪放在 40 个地方、1～7 位数：没压着东西 ${[...lose].join('、')}`);
ok(shown / all > 0.85, `大多数时候都排得下（${Math.round((shown / all) * 100)}%）`);
{ const at = place(400, 200, 60, 30, [0, 0, 800, 400], [[380, 180, 420, 220]]); far = Math.hypot(at[0] - 400, at[1] - 200); ok(at && free(at[0], at[1], 60, 30, [0, 0, 800, 400], [[380, 180, 420, 220]]) && far < 60, `让开时挪到最近的空地方（${Math.round(far)}）`); }
ok(place(400, 200, 60, 30, [0, 0, 800, 400], [[0, 0, 800, 400]]) === null, '一点空地方都没有时不画，不硬压上去');
{ const N = makeNums({ c, sx: (x) => x, sy: (y, z) => y - z, tx() {} }); const f = { x: 420, y: 250, z: 0, h: 60 }; N.hit(f, 100, 20, 0); let last = null; let jump = 0; for (let i = 0; i < 40; i++) { if (i % 8 === 0) N.hit(f, 100, 20, 0); f.x += 1; N.step(1 / 60); const o = N.draw([8, 8, 836, 382], [[440, 150, 520, 230]]); const x = o[0] && (o[0].r[0] + o[0].r[2]) / 2; if (last != null && x != null && Math.abs(x - last) > 60) jump++; last = x; } ok(jump <= 1, `挪位置时不来回跳（跳了 ${jump} 次）`); }
console.log(bad ? `✗ ${bad} 处不对` : '✓ 伤害数字没问题'); process.exit(bad ? 1 : 0);
