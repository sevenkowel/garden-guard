// 花园行动真横屏（12-26）：进场手机转成横屏、离开转回竖屏；转不了的手机退回「画面转 90°」。node scripts/mini-test/bg-land.mjs（约 10 秒，截图 out/bg-land-*.jpg）；加 no 只跑转不了的
import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { boot, sleep, testState } from './bg-lib.mjs';
const no = process.argv[2] === 'no'; let bad = 0; const ok = (v, t) => { console.log(v ? '✓' : '✗', t); if (!v) bad++; }; const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const tops = []; const m = await boot({ storage: testState(), noLand: no, wxMore: { pageScrollTo: (o) => tops.push(o.scrollTop) } });
try {
  const study = m.load('web/study.js'); await study.loadLearn(); for (let i = 0; i < 6 && m.$('.modal-bg'); i++) await m.tap(m.$$('.modal-bg button').pop()); const P = m.load('platform.js'); const win = m.load('dom/globals.js').window;
  await m.tap('#tabbar [data-tab="sport"]'); await sleep(300); m.page.onPageScroll({ scrollTop: 137 }); const nav = m.page.data.nav; const box = [win.innerWidth, win.innerHeight].join(); let resized = 0; win.addEventListener('resize', () => { resized++; });
  const shots = async (name, n, until) => { let k = 0; for (let i = 0; i < 80 && !until(); i++) { await sleep(40); const c = m.$('canvas.rd-cv'); if (c?._off && i % 2 === 0 && k < n) m.shot(c, `${OUT}bg-land-${name}${k++}.jpg`); } };
  await m.tap('.lb-raid'); await shots(no ? 'no' : 'in', 6, () => m.$('.rd-arena') && !m.$('.rd-arena.turning') && (no ? P.land.no : m.land)); await sleep(700); const cv = m.$('canvas.rd-cv'); m.shot(cv, `${OUT}bg-land-${no ? 'no' : 'lobby'}.jpg`, { turn: true });
  if (no) { ok(!m.land && P.land.no && !P.land.hold && m.page.data.ori === 'portrait', '转不了的手机：认出来了，方向放回竖屏'); ok(cv._off.width < cv._off.height, '退回老办法：画面自己转 90°'); }
  else { ok(m.land && cv._off.width === 1688 && cv._off.height === 780, '进场：手机转成横屏，画布跟着换'); ok(m.page.data.nav === nav && [win.innerWidth, win.innerHeight].join() === box, '后面的页面还按竖屏算，没跟着变'); }
  // 右上角的叉：真横屏在胶囊左边；老办法在最右边
  const [x, y] = no ? [390 - 28, 844 - 38] : [844 - 121 - 16, 28]; let n0 = 0; const tap = () => { if (!m.$('canvas.rd-cv') || m.doc.body.dataset.exercising !== '1' || n0++ > 6) return; m.touch(cv, 'start', [[1, x, y]]); m.touch(cv, 'end', [[1, x, y]]); setTimeout(tap, 300); }; tap(); /* 按钮还在淡入时不收点按，没反应就再点 */ await shots(no ? 'noout' : 'out', 8, () => !m.$('.rd-arena')); await sleep(300);
  ok(!m.$('.rd-arena'), '点叉能离开'); ok(!m.land && m.page.data.ori === 'portrait' && !P.land.hold, '离开：手机转回竖屏'); if (!no) ok(tops.includes(137), '回到原来滚到的地方'); ok([win.innerWidth, win.innerHeight].join() === box && m.page.data.nav === nav, '竖屏的尺寸、导航栏一点没变');
  await m.tap('.lb-raid'); await sleep(no ? 900 : 1300); ok(no ? !m.land : m.land, no ? '第二次直接用老办法，不再等' : '第二次进也能转');
  if (!no) { const r = m.$('.rd-arena'); ok(!!r, '第二次进得去'); }
  m.report(ok);
} catch (e) { ok(false, e.stack); m.end(); }
if (!no) { const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), 'no'], { encoding: 'utf8' }); process.stdout.write(r.stdout); if (r.status) bad++; }
process.exit(bad ? 1 : 0);
