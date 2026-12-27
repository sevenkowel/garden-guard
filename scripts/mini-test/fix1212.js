// 12-12 晚一批修改：商店卡框内边距 + 换游戏时间木框 + 回到顶部木按钮、秘境页分组名、地下城主角护盾球、
// 雪地夜袭局的月光（不再画白圆点）、小坚果先缩小再画（不糊）
// node scripts/mini-test/fix1212.js
const { open } = require('./lib');
(async () => {
  const t = await open('fix1212');
  const { run, get, shot, wait, closeModals } = t;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  // 商店
  await run(`document.querySelector('#tabbar [data-tab="shop"]').click()`); await wait(2000); await closeModals();
  const top = await get(`(() => { const r = document.querySelector('.game-card').getBoundingClientRect(); return Math.round(r.top + require('dom/globals.js').window.scrollY - 200); })()`);
  await t.mp.callWxMethod('pageScrollTo', { scrollTop: top, duration: 0 }); await wait(800);
  await shot('1-shop-game', 1200);
  // 秘境页
  await closeModals();
  await run(`document.querySelector('#tabbar [data-tab="home"]').click()`); await wait(800);
  await run(`document.querySelector('[data-bm="cards"]').click()`); await wait(1500);
  await run(`const b = [...document.querySelectorAll('.cp-page button')].find((x) => x.textContent.trim() === '实验室'); b && b.click()`); await wait(2000);
  await run(`document.querySelector('[data-labsec="hidden"]').click()`); await wait(1200);
  console.log('秘境分组', await get(`[...document.querySelectorAll('.lab-hsec')].map((x) => x.textContent)`));
  await run(`document.querySelector('.lab-hsec').scrollIntoView()`); await shot('2-lab-hidden', 1500);
  await closeModals();
  // 地下城护盾球
  await run(`require('dom/globals.js').location.search = '?nosync'`);
  await run(`const { THEMES } = require('web/dgcore.js'); require('dom/globals.js').window.__openFight({ type: 'fight', L: 3, theme: THEMES[1], hpNow: 999, onEnd: () => {} })`);
  await wait(4000); await closeModals();
  await run(`require('dom/globals.js').window.__dgf.shield(20)`); await shot('3-bubble', 1500);
  await run(`require('dom/globals.js').window.__dgf.play({ t: 'block', n: 5 })`); await shot('4-bubble-hit', 120);
  await wait(1200);
  await run(`require('dom/globals.js').window.__dgf.shield(0)`); await shot('5-bubble-pop', 200);
  console.log('护盾球', await get(`document.querySelector('.dgt-bub').className`));
  await run(`const r = document.querySelector('.dgf-root, .dgf'); const x = document.querySelector('[data-flee]'); x && x.click()`); await wait(1500); await closeModals();
  // 雪地夜袭局 + 小坚果
  console.log('开局', await get(`(() => { const S = require('web/store.js'); const B = require('web/battle.js'); const pool = B.deckPool(S.derive());
    B.runBattle({ deck: ['nut', ...pool.filter((k) => k !== 'nut').slice(0, 4)], st: { ...S.battleStatus(S.derive()), night: true, map: 'snow' } }); return 1; })()`));
  await wait(4000);
  const B = (code) => get(`(() => { const { document } = require('dom/globals.js'); const b = require('dom/globals.js').window.__battle; const pk = () => { for (let i = 0; i < 4; i++) { const mx = document.querySelector('.modal-bg .m-x'); if (mx) { mx.click(); continue; } const x = document.querySelector('#bt-overlay [data-a="foeok"]'); if (x) { x.click(); continue; } if (b.state.pendingPicks && document.querySelector('#bt-overlay .bt-opt')) { b.pick(0); continue; } break; } }; pk(); ${code} })()`);
  console.log('地图', await B(`return [b.state.map, b.openAll(), b.plantKey('nut', 0), b.plantKey('nut', 3)]`));
  console.log('小坚果', await B(`b.hold(false); for (let t = 0; t < 12000; t += 100) { pk(); b.run(100); if (b.state.kids.length >= 2) break; } b.hold(true); return b.state.kids.length`));
  await shot('6-snow-night', 800);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
