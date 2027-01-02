// 派遣：node scripts/mini-test/bg-exped.mjs（约 8 秒）。没学先看到「去课堂」→ 学完派出去 → 场景里干活 → 点植物说话 → 到时间自动换成回来 → 领东西；五个地方都画一遍
import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState() });
try {
  const S = m.load('web/store.js'); const { PLANTS, EXP_SPOTS, EXP_RARITY, EXP_CAP } = m.load('web/data.js'); EXP_CAP.from = '2026-01-01'; const X = m.load('learn/lib/expedition.js');
  const tap = async (q, w = 260) => { await m.tap(q); await sleep(w); };
  const pops = async () => { for (let i = 0; i < 8; i++) { const b = [...m.$$('.modal-bg')].pop(); if (!b) return; await m.tap(b.querySelector('[data-a="ok"], .m-x, button')); await sleep(420); } };
  await sleep(600); await pops();
  // 今天还没在课堂过关一组（TAI-118）：一张卡说清楚、按钮直接过去；点地方只提醒一句，不进选人
  const learn = () => S.addEvent({ type: 'lesson', unit: '4a1', name: '自测', subj: 'math', key: 'math_lesson', cat: 'study', correct: 4, total: 5, ru: {}, sun: 0 });
  const ready = S.expGate(); S.setScopedSettings('all', { gameSun: 0 });
  if (ready) ok(false, '自测的孩子今天不该已经能派');
  X.openExpeditions(); await sleep(400);
  ok(/课堂过关一组/.test(m.$('.exp-lock')?.textContent) && m.$$('.exp-key').length === m.$$('[data-spot]').length, `没学：「${m.$('.exp-lock-t')?.textContent}」`);
  await tap('[data-spot="forest"]'); ok(!m.$('.exp-cand') && !!m.$('.exp-lock'), '点一个地方：不进选人，还在这一页');
  await tap('[data-exclass]', 700); ok(!m.$('.exp-lock') && !!m.$('.sh-hall, .sh-today, [data-studysec]'), '点「去课堂」：派遣页收起来，到了课堂');
  learn(); X.openExpeditions(); await sleep(400); ok(!m.$('.exp-lock') && !m.$('.exp-key'), '过关一组：卡和锁都没了');
  ok(!m.$('.xw') && !!m.$('[data-spot="forest"]'), '没派的时候：只有「去哪儿打工」');
  await tap('[data-spot="forest"]'); if (!m.$('.exp-cand .in-deck')) await tap('[data-ek]'); await tap('[data-ex-go]', 400);
  const n = S.derive().expeditions[0]?.keys.length;
  ok(n > 0 && m.$$('.xw-p').length === n && m.$$('.xw-fx').length === n, `派出去：场景里 ${n} 株在干活`); ok(/后回来/.test(m.$('.xw-left')?.textContent), `倒计时「${m.$('.xw-left')?.textContent}」`);
  await tap('.xw-p', 200); ok(!!m.$('.xw-say')?.textContent, `点植物会说话「${m.$('.xw-say')?.textContent}」`);
  if (n === S.derive().unlockedPlants.size) { await tap('[data-spot="river"]'); ok(!!m.$('.exp-none') && !m.$('[data-ex-go]') && m.$$('[data-xnext]').length === 3, `没人能派：说清楚谁几点回来，推荐 ${m.$$('.exp-next b').map((x) => x.textContent).join('、')}`);
    await tap('[data-xnext]', 500); ok(!!m.$('.lk-how'), '点推荐的：打开「怎么得到」'); await tap('[data-lkgo]', 600); ok(!m.$('.exp-none') && !m.$('.lk-how'), '点「去…」：派遣页关掉，直接到那里'); X.openExpeditions(); await sleep(300); }
  await tap('[data-a="back"]', 400);
  // 每个地方都来一队，三株站满
  const ks = Object.keys(PLANTS).filter((k) => EXP_RARITY[PLANTS[k].rarity]); let i = 0;
  for (const spot of Object.keys(EXP_SPOTS)) S.addEvent({ type: 'expedition', spot, keys: [ks[i++ * 7], ks[i * 7 + 3], ks[i * 7 + 5]], end: Date.now() + 36e5, label: '自测', sun: 0 });
  S.addEvent({ type: 'expedition', spot: 'mine', keys: [ks[90]], end: Date.now() - 1000, label: '自测', sun: 0 });
  X.openExpeditions(); await sleep(500);
  ok(Object.values(EXP_SPOTS).every((sp) => m.$$('.xw-name').some((x) => x.textContent === sp.name)), '五个地方都有自己的场景'); ok(m.$$('.xw-p').length === n + 16, `一共 ${m.$$('.xw-p').length} 株`);
  ok(m.$$('.xw.back').length === 1 && !!m.$('.xw.back .xw-box.shut') && !m.$('.xw.back .xw-fx'), '回来的那队：守着箱子，不再干活');
  await tap('.xw.back [data-claim]', 400); await tap('.exr-modal [data-a="open"]', 600); ok(/阳光调成了 0/.test(m.$('.exr-modal')?.textContent) && S.derive().events.filter((e) => e.type === 'exp_claim').at(-1).sun === 0, '家长把游戏阳光调成 0：箱子里说清楚，不给阳光'); await tap('.exr-modal [data-a="ok"]', 500); ok(!m.$('.xw.back') && !m.$('.exr-modal'), '领完东西，这一队收起来');
  // 一天封顶 60（TAI-143）：派之前就写清今天还能拿几点；拿满了照样派，开箱子之前先说
  ok(!m.$('.exp-sun'), '游戏阳光是 0：不提还能拿多少'); S.setScopedSettings('all', { gameSun: 100 }); await tap('[data-a="back"]', 400);
  for (const e of S.derive().expeditions) S.undo(e.id); const claim = (sun) => S.addEvent({ type: 'exp_claim', ref: `自测${sun}`, spot: 'mine', sun, over: 0, seeds: {}, shards: {}, label: '自测' });
  claim(36); X.openExpeditions(); await sleep(400); ok(/今天派遣还能拿 24 阳光/.test(m.$('.exp-sun')?.textContent), `领过 36：「${m.$('.exp-sun')?.textContent}」`);
  const late = S.dayOf(Date.now() + EXP_SPOTS.mine.hours * 36e5) !== S.derive().day; await tap('[data-a="back"]', 400);
  claim(24); S.addEvent({ type: 'expedition', spot: 'mine', keys: ['pea'], day: '2026-01-02', end: Date.now() - 1000, label: '自测', sun: 0 }); X.openExpeditions(); await sleep(400);
  ok(/今天派遣的阳光拿满了/.test(m.$('.exp-sun')?.textContent) && S.expGate() && !m.$('.exp-lock'), '拿满了：写清楚，门照样开着');
  const b0 = S.derive().balance; await tap('.xw.back [data-claim]', 400); ok(/明天再开/.test(m.$('.exr-hint')?.textContent), `开箱子之前先说「${m.$('.exr-hint')?.textContent}」`);
  await tap('.exr-modal [data-a="later"]', 500); ok(!m.$('.exr-modal') && !!m.$('.xw.back'), '点「明天再开」：这一队还在');
  await tap('.xw.back [data-claim]', 400); await tap('.exr-modal [data-a="open"]', 600); ok(/阳光拿满了/.test(m.$('.exr-modal')?.textContent) && S.derive().balance === b0, '现在就开：不给阳光，说清为什么'); await tap('.exr-modal [data-a="ok"]', 500);
  S.addEvent({ type: 'undo', ref: S.derive().events.filter((e) => e.type === 'exp_claim').at(-1).id, label: '自测' }); for (const e of S.derive().expeditions) S.undo(e.id); await tap('[data-a="back"]', 400); X.openExpeditions(); await sleep(400);
  await tap('[data-spot="forest"]', 400); ok(!m.$('.exp-pick .exp-sun'), '森林空地不带阳光：不提'); await tap('[data-ex-cancel]', 300); await tap('[data-spot="mine"]', 400); ok((late ? /明天才回来/ : /拿满了/).test(m.$('.exp-pick .exp-sun')?.textContent), `选人时：「${m.$('.exp-pick .exp-sun')?.textContent}」`);
  m.report(ok);
} catch (e) { ok(false, e.stack || String(e)); }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
