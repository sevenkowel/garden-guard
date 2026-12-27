// 12-13 首页第三版（整屏花园画）：截首页，点「每日对战」看能不能进
// 先 MINI_SPRITE_HOST=http://localhost:8788 ./scripts/sync-core.sh，验完再正常同步
// node scripts/mini-test/home1213.js
const { open } = require('./lib');
(async () => {
  const t = await open('home1213');
  const { run, get, shot, wait, closeModals } = t;
  const G = `require('dom/globals.js')`;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await wait(1500);
  console.log('点击区', await get(`${G}.document.querySelectorAll('.hm-hot').length`));
  // 本周没有 Boss 时临时塞一个进 derive 结果（不写存档），看它站在门洞里看不看得清
  console.log('Boss', await get(`(() => { const S = require('web/store.js'); const D = require('web/data.js'); const d = S.derive(); if (!d.boss) { const def = D.BOSSES[0]; d.boss = { key: def.key, def, total: 10, done: 4, defeated: false }; require('web/app.js').render(); } return d.boss.key; })()`)); await wait(1200); await closeModals(); await wait(600);
  await shot('0-home', 600);
  await run(`const b = ${G}.document.querySelector('.hm-hot[data-bm="battle"]'); b && b.click()`); await wait(2000);
  console.log('点对战后', await get(`(${G}.document.querySelector('.modal-bg h3, .modal-bg h2') || {}).textContent || '没有弹框'`));
  await shot('1-battle', 600);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
