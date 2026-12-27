// 12-13 地下城技能树页 + 出发卡说明（测试档先在网页版加过经验也没关系，小程序开发版是自己的一份数据）
// 先 MINI_SPRITE_HOST=http://localhost:8788 ./scripts/sync-core.sh，验完再正常同步
// node scripts/mini-test/tree1213.js
const { open } = require('./lib');
(async () => {
  const t = await open('tree1213');
  const { run, get, shot, wait, closeModals } = t;
  const G = `require('dom/globals.js')`;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await run(`document.querySelector('#tabbar [data-tab="sport"]').click()`); await wait(1500);
  await run(`const b = [...${G}.document.querySelectorAll('#view button')].find((x) => x.textContent.trim().includes('地下城')); b && b.click()`); await wait(2500);
  await closeModals();
  await run(`const e = ${G}.document.querySelector('.dg-go'); e && e.scrollIntoView && e.scrollIntoView()`); await wait(800);
  await shot('0-go', 600);
  await run(`const b = ${G}.document.querySelector('[data-dgequip]'); b && b.click()`); await wait(3000);
  await run(`const b = ${G}.document.querySelector('[data-fn="tree"]'); b && b.click()`); await wait(2000);
  console.log('格子', await get(`${G}.document.querySelectorAll('.st-node').length`));
  await shot('1-tree', 600);
  await run(`const b = ${G}.document.querySelector('[data-node="healUp"]'); b && b.click()`); await wait(1200);
  await shot('2-node', 600);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
