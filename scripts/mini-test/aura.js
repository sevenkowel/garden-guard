// 12-12 晚：花光环按作用分 4 种样子（阳光 / 力量 / 黏黏 / 爱心），蘑菇招式换成正式特效图
// node scripts/mini-test/aura.js
const { open, advance } = require('./lib');
(async () => {
  const t = await open('aura');
  const { run, get, shot, wait, closeModals } = t;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  console.log('开局', await get(`(() => { const g = require('dom/globals.js'); g.location.search = '?nosync'; g.window.__auto = null;
    const S = require('web/store.js'); const B = require('web/battle.js'); const pool = B.deckPool(S.derive());
    B.runBattle({ deck: pool.slice(0, 5), st: S.battleStatus(S.derive()) }); return 1; })()`));
  await wait(3000);
  console.log('快进', await advance(t, 'st.wave >= 2 && st.foes.length >= 3', 8));
  const B = (code) => get(`(() => { const { document } = require('dom/globals.js'); const b = require('dom/globals.js').window.__battle; const pk = () => { for (let i = 0; i < 4; i++) { const mx = document.querySelector('.modal-bg .m-x'); if (mx) { mx.click(); continue; } const x = document.querySelector('#bt-overlay [data-a="foeok"]'); if (x) { x.click(); continue; } if (b.state.pendingPicks && document.querySelector('#bt-overlay .bt-opt')) { b.pick(0); continue; } break; } }; pk(); ${code} })()`);
  // 花：8 个坑全开，四种光环各一朵，旁边放豌豆
  const r = await B(`b.openAll(); b.clearPlants(); ['sun_king', 'pea', 'crown', 'pea', 'butter_sun', 'midas', 'pea', 'pea'].forEach((k) => b.plantKey(k, 0)); b.hold(false);
    const seen = { goo: 0, hearts: 0, kinds: [] };
    for (let t = 0; t < 15000; t += 50) { pk(); if (t % 1500 === 0) b.spread(); b.run(50); const f = b.auraFx(); seen.goo = Math.max(seen.goo, f.goo); seen.hearts = Math.max(seen.hearts, f.hearts); for (const k of f.kinds) if (!seen.kinds.includes(k)) seen.kinds.push(k); }
    b.hold(true); b.draw(); return JSON.stringify({ auras: b.auras(), seen })`);
  console.log('光环', r);
  await shot('1-aura', 800);
  // 蘑菇：8 种招式一起种上，抓几张出招的画面
  await B(`b.clearPlants(); ['wizard', 'kindbell', 'broom', 'lantern', 'thunder_shroom', 'pizza_shroom', 'brush', 'inventor_shroom'].forEach((k) => b.plantKey(k, 0)); b.hold(false); for (let t = 0; t < 3000; t += 50) { pk(); if (t % 1000 === 0) b.spread(); b.run(50); } b.hold(true); return 1`);
  for (let i = 0; i < 4; i++) {
    const n = await B(`b.hold(false); for (let t = 0; t < 3000; t += 50) { pk(); if (t % 1000 === 0) b.spread(); b.run(50); const n = b.mfxN(); if (t > 300 && n[0] + n[1] + n[2] >= 4) break; } b.hold(true); b.draw(); return JSON.stringify({ n: b.mfxN(), mf: b.mf().slice(-6) })`);
    console.log('蘑菇', i, n);
    await shot(`2-mush-${i}`, 600);
  }
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
