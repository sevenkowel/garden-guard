// 数据统计 + 长按详情（2026-12-07）：对战左边的「数据」按钮、长按植物；棋局打的时候的「数据」按钮、长按卡、结算
// node scripts/mini-test/stats.js
const { open, startBattle, advance } = require('./lib');
(async () => {
  const t = await open('stats');
  console.log('开局', await startBattle(t)); await t.wait(6000); await t.shot('00_开局', 200); console.log('有对战', await t.get(`[!!window.__battle, !!$('canvas'), document.body.textContent.slice(0, 120)]`));
  console.log('快进', await advance(t, 'st.wave >= 3 && st.plants.length >= 2'));
  // 点画布左边中间的数据按钮
  const cv = await t.get(`(() => { const c = $('canvas'); const r = c.getBoundingClientRect(); return { ri: c._ri, l: r.left, t: r.top, w: r.width, h: r.height }; })()`);
  console.log('画布', cv);
  const r = Math.max(19, Math.round(Math.min(cv.w, cv.h) * 0.055));
  await t.call((ri, x, y) => { getCurrentPages()[0].tap({ currentTarget: { dataset: { i: ri } }, changedTouches: [{ clientX: x, clientY: y }] }); return 1; }, cv.ri, cv.l + r * 0.9 + 4, cv.t + cv.h / 2);
  await t.shot('01_对战数据', 1200);
  console.log('数据面板', await t.get(`!!$('.bt-stp')`));
  await t.run(`$('#bt-overlay [data-a="foeok"]').click()`); await t.wait(400);
  const xy = await t.get('window.__battle.plantXY()[0]');
  await t.call((ri, x, y) => { getCurrentPages()[0].lp({ currentTarget: { dataset: { i: ri } }, touches: [{ clientX: x, clientY: y }] }); return 1; }, cv.ri, xy[0], xy[1]);
  await t.shot('02_对战长按', 1200);
  console.log('长按面板', await t.get(`!!$('.bt-pinfo')`));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
