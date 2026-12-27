// 12-16：坚果不画射程圈，画出兵点；着火 / 冰冻的怪不闪不抖
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('nut1216');
  console.log('开局', await startBattle(t)); await t.wait(5000);
  await t.get(`(() => { const b = window.__battle; b.openAll(); b.clearPlants(); b.plantKey('nut', 0); b.plantKey('pea', 3); b.plantKey('nut', 5); return 1; })()`);
  await t.run(`const D = require('dom/globals.js').document; const x = D.querySelector('#bt-overlay [data-a="foeok"]'); if (x) x.click(); window.__battle.hold(false)`);
  await t.wait(1500); await t.shot('01_出兵点', 200);
  for (let i = 0; i < 4; i++) { await t.run(`window.__battleTest.spawn('normal')`); await t.wait(700); }
  await t.wait(1500);
  console.log('点着', await t.get('window.__battleTest.burn(8000, 1)'));
  for (let i = 0; i < 5; i++) await t.shot(`1${i}_着火`, 100);
  console.log('帧', await t.get('JSON.stringify(window.__battle.frames())'));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
