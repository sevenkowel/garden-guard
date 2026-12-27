// 动作地下城的难度模拟：node scripts/sim-dgrun.mjs [每格几趟] [反应毫秒] [走神的比例]
// 机器人孩子：每隔「反应毫秒」才想一次往哪走，躲红圈、子弹、贴身的怪；不躲的时候站着打。看通关率、剩血、时长、几次祝福
const N = Number(process.argv[2] || 60); const REACT = Number(process.argv[3] || 500); const DUMB = Number(process.argv[4] || 0.25);
const D = new URL('../public/js/', import.meta.url).pathname;
globalThis.location ||= new URL('http://localhost/'); globalThis.localStorage ||= { getItem: () => null, setItem() {}, removeItem() {} };
const { heroStats, rollItem } = await import(D + 'gear.js'); const { DgRun } = await import(D + 'learn/dgrun.js');
const fol = (key, body, power) => ({ key, body, power, els: ['none'], ep: 0 }); const { hypot, cos, sin, atan2, PI, abs, max } = Math;
function danger(g, x, y) {
  let v = 0; const f = g.field; for (const e of g.foes) { const d = hypot(e.x - x, e.y - y); v += max(0, 95 - d) / 18; }
  for (const q of g.tele) { if (q.k === 'circle' && hypot(q.x - x, (q.y - y) * 1.25) < q.r + 14) v += 12; if (q.k === 'cone' && hypot(q.x - x, q.y - y) < q.r + 10) v += 8; if (q.k === 'line') { const dx = x - q.x; const dy = y - q.y; const l = dx * cos(q.a) + dy * sin(q.a); if (l > -10 && l < q.len && abs(-dx * sin(q.a) + dy * cos(q.a)) < q.w / 2 + 14) v += 12; } }
  for (const b of g.buls) for (const t of [0.15, 0.35]) if (hypot(b.x + b.vx * t - x, b.y + b.vy * t - y + 16) < 26) v += 5; for (const q of g.pools) if (hypot(q.x - x, q.y - y) < q.r) v += 5;
  v += max(0, 40 - (x - f.x0)) / 20 + max(0, 40 - (f.x1 - x)) / 20 + max(0, 40 - (f.y1 - y)) / 20 + max(0, 40 - (y - f.y0)) / 20; const e = g.near(x, y, 999); if (e) v += max(0, hypot(e.x - x, e.y - y) - g.w.r + 20) / 25; return v;
}
export function play(o, react = REACT) {
  const g = new DgRun(o); let t = 0; let think = 0; const maxT = 1500000; const fl = o.floors || 99; const f0 = g.floor;
  while (!g.over && t < maxT) {
    if (g.phase === 'bless') g.pick(g.choices[Math.floor(Math.random() * g.choices.length)]); if (g.phase === 'quiz' || g.phase === 'shop') { if (g.phase === 'quiz') { const k = Object.keys(g.B)[0]; if (k && k !== 'melt' && k !== 'storm') g.gain(k); } g.leaveRoom(); }
    const p = g.p; if ((think -= 25) <= 0) {
      think = react; if (g.phase === 'doors') { const d = g.mode === 'tower' ? (g.floor - f0 + 1 >= fl ? g.doors[1] : g.doors[0]) : g.doors[Math.floor(Math.random() * g.doors.length)]; g.tgt = d; }
      if (g.phase === 'fight') { const here = danger(g, p.x, p.y); let best = here - 1; let bx = 0; let by = 0; for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; const v = danger(g, p.x + cos(a) * 55, p.y + sin(a) * 55); if (v < best) { best = v; bx = cos(a); by = sin(a); } } if (Math.random() < DUMB) { const a = Math.random() * 6.28; const m = Math.random() < 0.5 ? 0 : 1; bx = cos(a) * m; by = sin(a) * m; } g.move(bx, by); if (here > 11 && Math.random() < 0.35) g.dash(); if (Math.random() < 0.3) { g.ult(); g.cast(0); g.cast(1); } if (p.hp < p.max * 0.4) g.potion(); }
    }
    if (g.phase === 'doors' && g.tgt) g.move(g.tgt.x - p.x, g.tgt.y - p.y); g.step(25); t += 25; g.ev.length = 0;
  }
  return { win: g.over !== 'lose' && t < maxT, t, hp: g.p.hp / g.p.max, b: g.blessN, floor: g.floor, step: g.rm, stuck: t >= maxT, kills: g.got.kills };
}
const kit = (lv, L, rar) => heroStats({ lv, equip: Object.fromEntries(['weapon', 'hat', 'cloth', 'pants', 'shoe', 'ring', 'neck'].map((s) => [s, rollItem({ lv: L, rar, slot: s })])) });
const drops = {}; const team = (w) => [fol('pea', 'pea', w), fol('mushroom', 'mushroom', w), fol('nut', 'nut', w)];
const CASES = [
  ['菜园地窖 新手', { theme: 'cellar', hero: () => heroStats({ lv: 1 }), pw: 1.1, ease: 0.8 }], ['菜园地窖', { theme: 'cellar', hero: () => kit(4, 1, 0), pw: 1.3 }], ['蘑菇洞', { theme: 'mushroom', hero: () => kit(8, 4, 1), pw: 1.6 }], ['冰窟', { theme: 'ice', hero: () => kit(12, 7, 1), pw: 2 }],
  ['熔岩温室', { theme: 'lava', hero: () => kit(18, 10, 2), pw: 2.4 }], ['怪物王城', { theme: 'castle', hero: () => kit(26, 13, 2), pw: 3 }],
  ['爬塔 1～10', { mode: 'tower', floor: 1, floors: 10, hero: () => kit(5, 2, 0), pw: 1.4 }], ['爬塔 21～30', { mode: 'tower', floor: 21, floors: 10, hero: () => kit(17, 10, 2), pw: 2.3 }], ['爬塔 41～50', { mode: 'tower', floor: 41, floors: 10, hero: () => kit(32, 19, 3), pw: 3.4 }],
];
if (process.argv[1] === new URL(import.meta.url).pathname) for (const [name, c] of CASES) {
  let w = 0; let hp = 0; let t = 0; let b = 0; let st = 0; const lose = {}; for (let i = 0; i < N; i++) { const r = play({ ...c, hero: c.hero(), followers: team(c.pw), drops, hv: ['', 'sword', 'bow', 'can', 'staff', 'slingshot'][i % 6] }); if (r.win) { w++; hp += r.hp; t += r.t; } else { const k = `${r.floor}-${r.step + 1}`; lose[k] = (lose[k] || 0) + 1; } b += r.b; if (r.stuck) st++; }
  console.log(`${name.padEnd(10, '　')} 通关 ${String(Math.round((w / N) * 100)).padStart(3)}%  剩血 ${w ? Math.round((hp / w) * 100) : 0}%  ${w ? (t / w / 60000).toFixed(1) : '-'} 分钟  祝福 ${(b / N).toFixed(1)}  倒在 ${Object.entries(lose).sort((a, z) => z[1] - a[1]).slice(0, 4).map(([k, n]) => `${k}×${n}`).join(' ')}${st ? `  卡住 ${st}` : ''}`);
}
