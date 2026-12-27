// 12-17：对战里选卡（.bt-opt）长按看详情
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('lp1217b');
  console.log('开局', await startBattle(t)); await t.wait(5000);
  console.log('有选卡', await t.get(`document.querySelectorAll('#bt-overlay .bt-opt').length`));
  await t.shot('01_选卡', 0);
  console.log('长按', await t.run(`const el = document.querySelector('#bt-overlay .bt-opt .ck-card') || document.querySelector('#bt-overlay .bt-opt'); const ev = new (require('dom/globals.js').window.Event)('longpress', { bubbles: true }); el.dispatchEvent(ev); ev.defaultPrevented`)); await t.wait(1500);
  await t.shot('02_详情', 0);
  console.log('详情', await t.get(`(document.querySelector('#bt-overlay') || {}).textContent.replace(/\\s+/g, ' ').slice(0, 80)`));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
