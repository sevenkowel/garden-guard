// 12-13：卡册按家族分类、页内大分段条换成手绘药丸（ui/btn_cream|green 三段图）
// node scripts/mini-test/ui1213.js
const { open } = require('./lib');
(async () => {
  const t = await open('ui1213');
  const { run, get, shot, wait, closeModals } = t;
  const nav = async (txt) => { await run(`[...document.querySelectorAll('nav button, #tabbar button')].find((b) => b.textContent.includes('${txt}'))?.click()`); await wait(1500); await closeModals(); };
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await run(`document.querySelector('[data-bm="cards"]').click()`); await wait(1500);
  console.log('家族', await get(`[...document.querySelectorAll('.pl-fam button')].map((b) => b.textContent.replace(/\\s+/g, ''))`));
  await shot('01_卡册', 1200);
  await run(`document.querySelector('[data-cfam="flower"]').click()`); await wait(1000);
  console.log('花', await get(`document.querySelectorAll('.card-grid > *').length`));
  await shot('02_卡册_花', 1200);
  await run(`document.querySelector('[data-pmode="zombie"]').click()`); await shot('03_僵尸', 1500);
  await nav('商店'); await shot('04_商店', 1200);
  await nav('游戏'); await shot('05_游戏', 1200);
  await nav('课堂'); await shot('06_课堂', 1200);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
