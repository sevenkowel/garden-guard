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
  { // 试卷错题：家长传过卷子才有这张海报；练一组，对的补分、错的进错题本
    ok(!m.$('[data-papers]'), '没传过卷子：没有「试卷错题」'); S.addPaper({ title: '第四单元', full: 100, score: 85, items: [{no:'1',raw:'25 × 4',kid:'90',right:'100',lost:3,unit:'4a4',point:'两位数乘法',ask:{type:'num',q:'25 × 4 = ？',a:100,why:'25 × 4 = 100'},similar:[{type:'num',q:'25 × 8 = ？',a:200,why:'25 × 8 = 200'},{type:'num',q:'125 × 8 = ？',a:1000,why:'125 × 8 = 1000'}]},{no:'2',raw:'平角',kid:'90',right:'180',lost:2,unit:'4a3',point:'角',ask:{type:'choice',q:'平角是多少度？',opts:['90 度','180 度','360 度'],a:'180 度',why:'平角 = 180 度'},similar:[{type:'tf',q:'平角比直角大',opts:['对','错'],a:'对',why:'180 > 90'}]}] }); m.load('web/app.js').go('study'); await sleep(400); ok(!!m.$('[data-papers]'), '传了卷子：课堂里多一张「试卷错题」');
    await tap('[data-papers]', 500); ok(m.$$('.pp-kd i').length === 2 && /还有 2 道/.test(top()?.textContent || ''), '打开：这张卷子 2 道错题'); await tap('[data-paper]', 700); ok(!!m.$('.nq'), '出题了');
    const n0 = S.derive().math.mistakes.length; const fake = { 1: [2, 3], 0: [1, 1] }; await pops();
    const id = S.derive().papers[0].id; S.recordPaper({ paper: id, pr: fake, correct: 3, total: 4, wrong: [{ type: 'num', q: '25 × 8 = ？', a: 200, why: 'x', unit: '4a4', k: 1 }] }); const d = S.derive(); ok(d.math.mistakes.length === n0 + 1 && d.math.mistakes[0].k === undefined, '做错的进了错题本'); ok(d.papers[0].items[0].days.size === 1 && !d.papers[0].items[1].days.size, '都对的那道记下 1 天，有错的那道不算'); ok(!d.math.units.paper && d.math.units['4a3']?.total > 0, '成绩算在各自的单元里');
    const P = m.load('cls/lib/papers.js'); const s = P.paperSet(d.papers[0], null); ok(s.length >= 2 && s[0].k === 1 && s.some((x) => x.k === 0), `再出一组 ${s.length} 题：今天没对的先练`); ok(!!s.find((x) => x.q === '25 × 8 = ？')?.id || !s.some((x) => x.q === '25 × 8 = ？'), '错题本里有的题带着编号，做对了两边都算'); m.load('web/app.js').go('study'); await sleep(300); }
  await tap('[data-review]', 900); ok(/今日复习/.test(m.doc.body.textContent) && !!m.$('.ms-q'), '今日复习出题了');
  m.report(ok);
} catch (e) { ok(false, e.stack || String(e)); }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
