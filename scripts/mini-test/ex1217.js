// 12-17：运动挪进分包后：打开一个运动、冒险第 3 关手动计数都还能用
const { open } = require('./lib');
(async () => {
  const t = await open('ex1217');
  await t.run(`const b = [...document.querySelectorAll('button')].find((x) => /进入花园/.test(x.textContent)); if (b) b.click()`); await t.wait(2500);
  await t.run(`document.querySelectorAll('.modal-bg').forEach((x) => x.remove())`);
  console.log('运动', await t.run(`const D = require('web/data.js'); const k = Object.keys(D.EXERCISES)[0]; const host = document.querySelector('#app main, main, #app') || document.body; const b = document.createElement('button'); b.dataset.ex = k; b.className = 'btn'; b.textContent = '测运动'; host.appendChild(b); b.click(); k`)); await t.wait(3500);
  await t.shot('01_运动', 300);
  console.log('运动页', await t.get(`(document.querySelector('.ex-screen, .exercise, .ex-stage, main') || {}).className || ''`));
  await t.run(`document.querySelectorAll('.modal-bg').forEach((x) => x.remove())`);
  console.log(await t.run(`const A = require('web/adventure.js'); const D = require('web/data.js'); A.openLevel(D.LEVELS[2].id)`)); await t.wait(1500);
  console.log(await t.run(`$('.lv-modal [data-a="manual"]').click()`)); await t.wait(4000);
  console.log(await t.run(`const b = document.querySelector('.adv-arena .move-bar button'); for (let i = 0; i < 5; i++) b.click()`));
  await t.shot('02_冒险点了5下', 2000);
  console.log('顶栏', await t.get(`$('.adv-arena .arena-top').textContent.replace(/\\s+/g, ' ')`));
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
