// 12-13 性能：开一局、种满植物快进到中后期，然后真跑 10 秒，看实际帧数、出错次数、粒子数
// node scripts/mini-test/perf1213.js
const { open, startBattle, advance } = require('./lib');
(async () => {
  const t = await open('perf1213');
  console.log('开局', await startBattle(t)); await t.wait(3000);
  await t.run(`const b = window.__battle; b.openAll(); for (const k of ['sun_king','pea','crown','mecha','butter_sun','pea','lantern','wizard','pizza_shroom','broom','rainbow','midas']) b.plantKey(k, 0)`);
  console.log('快进', await advance(t, 'st.wave >= 3', 6));
  await t.run(`window.__battle.hold(false); window.__battle.spread()`);
  const f0 = await t.get(`window.__battle.frames()`);
  const t0 = Date.now(); await t.wait(10000); const dt = (Date.now() - t0) / 1000;
  const f1 = await t.get(`window.__battle.frames()`);
  const st = await t.get(`(() => { const s = window.__battle.state; return { wave: s.wave, paused: s.paused, foes: s.foes.length, plants: s.plants.length }; })()`);
  console.log('10 秒', { fps: Math.round((f1[0] - f0[0]) / dt * 10) / 10, errs: f1[1], particles: f1[2], ...st });
  await t.shot('01_中后期', 200);
  console.log('重画耗时', await t.call(() => JSON.stringify((getApp().perf.flushes || []).slice(-5))));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
