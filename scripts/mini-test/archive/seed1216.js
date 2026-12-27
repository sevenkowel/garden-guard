// 12-16：开局多选一次时，第一株种下后第二次选卡的截图里要看得到它
const { open } = require('./lib');
(async () => {
  const t = await open('seed1216');
  await t.run(`const g = require('dom/globals.js'); g.location.search = '?nosync'; g.window.__auto = null;
    const S = require('web/store.js'); const B = require('web/battle.js');
    const st = { ...S.battleStatus(S.derive()), bonusPicks: 1 };
    B.runBattle({ deck: B.deckPool(S.derive()).slice(0, 5), st })`);
  await t.wait(5000);
  await t.run(`require('dom/globals.js').window.__battle.pick(0)`); await t.wait(600);
  await t.run(`require('dom/globals.js').window.__battle.slot(0)`); await t.wait(300);
  console.log('placing?', await t.get(`JSON.stringify(require('dom/globals.js').window.__battle.state.placing || null)`));
  await t.run(`const b = require('dom/globals.js').window.__battle; if (b.state.placing) b.slot(0)`);
  await t.wait(150); await t.shot('01_种下马上', 0);
  await t.wait(1200); await t.shot('02_一秒后', 0);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
