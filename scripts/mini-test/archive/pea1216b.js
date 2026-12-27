// 12-16：豌豆打法一种一种摆拍（3 只僵尸停在植物旁边的路上）
const { open, startBattle } = require('./lib');
const KEYS = (process.argv[2] || 'fire_pea,ice_pea,solar_pea,polite_pea,toxic_pea,tank_pea,cherry_pea,rainbow_pea,candy_pea,thunder_shroom').split(',');
(async () => {
  const t = await open('pea1216b');
  console.log('开局', await startBattle(t)); await t.wait(5000);
  const pickOff = `const D = require('dom/globals.js').document; const o = [...D.querySelectorAll('.bt-opt')].filter((x) => !/坑|新植物|再种/.test(x.textContent)); if (o.length) o[0].click(); const x = D.querySelector('#bt-overlay [data-a="foeok"]'); if (x) x.click(); window.__battle.hold(false)`;
  for (const k of KEYS) {
    await t.get(`(() => { const b = window.__battle; b.openAll(); b.clearPlants(); b.plantKey('${k}', 9); return 1; })()`);
    await t.run(pickOff);
    for (let i = 0; i < 3; i++) await t.run(`window.__battleTest.spawn('normal')`);
    await t.run(`window.__battleTest.tough(40); window.__battleTest.park(9)`);
    for (let i = 0; i < 6; i++) { await t.wait(300); await t.run(`window.__battleTest.park(9)`); }
    for (let i = 0; i < 3; i++) { await t.run(pickOff + `; window.__battleTest.park(9)`); await t.shot(`${k}_${i}`, 160); }
    // 抓一帧：等到特效出现，停住画面拍（先补几只厚血僵尸，免得早打光了）
    await t.run(`for (let i = 0; i < 3; i++) window.__battleTest.spawn('normal'); window.__battleTest.tough(40); window.__battleTest.park(9)`); await t.wait(400);
    for (let i = 0; i < 80; i++) { const f = JSON.parse(await t.get('JSON.stringify(window.__battleTest.fxn())')); if (f.vault || (process.env.STUN && f.stun) || /ice/.test(f.zones || "") || f.small || f.warn || f.line || f.lasers || f.arcs || f.bolt || f.orbs || f.gears || f.whirls || f.meteors || f.missiles || f.sprouts || /honey/.test(f.zones || "")) { await t.wait(Number(process.env.LAG || 0)); await t.run(pickOff); await t.run('window.__battle.hold(true)'); await t.shot(`${k}_hold`, 60); await t.run('window.__battle.hold(false)'); break; } await t.wait(30); }
    const seen = {}; for (let i = 0; i < 30; i++) { const f = JSON.parse(await t.get('JSON.stringify(window.__battleTest.fxn())')); seen.l = Math.max(seen.l || 0, f.lasers); seen.a = Math.max(seen.a || 0, f.arcs); for (const q of ['orbs', 'whirls', 'gears', 'meteors', 'missiles', 'sprouts']) seen[q] = Math.max(seen[q] || 0, f[q]); if (f.zones) seen.z = f.zones; await t.wait(60); }
    console.log(k, JSON.stringify(seen));
    await t.run(`window.__battleTest.wipe()`); await t.wait(1200);
  }
  console.log('帧', await t.get('JSON.stringify(window.__battle.frames())'));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
