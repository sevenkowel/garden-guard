// 普攻打不打得着（27-1-2，TAI-116）：人和怪上下随便站，面朝怪按一下普攻，十二种武器各有几成打中、打中时上下差多远（差太远看着像没碰到）。node scripts/sim-dun-aim.mjs [另一份代码的 public/js]   约 10 秒，写了另一份就并排比
//   改了地有多宽（deep.js）、打击范围、出手时往怪那排挪多快（core.js / wk.js 的 SLIDE），都要跑：每种武器不许比以前低
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const here = new URL('../public/js', import.meta.url).pathname; const at = (r, f) => import(pathToFileURL(path.join(path.resolve(decodeURI(r)), 'dun', f)).href);
const KS = [['sword', 'katana', '太刀', 90], ['sword', 'great', '巨剑', 110], ['sword', 'mace', '钝器', 90], ['sword', 'ext', '光剑', 90], ['fist', 'katana', '拳套', 70], ['fist', 'great', '臂铠', 70], ['fist', 'mace', '旋棍', 80], ['fist', 'ext', '手爪', 70], ['gun', 'katana', '左轮', 220], ['gun', 'great', '步枪', 260], ['gun', 'mace', '手炮', 220], ['gun', 'ext', '弩', 220]]; const N = 13; const dt = 1 / 60;
async function one(root) {
  const { makeRun } = await at(root, 'core.js'); const { useCls } = await at(root, 'cls.js'); const E = await at(root, 'deep.js').catch(() => ({ YM: 98, MAN: 1 })); const YM = E.YM; const px = 1.04 * (E.MAN || 1); const o = {};
  for (const [cls, ty, nm, gap] of KS) for (const run of [0, 1]) { useCls(cls); let n = 0; const gapY = []; for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
    const g = makeRun({ seed: 3, dun: 'i1', diff: 0, stat: { lv: 30, atk: 100, hp: 9999, crit: 0, critD: 60, slots: [], sk: {}, way: 1, wtype: ty }, cls, easy: 0.8, room: 0 }); for (let i = 0; i < 30; i++) g.step(dt); g.foes = []; g.wave = 99; g.lock = [0, 1200]; const f = g.spawn('grunt', 0, 1); const h = g.h; h.x = 400; h.face = 1; h.y = 4 + (a / (N - 1)) * (YM - 6); const fy = 6 + (b / (N - 1)) * (YM - 8); f.hp = f.max = 1e6; let hit = 0; g.press('atk');
    for (let i = 0; i < (run ? 150 : 50) && !hit; i++) { Object.assign(f, { st: 'move', cd: 9, x: h.x + gap, y: fy, z: 0, vx: 0 }); if (run && i % 6 === 5) g.press('atk'); g.step(dt); if (f.hp < f.max) hit = 1; } n += hit; if (hit) gapY.push(Math.abs(h.y - fy) * px); }
    gapY.sort((x, y) => x - y); o[nm + run] = [Math.round((n / N / N) * 100), Math.round(gapY[Math.floor(gapY.length * 0.95)] || 0)]; }
  return o; }
const A = await one(here); const B = process.argv[2] ? await one(process.argv[2]) : null; let low = 0; const s = (v, w) => String(v).padStart(w);
console.log(`武器   按一下打中几成${B ? '（以前）' : ''}   打中时上下差几像素${B ? '（以前）' : ''}   连着按两秒半打中几成${B ? '（以前）' : ''}`);
for (const [, , nm] of KS) { const a = A[nm + 0]; const b = B?.[nm + 0]; const c = A[nm + 1]; const d = B?.[nm + 1]; const bad = b && (a[0] < b[0] || c[0] < d[0]); low += bad ? 1 : 0; console.log(`${nm.padEnd(3, '　')} ${s(a[0], 6)}%${b ? `（${b[0]}）` : ''} ${s(a[1], 12)}${b ? `（${b[1]}）` : ''} ${s(c[0], 14)}%${d ? `（${d[0]}）` : ''}${bad ? '  ✗ 比以前低' : ''}`); }
if (B) console.log(low ? `✗ ${low} 种武器比以前低` : '✓ 十二种武器都不比以前低'); process.exit(low ? 1 : 0);
