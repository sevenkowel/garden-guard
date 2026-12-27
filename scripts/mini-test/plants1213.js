// 76 株新植物图接入（2026-12-13）：卡册、对战里看新图的大小和站位
// node scripts/mini-test/plants1213.js
const { open, advance } = require('./lib');
const SETS = [
  ['pea', 'fire_pea', 'iron_pea', 'nut', 'wall_nut', 'tall_nut', 'crown', 'shield', 'chef', 'archmage', 'cosmic_gatling', 'guardian'],
  ['sun_god', 'midas', 'happy_home', 'pizza_shroom', 'lantern', 'wizard', 'hug_pea', 'double_pea', 'bomb_nut', 'fortress', 'steam_pea', 'twin_sun'],
];
(async () => {
  const t = await open('plants1213');
  await t.shot('00_选人', 2500);
  if (await t.get(`!!document.querySelector('.pk-hero')`)) { await t.run(`btn('进入花园').click()`); await t.wait(2500); await t.closeModals(); }
  await t.run(`document.querySelector('[data-bm="cards"]').click()`); await t.wait(2000);
  await t.run(`document.querySelector('.card-grid').scrollIntoView()`); await t.shot('01_卡册', 3000);
  await t.run(`const g = require('dom/globals.js'); g.location.search = '?nosync'; g.window.__auto = null;
    const S = require('web/store.js'); const B = require('web/battle.js');
    B.runBattle({ deck: ['pea', 'nut', 'crown', 'chef', 'sun_god'], st: S.battleStatus(S.derive()) })`);
  await t.wait(5000);
  console.log('推进', await advance(t, `st.started`, 4));
  for (const [i, keys] of SETS.entries()) {
    console.log('种', await t.get(`(() => { const b = window.__battle; b.clearPlants(); b.openAll(); return ${JSON.stringify(keys)}.map((k, n) => b.plantKey(k, 0)); })()`));
    await t.run(`window.__battle.run(2500); window.__battle.hold(true); window.__battle.draw()`);
    await t.shot(`0${i + 2}_对战`, 3000);
    await t.run(`window.__battle.hold(false)`);
  }
  console.log('帧', await t.get(`window.__battle && window.__battle.frames()`));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
