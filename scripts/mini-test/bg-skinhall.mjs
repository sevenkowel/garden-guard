// 皮肤大厅：node scripts/mini-test/bg-skinhall.mjs（约 8 秒）。24 张海报（六个老主题 + 18 个植物专属的）全平铺，点开同一种页面 → 花阳光买、拿旧的换、穿上、返回；旧系列的勋章不能丢；同一件旧的不能换两次
import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState() });
try {
  const S = m.load('web/store.js'); const D = m.load('web/data.js'); const his = m.load('dom/globals.js').window.history; const app = m.load('web/app.js');
  const title = () => m.$('.sub-top b')?.textContent || (m.$('.hl-reward') ? '商店大厅' : '别处');
  const tap = async (q, w = 300) => { const e = typeof q === 'string' ? m.$(q) : q; if (!e) throw Error(`找不到 ${q}`); await m.tap(e); await sleep(w); };
  const top = () => [...m.$$('.modal-bg')].pop();
  const pops = async () => { for (let i = 0; i < 12; i++) { const b = top(); if (!b) return; await m.tap(b.querySelector('[data-a="ok"], .m-x, button')); await sleep(420); } };
  const has = (k) => S.derive().skinsOwned.has(k); const old = (k) => S.addEvent({ type: 'skin', key: k, label: '自测', sun: 0 });
  await sleep(600); await pops();
  S.addEvent({ type: 'bonus', key: 'x', label: '自测', sun: 5000 });
  const OW = m.load('web/art.js').SKIN_OWNER; for (const k of new Set(S.skinList().slice(0, 16).map((s) => OW[s.key]))) if (!S.derive().unlockedPlants.has(k)) S.addEvent({ type: 'lab_try', a: k, b: k, found: k, hidden: true, grow: true, cost: {}, label: '自测', sun: 0 }); await sleep(300); await pops();
  ok(S.skinList().every((s) => s.theme) && S.skinList().length === 36, '商店里只有 36 件新皮肤，旧的都下架了');
  await tap('#tabbar [data-tab="shop"]', 500); await pops(); const base = his._stack.length;
  await tap('[data-shopsec="skin"]', 400); ok(title() === '皮肤' && m.$$('.sw-hall [data-skintheme]').length === 24 && !m.$('[data-samples]') && !m.$('.sw-old'), '皮肤大厅：24 张海报全平铺，没有另外的入口，没有旧衣服就不提');
  for (const [t, x] of Object.entries(D.SKIN_THEMES)) { await tap(`[data-skintheme="${t}"]`); ok(title() === x.name && m.$$('.sw-c').length === 6, `「${x.name}」六件`); if (t === 'sea') his.back(); else await m.tap('[data-subback]'); await sleep(300); ok(title() === '皮肤', '返回到六张海报'); }

  // 植物专属的 18 个主题：和上面同一种页面，点一件进植物卡的皮肤页试穿
  const G = new Map(); for (const s of S.wardrobe.values()) { const k = s.themeDef.key; if (!G.has(k)) G.set(k, []); G.get(k).push(s); } ok(G.size === 18, '植物专属的 18 个主题');
  for (const [k, l] of G) { await tap(`[data-skintheme="${k}"]`); const t = title(); const n = m.$$('.sw-grid .sw-c').length; const top0 = !!m.$('.sw-top .sw-sk') && m.$('.sw-top .lb-bg').getAttribute('src').replace(/theme\d_/, 'theme_').includes(`theme_${k}.`); await m.tap('[data-subback]'); await sleep(250); ok(t === l[0].group && n === l.length && top0 && title() === '皮肤', `「${l[0].group}」${n} 件，顶上有海报和本事`); }
  const gift = S.findSkin('starship'); await tap('[data-skintheme="starship"]'); ok(/出战 \d+\/30/.test(m.$('.sw-c .art-btn').textContent), '送的那件：写着出战几局'); await tap(`.sw-a[data-wearskin="${gift.key}"]`, 900);
  ok(!!m.$('.cp-page') && m.$('.pd-try')?.textContent.includes(gift.name), '点一件：打开植物卡的皮肤页，正在试穿它'); await tap('.cp-page [data-a="back"]', 500); ok(title() === gift.group, '返回还在这个主题');
  for (let i = 0; i < 30; i++) S.addEvent({ type: 'battle', key: 'x', label: '自测', sun: 0, played: ['pea'] }); await sleep(500); await pops(); await tap(`[data-buyskin="${gift.key}"]`, 900); await pops(); ok(has(gift.key), '打满 30 局：点「领取」就到手'); await tap('[data-subback]');

  // 花阳光买
  const own = S.skinList().filter((s) => !S.skinOwnerLocked(s.key)); ok(own.length >= 3, `有主人能穿的 ${own.length} 件`);
  const [A, B] = own; const b0 = S.derive().balance;
  await tap(`[data-skintheme="${A.theme}"]`); await tap(`[data-buyskin="${A.key}"]`, 500); ok(!!m.$('.spend-modal'), '没有旧衣服：直接问要不要花阳光'); await tap('.spend-modal [data-a="yes"]', 900); await pops();
  ok(has(A.key) && b0 - S.derive().balance === A.price, `买下「${A.name}」花了 ${b0 - S.derive().balance}`);
  const lock = S.skinList().find((s) => S.skinOwnerLocked(s.key)); if (lock) { await m.tap('[data-subback]'); await sleep(300); await tap(`[data-skintheme="${lock.theme}"]`); await tap(`[data-skinowner="${S.skinOwnerLocked(lock.key)}"]`, 700); ok(!!top(), '没解锁的：点了去看主人怎么得到'); await pops(); }

  // 旧的：把一整个系列都买过
  const ser = D.SKINS.filter((s) => !s.theme && s.series === 'delta').map((s) => s.key); ser.forEach(old); await sleep(500); await pops();
  ok(S.derive().badges.includes('set_delta') && S.badgeList().some((b) => b.key === 'set_delta') && !S.badgeList().some((b) => b.key === 'set_dbz'), '旧系列：集齐过的勋章还在，没集齐的不再列出来');
  await tap('[data-subback]'); ok(/10 件旧衣服/.test(m.$('.sw-old')?.textContent), '写着有 10 件旧衣服');
  await tap(`[data-skintheme="${B.theme}"]`); const b1 = S.derive().balance; await tap(`[data-buyskin="${B.key}"]`, 500); ok(m.$$('.sw-o').length === 10, '换新：列出 10 件旧的让 TA 挑');
  await tap(`[data-from="${ser[3]}"]`); ok(m.$$('.sw-o.sel').length === 1 && m.$('.sw-o.sel').dataset.from === ser[3], '点哪件选哪件'); await tap('.sw-modal [data-a="swap"]', 900); await pops();
  ok(has(B.key) && !has(ser[3]) && S.derive().balance === b1, `换到「${B.name}」，旧的没了，阳光没动`); ok(S.oldSkins().length === 9 && S.derive().badges.includes('set_delta'), '还剩 9 件旧的，勋章没丢');
  let err = ''; try { S.swapSkin(own[2].key, ser[3]); } catch (e) { err = e.message; } ok(/换过/.test(err), '同一件旧的换第二次：不行');
  S.addEvent({ type: 'skin', key: own[2].key, from: ser[3], label: '另一台设备', sun: 0 }); ok(!has(own[2].key), '两台设备同时拿同一件换：只算先到的');
  err = ''; try { S.buySkin('goku'); } catch (e) { err = e.message; } ok(!!err, '下架的旧皮肤买不了');
  const who = m.load('web/art.js').SKIN_OWNER[B.key]; S.equipSkin(who, B.key); ok(S.wornSkin(who) === B.key, '换来的能穿上');
  // 换到只剩 0 件
  await sleep(300); await pops(); const more = own.slice(3, 12).filter((s) => !has(s.key)); more.forEach((s) => S.swapSkin(s.key, S.oldSkins()[0].key)); await sleep(400); await pops(); ok(S.oldSkins().length === 9 - more.length, `一口气再换 ${more.length} 件，旧的剩 ${S.oldSkins().length} 件`);
  // 集齐一个主题拿称号
  const T = Object.keys(D.SKIN_THEMES)[0]; S.skinList().filter((s) => s.theme === T && !has(s.key)).forEach((s) => S.addEvent({ type: 'skin', key: s.key, label: '自测', sun: 0 })); ok(S.derive().titles.includes(`set_th_${T}`), `集齐「${D.SKIN_THEMES[T].name}」拿到称号「${D.SKIN_THEMES[T].title}」`);
  await sleep(500); await pops(); for (let i = 0; i < 3 && title() !== '商店大厅'; i++) { await m.tap('[data-subback]'); await sleep(320); } ok(title() === '商店大厅' && his._stack.length === base, `一路返回到商店大厅，历史记录不多不少（${his._stack.length} / ${base}）`);
  m.report(ok);
} catch (e) { ok(false, e.stack || String(e)); }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
