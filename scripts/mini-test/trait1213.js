// 12-13 反馈：卡牌页拆升级 / 升星 / 觉醒页签、介绍页和升级页换木框、课堂单元列表换木框、对战局内特技（练满 MAX 特效）
// node scripts/mini-test/trait1213.js
const { open } = require('./lib');
(async () => {
  const t = await open('trait1213');
  const { run, get, shot, wait, closeModals } = t;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  const card = (tab) => run(`require('web/app.js').openCard('pea', { tab: '${tab}' })`);
  await card('info'); await wait(1500);
  await run(`const e = require('dom/globals.js').document.querySelector('.gv-tiles'); e && e.scrollIntoView && e.scrollIntoView()`);
  console.log('页签', await get(`[...require('dom/globals.js').document.querySelectorAll('.cp-tabs button')].map((b) => b.textContent.trim()).join(' ')`));
  await shot('0-info', 800);
  await closeModals(); await card('up'); await wait(1200); await shot('1-up', 800);
  await closeModals(); await card('star'); await wait(1200); await shot('2-star', 800);
  await closeModals();
  await run(`document.querySelector('#tabbar [data-tab="study"]').click()`); await wait(2500);
  await run(`const e = require('dom/globals.js').document.querySelector('.ms-book'); e && e.scrollIntoView && e.scrollIntoView()`);
  await shot('3-class', 1200);
  console.log('开局', await get(`(() => { const g = require('dom/globals.js'); g.location.search = '?nosync'; g.window.__auto = null;
    const S = require('web/store.js'); const B = require('web/battle.js');
    B.runBattle({ deck: ['pea', 'nut', 'sunflower'], st: S.battleStatus(S.derive()) }); return 1; })()`));
  await wait(3500);
  console.log('特技', await get(`(() => { const b = require('dom/globals.js').window.__battle; b.plantKey('pea', 0); b.plantKey('nut', 1); b.plantKey('sunflower', 2);
    for (const k of ['kidSpd', 'count']) b.trait('nut', k, 2); const r = b.trait('pea', 'big', 3); return JSON.stringify(r.max); })()`));
  await run(`require('dom/globals.js').document.querySelector('#bt-overlay').hidden = true`);
  await wait(2500); await shot('4-max', 300);
  await run(`require('dom/globals.js').window.__battle.levelUp()`); await wait(1200);
  await shot('5-pick', 500);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
