// 主包减肥（2026-12-13）：chesscore.js、foetip.js 挪进 learn 分包，主包只留 chessrank.js
// 开一局棋（关掉教程看棋盘、商店），买一张卡；再看棋局段位
// node scripts/mini-test/slim1213.js
const { open } = require('./lib');
(async () => {
  const t = await open('slim1213');
  const { run, get, shot, wait, closeModals } = t;
  const G = `require('dom/globals.js')`;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  await run(`document.querySelector('#tabbar [data-tab="sport"]').click()`); await wait(1200);
  await run(`const c = [...document.querySelectorAll('#view button')].find((x) => x.textContent.includes('棋局')); c && c.click()`); await wait(3000);
  console.log('段位区', await get(`(${G}.document.querySelector('#view').textContent.match(/段位[^。]{0,20}/) || [''])[0]`));
  // 测试存档里没有钥匙：只在内存里的 derive 结果上临时给一把（不写存档）
  console.log('钥匙', await get(`(() => { const d = require('web/store.js').derive(); d.keysLeft = Math.max(1, d.keysLeft || 0); return require('web/store.js').derive().keysLeft; })()`));
  await run(`const b = [...document.querySelectorAll('#view button')].find((x) => x.textContent.includes('开始一局')); b && b.click()`); await wait(3500);
  console.log('棋盘', await get(`!!${G}.document.querySelector('.chs') + ' ' + ((${G}.document.querySelector('.chs-err') || {}).textContent || '没报错')`));
  await closeModals(); await wait(1500); await closeModals(); await wait(800);
  console.log('棋盘按钮', await get(`[...${G}.document.querySelectorAll('.chs button')].map((b) => b.className.split(' ')[0]).slice(0, 30).join(',')`));
  await shot('0-board', 600);
  await run(`const b = document.querySelector(".chs-sc"); b && b.click()`); await wait(600);
  console.log("台词", await get(`[...require("dom/globals.js").document.querySelectorAll(".talk-bub")].map((x) => x.textContent)`));
  await shot('1-buy', 600);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
