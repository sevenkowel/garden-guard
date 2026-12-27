// 每日对战第 2 版地图（2026-12-11）：每张图开一局、快进到第 3 波，截图看路线和坑对不对
// node scripts/mini-test/maps2.js [地图…]
const { open, advance } = require('./lib');
const KEYS = process.argv.slice(2).length ? process.argv.slice(2) : ['meadow', 'farm', 'river', 'orchard', 'beach', 'snow', 'mushroom'];
(async () => {
  const t = await open('maps2');
  await t.run(`const b = btn('进入花园'); b && b.click()`); await t.wait(2000); await t.closeModals();
  for (const k of KEYS) {
    const r = await t.run(`const g = require('dom/globals.js'); g.location.search = '?nosync&map=${k}'; g.window.__auto = null;
      document.querySelectorAll('#battle-root, .bt-wrap').forEach((x) => x.parentNode && x.parentNode.removeChild(x));
      const S = require('web/store.js'); const B = require('web/battle.js');
      B.runBattle({ deck: B.deckPool(S.derive()).slice(0, 5), st: { ...S.battleStatus(S.derive()), night: false } })`);
    await t.wait(5000);
    console.log(k, r, await advance(t, 'st.wave >= 3 && st.plants.length >= 3 && st.zombies >= 3'));
    await t.run(`window.__battle.hold(true)`);
    for (let i = 0; i < 3; i++) { await t.run(`const b = btn('跳过'); b && b.click()`); await t.wait(300); }
    await t.closeModals();
    await t.run(`window.__battle.draw()`);
    await t.shot(`map_${k}`, 1500);
    console.log(k, await t.get(`window.__battle.state.map`));
    await t.run(`window.__battle.hold(false)`);
  }
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
