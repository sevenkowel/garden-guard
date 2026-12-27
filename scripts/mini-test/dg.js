// 地下城界面（2026-12-12）：地下城 5 张地图卡、装备页主角名字、装备详情三个图片按钮、强化页（铁匠铺 + 羊皮纸信息板）
// 挑装备最多的孩子；node scripts/mini-test/dg.js
const { open } = require('./lib');
(async () => {
  const t = await open('dg');
  const { run, get, shot, wait, closeModals } = t;
  console.log('孩子', await get(`(() => { const S = require('web/store.js'); const n = S.kids().map((k) => [k.id, S.derive(k.id).dg.items.size, S.derive(k.id).dg.hero.lv]).sort((a, b) => b[1] - a[1]); S.setCurrentKid(n[0][0]); return n; })()`));
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); const S = require('web/store.js'); const i = S.kids().findIndex((k) => k.id === S.currentKid()); (b[i] || b[0]).click()`); await wait(2500); await closeModals();
  await run(`btn('游戏') && btn('游戏').click()`); await wait(1500); await closeModals();
  await run(`$('[data-sportsec="dg"]') && $('[data-sportsec="dg"]').click()`); await wait(2000); await closeModals();
  await shot('1-hub'); await t.mp.callWxMethod('pageScrollTo', { scrollTop: 360, duration: 0 }); await shot('1b-hub');
  await run(`$('[data-dgequip="1"]').click()`); await wait(2000);
  await shot('2-equip');
  await run(`$('.dg-ihd') && $('.dg-ihd').scrollIntoView && $('.dg-ihd').scrollIntoView()`); await shot('3-name');
  // 点身上第一件装备：详情弹卡（更换 · 强化 · 脱下）
  console.log('身上', await get(`(() => { const g = require('web/store.js').derive().dg; return Object.values(g.equip).filter(Boolean).map((x) => x.id).slice(0, 3); })()`));
  await run(`const id = Object.values(require('web/store.js').derive().dg.equip).filter(Boolean)[0]; id && require('web/dgtile.js').eq('openItemSheet', id, { onSwap: () => {} })`); await shot('4-sheet');
  await closeModals();
  await run(`const id = Object.values(require('web/store.js').derive().dg.equip).filter(Boolean)[0]; require('web/dgtile.js').eq('openEnhance', id && id.id)`); await shot('5-enhance');
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
