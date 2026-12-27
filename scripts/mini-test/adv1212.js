// 冒险关卡（12-12）：血条、门和按钮之间的空白、动作按钮一行排；量画布和按钮的位置
// node scripts/mini-test/adv1212.js
const { open } = require('./lib');
(async () => {
  const t = await open('adv1212');
  await t.wait(2000);
  await t.run(`const g = require('dom/globals.js'); g.location.search = '?nosync'`);
  console.log(await t.run(`const A = require('web/adventure.js'); const D = require('web/data.js'); A.openLevel(D.LEVELS[30].id)`)); await t.wait(1500);
  console.log(await t.run(`$('.lv-modal [data-a="manual"]').click()`)); await t.wait(7000);
  console.log('位置', await t.get(`(() => { const r = (q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom), Math.round(b.height)]; };
    return { arena: r('.adv-arena'), main: r('.adv-arena .arena-main'), canvas: r('.adv-arena canvas.game'), bar: r('.adv-arena .move-bar'), btn: r('.adv-arena .move-bar button'), win: window.innerHeight }; })()`));
  await t.run(`const zs = window.__advTest && window.__advTest.zombies; if (zs) zs.forEach((z, i) => { z.x = 420 - i * 70; z.hp = Math.max(1, Math.ceil(z.maxHp * [1, .5, .7][i % 3])); })`);
  await t.wait(400);
  await t.shot('01_开打', 1500);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
