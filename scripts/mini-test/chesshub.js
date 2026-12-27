// 主包减肥（2026-12-12）：自走棋大厅挪进分包 learn/chess.js，点开「棋局」时才加载
// node scripts/mini-test/chesshub.js
const { open } = require('./lib');
(async () => {
  const t = await open('chesshub');
  const { run, get, shot, wait, closeModals } = t;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await run(`document.querySelector('#tabbar [data-tab="sport"]').click()`); await wait(1200);
  await run(`const c = [...document.querySelectorAll('#view button')].find((x) => x.textContent.includes('棋局')); c && c.click()`); await wait(3000);
  console.log('大厅', await get(`require('dom/globals.js').document.querySelector('#view').textContent.slice(0, 80)`));
  await shot('0-hub', 500);
  await run(`const b = [...document.querySelectorAll('#view button')].find((x) => x.textContent.includes('开始一局')); b && b.click()`); await wait(2500);
  console.log('开局', await get(`(require('dom/globals.js').document.querySelector('.modal-bg') || {}).textContent?.slice(0, 40)`));
  await shot('1-start', 500);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
