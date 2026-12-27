// 任务大厅：node scripts/mini-test/bg-task.mjs（约 8 秒）。大厅 → 七页各进一次 → 返回；做一件任务；首页大按钮直达
import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState() });
try {
  const S = m.load('web/store.js'); const his = m.load('dom/globals.js').window.history;
  const title = () => m.$('.sub-top b')?.textContent || (m.$('.sh-hall') ? '大厅' : '别处');
  const tap = async (q, w = 300) => { await m.tap(q); await sleep(w); };
  const top = () => [...m.$$('.modal-bg')].pop();
  const pops = async () => { for (let i = 0; i < 8; i++) { const b = top(); if (!b) return; await m.tap(b.querySelector('[data-a="ok"], .m-x, button')); await sleep(420); } };
  await sleep(600); await pops(); const base = his._stack.length;
  await tap('#tabbar [data-tab="tasks"]', 600); await pops(); const n = m.$$('.lb-c').length;
  ok(title() === '大厅' && n === 7, `进任务：大厅里 ${n} 张海报`); ok(!m.$('.big-seg, .task-cats'), '没有页签和分类条了');
  for (const [k, t, cats] of [['today', '今天要做', 0], ['study', '学习', 1], ['sport', '运动', 1], ['home', '生活家务', 2], ['heart', '暖心时刻', 2], ['hobby', '兴趣本领', 2], ['star', '自律荣誉', 2]]) {
    await tap(`[data-tasksec="${k}"]`, 400); const got = m.$$('.tk-cat .tk-cat-n').length;
    ok(title() === t && m.$$('.tk-row').length > 0 && (!cats || got === cats), `点进去是「${title()}」，${m.$$('.tk-row').length} 件${cats ? `，${got} 类` : ''}`);
    if (k === 'sport') { ok(m.$$('.sp-ex3').length === 3 && m.$$('.sp-tile').length > 5, '运动页有动一动和运动打卡'); his.back(); } else await m.tap('[data-subback]');
    await sleep(300); ok(title() === '大厅', `返回：${t} → 大厅`);
  }
  // 做一件：点「完成了！」，留在这一页
  await tap('[data-tasksec="home"]', 400); const key = m.$('.tk-row [data-task]').dataset.task; await tap(`[data-task="${key}"]`, 500); const kb = top();
  ok(!!kb || S.derive().pending.length + S.derive().todayEarnings.length > 0, '点「完成了！」有回应'); await pops(); ok(title() === '生活家务', '做完还在这一页');
  await tap('#tabbar [data-tab="tasks"]', 400); ok(title() === '大厅', '点底栏回大厅');
  // 首页的大按钮直接到「今天要做」
  await tap('#tabbar [data-tab="home"]', 500); await pops(); const go = m.$('.hm-go'); if (go?.dataset.go) { await tap('.hm-go', 500); ok(title() === '今天要做', `首页大按钮 → ${title()}`); await tap('[data-subback]'); }
  m.report(ok);
} catch (e) { ok(false, e.stack || String(e)); }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
