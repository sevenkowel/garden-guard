// 花园行动真横屏（12-26）：在开发者工具里真的走一遍，看状态栏、胶囊、触摸。node scripts/mini-test/land.js（要先开 8788，开发者工具开着就加 REUSE=1，约 40 秒）
const { open } = require('./lib');
(async () => {
  const t = await open('land'); await t.call(() => wx.reLaunch({ url: '/pages/web/web' })); await t.wait(5000);
  if (await t.get(`!!document.querySelector('.pk-hero')`)) { await t.run(`btn('进入花园').click()`); await t.wait(2500); }
  await t.closeModals(); await t.run(`$('#tabbar [data-tab="sport"]').click()`); await t.wait(1500); await t.closeModals();
  const info = () => t.call(() => { const w = wx.getWindowInfo(); const c = wx.getMenuButtonBoundingClientRect(); const { document } = require('dom/globals.js'); const cv = document.querySelector('canvas.rd-cv'); const r = cv && cv.getBoundingClientRect(); return JSON.stringify({ 窗口: [w.windowWidth, w.windowHeight], 状态栏: w.statusBarHeight, 胶囊: [c.left, c.top, c.right, c.bottom], 画布: r && [r.left, r.top, r.width, r.height], 像素: cv && cv._off && [cv._off.width, cv._off.height], 方向: getCurrentPages()[0].data.ori }); });
  await t.shot('1_大厅', 300); console.log('进之前', await info()); await t.run(`$('.lb-raid').click()`); await t.wait(4000); console.log('进去后', await info()); await t.shot('2_横屏', 300);
  const w = JSON.parse(await info()); const x = w.胶囊[0] - 26; const y = 28; const tap = (px, py) => t.call(new Function('px', 'py', `const p = getCurrentPages()[0]; let i = null; for (const [k, el] of p.uidMap) if (el.localName === 'canvas' && el.classList.contains('rd-cv')) i = k; const e = (type) => ({ type, currentTarget: { dataset: { i } }, changedTouches: [{ identifier: 1, clientX: px, clientY: py }] }); p.mt(e('touchstart')); setTimeout(() => p.mt(e('touchend')), 30);`), px, py);
  await tap(210, 28); await t.wait(1200); await t.shot('3_仓库', 300); await tap(x, y); await t.wait(600); await tap(x, y); await t.wait(2500); console.log('离开后', await info()); await t.shot('4_回来', 300);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
