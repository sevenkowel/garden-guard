// 12-17：坚果每种小兵摆拍（地上走 / 天上飞 / 钻地 / 天上掉 / 跳）
const { open, startBattle } = require('./lib');
const KEYS = (process.argv[2] || 'puff_nut,bomb_nut,meteor_nut,bounce_nut,fortress,guardian').split(',');
(async () => {
  const t = await open('nut1217');
  console.log('开局', await startBattle(t)); await t.wait(5000);
  const pickOff = `const D = require('dom/globals.js').document; const o = [...D.querySelectorAll('.bt-opt')].filter((x) => !/坑|新植物|再种/.test(x.textContent)); if (o.length) o[0].click(); const x = D.querySelector('#bt-overlay [data-a="foeok"]'); if (x) x.click(); window.__battle.hold(false)`;
  for (const k of KEYS) {
    await t.get(`(() => { const b = window.__battle; b.openAll(); b.clearPlants(); b.plantKey('${k}', 9); return 1; })()`);
    await t.run(pickOff);
    for (let i = 0; i < 3; i++) await t.run(`window.__battleTest.spawn('normal')`);
    await t.run(`window.__battleTest.spawn('bat'); window.__battleTest.tough(30); window.__battleTest.park(9, 0.03, Number(process.env.OFF || -0.12))`);
    for (let i = 0; i < 6; i++) { await t.wait(Number(process.env.GAP || 450)); await t.run(pickOff); await t.run('window.__battle.hold(true)'); await t.shot(`${k}_${i}`, 60); await t.run('window.__battle.hold(false)'); }
    console.log(k, await t.get('window.__battleTest.fxn().kids'));
    await t.run(`window.__battleTest.wipe()`); await t.wait(1200);
  }
  console.log('帧', await t.get('JSON.stringify(window.__battle.frames())'));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
