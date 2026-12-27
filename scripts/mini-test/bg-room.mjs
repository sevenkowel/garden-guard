// 收藏大厅：node scripts/mini-test/bg-room.mjs（约 10 秒）。大厅 → 每一页 → 一层一层退回花园；从配方、秘境里「放上坩埚」要回到坩埚那一页
import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState() });
try {
  const S = m.load('web/store.js'); const { FUSIONS, HIDDEN_PLANTS } = m.load('web/data.js');
  const title = () => m.$('.sub-top b')?.textContent || '花园'; const his = m.load('dom/globals.js').window.history;
  const tap = async (q, w = 260) => { await m.tap(q); await sleep(w); };
  const pops = async () => { for (let i = 0; i < 8; i++) { const b = [...m.$$('.modal-bg')].pop(); if (!b) return; await m.tap(b.querySelector('[data-a="ok"], .m-x, button')); await sleep(420); } };
  const go = async () => { const b = m.doc.createElement('button'); b.dataset.go = 'plants'; m.$('#view').append(b); await m.tap(b); await sleep(300); };
  await sleep(600); await pops();
  // 造两张还没融合过、原料都揭开了的：一张配方、一张秘境
  const d = S.derive(); const f = FUSIONS.find((x) => !d.unlockedPlants.has(x.result) && !d.lab.known.has(x.result)); const h = HIDDEN_PLANTS.find((x) => !x.duo && x.need.length === 2 && !d.unlockedPlants.has(x.key));
  for (const k of new Set([...f.need, ...h.need])) if (!S.derive().unlockedPlants.has(k)) S.addEvent({ type: 'lab_try', a: k, b: k, found: k, hidden: true, grow: true, cost: {}, label: '自测', sun: 0 });
  for (const r of [f.result, h.key]) for (const i of [0, 1]) S.addEvent({ type: 'lab_hint', r, i, c: 0, label: '自测', sun: 0 });
  await sleep(300); await pops();
  const base = his._stack.length;
  await go(); ok(title() === '收藏' && m.$$('.rm-o').length === 3, '进收藏：大厅里三样东西');
  for (const [k, t] of [['cards', '我的伙伴'], ['zombie', '怪物图鉴'], ['lab', '实验室']]) { await tap(`[data-pmode="${k}"]`, 700); ok(title() === t, `点进去是「${t}」`); his.back(); await sleep(260); ok(title() === '收藏', `返回键：${t} → 大厅`); }
  await tap('[data-pmode="lab"]', 500);
  for (const [k, t] of [['book', '配方书'], ['hidden', '秘境'], ['duo', '双生'], ['shiny', '闪光']]) { await tap(`.lbr-door[data-labsec="${k}"]`); ok(title() === t && !m.$('.lbr-pot'), `实验室里单独一页「${t}」`); await tap('[data-plback]'); ok(title() === '实验室' && !!m.$('.lbr-pot'), `点返回：${t} → 坩埚`); }
  await tap('.lbr-door[data-labsec="book"]'); await tap('[data-booktab="secret"]'); if (!m.$(`[data-rcp="${f.result}"]`)) await tap('[data-booktab="all"]');
  await tap(`[data-rcp="${f.result}"]`, 400); await tap('[data-rbench]', 700); ok(title() === '实验室' && m.$$('.lbr-slot.on').length === 2, '配方「放上坩埚」：回到坩埚，两株都在台上');
  await tap('.lbr-door[data-labsec="hidden"]'); await tap(`[data-hid="${h.key}"]`, 400); await tap('[data-hbench]', 700); ok(title() === '实验室' && m.$$('.lbr-slot.on').length === 2, '秘境「放上坩埚」：回到坩埚，两株都在台上');
  // 没得到的植物点开：按钮直接去那一页，并打开那一株
  const lk = async (key, want) => { const b = m.doc.createElement('button'); b.dataset.dexplant = key; m.$('#view').append(b); await m.tap(b); await sleep(700); const x = m.$('[data-lkgo]'); ok(!!x, `「怎么得到」有按钮：${x?.textContent}`); await m.tap(x); await sleep(900); ok(title() === want && !!m.$('.modal-bg'), `点了直接到「${want}」并打开详情`); await pops(); };
  await tap('[data-plback]'); await tap('[data-pmode="cards"]', 700); const back = async () => { while (title() !== '收藏') await tap('[data-plback]'); await tap('[data-pmode="cards"]', 500); };
  const d2 = S.derive(); await lk(HIDDEN_PLANTS.find((x) => !x.duo && !d2.unlockedPlants.has(x.key)).key, '秘境'); await back(); await lk(HIDDEN_PLANTS.find((x) => x.duo && !d2.unlockedPlants.has(x.key)).key, '双生'); await back(); await lk(FUSIONS.find((x) => !d2.unlockedPlants.has(x.result)).result, '配方书');
  while (title() !== '实验室' && title() !== '收藏') await tap('[data-plback]'); if (title() === '收藏') await tap('[data-pmode="lab"]', 500);
  await tap('[data-plback]'); ok(title() === '收藏', '实验室 → 大厅'); await tap('[data-plback]'); ok(title() === '花园', '大厅 → 花园');
  ok(his._stack.length === base, `历史记录不多不少（${his._stack.length} / ${base}）`);
  m.report(ok);
} catch (e) { ok(false, e.stack || String(e)); }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
