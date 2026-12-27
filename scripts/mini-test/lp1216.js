// 12-16：每日对战选卡时长按卡片看详情，看完回到原来几张卡
const { open } = require('./lib');
(async () => {
  const t = await open('lp1216');
  await t.run(`const g = require('dom/globals.js'); g.location.search = '?nosync'; g.window.__auto = null;
    const S = require('web/store.js'); const B = require('web/battle.js');
    B.runBattle({ deck: B.deckPool(S.derive()).slice(0, 5), st: { ...S.battleStatus(S.derive()), bonusPicks: 1 } })`);
  await t.wait(5000);
  const names = `[...require('dom/globals.js').document.querySelectorAll('.bt-opt')].map((b) => b.textContent.replace(/\\s+/g, '').slice(0, 12)).join(' | ')`;
  console.log('卡', await t.get(names));
  const page = await t.mp.currentPage(); const els = await page.$$('.bt-opt');
  console.log('找到卡片节点', els.length);
  if (els.length) await els[0].longpress();
  else await t.run(`const D = require('dom/globals.js').document; const { makeEvent } = require('dom/dom.js'); D.querySelector('.bt-opt').dispatchEvent(makeEvent('longpress', { bubbles: true }))`);
  await t.wait(1200);
  console.log('详情', await t.get(`(require('dom/globals.js').document.querySelector('.bt-pinfo .bt-pi-hd b') || {}).textContent || '没打开'`));
  await t.shot('01_长按详情', 300);
  await t.run(`require('dom/globals.js').document.querySelector('.bt-pinfo [data-a="foeok"]').click()`); await t.wait(1000);
  console.log('回来的卡', await t.get(names));
  await t.shot('02_回到选卡', 300);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
