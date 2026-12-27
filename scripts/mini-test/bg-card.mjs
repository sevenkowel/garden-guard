// 植物详情页（12-26 重排）：node scripts/mini-test/bg-card.mjs（约 15 秒）。每株植物的每一页都打开一遍，再把按钮真点一遍
import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState() });
try {
  const S = m.load('web/store.js'); const { PLANTS } = m.load('web/data.js'); const A = m.load('web/art.js'); const C = m.load('learn/lib/card.js');
  const add = (e) => S.addEvent({ sun: 0, label: '自测', ...e });
  const tap = async (q, w = 60) => { const n = typeof q === 'string' ? m.$(q) : q; if (!n) throw new Error(`找不到 ${q}`); await m.tap(n); await sleep(w); };
  const text = (q) => m.$(q)?.textContent.replace(/\s+/g, ' ').trim() || '';
  const close = async () => { while (m.$('.cp-page')) await tap([...m.$$('.cp-page .cp-back')].pop(), 330); };
  await sleep(600); for (let i = 0; i < 8; i++) { const b = [...m.$$('.modal-bg')].pop(); if (!b) break; await m.tap(b.querySelector('[data-a="ok"], .m-x, button')); await sleep(420); }

  // 全部植物都拿到手（一株一条融合记录）
  for (const k of Object.keys(PLANTS)) if (!S.derive().unlockedPlants.has(k)) add({ type: 'lab_try', a: k, b: k, found: k, hidden: true, grow: true, cost: {} });
  add({ type: 'task', sun: 5000 }); await sleep(500);
  const errs = []; let pages = 0; const long = new Set();
  for (const k of Object.keys(PLANTS)) {
    try {
      C.openCard(k); await sleep(5);
      for (const b of [...m.$$('.cp-tabs [data-cptab]')]) {
        const t = b.dataset.cptab; if (b.disabled) continue;
        m.$(`.cp-tabs [data-cptab="${t}"]`).click(); pages++;
        const h = m.$('.pd').textContent; if (/undefined|NaN|\[object/.test(h)) errs.push(`${k}/${t}：${h.match(/.{0,12}(undefined|NaN|\[object).{0,8}/)[0]}`);
        if (!m.$('.pd-pl .plant-img, .pd-pl .plant-svg, .pd-pl svg')) errs.push(`${k}/${t} 没有植物图`);
        for (const x of m.$$('.pd-ms small')) if (x.textContent.length > 6) long.add(x.textContent);
      }
      m.$('.cp-page .cp-back').click(); for (let i = 0; i < 60 && m.$('.cp-page'); i++) await sleep(10);
    } catch (e) { errs.push(`${k}：${e.message}`); }
  }
  { C.openCard('pea'); await sleep(250); const said = [text('.pd-say .talk-bub')]; for (let i = 0; i < 4; i++) { await tap('.pd-say .talk-bub', 60); said.push(text('.pd-say .talk-bub')); }
    ok(said.every((x, i) => x && (!i || x !== said[i - 1])), `点台词气泡，每次换一句：${said.join(' / ')}`); await close(); }
  ok(!errs.length && pages > 400, `${Object.keys(PLANTS).length} 株、${pages} 页都打开了一遍${errs.length ? `：${errs.slice(0, 6).join('；')}` : ''}`);
  ok(!long.size, `石头底下的词都不超过 6 个字${long.size ? `：${[...long].join('、')}` : ''}`);
  await sleep(400); await close();

  const own = S.derive().unlockedPlants; const k = 'ice_dragon'; if (!own.has(k)) throw new Error('测试存档里没有冰晶龙');
  for (const x of [k, 'pea']) if (!S.derive().activated.has(x)) S.activateCard(x);
  C.openCard(k, { tab: 'up' }); await sleep(80); const lv = S.derive().plantLevels[k] || 1;
  const bg = m.$('.pd-bg');
  await tap(m.$$('.pd-ms')[3]); ok(/^15 级/.test(text('.pd-tip')), '点第四块石头：下面讲 15 级');
  if (m.$('[data-up]')) { await tap('[data-up]'); ok((S.derive().plantLevels[k] || 1) === lv + 1 && text('.pd-lv') === String(lv + 1), `升级按钮：${lv} → ${lv + 1} 级，盾牌跟着变`); } else ok(/阳光|碎片/.test(text('.pd-act')), `升不了时写清差什么：${text('.pd-act')}`);
  await tap('[data-cptab="star"]'); ok(m.$('.pd-bg') === bg, '换页时舞台不重建'); 
  await tap('[data-cptab="awaken"]'); ok(!!m.$('.pd-stage.aw'), '觉醒页先看觉醒以后'); await tap('[data-awv="now"]'); ok(!m.$('.pd-stage.aw'), '能切回现在的样子');
  await tap('.pd-act [data-get]'); ok(m.$('.cp-tabs .active').dataset.cptab === 'up', '还差几样：按钮带到升级页');
  await close();

  // 花光阳光：按钮带孩子去任务页
  add({ type: 'task', sun: -(S.derive().balance), label: '自测花光' }); if (S.derive().balance > 0) add({ type: 'redeem', sun: S.derive().balance, label: '自测花光' });
  await sleep(300); for (let i = 0; i < 12 && m.$('.modal-bg'); i++) { await m.tap([...m.$$('.modal-bg')].pop().querySelector('[data-a="ok"], .m-x, button')); await sleep(420); } // 徽章弹框先关掉
  C.openCard('pea', { tab: 'up' }); await sleep(80); const g = m.$('.pd-act [data-get]');
  if (g) { const to = g.dataset.get; await tap(g, 700); ok(!m.$('.cp-page') && (to !== 'tasks' || text('.sub-top b, #topbar') !== ''), `阳光不够：「${to}」过去了，详情页关掉`); } else { ok(false, `阳光不够时没有带路的按钮：${text('.pd-act')}（剩 ${S.derive().balance}）`); await close(); }

  // 皮肤：试穿 → 买不起 / 穿上 → 换回原样
  const sk = S.skinList().find((x) => A.SKIN_OWNER[x.key] && own.has(A.SKIN_OWNER[x.key]) && !S.derive().skinsOwned.has(x.key)); const who = A.SKIN_OWNER[sk.key];
  C.openCard(who, { tab: 'skin' }); await sleep(80); await tap(`[data-try="${sk.key}"]`); ok(text('.pd-try').startsWith('试穿中') && S.wornSkin(who) !== sk.key, '点皮肤只是试穿，不存档');
  await close(); add({ type: 'skin', key: sk.key }); C.openCard(who, { tab: 'skin', tryOn: sk.key }); await sleep(80);
  await tap('[data-wear]'); ok(S.wornSkin(who) === sk.key && text('.pd-try').startsWith('现在穿着'), '穿上：存下来了');
  await tap('[data-try="-"]'); ok(!!m.$('[data-a="skin-off"]') && text('.pd-try').startsWith('试穿中'), '点「原样」：先看看'); await tap('[data-a="skin-off"]'); ok(!S.wornSkin(who), '换回原样');
  await close();
  // 从别的弹框里打开：走不开，不给带路和试放
  C.openCard('pea'); await sleep(60); C.openCard(k, { tab: 'awaken' }); await sleep(80); const top = [...m.$$('.cp-page')].pop();
  ok(!top.querySelector('[data-a="ult-demo"]') && [...top.querySelectorAll('[data-get]')].every((b) => b.dataset.get.startsWith('tab:')), '从弹框里打开：只能去这张卡的别的页');
  await close(); m.report(ok);
} catch (e) { ok(false, e.stack || String(e)); }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
