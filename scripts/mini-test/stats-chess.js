// 棋局：长按卡（新布局）、打的时候点左边「数据」、回合结算的三格最高
// node scripts/mini-test/stats-chess.js
const { open } = require('./lib');
(async () => {
  const t = await open('stats');
  console.log('开棋局', await t.run(`const g = require('dom/globals.js'); g.location.search = '?nosync'; const S = require('web/store.js'); const d0 = S.derive; try { S.derive = (...a) => { const d = d0(...a); d.keysLeft = Math.max(1, d.keysLeft || 0); return d; }; } catch (e) { console.log('patch fail', e.message); } const C = require('learn/lib/chess.js'); const b = document.createElement('button'); b.dataset.chs = 'start'; C.onChessClick(b, () => {})`));
  await t.wait(2500);
  console.log('有棋局', await t.get(`[!!window.__chess, !!$('.chs'), (document.querySelector('.toast') || {}).textContent || '']`));
  await t.run(`const { game, draw } = window.__chess; game.lv = 6; ['nut', 'clay_nut', 'coach_nut', 'rainbow_flower', 'broom'].forEach((k) => game.give(k, 1)); game.give('star', 2); game.autoFill(); draw()`);
  await t.wait(1500);
  // 长按我方第一个棋子
  const ri = await t.get(`$('.chs-cell.me .chs-u')._ri`);
  await t.call((i) => { getCurrentPages()[0].lp({ currentTarget: { dataset: { i } }, touches: [{ clientX: 100, clientY: 400 }] }); return 1; }, ri);
  await t.shot('03_棋局长按', 1200);
  await t.run(`$('.chs-ci [data-ok]').click()`); await t.wait(800);
  await t.tapSel('.btn', '开战'); await t.wait(3500);
  await t.tapSel('.chs-sfab'); await t.shot('04_棋局打的时候数据', 1200);
  await t.run(`$('.chs-stb [data-cat="heal"]').click()`); await t.shot('05_治疗榜', 800);
  await t.run(`$('.chs-stb [data-ok]').click()`); await t.wait(500);
  await t.tapSel('.btn', '直接看结果'); await t.shot('06_回合结算', 1500);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
