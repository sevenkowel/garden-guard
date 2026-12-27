// 第一次建档的四屏（2026-12-25）：在开发者工具里看真实排版。node scripts/mini-test/onboard.js（约 40 秒）
// 临时让游戏以为还没有档案，走到按手印之前就停，不写任何数据；看完重新编译一次就回到原来的档案
const { open } = require('./lib');
(async () => {
  const t = await open('onboard');
  if (await t.get(`!!document.querySelector('.pk-hero')`)) { await t.run(`btn('进入花园').click()`); await t.wait(2500); await t.closeModals(); }
  console.log(await t.call(new Function(`const S = require('web/store.js'); try { S.profile = () => null; } catch (e) { return '换不掉：' + e.message; }
    if (S.profile() !== null) return '没换掉'; require('web/app.js').render(); return '开始';`)));
  await t.wait(3500);
  await t.run(`$('#f-nick').value = '豆豆小队长'; $('[data-av="nut"]').click()`); await t.shot('1_名字', 900);
  await t.run(`$('#next').click()`); await t.wait(600); await t.run(`$('[data-g="girl"]').click(); $('[data-grade="三年级"]').click()`); await t.shot('2_介绍', 900);
  await t.run(`$('#next').click()`); await t.wait(600); await t.run(`for (const n of '13') $('.ob-pin [data-n="' + n + '"]').click()`); await t.shot('3_密码', 900);
  await t.run(`for (const n of '57') $('.ob-pin [data-n="' + n + '"]').click()`); await t.wait(700); await t.run(`for (const n of '1357') $('.ob-pin [data-n="' + n + '"]').click()`); await t.wait(900); await t.shot('4_约定1', 600);
  await t.run(`$('#next').click()`); await t.shot('5_约定2', 900);
  await t.run(`$('#next').click()`); await t.wait(500); await t.run(`$('#kid-ok').click()`); await t.shot('6_约定3', 900);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
