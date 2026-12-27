// 档案大厅：node scripts/mini-test/bg-me.mjs（约 8 秒）。首页的家 → 大厅 → 四页 + 成就各进一次 → 返回；换名字、称号、头像框；背包、约定、更新都打得开
import { boot, sleep, testState } from './bg-lib.mjs';
process.on('unhandledRejection', (e) => { console.log('✗ 报错', e?.stack || e); process.exit(1); });
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState() });
try {
  const S = m.load('web/store.js'); const his = m.load('dom/globals.js').window.history;
  const title = () => m.$('#view .sub-top b')?.textContent || '别处'; const hall = () => title() === '我的家' && !!m.$('.me-hall');
  const tap = async (q, w = 300) => { await m.tap(q); await sleep(w); };
  const top = () => [...m.$$('.modal-bg')].pop();
  const pops = async () => { for (let i = 0; i < 8; i++) { const b = top(); if (!b) return; await m.tap(b.querySelector('.m-x, [data-a="x"], [data-a="ok"], button')); await sleep(420); } };
  await sleep(600); await pops();
  for (let i = 0; i < 3; i++) S.addEvent({ type: 'task', key: 'hw_all', label: '作业全部写完', sun: 20 }); await sleep(500); await pops(); // 拿到第一枚勋章
  m.load('web/app.js').go('me'); await sleep(500); await pops();
  ok(hall() && m.$$('.me-hall > .lb-c').length === 5, `大厅：一张名片，${m.$$('.me-hall > .lb-c').length} 张海报`); ok(!m.$('.big-seg'), '没有页签了');
  for (const [k, t, q] of [['week', '这一周', '.wr-bars'], ['grow', '成长册', '.gx-card'], ['talk', '悄悄话', '.me-say'], ['ledger', '阳光账本', '.lg-card']]) {
    await tap(`[data-mesec="${k}"]`, 400); ok(title() === t && !!m.$(q), `点进去是「${title()}」`);
    if (k === 'grow') his.back(); else await m.tap('[data-subback]');
    await sleep(350); ok(hall(), `返回：${t} → 大厅`);
  }
  await tap('.me-bd', 500); ok(title() === '我的成就' && !!m.$('.shelf'), '成就页最上面有展示柜');
  const key = m.$('.medal-card.got')?.dataset.badge;
  ok(!!key, '有一枚拿到的勋章'); if (key) { await tap(`[data-badge="${key}"]`, 400); await tap('[data-a="show"]', 300); await pops(); ok(S.profile().showcase.includes(key) && !!m.$(`.shelf [data-badge="${key}"]`), '挑一枚勋章，马上摆上架子'); }
  await tap('[data-badgeback]', 400); ok(hall(), '返回：成就 → 大厅'); ok(!key || m.$$('.me-stand > i').length === 1, '海报上摆的是自己挑的那枚');
  // 换样子
  await tap('.me-face', 400); ok(!!top()?.querySelector('#f-nick'), '点头像：先是名字头像'); top().querySelector('#f-nick').value = '新名字';
  await m.tap([...top().querySelectorAll('[data-av]')].pop()); await sleep(200); ok(top().querySelector('#f-nick').value === '新名字', '挑头像不会冲掉刚填的名字');
  await m.tap(top().querySelector('[data-a="ok"]')); await sleep(500); await pops(); ok(S.profile().nickname === '新名字' && m.$('.me-nm').textContent === '新名字', '保存：名片上的名字换了');
  await tap('.me-title', 400); ok(!!top()?.querySelector('[data-title]') && !top().querySelector('#f-nick'), '点称号：直接到称号'); await m.tap(top().querySelector('[data-ttab="frame"]')); await sleep(200); ok(!!top().querySelector('[data-frame]'), '能切到头像框'); await pops();
  for (const [a, t] of [['bag', '背包'], ['rules', '约定'], ['news', '更新说明'], ['lvtip', '等级之路']]) { await tap(`#view [data-act="${a}"]`, 600); ok(!!top(), `「${t}」打得开`); await pops(); }
  await tap('[data-homeback]', 500); ok(!!m.$('.hm-scene'), '返回：大厅 → 花园');
  m.report(ok);
} catch (e) { ok(false, e.stack || String(e)); }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
