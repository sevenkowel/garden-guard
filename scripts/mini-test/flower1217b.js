// 12-17：光环花第二批特效图（点金碎块、拍照闪光、经验泡泡、闹铃声波、迷住小爱心）在小程序里的样子
const { open, startBattle } = require('./lib');
const SCENES = [
  { name: 'love', put: [[0, 'happy_home'], [1, 'galaxy_pea'], [2, 'fire_pea'], [3, 'love_flower'], [4, 'double_pea'], [5, 'wall_nut']], park: 3, keys: ['love', 'happy'] },
  { name: 'midas', put: [[0, 'midas'], [1, 'galaxy_pea'], [2, 'fire_pea'], [3, 'clockflower'], [4, 'family_sun'], [5, 'wall_nut']], park: 0, keys: ['midas', 'clock', 'photo'] },
];
const PARK = { midas: 0, clock: 3, photo: 4, love: 3, happy: 0 };
const AFTER = { midas: 640, clock: 120, photo: 100, love: 500, happy: 200 };
(async () => {
  const t = await open('flower1217b');
  console.log('开局', await startBattle(t)); await t.wait(4000);
  const pickOff = `const D = require('dom/globals.js').document; const o = [...D.querySelectorAll('.bt-opt')].filter((x) => !/坑|新植物|再种/.test(x.textContent)); if (o.length) o[0].click(); const x = D.querySelector('#bt-overlay [data-a="foeok"]'); if (x) x.click(); window.__battle.hold(false)`;
  await t.get(`(() => { const b = window.__battle; b.openAll(); return b.plantKey('double_pea', 0); })()`);
  await t.run(pickOff);
  for (const sc of SCENES) {
    await t.get(`(() => { const b = window.__battle; b.openAll(); b.clearPlants(); const T = window.__battleTest; ${sc.put.map(([i, k]) => `T.put(${i}, '${k}');`).join(' ')} return 1; })()`);
    for (const key of sc.keys) {
      await t.run(pickOff);
      await t.run(`const T = window.__battleTest; for (let i = 0; i < 5; i++) T.spawn('normal'); T.tough(2); T.park(${PARK[key]}, 0.04, 0)`);
      await t.run(`window.__m0 = window.__battleTest.fa()['${key}'] || 0`);
      let got = 0;
      for (let tries = 0; tries < 30 && !got; tries++) {
        got = await t.get(`(() => { const T = window.__battleTest; const b = window.__battle; T.heal(); for (let i = 0; i < 120; i++) { if (i % 10 === 0) { const o = [...document.querySelectorAll('.bt-opt')].filter((x) => !/坑|新植物|再种/.test(x.textContent)); if (o.length) o[0].click(); const x = document.querySelector('#bt-overlay [data-a="foeok"]'); if (x) x.click(); b.hold(false); } b.run(33); if ((T.fa()['${key}'] || 0) > window.__m0) { b.run(${AFTER[key]}); b.hold(true); return 1; } } b.hold(true); return 0; })()`);
      }
      await t.wait(600);
      await t.shot(`${key}`, 60);
      console.log(key, got);
    }
  }
  console.log('本事', await t.get('JSON.stringify(window.__battleTest.fa())'));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
