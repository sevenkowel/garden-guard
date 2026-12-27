// 12-12 剩下的美术：商店顶部木框（目标、零花钱、存钱罐）、木槽进度条、弹框木框、展示柜木架
// node scripts/mini-test/art1212.js
const { open } = require('./lib');
(async () => {
  const t = await open('art1212');
  const { run, get, shot, wait, closeModals } = t;
  await wait(2000);
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await run(`document.querySelector('#tabbar [data-tab="shop"]').click()`); await wait(2000); await closeModals();
  await shot('1-shop-top', 1200);
  await run(`const b = document.querySelector('[data-mnyopen="pig"]'); b && b.click()`); await wait(1000);
  await shot('2-shop-pig', 800);
  await t.mp.callWxMethod('pageScrollTo', { scrollTop: 700, duration: 0 }); await wait(800);
  await shot('3-shop-bars', 800);
  await run(`require('web/app.js').confirmBox('确定要花 100 阳光吗？')`); await wait(1200);
  await shot('4-modal', 600);
  await closeModals();
  console.log('木框类', await get(`(() => { const S = require('web/store.js'); S.setProfile({ showcase: ['sun500', 'sun3000'] }); return 1; })()`));
  await run(`document.querySelector('#tabbar [data-tab="home"]').click()`); await wait(1200);
  await run(`const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === '我的家'); b && b.click()`); await wait(2000);
  await run(`const s = document.querySelector('.shelf'); s && s.scrollIntoView()`); await wait(600);
  await shot('5-shelf', 800);
  await get(`(() => { require('web/store.js').setProfile({ showcase: [] }); return 1; })()`);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
