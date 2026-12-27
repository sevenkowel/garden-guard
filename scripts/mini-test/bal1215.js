// 12-15：数值调整后（开局 4 坑、金色升级）、新辅助花光环（电击、冰冻、暴击）在小程序里能画、不报错
// node scripts/mini-test/bal1215.js
const { open, startBattle } = require('./lib');
(async () => {
  const t = await open('bal1215');
  console.log('开局', await startBattle(t)); await t.wait(5000);
  console.log('种花', await t.get(`(() => { const b = window.__battle; b.openAll(); b.clearPlants(); ['pea', 'clockflower', 'star', 'aurora', 'gold'].forEach((k, i) => b.plantKey(k, i)); b.trait('pea', 'multi', 1); return b.state.plants; })()`));
  console.log('金色', await t.get(`window.__battle.gold()`)); await t.wait(1500);
  await t.shot('01_金色升级', 300);
  await t.run(`window.__battle.pick(0)`); await t.wait(800);
  await t.run(`window.__battle.hold(false)`); await t.wait(15000);
  await t.shot('02_光环', 300);
  console.log('电', await t.get(`window.__battle.state.zig`), '帧', await t.get('window.__battle.frames()'));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
