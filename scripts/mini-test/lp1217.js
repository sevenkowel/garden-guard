// 12-17：出战页「选出战卡」长按卡片看详情；松手那一下不把卡放进卡组
const { open } = require('./lib');
(async () => {
  const t = await open('lp1217');
  await t.run(`const b = [...document.querySelectorAll('button')].find((x) => /进入花园/.test(x.textContent)); if (b) b.click()`); await t.wait(2500);
  await t.run(`document.querySelectorAll('.modal-bg').forEach((x) => x.remove())`);
  console.log('出战页', await t.run(`const g = require('dom/globals.js'); g.location.search = '?nosync'; require('web/battle.js').openBattle(); 'ok'`)); await t.wait(2500);
  console.log('点选卡', await t.run(`const b = document.querySelector('[data-a="pick"]'); if (b) b.click(); !!b`)); await t.wait(1500);
  await t.shot('01_选卡', 0);
  const before = await t.get(`document.querySelectorAll('.bt-pick [data-out]').length`);
  console.log('长按', await t.run(`const el = document.querySelector('.bt-pick .bt-deck [data-out] .ck-card'); const ev = new (require('dom/globals.js').window.Event)('longpress', { bubbles: true }); el.dispatchEvent(ev); el.closest('button').click(); ev.defaultPrevented`)); await t.wait(1500);
  await t.shot('02_长按详情', 0);
  console.log('弹框数', await t.get(`document.querySelectorAll('.modal-bg').length`), '卡组数 前/后', before, await t.get(`document.querySelectorAll('.bt-pick [data-out]').length`));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
