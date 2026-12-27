// 12-13 彩带标题统一（重影）、弹框不左右滑 + 加宽、对战「和兄弟一起守园」换木框
// node scripts/mini-test/coop1213.js
const { open } = require('./lib');
(async () => {
  const t = await open('coop1213');
  const { run, get, shot, wait, closeModals } = t;
  const G = `require('dom/globals.js')`;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await run(`require('web/battle.js').openBattle()`); await wait(2000); await shot('0-battle', 600);
  await run(`const b = [...${G}.document.querySelectorAll('.modal button')].find((x) => x.textContent.includes('一起打')); b && b.click()`); await wait(1500);
  await shot('1-coop', 600); await closeModals();
  await run(`require('web/app.js').confirmBox({ title: '现在退出吗？', body: '退出也算打过这一局。', ok: '退出', cancel: '接着打' })`); await wait(1200);
  await shot('2-confirm', 300); await closeModals();
  await run(`require('web/app.js').openCard('pea', { tab: 'star' })`); await wait(1500); await shot('3-star', 800);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
