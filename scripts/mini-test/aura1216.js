// 12-16：光环圈里淡色 + 圈线加粗；觉醒光效；普通僵尸学技能后跑一会儿不报错
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('aura1216');
  console.log('开局', await startBattle(t)); await t.wait(5000);
  console.log('种花', await t.get(`(() => { const b = window.__battle; b.openAll(); b.clearPlants(); ['pea', 'clockflower', 'star', 'aurora', 'gold'].forEach((k, i) => b.plantKey(k, i)); return 'ok'; })()`));
  await t.run(`const D = require('dom/globals.js').document; const x = D.querySelector('#bt-overlay [data-a="foeok"]'); if (x) x.click(); window.__battle.hold(false)`);
  await t.wait(4000); await t.shot('01_光环', 200);
  console.log('帧', await t.get('JSON.stringify(window.__battle.frames())'));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
