// 12-12 菜地页的今日计划卡、「还空着」木牌
// node scripts/mini-test/plan1212.js
const { open } = require('./lib');
(async () => {
  const t = await open('plan1212');
  const { run, shot, wait, closeModals } = t;
  await wait(2000);
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await run(`document.querySelector('.bm-plot').click()`); await wait(2000); // 菜地页本身是全屏弹框，别关
  await shot('1-plot', 800);
  await run(`const c = document.querySelector('.plan-card'); c && c.scrollIntoView({ block: 'end' })`); await wait(800);
  await shot('2-plan', 800);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
