// 12-16：觉醒植物在每日对战里的光效（只在内存里把卡标成已觉醒）
const { open } = require('./lib');
(async () => {
  const t = await open('awk1216');
  await t.run(`const g = require('dom/globals.js'); g.location.search = '?nosync'; g.window.__auto = null;
    const S = require('web/store.js'); const B = require('web/battle.js'); const d = S.derive();
    const deck = B.deckPool(d).slice(0, 5); for (const k of deck) d.awakened.add(k);
    B.runBattle({ deck, st: { ...S.battleStatus(d), bonusPicks: 2 } })`);
  await t.wait(5000);
  for (let i = 0; i < 10; i++) {
    await t.run(`const b = require('dom/globals.js').window.__battle; const D = require('dom/globals.js').document; const st = b.state;
      if (st.placing) b.slot(0); else if (st.pendingPicks && D.querySelector('#bt-overlay .bt-opt')) b.pick(0);`.replace('${i}', ''));
    await t.wait(500);
  }
  await t.run(`const D = require('dom/globals.js').document; const x = D.querySelector('#bt-overlay [data-a="foeok"]'); if (x) x.click()`);
  for (let i = 0; i < 4; i++) await t.shot(`0${i}_觉醒`, 280);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
