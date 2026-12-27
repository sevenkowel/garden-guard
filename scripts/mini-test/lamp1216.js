// 12-16：灯笼蘑菇照亮的僵尸：小灯笼挂在血条右边，不盖头；血条没有红框
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('lamp1216');
  console.log('开局', await startBattle(t)); await t.wait(5000);
  await t.get(`(() => { const b = window.__battle; b.openAll(); b.clearPlants(); b.plantKey('lantern', 0); b.plantKey('glow_shroom', 1); return 1; })()`);
  await t.run(`const D = require('dom/globals.js').document; const x = D.querySelector('#bt-overlay [data-a="foeok"]'); if (x) x.click(); window.__battle.hold(false)`);
  for (let i = 0; i < 4; i++) { await t.run(`window.__battleTest.spawn('normal')`); await t.wait(900); }
  await t.wait(2500); console.log('照亮', await t.get('window.__battleTest.light(6000)')); await t.shot('01_照亮', 400); await t.shot('02_照亮', 600);
  console.log('帧', await t.get('JSON.stringify(window.__battle.frames())'));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
