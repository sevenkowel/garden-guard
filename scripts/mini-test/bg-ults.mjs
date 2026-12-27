// 小程序后台自测 · 觉醒大招：node scripts/mini-test/bg-ults.mjs [植物…]（不写就全部 54 株，分 5 份同时跑，约 1 分钟）
// 每株在「试放大招」里放一遍：查报错、是不是专属效果、打了多少（几倍攻击 × 几只怪）；截 5 张拼成图 out/ults/<植物>.jpg
import { boot, sleep, testState } from './bg-lib.mjs';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const { createCanvas } = createRequire(import.meta.url)('@napi-rs/canvas');
const OUT = fileURLToPath(new URL('./out/ults/', import.meta.url));
const args = process.argv.slice(2);
if (args[0] !== '--one') {
  const src = fs.readFileSync(new URL('../../public/js/learn/ult-info.js', import.meta.url), 'utf8');
  const keys = args.length ? args : [...src.slice(src.indexOf('ULTS')).matchAll(/^ {2}(\w+): \['/gm)].map((m) => m[1]);
  const n = Math.min(5, keys.length); let bad = 0;
  await Promise.all(Array.from({ length: n }, (_, i) => new Promise((r) => {
    const c = spawn(process.execPath, [fileURLToPath(import.meta.url), '--one', ...keys.filter((_k, j) => j % n === i)], { stdio: 'inherit' });
    c.on('exit', (code) => { if (code) bad++; r(); });
  })));
  console.log(bad ? `✗ 有 ${bad} 份没过` : `✓ ${keys.length} 个大招都放完了`); process.exit(bad ? 1 : 0);
}
let bad = 0;
const ok = (c, t) => { if (!c) { bad++; console.log(`✗ ${t}`); } };
const m = await boot({ storage: testState() });
m.$$('.modal-bg').forEach((x) => x.remove());
m.load('dom/globals.js').location.search = '?nosync';
const win = m.load('dom/globals.js').window; const S = m.load('web/store.js'); const { runBattle } = m.load('learn/lib/arena.js');
fs.mkdirSync(OUT, { recursive: true });
for (const k of args.slice(1)) {
  try {
    win.__battle = null; win.__battleTest = null; let over = false; const e0 = m.errors.length;
    runBattle({ deck: [k], st: { ...S.battleStatus(S.derive()), night: false, bonusPicks: 0, map: 'meadow' }, demo: k, onEnd: () => { over = true; } });
    for (let i = 0; i < 100 && !win.__battleTest?.ultNow; i++) await sleep(50);
    const b = win.__battle; const T = win.__battleTest; const cuts = [0.12, 0.32, 0.5, 0.7, 0.88]; const shots = []; let info = null; let foes = 0; const t0 = Date.now(); let slow = 0;
    while (Date.now() - t0 < 25000) {
      const u = T.ultNow();
      if (u) { if (!info) { await sleep(1500); /* 立绘切入按真实时间走：等它收走再快进 */ } info = u; if (u.t >= 0 && !foes) foes = b.state.foes.length; if (u.t >= 0 && shots.length < cuts.length && u.t >= u.dur * cuts[shots.length]) { const a = performance.now(); b.draw(); slow = Math.max(slow, performance.now() - a); const c = m.$('canvas.game')._off; const o = createCanvas(230, Math.round((230 * c.height) / c.width)); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); shots.push(o); } } else if (info) break;
      if (u) { b.run(33); await sleep(u.t < 0 ? 5 : 1); } else await sleep(30);
    }
    ok(info?.own, `${k}：${info ? '没有专属效果' : '大招没放出来'}`); ok(shots.length === 5, `${k}：只截到 ${shots.length} 张`);
    ok(m.errors.length === e0, `${k} 报错：${[...new Set(m.errors.slice(e0))].slice(0, 3).join(' | ')}`); ok(!b.frames()[1], `${k}：画面出错 ${b.frames()[1]} 次`);
    if (info) console.log(`${k.padEnd(18)} 伤害 ${(info.total / info.d).toFixed(1).padStart(5)} 倍 / ${foes} 只 = 每只 ${(info.total / info.d / Math.max(1, foes)).toFixed(1)}，剩 ${b.state.foes.length} 只，画一帧最慢 ${slow.toFixed(0)} 毫秒`);
    if (shots.length) { const h = shots[0].height; const o = createCanvas(shots.length * 232, h); const g = o.getContext('2d'); shots.forEach((s, i) => g.drawImage(s, i * 232, 0)); fs.writeFileSync(`${OUT}${k}.jpg`, o.toBuffer('image/jpeg', 82)); }
    const q = m.$('#bt-quit'); q?.onclick?.(); for (let i = 0; i < 20 && !over; i++) { await sleep(30); m.$('.modal-bg [data-a="yes"], .modal-bg .btn.red')?.click(); }
  } catch (e) { ok(false, `${k} 中断：${e.stack.split('\n').slice(0, 4).join(' ')}`); }
}
const miss = [...m.lost]; ok(!miss.length, `缺图：${miss.slice(0, 8).join('、')}`);
m.end(); process.exit(bad ? 1 : 0);
