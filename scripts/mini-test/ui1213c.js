const { open } = require('./lib');
(async () => {
  const t = await open('ui1213c');
  const { run, shot, wait, closeModals } = t;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  console.log(await run(`window.__celebrate()`)); await shot('01_庆祝', 1800);
  await run(`document.querySelector('.celebrate-modal [data-a="ok"]').click()`); await wait(800);
  await run(`[...document.querySelectorAll('#tabbar button')].find((b) => b.textContent.includes('商店')).click()`); await wait(1500); await closeModals();
  await run(`document.querySelector('.chip-row').scrollIntoView()`); await shot('02_商店', 1200);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
