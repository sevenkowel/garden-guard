// 雾海传说：在微信开发者工具里真的打一场大王，看真实画面（12-30）。先在本目录开 PORT=8788 node server.js，再 node scripts/mini-test/dunboss.js [副本]（开发者工具开着就加 REUSE=1，约 1 分钟；开发者工具报的内存是 2GB，会自动用旧手机的小图，BIG=1 看大图）
//   截图存到 out/dunboss/；打印画布多大、大王的图占几张、有没有报错。只在开发者工具里打，不写真实数据
const { open } = require('./lib');
(async () => {
  const D = process.argv[2] || 'f1'; let t = await open('dunboss');
  // 开发者工具里没有存档（停在起名字那页）：放一份编的进去，关掉重开；有存档的不动
  if (await t.call(() => { const { document } = require('dom/globals.js'); return !document.querySelector('#tabbar [data-tab="sport"]'); })) { const { testState } = await import('./bg-lib.mjs'); console.log('放存档', await t.call((s) => { try { const S = require('web/store.js'); S.importJson(s['garden-guard-state-v1']); S.flushSave(); wx.setStorageSync('garden-guard-kid', 'k1'); wx.setStorageSync('garden-guard-guide-k1', s['garden-guard-guide-k1']); return 'ok'; } catch (e) { return e.message; } }, testState())); await t.wait(1500); await t.mp.close(); await t.wait(4000); t = await open('dunboss'); }
  await t.call(() => wx.reLaunch({ url: '/pages/web/web' })); await t.wait(5000);
  if (await t.get(`!!document.querySelector('.pk-hero')`)) { await t.run(`btn('进入花园').click()`); await t.wait(2500); }
  await t.closeModals(); await t.run(`$('#tabbar [data-tab="sport"]').click()`); await t.wait(1500); await t.closeModals(); console.log('点海报', await t.run(`$('[data-dun]').click()`));
  for (let i = 0; i < 40 && !(await t.get(`!!(window.__dun && window.__dun.page === 'town')`)); i++) await t.wait(700);
  if (!(await t.get(`!!window.__dun`))) { await t.shot('0_没进去', 100); await t.mp.close(); throw new Error('没进到镇上，看 0_没进去.png'); }
  await t.shot('1_镇上', 800); console.log(await t.run(`const X = window.__dun; ${process.env.BIG ? 'X.BV.small = false;' : ''} X.o.cheat(${D[0] === 'z' ? 46 : 10}, 0); X.start('${D}', 0, 4)`));
  for (let i = 0; i < 40 && !(await t.get(`!!(window.__dun.page === 'play' && window.__dun.g)`)); i++) await t.wait(500);
  await t.wait(2500); await t.run(`const X = window.__dun; const n = X.g.rooms.length - 1; X.begin(n, '${D}', 0); X.joy.id = 7; X.joy.dx = 60; X.joy.dy = 0;`);
  for (let i = 0; i < 40 && !(await t.get(`!!window.__dun.g.boss`)); i++) await t.wait(300);
  await t.run(`window.__dun.joy.id = null; window.__dun.joy.dx = 0`); for (let i = 0; i < 30 && !(await t.get(`window.__dun.g.st === 'fight'`)); i++) await t.wait(300);
  const st = () => t.get(`(() => { const X = window.__dun; const b = X.g.boss; const c = document.querySelector('canvas.rd-cv') || document.querySelector('canvas'); return { 大王: b && [b.st, b.act, b.jp, Math.round(b.hp / b.max * 100)], 图: X.BV.own, 图好了: X.BV.kit.P.ready(), 旧手机: X.BV.small, 画布: c && c._off && [c._off.width, c._off.height] }; })()`);
  const next = (k, ms, name) => t.run(`const b = window.__dun.g.boss; window.__dun.g.h.inv = 9; window.__dun.g.h.hp = window.__dun.g.h.max; b.nextK = '${k}'; b.cd = 0; window.__dun.g.h.x = b.x - 170`).then(() => t.shot(name, ms));
  console.log(JSON.stringify(await st())); await t.shot('2_开打', 300); if (D === 'f1') { await next('sweep', 800, '3_横扫'); await t.wait(1800); await next('pools', 1500, '4_捶地长蘑菇'); await t.wait(1800); await next('jump', 700, '5_要跳了'); await t.run(`const g = window.__dun.g; const p = g.zones.find((z) => z.k === 'pad' && !z.gone); if (p) { g.h.x = p.x + 30; g.h.y = p.y; }`); await t.shot('6_影子追人', 700); for (let i = 0; i < 30 && !(await t.get(`window.__dun.g.boss.st === 'weak'`)); i++) await t.wait(120); await t.shot('7_四脚朝天', 200); console.log(JSON.stringify(await st())); }
  // 罐子精、树心守卫：两样平常招，再来一次自己的玩法（照 g.lure 走过去），看路 / 花苞、破绽
  if (D === 'f2' || D === 'f3') { const K = D === 'f2' ? 'roll' : 'plant'; await next(D === 'f2' ? 'slam' : 'sweep', 800, '3_平常招'); await t.wait(1800); await next('orbs', 1100, '4_吐种子'); await t.wait(2200); await next(K, 1900, '5_玩法开始'); let shot = 0; for (let i = 0; i < 60 && !(await t.get(`window.__dun.g.boss.st === 'weak'`)); i++) { await t.run(`const g = window.__dun.g; const h = g.h; h.hp = h.max; h.inv = 9; const s = g.lure && g.lure(); if (s && s.go !== 'dodge') { h.x = s.x; h.y = s.y; if (s.hit) { h.face = s.hit; g.press('atk'); } }`); if (!shot && i === 3) { shot = 1; await t.shot('6_玩法中', 100); } await t.wait(200); } await t.shot('7_破绽', 700); console.log(JSON.stringify(await st())); }
  // 大雾之城三个：自己的玩法照 g.lure 做对（绕到背后打金把手 / 三声以后站住 / 走过去点灯），看提示、玩法中、破绽
  if (/^z[123]$/.test(D)) { const K = { z1: 'lock', z2: 'toll', z3: 'fog' }[D]; await next({ z1: 'dash', z2: 'orbs', z3: 'roots' }[D], 900, '3_平常招'); await t.wait(2200); await next(K, 1300, '5_玩法开始'); console.log(JSON.stringify(await st())); let shot = 0;
    for (let i = 0; i < 90 && !(await t.get(`window.__dun.g.boss.st === 'weak'`)); i++) { await t.run(`const g = window.__dun.g; const h = g.h; h.hp = h.max; h.inv = 9; const s = g.lure && g.lure(); if (s && s.go !== 'still' && s.go !== 'dodge') { h.x = s.x; h.y = s.y; if (s.hit) { h.face = s.hit; g.press('atk'); } }`); if (!shot && i === 5) { shot = 1; await t.shot('6_玩法中', 100); } await t.wait(200); }
    await t.shot('7_破绽', 700); console.log(JSON.stringify(await st())); }
  await t.run(`const g = window.__dun.g; g.boss.inv = 0; g.boss.hp = 1; g.hitFoe(g.boss, { dmg: 99, kind: 'light', any: 1, dir: 1 })`); await t.shot('8_打赢', 2500); for (let i = 0; i < 40 && (await t.get(`window.__dun.page`)) !== 'town'; i++) await t.wait(400); await t.shot('9_结算', 1500); await t.run(`window.__dun.toTown()`); await t.wait(800); console.log('回镇上以后还留着的大王图', await t.get(`window.__dun.BV.own.length`));
  if (process.env.REUSE) await t.mp.disconnect(); else await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
