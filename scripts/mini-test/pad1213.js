// 12-13 留白和按钮统一：按钮三档高度、木框四边留白、棋局问号和开始按钮、课堂头上、确认框 / 买东西框
// node scripts/mini-test/pad1213.js
const { open } = require('./lib');
(async () => {
  const t = await open('pad1213');
  const { run, get, shot, wait, closeModals } = t;
  const G = `require('dom/globals.js')`;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await shot('0-home', 800);
  await run(`document.querySelector('#tabbar [data-tab="study"]').click()`); await wait(2500); await shot('1-class', 800);
  await run(`document.querySelector('#tabbar [data-tab="sport"]').click()`); await wait(1500);
  await run(`const b = [...${G}.document.querySelectorAll('#view button')].find((x) => x.textContent.trim().includes('棋局')); b && b.click()`); await wait(2500);
  await closeModals(); await shot('2-chess', 800);
  await run(`const e = ${G}.document.querySelector('.ch-tiles'); e && e.scrollIntoView && e.scrollIntoView()`); await shot('3-chess-low', 800);
  await run(`const b = [...${G}.document.querySelectorAll('#view button')].find((x) => x.textContent.trim().includes('地下城')); b && b.click()`); await wait(2500);
  await closeModals(); await run(`const e = ${G}.document.querySelector('.dg-camp-btns'); e && e.scrollIntoView && e.scrollIntoView()`);
  console.log('地下城按钮', await get(`[...${G}.document.querySelectorAll('.dg-camp-btns .btn')].map((b) => { const r = b.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); }).join(' ')`));
  await shot('4-dungeon', 800);
  await run(`require('web/app.js').confirmBox({ title: '现在退出吗？', body: '退出也算打过这一局，按已经守住的 0 波给奖励。', ok: '退出', cancel: '接着打' })`); await wait(1200);
  await shot('5-confirm', 300); await closeModals();
  await run(`require('web/app.js').spendBox({ name: '测试商品', price: 30, note: '买了就能用' })`); await wait(1200);
  await shot('6-spend', 300); await closeModals();
  await run(`require('web/app.js').openCard('pea', { tab: 'up' })`); await wait(1500); await shot('7-up', 800);
  await closeModals(); await run(`require('web/app.js').openCard('pea', { tab: 'info' })`); await wait(1500);
  await run(`const e = ${G}.document.querySelector('.gv-tiles'); e && e.scrollIntoView && e.scrollIntoView()`); await shot('8-info', 800);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
