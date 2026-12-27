// 12-12 花园首页方案 A：一屏看完、今天要做、我的家里的三个房间
// node scripts/mini-test/home1212.js
const { open } = require('./lib');
(async () => {
  const t = await open('home1212');
  const { run, get, shot, wait, closeModals } = t;
  await wait(2000);
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await shot('1-home', 1200);
  const page = await t.mp.currentPage();
  const sz = await page.size(); const win = await t.mp.systemInfo();
  console.log('页面高', sz.height, '屏幕高', win.windowHeight);
  await run(`document.querySelector('.bm-house').click()`); await wait(2000); await closeModals();
  await run(`const r = document.querySelector('.me-rooms'); r && r.scrollIntoView()`); await wait(600);
  await shot('2-rooms', 800);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
