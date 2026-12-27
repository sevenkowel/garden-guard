// 12-16：豌豆类分打法（火球 / 冰锥 / 激光 / 连锁电 / 毒云 / 重炮 / 爆豆 / 彩虹激光）+ 新落雷
const { open, startBattle } = require('./lib');
const SETS = [['A', ['fire_pea', 'ice_pea', 'solar_pea', 'polite_pea', 'thunder_shroom']], ['B', ['toxic_pea', 'tank_pea', 'cherry_pea', 'rainbow_pea', 'steam_pea']]];
(async () => {
  const t = await open('pea1216');
  console.log('开局', await startBattle(t)); await t.wait(5000);
  for (const [nm, keys] of SETS) {
    await t.get(`(() => { const b = window.__battle; b.openAll(); b.clearPlants(); ${JSON.stringify(keys)}.forEach((k, i) => b.plantKey(k, [0, 2, 3, 5, 6][i])); return 1; })()`);
    await t.run(`const D = require('dom/globals.js').document; const x = D.querySelector('#bt-overlay [data-a="foeok"]'); if (x) x.click(); window.__battle.hold(false)`);
    for (let i = 0; i < 6; i++) { await t.run(`window.__battleTest.spawn('normal'); window.__battleTest.tough(12)`); await t.wait(700); }
    const pickOff = `const D = require('dom/globals.js').document; const o = [...D.querySelectorAll('.bt-opt')]; if (o.length) o[o.length - 1].click()`;
    for (let i = 0; i < 10; i++) { await t.run(pickOff); await t.wait(600); }
    for (let i = 0; i < 4; i++) { await t.run(pickOff); await t.shot(`${nm}${i}`, 150); }
    console.log(nm, '帧', await t.get('JSON.stringify(window.__battle.frames())'));
  }
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
