// 12-12 按钮统一：任务、商店（星星「我想要」）、地下城、确认弹框里的按钮在小程序里的样子
// node scripts/mini-test/btn1212.js
const { open } = require('./lib');
(async () => {
  const t = await open('btn1212');
  const { run, get, shot, wait, closeModals } = t;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await run(`document.querySelector('#tabbar [data-tab="tasks"]').click()`); await wait(1500); await closeModals();
  await t.mp.callWxMethod('pageScrollTo', { scrollTop: 250, duration: 0 }); await wait(800);
  await shot('1-tasks', 1000);
  await run(`document.querySelector('#tabbar [data-tab="shop"]').click()`); await wait(2000); await closeModals();
  await t.mp.callWxMethod('pageScrollTo', { scrollTop: 300, duration: 0 }); await wait(800);
  await shot('2-shop', 1200);
  console.log('按钮样式', await get(`(() => { const b = document.querySelector('.shop-card .sc-btns .btn'); return b ? b.className : '' })()`));
  await run(`document.querySelector('#tabbar [data-tab="sport"]').click()`); await wait(1500); await closeModals();
  await run(`const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === '地下城'); b && b.click()`); await wait(2500); await closeModals();
  await shot('3-dungeon', 1500);
  await t.mp.callWxMethod('pageScrollTo', { scrollTop: 500, duration: 0 }); await wait(800);
  await shot('4-dungeon-go', 800);
  await run(`require('web/app.js').confirmBox('确定要花 100 阳光吗？')`); await wait(1200);
  await shot('5-confirm', 600);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
