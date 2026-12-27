// 12-16：僵尸光环新画法（范围淡色 + 细边 + 波纹 + 脚下小环 + 光点）
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('zaura1216');
  console.log('开局', await startBattle(t)); await t.wait(5000);
  await t.get(`(() => { const b = window.__battle; b.openAll(); b.clearPlants(); b.plantKey('pea', 0); return 1; })()`);
  await t.run(`const D = require('dom/globals.js').document; const x = D.querySelector('#bt-overlay [data-a="foeok"]'); if (x) x.click(); window.__battle.hold(false)`);
  const looks = ['castle_drummer', 'mush_jelly', 'ice_sprite', 'lava_moth', 'ice_walrus'];
  for (const lk of looks) { await t.run(`window.__battleTest.spawn('normal', { look: '${lk}' })`); await t.wait(1600);
    await t.run(`const D = require('dom/globals.js').document; const x = D.querySelector('#bt-overlay [data-a="foeok"]'); if (x) x.click();`); }
  await t.wait(1500); await t.shot('01_僵尸光环', 200); await t.shot('02_僵尸光环', 450);
  console.log('帧', await t.get('JSON.stringify(window.__battle.frames())'));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
