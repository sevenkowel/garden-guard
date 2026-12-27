// 课堂大厅：node scripts/mini-test/bg-study.mjs（约 8 秒）。大厅 → 三科各一页 → 返回；今日复习、口算、错题本、擂台、奖励、勋章都点一遍
import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const st = testState(); { const k = 'garden-guard-state-v1'; const x = JSON.parse(st[k]); x.kids.k2 = { ...x.kids.k1, nickname: '小满', avatar: 'nut', grade: '三年级' }; st[k] = JSON.stringify(x); } // 两个孩子才有擂台
const m = await boot({ storage: st });
try {
  const S = m.load('web/store.js'); const his = m.load('dom/globals.js').window.history;
  const title = () => m.$('.sub-top b')?.textContent || (m.$('.sh-hall') ? '大厅' : '别处');
  const tap = async (q, w = 300) => { await m.tap(q); await sleep(w); };
  const top = () => [...m.$$('.modal-bg')].pop();
  const pops = async () => { for (let i = 0; i < 8; i++) { const b = top(); if (!b) return; await m.tap(b.querySelector('[data-a="ok"], .m-x, button')); await sleep(420); } };
  await sleep(600); if (m.$('[data-pick="k1"]')) await tap('[data-pick="k1"]', 900); await pops(); const base = his._stack.length;
  await tap('#tabbar [data-tab="study"]', 900); await pops(); const n = m.$$('.lb-c').length; const multi = S.kids().length > 1;
  ok(title() === '大厅' && n >= (multi ? 7 : 6), `进课堂：大厅里 ${n} 张海报`); ok(!m.$('.big-seg'), '没有页签了');
  for (const [k, t] of [['math', '数学'], ['eng', '英语'], ['chn', '语文']]) {
    await tap(`[data-studysec="${k}"]`, 500); ok(title().includes(t) && m.$$('.ms-unit').length > 3 && !!m.$('.sh-now'), `点进去是「${title()}」，${m.$$('.ms-unit').length} 个单元，顶上有「正在学」`);
    if (k === 'eng') his.back(); else await m.tap('[data-subback]');
    await sleep(300); ok(title() === '大厅', `返回：${t} → 大厅`);
  }
  await tap('[data-studysec="math"]', 500); await tap('[data-rules]', 400); ok(/课堂奖励/.test(top()?.textContent || ''), '右上角小礼物：课堂奖励');
  await tap('[data-a="medals"]', 500); ok(/课堂勋章/.test(top()?.textContent || '') && m.$$('.ms-bd').length === 8, '里面点开课堂勋章，8 枚'); await pops();
  await tap('.sh-now', 600); ok(!!m.$('.child-page, .cp-top'), '点「正在学」打开那个单元'); his.back(); await sleep(500);
  if (title() !== '大厅') await tap('[data-subback]'); ok(title() === '大厅', '回到大厅');
  ok(his._stack.length === base, `历史记录不多不少（${his._stack.length} / ${base}）`);
  await tap('[data-wrong]', 400); ok(title() === '大厅', '错题本是空的：只提示一句，不跳走');
  if (multi) { await tap('[data-arena]', 500); ok(/兄弟知识擂台/.test(top()?.textContent || ''), '知识擂台打开了'); ok(!!m.$('.pz [data-arenago]') && m.$$('.pz .pz-d').length === 3, '整屏领奖台：有「开始比」，三种宝箱'); await tap('[data-arenago]', 900); ok(!!m.$('.ms-q') && !m.$('.pz'), '点开始比：擂台页关掉，出题了'); await pops(); S.recordArena({ correct: 9, total: 10, streak: 4 }); await tap('[data-arena]', 500); ok(m.$$('.pz .pz-p').length === 1 && !m.$('[data-arenago]') && /答对了 9 题/.test(m.$('.pz-tip').textContent), '比完了站上台子，不能再比'); await pops(); }
  await tap('[data-review]', 900); ok(/今日复习/.test(m.doc.body.textContent) && !!m.$('.ms-q'), '今日复习出题了');
  m.report(ok);
} catch (e) { ok(false, e.stack || String(e)); }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
