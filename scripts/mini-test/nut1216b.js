// 12-16：坚果类分打法摆拍（滚坚果 / 爆炸兵 / 冰冻兵 / 泡泡兵 / 坚果墙 / 尖刺兵 / 冲锋）
const { open, startBattle } = require('./lib');
const KEYS = (process.argv[2] || 'wall_nut,bomb_nut,frost_nut,puff_nut,golden_nut,cactus_nut,pumpkin_knight').split(',');
(async () => {
  const t = await open('nut1216b');
  console.log('开局', await startBattle(t)); await t.wait(5000);
  const pickOff = `const D = require('dom/globals.js').document; const o = [...D.querySelectorAll('.bt-opt')].filter((x) => !/坑|新植物|再种/.test(x.textContent)); if (o.length) o[0].click(); const x = D.querySelector('#bt-overlay [data-a="foeok"]'); if (x) x.click(); window.__battle.hold(false)`;
  for (const k of KEYS) {
    await t.get(`(() => { const b = window.__battle; b.openAll(); b.clearPlants(); b.plantKey('${k}', 9); return 1; })()`);
    await t.run(pickOff);
    for (let i = 0; i < 3; i++) await t.run(`window.__battleTest.spawn('normal')`);
    await t.run(`window.__battleTest.tough(30); window.__battleTest.park(9, 0.04, -0.12)`);
    await t.run(`(() => { const zs = window.__battleTest; return 1; })()`);
    await t.wait(300); await t.shot(`${k}_route`, 60);
    for (let i = 0; i < 5; i++) { await t.wait(500); await t.run(pickOff); }
    for (let i = 0; i < 4; i++) { await t.run(pickOff); await t.shot(`${k}_${i}`, 350); }
    const seen = {}; let shot = false;
    for (let i = 0; i < 60; i++) {
      const f = JSON.parse(await t.get('JSON.stringify(window.__battleTest.fxn())'));
      for (const q of ['rolls', 'bub', 'ice']) seen[q] = Math.max(seen[q] || 0, f[q]); if (f.kids) seen.kids = f.kids;
      if (!shot && (f.rolls || f.bub)) { shot = true; await t.run('window.__battle.hold(true)'); await t.shot(`${k}_hold`, 60); await t.run('window.__battle.hold(false)'); }
      await t.run(pickOff); await t.wait(80);
    }
    console.log(k, JSON.stringify(seen));
    await t.run(`window.__battleTest.wipe()`); await t.wait(1500);
  }
  console.log('帧', await t.get('JSON.stringify(window.__battle.frames())'));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
