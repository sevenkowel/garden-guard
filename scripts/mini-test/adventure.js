// 冒险关卡：打开第 3 关 → 手动计数开打 → 点几下 → 截图
// node scripts/mini-test/adventure.js
const { open } = require('./lib');
(async () => {
  const t = await open('adventure');
  console.log(await t.run(`const A = require('web/adventure.js'); const D = require('web/data.js'); A.openLevel(D.LEVELS[2].id)`)); await t.wait(1500);
  await t.shot('01_关卡弹框', 300);
  console.log(await t.run(`$('.lv-modal [data-a="manual"]').click()`)); await t.wait(4000);
  await t.shot('02_开打');
  console.log(await t.run(`const b = document.querySelector('.adv-arena .move-bar button'); for (let i = 0; i < 5; i++) b.click()`));
  await t.shot('03_点了5下', 3000);
  console.log('顶栏', await t.get(`$('.adv-arena .arena-top').textContent.replace(/\\s+/g, ' ')`));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
