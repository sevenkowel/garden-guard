// 小游戏屋（2026-12-26）：在开发者工具里照孩子的点法走一遍：小游戏屋 → 海报 → 开始玩 → 真的看得见游戏。node scripts/mini-test/play.js [游戏…]（约 40 秒）；开发者工具已经开着就加 REUSE=1
const { open } = require('./lib');
(async () => {
  const t = await open('play'); await t.call(() => wx.reLaunch({ url: '/pages/web/web' })); await t.wait(5000);
  if (await t.get(`!!document.querySelector('.pk-grid')`)) { await t.run(`btn('进入花园').click()`); await t.wait(2500); }
  await t.closeModals(); await t.run(`require('dom/globals.js').location.search = '?nosync'`);
  await t.run(`require('web/app.js').go('sport')`); await t.wait(2500);
  let bad = 0;
  for (const k of process.argv.slice(2).length ? process.argv.slice(2) : ['tank', 'match', 'run']) {
    await t.closeModals(); await t.run(`$('[data-act="playhouse"]').click()`); await t.wait(2500);
    if (k === 'tank' || !process.argv[2]) await t.shot(`${k}_屋里`, 300);
    if (k === 'tank') { await t.run(`const R = require('play/lib/rules.js'); const old = R.playState; Object.defineProperty(R, 'playState', { configurable: true, value: (...a) => { const p = old(...a); p.open.add('tank'); p.best.tank = 23; return p; } })`); await t.run(`$('[data-mg="tank"]').click()`); await t.wait(700); await t.run(`$('.ph-one [data-a="more"]').click(); $('.ph-one [data-a="more"]').click()`); await t.shot('tank_选关', 500); await t.closeModals(); }
    // 开发者工具里没解锁：不改数据，直接从屋子那一页上开（和点「开始玩」走的是同一个函数）
    await t.run(`require('play/lib/house.js').start('${k}', 1, {}, () => {})`); await t.wait(5000); await t.shot(k, 500);
    if (!await t.get(`!!$('.pl-arena canvas')`)) { bad++; console.log(`✗ ${k}：没开起来`); }
    await t.run(`document.querySelectorAll('.pl-arena').forEach((x) => x.remove())`);
  }
  await t.mp.disconnect(); console.log(bad ? `✗ ${bad} 个没打开` : '走完了，看截图 out/play/'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
