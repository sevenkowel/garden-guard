// 12-13：任务页药丸按钮、商店价格档、庆祝弹框、地下城选跟班
const { open } = require('./lib');
(async () => {
  const t = await open('ui1213b');
  const { run, shot, wait, closeModals } = t;
  const nav = async (txt) => { await run(`[...document.querySelectorAll('#tabbar button')].find((b) => b.textContent.includes('${txt}'))?.click()`); await wait(1500); await closeModals(); };
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await nav('任务'); await run(`document.querySelector('.task-cats').scrollIntoView()`); await shot('01_任务', 1200);
  await run(`window.__celebrate()`); await shot('02_庆祝', 1800); await closeModals();
  await nav('商店'); await run(`window.scrollTo(0, 250)`); await shot('03_商店', 1200);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
