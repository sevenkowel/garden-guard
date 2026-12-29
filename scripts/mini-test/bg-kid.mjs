// 2.30～2.33 孩子这一头：node scripts/mini-test/bg-kid.mjs（约 15 秒）。悄悄话、先记下和撤回、大厅、庆祝合成一张、导览、课堂换来的东西……都真的点一遍
import { boot, sleep, testState } from './bg-lib.mjs';
let bad = 0; const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) bad++; };
const m = await boot({ storage: testState() });
const until = async (f, ms = 6000) => { for (let t = 0; t < ms; t += 60) { try { const v = f(); if (v) return v; } catch { /* 还没出来 */ } await sleep(60); } return null; };
try {
  const S = m.load('web/store.js'); const A = m.load('web/app.js'); const doc = m.load('dom/globals.js').document;
  const top = () => [...m.$$('.modal-bg')].pop(); const pops = async () => { for (let i = 0; i < 10 && top(); i++) { await m.tap(top().querySelector('[data-a="ok"], .m-x, [data-subback], button')); await sleep(400); } };
  const tap = async (q) => { const e = await until(() => m.$(q)); if (!e) throw new Error(`没有 ${q}`); await m.tap(e); await sleep(120); }; const txt = (q) => m.$(q)?.textContent || '';
  await until(() => m.$('#tabbar [data-tab="sport"]')); await sleep(500); await pops();

  // 悄悄话：只是想说说
  const sun = S.derive().balance; A.openConfess(); await tap('.wh-talk'); ok(!!(await until(() => m.$('.wh-talk.sel'))), '「只是想说说」点得选中'); await tap('[data-wsay]');
  ok(!!(await until(() => /只是想说说/.test(txt('.wh-list')) && /寄出了/.test(txt('.wh-list')))), '寄出去，在「我的悄悄话」里看得到'); { const d = S.derive(); ok(d.balance === sun && !d.activeZombies.length && d.zombies.some((z) => z.talk), '不扣阳光、不来捣蛋虫'); } await pops();

  // 先记下 → 撤回
  const key = S.activeTasks().find((t) => t.key !== 'hw_all').key; S.completeTask(key, { approved: false }); A.go('tasks', 'today'); await tap('[data-takeback]'); ok(!!(await until(() => !S.derive().pending.length)), '「今天要做」里点撤回，刚记下的就没了');

  // 大厅：一张大的，其余小的；张数跟着名单走
  A.go('sport'); await until(() => m.$('.gh-c')); const cards = m.$$('.gh-c'); ok(m.$$('.gh-c.big').length === 1 && cards[0].className.includes('big'), `大厅 ${cards.length} 张海报，第一张最大`); ok(!!m.$('.gh-c [data-act="make"]') && A.lobbyOrder(S.derive()).length === cards.length - 2, '名单里有几个就画几张（小游戏屋、我的创作另算）');
  ok(!m.$$('.gh-c').some((c) => /钥匙 \d 把|不限局数|做完 1 个任务就能打/.test(c.textContent)), '能不能玩只有两种说法');
  // 答题页的叉：做过题了先问一句
  const L = m.load('web/study.js'); let quit = 0; L.runQuiz([{ type: 'choice', q: '哪个是声母？', opts: ['o', 'ao', 'ang', 'f'], a: 'f' }, { type: 'tf', q: '3 比 5 大', opts: ['对', '错'], a: '错' }], { title: '拼音', onDone: (r) => { if (r.quit) quit++; } });
  await tap('[data-opt="f"]'); await tap('.nq [data-quit]'); ok(!!(await until(() => /先停在这里吗/.test(top()?.textContent || ''))) && !quit, '点叉先问一句'); await m.tap(top().querySelector('[data-a="yes"]')); await sleep(300); ok(!!m.$('.nq') && !quit, '「接着做」留在这一题');
  await tap('.nq [data-quit]'); await until(() => /先停在这里吗/.test(top()?.textContent || '')); await m.tap(top().querySelector('[data-a="no"]')); ok(!!(await until(() => quit === 1 && !m.$('.nq'))), '「先停下」才关');

  // 一年级：答错的提示是一句短话，还带小喇叭；高年级还是长提示
  const Q1 = [{ type: 'choice', q: '5 − 2 = ？', opts: ['3', '4', '5', '7'], a: '3', why: '5 − 2 = 3' }]; await L.loadLearn(); const hint = async (g) => { S.setProfile({ grade: g }); L.runQuiz(Q1, { title: '减法' }); await tap('.nq [data-opt="7"]'); await until(() => m.$('.nq-dr')); const t = txt('.nq-dr'); await tap('.nq [data-quit]'); await until(() => /先停在这里吗/.test(top()?.textContent || '')); await m.tap(top().querySelector('[data-a="no"]')); await until(() => !m.$('.nq')); return t; };
  const h1 = await hint('一年级'); const h4 = await hint('四年级'); ok(/再读一遍题，慢慢选/.test(h1), `一年级答错的提示：${h1.replace(/\s+/g, ' ').trim()}`); ok(/关键的词/.test(h4), '四年级还是原来的提示');

  // 导览只有 3 步，不写「哪里 → 哪里」，最后一步直接去玩
  A.go('home'); A.openTour(true); const pages = []; for (let i = 0; i < 9 && top(); i++) { pages.push(top().querySelector('p').textContent); const b = top().querySelector('[data-gd="next"]') || top().querySelector('[data-gd="done"]'); await m.tap(b); await sleep(200); } ok(pages.length === 3 && !pages.some((x) => /→/.test(x)) && /送你一局/.test(pages[2]) && !!(await until(() => m.$('.gh'))), `导览 ${pages.length} 步，最后到了游戏大厅`);

  // 攒了好几条消息：合成一张；夸夸卡、捣蛋虫单独弹
  { A.go('home'); await sleep(300); for (let i = 0; i < 8 && top(); i++) { m.$$('.modal-bg').pop().querySelector('[data-a="ok"], .m-x, [data-a="skip"]')?.click(); await sleep(450); } m.$$('.modal-bg').forEach((x) => x.remove());
    const w = m.load('dom/globals.js').window; const seenT = []; const it = (title, o = {}) => ({ icon: '', title, body: `<b>${title}</b>的话`, ...o }); let thanked = 0; let went = 0; w.__celebrate([it('夸夸卡', { solo: true }), it('甲'), it('乙', { ok: '去领', then: () => { went++; } }), it('丙', { auto: true, then: () => { thanked++; } }), it('捣蛋虫来了', { solo: true })]);
    for (let i = 0; i < 6; i++) { const c = await until(() => m.$('.celebrate-modal'), 900); if (!c) break; const dg = c.querySelector('.digest'); seenT.push(dg ? `合成 ${c.querySelectorAll('.cel-row').length} 条` : c.querySelector('h3').textContent); await m.tap(c.querySelector(dg ? '[data-dg="1"]' : '[data-a="ok"]')); await sleep(450); }
    ok(seenT.join() === '夸夸卡,合成 3 条,捣蛋虫来了', `弹的先后：${seenT.join('，')}`); ok(thanked === 1 && went === 1, '合成一张也会说谢谢；点那一行直接过去'); }

  // 没下到：写清楚，能再试一次
  const W = m.load('web/loading.js'); let n = 0; const got = W.withLoad('battle', () => (++n < 2 ? Promise.reject(new Error('自测：没下到')) : Promise.resolve('好了')), { delay: 0 }); ok(!!(await until(() => /没加载出来/.test(txt('.ld')))), '没下到：加载页上写「没加载出来」'); await tap('.ld [data-ld="1"]'); ok(await got === '好了' && n === 2, '点「再试一次」就重新下');
  let out = ''; W.withLoad('page', () => Promise.reject(new Error('自测：没下到')), { quiet: true }).catch((e) => { out = e.quit ? '先不去' : '别的'; }); await tap('.ld:not(.ld-out) [data-ld="0"]'); ok(!!(await until(() => out === '先不去')), '点「先不去了」就回到原来那页');
  await until(() => !m.$('.ld')); W.withLoad('boot', () => new Promise((_, no) => { setTimeout(() => no(new Error('自测：没下到')), 30); }), { delay: 0, must: true }); ok(!!(await until(() => m.$('.ld:not(.ld-out) [data-ld="1"]'))) && !m.$('.ld:not(.ld-out) [data-ld="0"]'), '第一次建档没下到：只有一个大的「再试一次」'); m.$$('.ld').forEach((x) => x.remove());
  m.errors.splice(0, m.errors.length, ...m.errors.filter((e) => !/自测：没下到/.test(e))); // 上面几样是故意弄坏的，不算
  m.report(ok);
} catch (e) { ok(false, e.stack || String(e)); }
console.log(bad ? `✗ ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
