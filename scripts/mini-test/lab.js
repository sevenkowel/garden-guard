// 实验室改版（2026-12-11）：分包加载、融合台、神秘配方、魔法书、秘境、种子仓库、送种子
const { open } = require('./lib');
(async () => {
  const t = await open('lab');
  const { run, get, shot, wait, closeModals, mp } = t;
  await run(`const b = btn('进入花园'); b && b.click()`); await wait(2500); await closeModals();
  // 打开收藏 → 实验室（实验室在分包里，第一次要等加载）
  await run(`const g = [...document.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === '温室' || b.textContent.trim() === '温室'); g && g.click()`); await wait(1500); await closeModals();
  await run(`$('[data-pmode="lab"]').click()`); await wait(3000); await closeModals();
  console.log('实验室', await get(`{ lab: !!$('.lab2'), loading: !!$('.ld-in-page'), mys: !!$('.lab-mys'), sds: document.querySelectorAll('.lab-sd').length, gift: !!$('[data-labgift]') }`));
  await shot('1-bench');
  await run(`const p = document.querySelector('.page') || document.scrollingElement; $('.lab-book').scrollIntoView && $('.lab-book').scrollIntoView()`); await shot('2-book');
  await run(`$('[data-labsec="hidden"]').click()`); await wait(800); await run(`$('.lab-secret').scrollIntoView && $('.lab-secret').scrollIntoView()`); await shot('3-secret');
  await run(`$('[data-seedroom="pea"]').click()`); await shot('4-room');
  await closeModals();
  await run(`$('[data-labgift]') && $('[data-labgift]').click()`); await shot('5-gift');
  await closeModals();
  await run(`$('.rcp') && $('.rcp').click()`); await shot('6-recipe');
  await mp.close();
})();
