// 造桥「看搭法」的答题页（12-26）：在开发者工具里看真实层级，答题页不能被游戏盖住。先用空的数据目录开 8788（DATA_DIR=$(mktemp -d) PORT=8788 node server.js），再 WXPORT=9441 node scripts/mini-test/bridge.js（约 40 秒），看截图 out/bridge-mini/
const { open } = require('./lib');
(async () => {
  const t = await open('bridge-mini'); let bad = 0; const ok = (c, s) => { console.log(`${c ? '✓' : '✗'} ${s}`); if (!c) bad++; };
  await t.call(() => wx.reLaunch({ url: '/pages/web/web' })); await t.wait(5000); if (await t.get(`!!document.querySelector('.pk-grid')`)) { await t.run(`btn('进入花园').click()`); await t.wait(2500); }
  // 模拟器里可能没建过档（或者档案不全）：临时造一个孩子，跑完把原来的记录放回去。本机 8788 要用空的数据目录开，别连着别人的数据
  const KEY = 'garden-guard-state-v1'; const old = await t.call((k) => wx.getStorageSync(k), KEY);
  if (!await t.get(`typeof (require('web/store.js').profile() || {}).grade === 'string'`)) console.log('临时孩子', await t.run(`const S = require('web/store.js'); S.setProfile({ createdAt: Date.now(), nickname: '测试豆', avatar: 'pea', birthday: '', grade: '四年级', gender: 'boy', battleDeck: ['pea'], agreedRules: { values: {}, at: Date.now() } })`));
  await t.closeModals(); await t.run(`require('dom/globals.js').location.search = '?nosync'`);
  const enter = `{ require('web/app.js').go('sport'); const b = document.createElement('button'); b.setAttribute('data-act', 'playhouse'); $('#view').appendChild(b); b.click(); }`; // 先进小游戏屋，分包才下好
  console.log('进小游戏屋', await t.run(enter)); await t.wait(5000);
  console.log('开造桥', await t.run(`require('play/lib/house.js').start('bridge', 7, {}, () => {}).then((x) => { window.__br = x; }, (e) => console.error('开不了', e))`)); await t.wait(6000); ok(await t.get('!!(window.__br && window.__br.g)'), '游戏开起来了');
  await t.run(`const D = window.__br.g.dbg; D.openLook(); D.look = 0;`); await t.shot('1-挑搭法', 600);
  await t.run(`window.__br.g.dbg.study()`); for (let i = 0; i < 20 && !(await t.get(`!!$('.modal.nq')`)); i++) await t.wait(500);
  ok(await t.get(`!!$('.modal.nq')`), '答题页打开了'); ok(/300vw/.test(await t.get(`($('.pl-arena') || { style: {} }).style.transform || ''`)), '游戏挪开了'); await t.shot('2-答题', 1200);
  await t.run(`$('.modal.nq [data-quit]').click()`); await t.wait(600); ok(!(await t.get(`($('.pl-arena') || { style: {} }).style.transform || ''`)) && !(await t.get(`!!$('.modal.nq')`)), '关掉以后游戏回来了'); await t.shot('3-回来', 800);
  await t.run(`require('web/store.js').flushSave?.()`); await t.call((k, v) => wx.setStorageSync(k, v), KEY, old); await t.mp.close(); console.log(bad ? `✗ ${bad} 处` : '✓ 走完了，再看一眼截图'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('✗ 失败', e.message); process.exit(1); });
