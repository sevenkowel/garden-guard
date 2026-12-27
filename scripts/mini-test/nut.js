// 每日对战（2026-12-12 晚）：坚果改成派小坚果上路打怪物（代替藤蔓墙）；顺便看皮肤试穿的属性栏
// node scripts/mini-test/nut.js
const { open, advance } = require('./lib');
(async () => {
  const t = await open('nut');
  const { run, get, shot, wait, closeModals } = t;
  await run(`const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('进入花园')); b[0] && b[0].click()`); await wait(2500); await closeModals();
  // 皮肤试穿（只在内存里借一件，不存档）
  console.log('皮肤', await get(`(() => { const S = require('web/store.js'); const A = require('web/art.js'); const d = S.derive();
    const s = S.skinList().filter((x) => A.canWear(x, 'nut')).sort((a, b) => b.price - a.price)[0]; d.skinsOwned.add(s.key);
    require('web/app.js').openCard('nut', { tab: 'skin', tryOn: s.key }); return s.key; })()`));
  await shot('0-skin-try', 1500);
  await closeModals();
  // 卡组放坚果
  console.log('开局', await get(`(() => { const g = require('dom/globals.js'); g.location.search = '?nosync'; g.window.__auto = null;
    const S = require('web/store.js'); const B = require('web/battle.js'); const pool = B.deckPool(S.derive());
    B.runBattle({ deck: ['nut', ...pool.filter((k) => k !== 'nut').slice(0, 4)], st: S.battleStatus(S.derive()) }); return 1; })()`));
  await wait(3000);
  console.log('快进', await advance(t, 'st.wave >= 2 && st.foes.length >= 3', 8));
  const B = (code) => get(`(() => { const { document } = require('dom/globals.js'); const b = require('dom/globals.js').window.__battle; const pk = () => { for (let i = 0; i < 4; i++) { const mx = document.querySelector('.modal-bg .m-x'); if (mx) { mx.click(); continue; } const x = document.querySelector('#bt-overlay [data-a="foeok"]'); if (x) { x.click(); continue; } if (b.state.pendingPicks && document.querySelector('#bt-overlay .bt-opt')) { b.pick(0); continue; } break; } }; pk(); ${code} })()`);
  console.log('种坚果', await B(`return [b.plantKey('nut', 0), b.plantKey('nut', 2), b.state.plants]`));
  // 一直跑到有小坚果挨打（最多 20 秒），记下当时的样子
  const r = await B(`b.hold(false); let log = null; for (let t = 0; t < 40000; t += 100) { pk(); b.run(100); const k = b.state.kids.find((x) => x.hp < x.max); if (k) { log = { t, kids: b.state.kids }; break; } } b.hold(true); return log`);
  console.log('碰上了', JSON.stringify(r));
  await shot('1-fight', 400);
  console.log('打一会', await B(`b.hold(false); const out = []; for (let t = 0; t < 3000; t += 250) { pk(); b.run(250); if (t % 750 === 0) out.push(b.state.kids.map((k) => k.hp + '/' + k.max).join(' ') + ' | ' + b.state.foes.map((f) => f.hp + '/' + f.max + '@' + f.x + ',' + f.y).join(' ')); } b.hold(true); return out`));
  await shot('2-fight', 400);
  await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
