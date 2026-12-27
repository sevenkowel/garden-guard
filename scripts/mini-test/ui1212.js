// 12-12 晚的反馈：植物详情面板、冰晶龙吐冰、卡牌扫光、皮肤页、小坚果打架
// node scripts/mini-test/ui1212.js
const { open, advance } = require('./lib');
(async () => {
  const t = await open('ui1212');
  const { run, get, shot, wait, closeModals } = t;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  // 卡牌详情大卡（看扫光）
  const k = await get(`(() => { const S = require('web/store.js'); const d = S.derive(); return [...d.activated].find((x) => require('web/data.js').PLANTS[x]?.rarity === '传说') || [...d.activated][0]; })()`);
  console.log('卡牌', k);
  await run(`require('web/app.js').openCard('${k}')`); await shot('1-card', 1200); await shot('1b-card', 900);
  await closeModals();
  // 皮肤页：只在内存里借一件史诗皮肤给它穿上（不存档），看属性栏、「脱下」按钮、只有一件时居中
  const sk = await get(`(() => { const S = require('web/store.js'); const d = S.derive(); const k = '${k}';
    const s = S.skinList().find((x) => x.rarity === '传说' && S.canWear ? true : x.rarity === '传说') || S.skinList()[0];
    d.skinsOwned.add(s.key); const pr = S.profile(); pr.skins = { ...(pr.skins || {}), [k]: s.key }; return [s.key, k]; })()`);
  console.log('皮肤', sk);
  await run(`require('web/app.js').openCard('${k}', { tab: 'skin' })`); await shot('2-skin', 1500);
  await run(`document.querySelectorAll('.modal-bg *').forEach((x) => { if (x.scrollHeight > x.clientHeight + 20) x.scrollTop = 520; })`); await shot('2b-skin', 800);
  await closeModals();
  // 设置面板（声音开关、音量）
  await run(`const b = document.querySelector('#settings-btn'); b && b.onclick && b.onclick()`); await shot('2c-settings', 1200);
  await closeModals();
  // 对战：卡组放冰晶龙 + 坚果
  console.log('开局', await get(`(() => { const g = require('dom/globals.js'); g.location.search = '?nosync'; g.window.__auto = null;
    const S = require('web/store.js'); const B = require('web/battle.js'); const pool = B.deckPool(S.derive());
    const nut = pool.find((x) => B.roleOf(x) === B.ROLES.nut) || 'nut';
    B.runBattle({ deck: [nut, 'ice_dragon', ...pool.filter((x) => x !== nut && x !== 'ice_dragon').slice(0, 3)], st: S.battleStatus(S.derive()) }); return nut; })()`));
  await wait(3000);
  console.log('快进', await advance(t, 'st.wave >= 3 && st.foes.length >= 3', 10));
  const B = (code) => get(`(() => { const { document } = require('dom/globals.js'); const b = require('dom/globals.js').window.__battle; for (let i = 0; i < 3; i++) { const mx = document.querySelector('.modal-bg .m-x'); if (mx) { mx.click(); continue; } const x = document.querySelector('#bt-overlay [data-a="foeok"]'); if (!x) break; x.click(); } ${code} })()`);
  console.log('种', await B(`for (let i = 0; i < 3 && b.state.pendingPicks; i++) b.pick(0); const nut = b.state.plants.find((x) => x !== 'ice_dragon'); return [b.plantKey('ice_dragon', 1), b.plantKey('nut', 0), b.plantKey('nut', 3), b.state.plants]`));
  console.log('打', await B(`b.hold(false); for (let t = 0; t < 6000; t += 500) { while (b.state.pendingPicks && document.querySelector('#bt-overlay .bt-opt')) b.pick(0); b.run(500); } b.hold(true); return { kids: b.state.kids, foes: b.state.foes.map((f) => f.hp + '/' + f.max) }`)); await shot('3-kids', 400);
  console.log('再打', await B(`b.hold(false); for (let t = 0; t < 5000; t += 500) { while (b.state.pendingPicks && document.querySelector('#bt-overlay .bt-opt')) b.pick(0); b.run(500); } b.hold(true); return { kids: b.state.kids, foes: b.state.foes.map((f) => f.hp + '/' + f.max), hearts: b.state.hearts }`)); await shot('4-kids', 400);
  // 冰晶龙详情、坚果详情
  console.log('点冰晶龙', await B(`while (b.state.pendingPicks && document.querySelector('#bt-overlay .bt-opt')) b.pick(0); const i = b.state.plants.indexOf('ice_dragon'); b.setUps('ice_dragon', 3); return b.tapPlant(i)`)); await shot('5-dragon-info', 600);
  await B(`const x = document.querySelector('#bt-overlay [data-a="foeok"]'); x && x.click(); return 1`);
  console.log('点坚果', await B(`const i = b.state.plants.indexOf('nut'); return b.tapPlant(i)`)); await shot('6-nut-info', 600);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
