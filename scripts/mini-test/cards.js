// 卡牌显示：温室卡册、每日对战选卡、植物详情「升级」页
// node scripts/mini-test/cards.js
const { open } = require('./lib');
(async () => {
  const t = await open('cards');
  const go = async (txt) => { await t.run(`const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === ${JSON.stringify(txt)} || x.textContent.trim().startsWith(${JSON.stringify(txt)})); b && b.click()`); await t.wait(1200); };
  await t.run(`document.querySelector('[data-bm="cards"]').click()`); await t.wait(2000);
  await t.run(`document.querySelector('.card-grid').scrollIntoView()`); await t.shot('01_卡册', 1500);
  // 植物详情：点第一张已激活的卡 → 升级页
  await t.run(`document.querySelector('.card-grid .gcard:not(.sealed):not(.unknown)').click()`); await t.wait(1200);
  await t.run(`document.querySelector('[data-cptab="up"]').click()`); await t.shot('02_升级页', 1500);
  await t.run(`document.querySelector('.cp-body').scrollTop = 99999`); await t.shot('03_升级页底部', 1000);
  // 连点三次升级：提示只留最新一条
  for (let i = 0; i < 3; i++) { await t.run(`const b = document.querySelector('[data-up]'); b && b.click()`); await t.wait(250); }
  await t.shot('04_连点升级', 500);
  console.log('提示条数', await t.get(`document.querySelectorAll('#toast-root .toast').length`));
  await t.run(`document.querySelector('[data-a="back"]').click()`); await t.wait(800);
  await t.run(`document.querySelector('.card-grid').scrollIntoView()`); await t.shot('05_卡册升级后', 1000);
  // 每日对战选卡
  await t.run(`document.querySelector('#tabbar button, nav button') && [...document.querySelectorAll('nav button')].find((b) => b.textContent.includes('花园')).click()`); await t.wait(1200);
  await t.run(`document.querySelector('[data-bm="battle"]').click()`); await t.wait(2500);
  await t.run(`document.querySelector('[data-a="pick"]').click()`); await t.shot('06_选卡', 1500);
  await t.mp.disconnect();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
