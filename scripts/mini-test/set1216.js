// 12-16：设置里的震动开关和强弱
const { open } = require('./lib');
(async () => {
  const t = await open('set1216');
  await t.run(`const D = require('dom/globals.js').document; const b = [...D.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await t.wait(2500); await t.closeModals();
  await t.run(`const D = require('dom/globals.js').document; const b = D.querySelector('#settings-btn'); if (b) b.click()`);
  await t.wait(1500);
  const has = await t.get(`!!require('dom/globals.js').document.querySelector('.set-modal')`);
  if (!has) await t.run(`require('web/app.js').openSettings?.()`);
  console.log('设置', await t.get(`!!require('dom/globals.js').document.querySelector('[data-a="shk"]')`));
  await t.shot('01_设置', 800);
  await t.run(`require('dom/globals.js').document.querySelector('[data-a="kv"][data-v="1"]').click()`); await t.wait(400);
  console.log('档位', await t.get(`JSON.stringify(require('web/sound.js').soundPrefs())`), await t.get(`require('web/sound.js').shakeK()`));
  await t.run(`require('dom/globals.js').document.querySelector('[data-a="shk"]').click()`); await t.wait(400);
  console.log('关掉', await t.get(`require('web/sound.js').shakeK()`)); await t.shot('02_关震动', 400);
  await t.run(`require('dom/globals.js').document.querySelector('[data-a="kv"][data-v="2"]').click()`); await t.wait(300);
  console.log('恢复', await t.get(`require('web/sound.js').shakeK()`));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
