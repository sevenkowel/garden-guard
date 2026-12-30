// 雾海传说的小狐狸：在微信开发者工具里真的走一遍，看真实画面（12-31）。先在本目录开 PORT=8788 node server.js，再 node scripts/mini-test/dunpet.js（约 1 分钟；几个窗口一起开时加 WXPORT=9447）
//   苔婆婆 → 领养 → 跟着走 → 宠物页 → 副本里找到暗门 → 结算；截图存到 out/dunpet-wx/，有报错会打印。只写开发者工具里的存档
const { open } = require('./lib');
(async () => {
  const t = await open('dunpet-wx');
  // 开发者工具里没有存档（停在起名字那页）：放一份编的进去，关掉重开；有存档的不动
  if (await t.call(() => { const { document } = require('dom/globals.js'); return !document.querySelector('#tabbar [data-tab="sport"]'); })) { const { testState } = await import('./bg-lib.mjs'); console.log('放存档', await t.call((s) => { try { const S = require('web/store.js'); S.importJson(s['garden-guard-state-v1']); S.flushSave(); wx.setStorageSync('garden-guard-kid', 'k1'); wx.setStorageSync('garden-guard-guide-k1', s['garden-guard-guide-k1']); return 'ok'; } catch (e) { return e.message; } }, testState())); await t.wait(1500); await t.mp.close(); await t.wait(4000); t = await open('dunboss'); }
  await t.call(() => wx.reLaunch({ url: '/pages/web/web' })); await t.wait(5000);
  if (await t.get(`!!document.querySelector('.pk-hero')`)) { await t.run(`btn('进入花园').click()`); await t.wait(2500); }
  await t.closeModals(); await t.run(`$('#tabbar [data-tab="sport"]').click()`); await t.wait(1500); await t.closeModals(); console.log('点海报', await t.run(`$('[data-dun]').click()`));
  for (let i = 0; i < 40 && !(await t.get(`!!(window.__dun && window.__dun.page === 'town')`)); i++) await t.wait(700);
  if (!(await t.get(`!!window.__dun`))) { await t.shot('0_没进去', 100); await t.mp.close(); throw new Error('没进到镇上，看 0_没进去.png'); }
  // 五级去见苔婆婆 → 领养那一段 → 宠物页 → 带进有暗门的那一间 → 结算
  await t.run(`const X = window.__dun; X.o.cheat(5, 0); X.town.tip.reset(); const n = X.town.NPCS.find((q) => q.k === 'granny'); X.town.h.x = n.at - 90; X.town.h.y = 50`); await t.shot('1_苔婆婆', 2500);
  console.log('领过没有', await t.get(`window.__dun.o.meta().pet`)); await t.run(`window.__dun.town.adopt.start()`); for (let i = 0; i < 40 && !(await t.get(`window.__dun.town.adopt.t > 6`)); i++) await t.wait(250); await t.shot('2_闻手', 10); for (let i = 0; i < 60 && !(await t.get(`window.__dun.town.adopt.card`)); i++) await t.wait(300); await t.shot('3_卡', 700);
  await t.run(`window.__dun.town.adopt.done()`); await t.run(`window.__dun.town.walkTo(2500, 56)`); await t.shot('4_跟着走', 1300); await t.run(`window.__dun.town.enter('pet')`); await t.shot('5_宠物页', 2500); await t.run(`window.__dun.town.enter()`);
  for (let k = 0; k < 12; k++) { await t.run(`window.__dun.start('f1', 0, 0)`); for (let i = 0; i < 40 && !(await t.get(`!!(window.__dun.page === 'play' && window.__dun.g)`)); i++) await t.wait(400); if (await t.get(`window.__dun.g.props.some((p) => p.k === 'secret')`)) break; }
  let got = ''; for (let i = 0; i < 160 && got !== 'show'; i++) { got = await t.get(`(() => { const X = window.__dun; const g = X.g; const h = g.h; h.inv = 9; h.hp = h.max; const l = g.foes.filter((f) => !f.dead); if (l.length) for (const f of l) { f.inv = 0; f.armor = 0; f.hp = 1; g.hitFoe(f, { dmg: 9, kind: 'blow', dir: 1, any: 1, ground: 1 }); } else if (!g.open) h.x = Math.min(h.x + 60, g.D.w - 200); else { const j = g.props.find((p) => p.k === 'secret' && !p.broken); if (j && Math.abs(h.x - j.x) > 130) h.x += Math.sign(j.x - h.x) * 25; } return X.pet.mode; })()`); if (i === 6) await t.shot('6_打着', 10); await t.wait(120); }
  console.log(got === 'show' ? '✓ 找到暗门，坐着叫人' : `✗ 没找到：${got}`); await t.shot('7_找到暗门', 900);
  await t.run(`const X = window.__dun; X.toTown(); X.town.enter('result', X.o.end({ dun: 'f1', diff: 0, win: true, grade: 'A', seed: 77, rooms: 5, kills: 30, t: 150, hurt: 3, loot: [], mats: { gold: 120 } }))`); await t.shot('8_结算', 4000); console.log('报错', JSON.stringify(await t.get(`(window.__dun.st.err || 0)`)));
  if (process.env.REUSE) await t.mp.disconnect(); else await t.mp.close();
})().catch((e) => { console.log('失败', e.message); process.exit(1); });
