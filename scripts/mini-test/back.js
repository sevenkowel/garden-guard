// 12-12 晚：左上角返回 / 退出换成图标
// node scripts/mini-test/back.js
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('back');
  const { run, shot, wait, closeModals } = t;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(5000); await closeModals();
  await run(`require('web/app.js').openCard('nut')`); await shot('1-card', 3500);
  await closeModals();
  await startBattle(t); await shot('2-battle', 3000);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
